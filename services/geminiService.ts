
import { GoogleGenAI, Type, Schema, Modality } from "@google/genai";
import { WordEntry, Definition, Language } from "../types";

// Helper to generate IDs
const generateId = () => Math.random().toString(36).substring(2, 9);

// Retry helper with exponential backoff for handling API overload (503 errors)
async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  maxRetries: number = 5,
  initialDelay: number = 2000
): Promise<T> {
  let lastError: any;

  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error: any) {
      lastError = error;

      // Check if it's a 503 (overloaded) or 429 (rate limit) error
      const isRetryable =
        error?.error?.code === 503 ||
        error?.error?.status === 'UNAVAILABLE' ||
        error?.error?.code === 429 ||
        error?.error?.status === 'RESOURCE_EXHAUSTED';

      if (!isRetryable || attempt === maxRetries - 1) {
        // If it's not retryable or we've exhausted retries, throw immediately
        throw error;
      }

      // Calculate delay with exponential backoff and jitter
      const baseDelay = initialDelay * Math.pow(2, attempt);
      // Add random jitter between 0-50% of base delay to avoid thundering herd
      const jitter = Math.random() * baseDelay * 0.5;
      const delay = Math.floor(baseDelay + jitter);

      console.warn(`⚠️ API overloaded (attempt ${attempt + 1}/${maxRetries}). Retrying in ${(delay / 1000).toFixed(1)}s...`);

      // Wait before retrying
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }

  throw lastError;
}

// Helper to try multiple models with fallback
async function tryWithModelFallback<T>(
  ai: GoogleGenAI,
  generateFn: (model: string) => Promise<T>,
  primaryModel: string = "gemini-2.5-flash",
  fallbackModel: string = "gemini-1.5-flash"
): Promise<T> {
  try {
    // First try with the primary model
    return await retryWithBackoff(() => generateFn(primaryModel));
  } catch (primaryError: any) {
    // If primary model is overloaded after all retries, try fallback model
    const isOverloaded =
      primaryError?.error?.code === 503 ||
      primaryError?.error?.status === 'UNAVAILABLE';

    if (isOverloaded) {
      console.warn(`⚠️ Primary model (${primaryModel}) overloaded. Trying fallback model (${fallbackModel})...`);
      try {
        return await retryWithBackoff(() => generateFn(fallbackModel));
      } catch (fallbackError) {
        // If fallback also fails, throw the fallback error
        throw fallbackError;
      }
    }

    // If not an overload error, throw the original error
    throw primaryError;
  }
}

// Dictionary Cache Management
const DICTIONARY_CACHE_KEY = 'lexivault_dictionary_cache';

interface CachedDictionaryEntry {
  word: string;
  phonetic: string;
  phoneticUS?: string;  // US pronunciation
  phoneticUK?: string;  // UK pronunciation
  definitions: Array<{
    partOfSpeech: string;
    definitionVn: string;
    definitionEn: string;
    example: string;
  }>;
  fixedPhrases: string[];
  wordFamily: string[];
  language: Language;
  cachedAt: number;
}

const getDictionaryCache = (): Record<string, CachedDictionaryEntry> => {
  try {
    const cached = localStorage.getItem(DICTIONARY_CACHE_KEY);
    return cached ? JSON.parse(cached) : {};
  } catch (e) {
    console.error('Error reading dictionary cache:', e);
    return {};
  }
};

const saveToDictionaryCache = (cacheKey: string, entry: CachedDictionaryEntry) => {
  try {
    const cache = getDictionaryCache();
    cache[cacheKey] = entry;
    localStorage.setItem(DICTIONARY_CACHE_KEY, JSON.stringify(cache));
  } catch (e) {
    console.error('Error saving to dictionary cache:', e);
  }
};

const getCacheKey = (word: string, lang: Language): string => {
  // Normalize word to lowercase for consistent cache keys
  return `${word.toLowerCase()}_${lang}`;
};

export const lookupWord = async (word: string, level: string = 'B1', lang: Language = 'EN'): Promise<WordEntry | null> => {
  if (!process.env.API_KEY) {
    throw new Error("API Key is missing.");
  }

  // Check cache first
  const cacheKey = getCacheKey(word, lang);
  const cache = getDictionaryCache();
  const cachedEntry = cache[cacheKey];

  if (cachedEntry) {
    console.log(`Dictionary cache hit for "${word}" (${lang})`);
    // Return cached data with fresh IDs
    return {
      id: generateId(),
      word: cachedEntry.word,
      phonetic: cachedEntry.phonetic,
      phoneticUS: cachedEntry.phoneticUS,
      phoneticUK: cachedEntry.phoneticUK,
      definitions: cachedEntry.definitions.map(d => ({
        id: generateId(),
        partOfSpeech: d.partOfSpeech,
        definitionVn: d.definitionVn,
        definitionEn: d.definitionEn,
        example: d.example
      })),
      fixedPhrases: cachedEntry.fixedPhrases,
      wordFamily: cachedEntry.wordFamily,
      language: cachedEntry.language
    };
  }

  console.log(`Dictionary cache miss for "${word}" (${lang}), calling Gemini API...`);

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const langName = lang === 'KR' ? 'Korean' : 'English';
  const levelSystem = lang === 'KR' ? 'TOPIK' : 'CEFR';
  const phoneticDesc = lang === 'KR' ? "Standard Romanization (e.g. 'annyeong')" : "IPA phonetic transcription (e.g. /kæt/)";
  const familyDesc = lang === 'KR' ? "Words sharing the same root/Hanja or related compounds." : "List of words sharing the same root.";

  const schemaProperties: any = {
    word: { type: Type.STRING },
    phonetic: { type: Type.STRING, description: phoneticDesc },
  };

  // Add US and UK phonetics for English words only
  if (lang === 'EN') {
    schemaProperties.phoneticUS = { type: Type.STRING, description: "IPA phonetic transcription for US pronunciation (e.g. /ˈwɔtɚ/)" };
    schemaProperties.phoneticUK = { type: Type.STRING, description: "IPA phonetic transcription for UK pronunciation (e.g. /ˈwɔːtə/)" };
  }

  schemaProperties.definitions = {
    type: Type.ARRAY,
    items: {
      type: Type.OBJECT,
      properties: {
        partOfSpeech: { type: Type.STRING },
        definitionVn: { type: Type.STRING, description: "Direct Vietnamese meaning/equivalent. NOT a translated sentence." },
        definitionEn: { type: Type.STRING, description: "Definition in English." },
        example: { type: Type.STRING, description: `Example sentence in ${langName}.` }
      },
      required: ["partOfSpeech", "definitionVn", "definitionEn", "example"]
    }
  };

  schemaProperties.fixedPhrases = {
    type: Type.ARRAY,
    items: { type: Type.STRING },
    description: "Idioms, phrasal verbs, or common collocations involving the word."
  };

  schemaProperties.wordFamily = {
    type: Type.ARRAY,
    items: { type: Type.STRING },
    description: familyDesc
  };

  const requiredFields = lang === 'EN'
    ? ["word", "phonetic", "phoneticUS", "phoneticUK", "definitions", "fixedPhrases", "wordFamily"]
    : ["word", "phonetic", "definitions", "fixedPhrases", "wordFamily"];

  const schema: Schema = {
    type: Type.OBJECT,
    properties: schemaProperties,
    required: requiredFields
  };

  const prompt = `
    You are a professional ${langName}-Vietnamese dictionary.
    Task: Analyze the input word "${word}" which is expected to be a ${langName} word.
    Target Audience: A learner at ${levelSystem} Level ${level}.

    Rules:
    1. If "${word}" is NOT a valid ${langName} word (or is gibberish), return the exact string "NOT_FOUND" in the 'word' field.
    2. If it IS a valid ${langName} word, provide a comprehensive dictionary entry.

    Content Requirements:
    - 'definitionVn': Provide the direct Vietnamese meaning (từ đồng nghĩa/nghĩa tiếng Việt) used in dictionaries.
      ${lang === 'KR' ? '- Example: Input "학교" -> definitionVn: "Trường học".' : '- Example: Input "Apple" -> definitionVn: "Quả táo".'}
    - 'definitionEn': Provide the standard English definition/explanation of this ${langName} word.
    - 'example': Provide real-world examples (in ${langName}) for each definition. The sentence complexity should match ${levelSystem} Level ${level}.
    ${lang === 'EN' ? `- 'phoneticUS': Provide IPA phonetic transcription for US/American pronunciation (e.g., water: /ˈwɔtɚ/ or /ˈwɑtɚ/)
    - 'phoneticUK': Provide IPA phonetic transcription for UK/British pronunciation (e.g., water: /ˈwɔːtə/)
    - 'phonetic': Can be the same as phoneticUS or a general transcription` : ''}
    - List fixed phrases (idioms) if any exist.
    - List related words (Word Family).
  `;

  try {
    const response = await retryWithBackoff(() =>
      ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: schema,
          systemInstruction: `You are a bilingual lexicographer specialized in ${langName} and Vietnamese.`
        }
      })
    );

    const text = response.text;
    if (!text) throw new Error("No response from Gemini");

    const data = JSON.parse(text);

    if (data.word === "NOT_FOUND") {
      return null;
    }

    // Cache the raw data (without IDs) for future lookups
    const cacheEntry: CachedDictionaryEntry = {
      word: data.word,
      phonetic: data.phonetic,
      phoneticUS: data.phoneticUS,
      phoneticUK: data.phoneticUK,
      definitions: data.definitions,
      fixedPhrases: data.fixedPhrases || [],
      wordFamily: data.wordFamily || [],
      language: lang,
      cachedAt: Date.now()
    };
    saveToDictionaryCache(cacheKey, cacheEntry);
    console.log(`Cached dictionary entry for "${word}" (${lang})`);

    // Transform to internal shape with IDs
    return {
      id: generateId(),
      word: data.word,
      phonetic: data.phonetic,
      phoneticUS: data.phoneticUS,
      phoneticUK: data.phoneticUK,
      definitions: data.definitions.map((d: any) => ({
        id: generateId(),
        partOfSpeech: d.partOfSpeech,
        definitionVn: d.definitionVn,
        definitionEn: d.definitionEn,
        example: d.example
      })),
      fixedPhrases: data.fixedPhrases || [],
      wordFamily: data.wordFamily || [],
      language: lang
    };

  } catch (error) {
    console.error("Dictionary Lookup Error:", error);
    throw error;
  }
};

export const buildSentence = async (keywords: string, level: string = 'B1', lang: Language = 'EN'): Promise<string> => {
  if (!process.env.API_KEY) {
    throw new Error("API Key is missing.");
  }

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const langName = lang === 'KR' ? 'Korean' : 'English';
  const levelSystem = lang === 'KR' ? 'TOPIK' : 'CEFR';

  const schema: Schema = {
    type: Type.OBJECT,
    properties: {
      sentence: {
        type: Type.STRING,
        description: `A single, natural ${langName} sentence containing the keywords.`
      }
    },
    required: ["sentence"]
  };

  const prompt = `
    Create exactly one (1) distinct, grammatically correct, and natural ${langName} sentence using the following keywords: "${keywords}".
    The keywords may be separated by commas. Try to use all provided keywords naturally in the sentence.

    Level Requirement: ${levelSystem} Level ${level}.
    The sentence structure, grammar, and surrounding vocabulary must be appropriate for a learner at this level.
  `;

  try {
    const response = await tryWithModelFallback(ai, (model) =>
      ai.models.generateContent({
        model: model,
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: schema
        }
      })
    );

    const text = response.text;
    if (!text) throw new Error("No response from Gemini");
    const data = JSON.parse(text);
    return data.sentence || "";
  } catch (error) {
    console.error("Sentence Builder Error:", error);
    throw error;
  }
};

export interface SentenceStructure {
  pattern: string;
  explanation: string;
  example: string;
}

// Helper to get base form of a word (lemmatization) and check if it's irregular plural
export const getBaseForm = async (word: string, lang: Language = 'EN'): Promise<{ baseForm: string; isIrregularPlural: boolean }> => {
  if (!process.env.API_KEY) {
    return { baseForm: word, isIrregularPlural: false }; // Fallback to original word if no API key
  }

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const langName = lang === 'KR' ? 'Korean' : 'English';

  const schema: Schema = {
    type: Type.OBJECT,
    properties: {
      baseForm: {
        type: Type.STRING,
        description: "The base/dictionary form of the word"
      },
      isIrregularPlural: {
        type: Type.BOOLEAN,
        description: "True if this is an irregular plural noun (not formed by simply adding -s/-es)"
      }
    },
    required: ["baseForm", "isIrregularPlural"]
  };

  const prompt = `
    Analyze the ${langName} word: "${word}"

    Return:
    1. The base form (lemma/dictionary form)
    2. Whether it's an irregular plural noun

    Irregular plural examples (return true):
    - "children" → base: "child", isIrregularPlural: true
    - "mice" → base: "mouse", isIrregularPlural: true
    - "feet" → base: "foot", isIrregularPlural: true
    - "teeth" → base: "tooth", isIrregularPlural: true
    - "geese" → base: "goose", isIrregularPlural: true
    - "analyses" → base: "analysis", isIrregularPlural: true
    - "phenomena" → base: "phenomenon", isIrregularPlural: true

    Regular plural examples (return false):
    - "cats" → base: "cat", isIrregularPlural: false
    - "books" → base: "book", isIrregularPlural: false
    - "responses" → base: "response", isIrregularPlural: false
    - "churches" → base: "church", isIrregularPlural: false

    Verb examples (return false):
    - "worried" → base: "worry", isIrregularPlural: false
    - "running" → base: "run", isIrregularPlural: false
    - "loves" → base: "love", isIrregularPlural: false

    Adjective examples (return false):
    - "happier" → base: "happy", isIrregularPlural: false
  `;

  try {
    const response = await retryWithBackoff(() =>
      ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: schema
        }
      })
    );

    const responseText = response.text;
    if (!responseText) return { baseForm: word, isIrregularPlural: false };
    const data = JSON.parse(responseText);
    return {
      baseForm: data.baseForm || word,
      isIrregularPlural: data.isIrregularPlural || false
    };
  } catch (error) {
    console.error("Base form extraction error:", error);
    return { baseForm: word, isIrregularPlural: false }; // Fallback to original word on error
  }
};

// Select the definition that best matches the word's usage in context
export const selectContextualDefinition = async (
  word: string,
  context: string,
  definitions: Definition[],
  lang: Language = 'EN'
): Promise<string | null> => {
  if (!process.env.API_KEY) {
    return definitions[0]?.id || null; // Default to first definition
  }

  if (definitions.length === 1) {
    return definitions[0].id; // Only one definition, return it
  }

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const langName = lang === 'KR' ? 'Korean' : 'English';

  const schema: Schema = {
    type: Type.OBJECT,
    properties: {
      bestMatchIndex: {
        type: Type.NUMBER,
        description: "The index (0-based) of the definition that best matches the context"
      }
    },
    required: ["bestMatchIndex"]
  };

  // Create a description of all definitions
  const definitionsText = definitions.map((def, idx) =>
    `${idx}. [${def.partOfSpeech}] ${def.definitionEn}`
  ).join('\n');

  const prompt = `
    Given the ${langName} word "${word}" used in the following context:

    "${context}"

    Which definition best matches how the word is used in this context?

    Available definitions:
    ${definitionsText}

    Return the index (0-based) of the best matching definition.
  `;

  try {
    const response = await retryWithBackoff(() =>
      ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: schema
        }
      })
    );

    const responseText = response.text;
    if (!responseText) return definitions[0].id;

    const data = JSON.parse(responseText);
    const index = data.bestMatchIndex;

    if (index >= 0 && index < definitions.length) {
      return definitions[index].id;
    }

    return definitions[0].id;
  } catch (error) {
    console.error("Context-based definition selection error:", error);
    return definitions[0].id; // Fallback to first definition
  }
};

export const extractContentWords = async (text: string, lang: Language = 'EN'): Promise<string[]> => {
  if (!process.env.API_KEY) {
    throw new Error("API Key is missing.");
  }

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const langName = lang === 'KR' ? 'Korean' : 'English';

  const schema: Schema = {
    type: Type.OBJECT,
    properties: {
      words: {
        type: Type.ARRAY,
        items: {
          type: Type.STRING
        },
        description: "List of unique content words extracted from the text"
      }
    },
    required: ["words"]
  };

  const prompt = `
    Extract all unique content words from the following ${langName} text.

    Text: "${text}"

    Content words are words that carry meaning (nouns, verbs, adjectives, adverbs).

    Rules:
    - Extract ONLY content words (nouns, verbs, adjectives, adverbs)
    - Exclude function words (articles, prepositions, pronouns, conjunctions)
    - Exclude proper names (names of people, places, addresses, organizations, brands, etc.)
    - Exclude abbreviations and acronyms (e.g., CEO, USA, NASA, Dr., Mr., etc.)
    - PRESERVE the exact form of each word as it appears in the text (e.g., if the text has "running", return "running" not "run"; if it has "worried", return "worried" not "worry")
    - Remove duplicates
    - Return words in lowercase
    - Order by frequency in the text (most common first)
    - Maximum 50 words

    Examples of content words: computer, beautiful, quickly, running, happiness
    Examples of function words to exclude: the, a, an, in, on, at, is, was, I, you, and, but
    Examples of proper names to exclude: Bob, Alice, Microsoft, Paris, Vietnam, McDonald's, New York
    Examples of abbreviations/acronyms to exclude: CEO, USA, NASA, FBI, UN, Dr., Mr., Mrs., PhD, etc.
  `;

  try {
    const response = await tryWithModelFallback(ai, (model) =>
      ai.models.generateContent({
        model: model,
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: schema
        }
      })
    );

    const responseText = response.text;
    if (!responseText) throw new Error("No response from Gemini");
    const data = JSON.parse(responseText);
    return data.words || [];
  } catch (error) {
    console.error("Content Words Extraction Error:", error);
    throw error;
  }
};

export const analyzeSentenceStructure = async (sentence: string, lang: Language = 'EN'): Promise<SentenceStructure[]> => {
  if (!process.env.API_KEY) {
    throw new Error("API Key is missing.");
  }

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const langName = lang === 'KR' ? 'Korean' : 'English';

  const schema: Schema = {
    type: Type.OBJECT,
    properties: {
      structures: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            pattern: {
              type: Type.STRING,
              description: "SPECIFIC collocation or fixed phrase (e.g., 'make it clear', 'take for granted', 'go to + place'). Be specific, not general!"
            },
            explanation: {
              type: Type.STRING,
              description: "A brief explanation in VIETNAMESE of how this specific phrase/pattern is used in natural speech"
            },
            example: {
              type: Type.STRING,
              description: `Another example sentence in ${langName} demonstrating this same specific phrase/pattern`
            }
          },
          required: ["pattern", "explanation", "example"]
        }
      }
    },
    required: ["structures"]
  };

  const prompt = `
    Analyze the following ${langName} sentence and identify SPECIFIC, AUTHENTIC language patterns used:

    "${sentence}"

    For each structure, provide:
    1. The pattern (focus on SPECIFIC phrases, NOT general grammar rules)
    2. A clear explanation in VIETNAMESE (tiếng Việt) of when and how this structure is used
    3. Another example sentence in ${langName} using the same structure

    IMPORTANT:
    - The explanation MUST be written in Vietnamese language.
    - Focus on SPECIFIC collocations and fixed phrases that make the sentence sound natural and authentic.
    - Prioritize identifying real phrases that native speakers use (e.g., "make it clear", "take it easy", "get the hang of").
    - Avoid general grammatical patterns unless there are no specific phrases to identify.

    PRIORITY ORDER (identify in this order):
    1. Fixed phrases and collocations (e.g., "make it clear", "take for granted", "have a look", "make sense")
    2. Phrasal verbs (e.g., "give up", "look after", "put off")
    3. Verb + preposition combinations that form natural patterns (e.g., "depend on", "consist of")
    4. Idiomatic expressions and common word combinations
    5. Only if none of the above exist, identify broader grammatical patterns

    Examples of GOOD analysis (specific):
    - "make it clear" ✓ (specific collocation)
    - "take it for granted" ✓ (fixed phrase)
    - "get the hang of" ✓ (idiomatic expression)
    - "have a look at" ✓ (common collocation)

    Examples of BAD analysis (too general - avoid these):
    - "make it + adjective + that + clause" ✗ (too abstract)
    - "it is + adjective + for + noun + to + infinitive" ✗ (too grammatical)
    - "verb + object + adjective" ✗ (too general)

    Aim for 2-5 key structures, focusing on the most specific and useful patterns.
  `;

  try {
    const response = await tryWithModelFallback(ai, (model) =>
      ai.models.generateContent({
        model: model,
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: schema
        }
      })
    );

    const text = response.text;
    if (!text) throw new Error("No response from Gemini");
    const data = JSON.parse(text);
    return data.structures || [];
  } catch (error) {
    console.error("Sentence Structure Analysis Error:", error);
    throw error;
  }
};

export const generateTopicVocabulary = async (topic: string, level: string, lang: Language): Promise<WordEntry[]> => {
  if (!process.env.API_KEY) {
    throw new Error("API Key is missing.");
  }

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const langName = lang === 'KR' ? 'Korean' : 'English';
  
  const schema: Schema = {
    type: Type.ARRAY,
    items: {
      type: Type.OBJECT,
      properties: {
        word: { type: Type.STRING },
        phonetic: { type: Type.STRING },
        partOfSpeech: { type: Type.STRING },
        definitionVn: { type: Type.STRING },
        definitionEn: { type: Type.STRING },
        example: { type: Type.STRING },
        fixedPhrases: { type: Type.ARRAY, items: { type: Type.STRING } },
        wordFamily: { type: Type.ARRAY, items: { type: Type.STRING } }
      },
      required: ["word", "phonetic", "partOfSpeech", "definitionVn", "definitionEn", "example"]
    }
  };

  const prompt = `
    Generate a curated list of exactly 20 essential ${langName} vocabulary words related to the topic: "${topic}".
    Target Proficiency: ${level}.
    
    For each word, provide:
    1. The word itself.
    2. Phonetic transcription (IPA for English, Romanization for Korean).
    3. Part of speech.
    4. Main Vietnamese meaning (definitionVn).
    5. English definition (definitionEn).
    6. One example sentence.
    7. Up to 2 fixed phrases (optional).
    8. Up to 2 related words (optional).

    Output must be a valid JSON array.
  `;

  try {
    const response = await retryWithBackoff(() =>
      ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: schema
        }
      })
    );

    const text = response.text;
    if (!text) throw new Error("No response");

    const rawData = JSON.parse(text);
    
    // Hydrate IDs
    return rawData.map((item: any) => ({
      id: generateId(),
      word: item.word,
      phonetic: item.phonetic,
      definitions: [{
        id: generateId(),
        partOfSpeech: item.partOfSpeech,
        definitionVn: item.definitionVn,
        definitionEn: item.definitionEn,
        example: item.example
      }],
      fixedPhrases: item.fixedPhrases || [],
      wordFamily: item.wordFamily || [],
      language: lang,
      addedAt: Date.now()
    }));

  } catch (error) {
    console.error("Generate Topic Error:", error);
    throw error;
  }
};

// Web Speech API pronunciation (Browser-native, free, supports US and UK accents)
export const speakWithWebSpeechAPI = (word: string, accent: 'US' | 'UK' = 'US', lang: Language = 'EN'): Promise<void> => {
  return new Promise((resolve, reject) => {
    console.log(`[Web Speech API] Attempting to speak: "${word}" with ${accent} accent`);

    if (!('speechSynthesis' in window)) {
      const error = 'Web Speech API not supported in this browser';
      console.error('[Web Speech API]', error);
      reject(new Error(error));
      return;
    }

    // CRITICAL: Cancel and wait for clean state (Chrome bug workaround)
    speechSynthesis.cancel();
    console.log('[Web Speech API] Cancelled any pending speech');

    // Map language and accent to voice
    const voiceLang = lang === 'KR' ? 'ko-KR' : (accent === 'US' ? 'en-US' : 'en-GB');
    console.log(`[Web Speech API] Target voice language: ${voiceLang}`);

    // Get available voices
    let voices = speechSynthesis.getVoices();
    console.log(`[Web Speech API] Available voices count: ${voices.length}`);

    // If voices aren't loaded yet, wait for them
    if (voices.length === 0) {
      console.log('[Web Speech API] Voices not loaded yet, waiting...');
      speechSynthesis.onvoiceschanged = () => {
        voices = speechSynthesis.getVoices();
        console.log(`[Web Speech API] Voices loaded: ${voices.length} voices available`);
        setVoiceAndSpeak();
      };
    } else {
      // Small delay to ensure clean state after cancel
      setTimeout(() => setVoiceAndSpeak(), 50);
    }

    function setVoiceAndSpeak() {
      console.log('[Web Speech API] Available voices:', voices.map(v => `${v.name} (${v.lang})`));

      // Create utterance
      const utterance = new SpeechSynthesisUtterance(word);

      // WORKAROUND for macOS Chrome bug: Filter out system voices that don't work
      // Prefer voices with "Google" in the name or specific working voices
      const workingVoices = voices.filter(v =>
        v.name.includes('Google') ||
        v.name.includes('Microsoft') ||
        ['Samantha', 'Alex', 'Victoria', 'Karen', 'Daniel', 'Moira'].includes(v.name)
      );

      console.log('[Web Speech API] Working voices filtered:', workingVoices.length);

      // Find a voice matching the language and accent from working voices first
      let voice = workingVoices.find(v => v.lang === voiceLang) ||
                  workingVoices.find(v => v.lang.startsWith(voiceLang.split('-')[0])) ||
                  voices.find(v => v.lang === voiceLang) ||
                  voices.find(v => v.lang.startsWith(voiceLang.split('-')[0]));

      // macOS Chrome workaround: Try NOT setting voice, just lang (sometimes works better)
      utterance.lang = voiceLang;
      console.log(`[Web Speech API] Using language: ${voiceLang} without explicit voice (macOS Chrome workaround)`);

      if (voice && workingVoices.length > 0) {
        console.log(`[Web Speech API] Available but not used: ${voice.name} (${voice.lang})`);
      }

      utterance.rate = 0.85;
      utterance.pitch = 1.0;
      utterance.volume = 1.0;

      // Track if callbacks fired
      let hasStarted = false;
      let hasEnded = false;
      let timeoutId: number;

      utterance.onstart = () => {
        console.log('[Web Speech API] ✓ Speech started');
        hasStarted = true;
      };

      utterance.onend = () => {
        console.log('[Web Speech API] ✓ Speech ended successfully');
        hasEnded = true;
        clearTimeout(timeoutId);
        resolve();
      };

      utterance.onerror = (event) => {
        console.error('[Web Speech API] ✗ Speech error:', event.error, event);
        clearTimeout(timeoutId);
        reject(new Error(`Speech synthesis error: ${event.error}`));
      };

      console.log('[Web Speech API] Calling speechSynthesis.speak()...');
      console.log('[Web Speech API] Current state - speaking:', speechSynthesis.speaking, 'pending:', speechSynthesis.pending, 'paused:', speechSynthesis.paused);

      // Speak the utterance
      speechSynthesis.speak(utterance);

      console.log('[Web Speech API] After speak() - speaking:', speechSynthesis.speaking, 'pending:', speechSynthesis.pending, 'paused:', speechSynthesis.paused);

      // Chrome bug workaround: Force resume if paused
      setTimeout(() => {
        console.log('[Web Speech API] Timeout check - speaking:', speechSynthesis.speaking, 'pending:', speechSynthesis.pending, 'paused:', speechSynthesis.paused);
        if (speechSynthesis.paused) {
          console.log('[Web Speech API] ⚠️ Was paused, forcing resume...');
          speechSynthesis.resume();
        }
        if (speechSynthesis.pending && !hasStarted) {
          console.log('[Web Speech API] ⚠️ Speech is pending but not started, forcing resume...');
          speechSynthesis.resume();
        }
      }, 100);

      // Safety timeout: If nothing happens after 5 seconds, resolve anyway
      timeoutId = window.setTimeout(() => {
        if (!hasStarted && !hasEnded) {
          console.warn('[Web Speech API] ⚠️ Timeout: Speech never started. This might be a browser bug.');
          console.log('[Web Speech API] Final state - speaking:', speechSynthesis.speaking, 'pending:', speechSynthesis.pending, 'paused:', speechSynthesis.paused);
          resolve(); // Don't block the UI
        }
      }, 5000);
    }
  });
};

// Gemini TTS with US and UK accent support
export const generatePronunciation = async (word: string, lang: Language = 'EN', accent: 'US' | 'UK' = 'US'): Promise<string> => {
  if (!process.env.API_KEY) {
    throw new Error("API Key is missing.");
  }

  console.log(`[Gemini TTS] Generating pronunciation for "${word}" (${lang}) with ${accent} accent`);

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  const langName = lang === 'KR' ? 'Korean' : 'English';

  // Voice selection based on language and accent
  // Supported voices: achernar, achird, algenib, algieba, alnilam, aoede, autonoe, callirrhoe,
  // charon, despina, enceladus, erinome, fenrir, gacrux, iapetus, kore, laomedeia, leda, orus,
  // puck, pulcherrima, rasalgethi, sadachbia, sadaltager, schedar, sulafat, umbriel, vindemiatrix,
  // zephyr, zubenelgenubi
  const voiceName = lang === 'KR' ? 'kore' : (accent === 'UK' ? 'charon' : 'aoede');

  // Accent-specific prompt
  const accentPrompt = lang === 'EN'
    ? (accent === 'UK'
        ? `Pronounce the English word "${word}" with a clear British accent (UK/Received Pronunciation).`
        : `Pronounce the English word "${word}" with a clear American accent (US/General American).`)
    : `Pronounce the ${langName} word: ${word}`;

  console.log(`[Gemini TTS] Using voice: ${voiceName}, prompt: ${accentPrompt}`);

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: {
        parts: [{ text: accentPrompt }],
      },
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: voiceName },
            },
        },
      },
    });

    const audioPart = response.candidates?.[0]?.content?.parts?.find(
      (part) => part.inlineData?.data
    );

    if (!audioPart?.inlineData?.data) {
      console.warn("[Gemini TTS] Full TTS Response:", response);
      throw new Error("No audio generated");
    }

    console.log(`[Gemini TTS] ✓ Audio generated successfully (${audioPart.inlineData.data.length} chars)`);
    return audioPart.inlineData.data;
  } catch (error) {
    console.error("[Gemini TTS] Error:", error);
    throw error;
  }
};

// --- LEARNING MODE SERVICES ---

interface LearningMaterial {
  word: string;
  distractors: string[];
  sentenceEn: string;
  sentenceVn: string;
}

export const generateLearningMaterials = async (word: string, level: string, lang: Language): Promise<LearningMaterial> => {
  if (!process.env.API_KEY) throw new Error("API Key is missing.");
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const langName = lang === 'KR' ? 'Korean' : 'English';
  const levelSystem = lang === 'KR' ? 'TOPIK' : 'CEFR';

  const schema: Schema = {
    type: Type.OBJECT,
    properties: {
      distractors: { type: Type.ARRAY, items: { type: Type.STRING }, description: "3 distinct incorrect words that could be mistaken for the target word." },
      sentenceEn: { type: Type.STRING, description: `A sentence in ${langName} using the word '${word}' appropriate for ${levelSystem} ${level}.` },
      sentenceVn: { type: Type.STRING, description: "The Vietnamese translation of the above sentence." }
    },
    required: ["distractors", "sentenceEn", "sentenceVn"]
  };

  const prompt = `
    Generate learning materials for the ${langName} word: "${word}".
    Target Level: ${levelSystem} ${level}.

    1. DISTRACTORS (3 wrong options - should be CLEARLY DIFFERENT):
       - MUST be the same part of speech as "${word}"
       - MUST be at the same difficulty level (${levelSystem} ${level})
       - Should be CLEARLY DIFFERENT in meaning (NOT synonyms or similar words)
       - Should be words from the same general category but with distinct meanings
       - Avoid words that are too similar or could be confused with "${word}"

       Examples of GOOD distractors (clearly different meanings):
       - For "ambitious": ["curious", "generous", "patient"] ✅ All positive qualities but different
       - For "reliable": ["creative", "friendly", "brave"] ✅ Different personality traits
       - For "anxious": ["tired", "hungry", "cold"] ✅ Different states/feelings
       - For "happy": ["surprised", "confused", "bored"] ✅ Different emotions

       Examples of BAD distractors (too similar/confusing):
       - For "ambitious": ["determined", "motivated", "driven"] ❌ Too similar to ambitious
       - For "reliable": ["trustworthy", "dependable", "responsible"] ❌ Almost synonyms
       - For "anxious": ["nervous", "worried", "stressed"] ❌ Very similar meanings
       - For "happy": ["joyful", "cheerful", "glad"] ❌ Near synonyms

    2. Create a natural sentence using the word "${word}".
       - Use the word in a clear context
       - Keep it at ${levelSystem} ${level} difficulty
       - Do NOT replace the word with a blank yet, return the full correct sentence

    3. Translate that sentence to Vietnamese naturally.
  `;

  const response = await retryWithBackoff(() =>
    ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: { responseMimeType: "application/json", responseSchema: schema }
    })
  );

  const data = JSON.parse(response.text || "{}");
  return {
    word,
    distractors: data.distractors || ["Option A", "Option B", "Option C"],
    sentenceEn: data.sentenceEn || `This is a sentence with ${word}.`,
    sentenceVn: data.sentenceVn || "Đây là câu mẫu."
  };
};

// Hybrid image fetching: Pexels → Pixabay → SVG fallback
export const generateWordImage = async (word: string): Promise<string> => {
  console.log('Fetching image for word:', word);

  // Step 1: Get AI-powered search queries for the word
  const searchQueries = await generateSearchQueries(word);
  console.log('Generated search queries:', searchQueries);

  // Step 2: Try each query on Pexels
  for (const query of searchQueries) {
    try {
      const pexelsUrl = await fetchFromPexels(query);
      if (pexelsUrl) {
        console.log(`Image found on Pexels with query: "${query}"`);
        return pexelsUrl;
      }
    } catch (error) {
      console.warn(`Pexels fetch failed for "${query}":`, error);
    }
  }

  // Step 3: Try each query on Pixabay
  for (const query of searchQueries) {
    try {
      const pixabayUrl = await fetchFromPixabay(query);
      if (pixabayUrl) {
        console.log(`Image found on Pixabay with query: "${query}"`);
        return pixabayUrl;
      }
    } catch (error) {
      console.warn(`Pixabay fetch failed for "${query}":`, error);
    }
  }

  // Last resort: Generate SVG (should be very rare now!)
  console.log('All image searches failed, falling back to SVG illustration');
  const svgBase64 = generateIllustrativeSVG(word);
  return `data:image/svg+xml;base64,${svgBase64}`;
};

// Use Gemini AI to generate smart search queries for image APIs
async function generateSearchQueries(word: string): Promise<string[]> {
  if (!process.env.API_KEY) {
    console.warn('Gemini API key not available, using word directly');
    return [word];
  }

  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

    const schema: Schema = {
      type: Type.OBJECT,
      properties: {
        queries: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: "2-3 concrete, visual search terms that would help find photos representing this word"
        }
      },
      required: ["queries"]
    };

    const response = await retryWithBackoff(() =>
      ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: `Generate 2-3 concrete, photographic search queries to find images that visually represent the word "${word}".

IMPORTANT RULES:
- For CONCRETE nouns (cat, house, car): Return the word itself
- For ABSTRACT words (emotions, qualities, actions): ALWAYS prioritize human expressions, faces, and interactions
- Focus on clear human emotions and body language that can be photographed
- Avoid objects, symbols, or abstract metaphors unless absolutely necessary
- Keep queries short and specific (2-4 words max)
- FIRST priority: Human faces showing the emotion/quality
- SECOND priority: Human interactions demonstrating the concept
- THIRD priority: Clear physical actions or scenes

Examples:
- "ambitious" → ["person climbing mountain", "determined face expression", "focused worker goal"]
- "anxious" → ["worried face expression", "nervous person closeup", "stressed facial expression"]
- "reliable" → ["firm handshake trust", "confident person portrait", "dependable face expression"]
- "happy" → ["genuine smile closeup", "laughing person joy", "cheerful face expression"]
- "confused" → ["puzzled face expression", "confused person thinking", "uncertain facial expression"]
- "cat" → ["cat", "domestic cat portrait"]
- "house" → ["house exterior", "residential home"]

Now generate queries for: "${word}"`,
        config: {
          responseMimeType: "application/json",
          responseSchema: schema
        }
      })
    );

    const data = JSON.parse(response.text || "{}");
    const queries = data.queries || [word];

    // Always include the original word as fallback
    if (!queries.includes(word)) {
      queries.push(word);
    }

    return queries.slice(0, 3); // Max 3 queries to avoid excessive API calls
  } catch (error) {
    console.error('Failed to generate search queries:', error);
    return [word]; // Fallback to original word
  }
}

// Fetch image from Pexels
async function fetchFromPexels(query: string): Promise<string | null> {
  const apiKey = process.env.PEXELS_API_KEY;

  if (!apiKey) {
    console.error('❌ Pexels API key not configured!');
    console.log('Expected: process.env.PEXELS_API_KEY');
    console.log('Got:', apiKey);
    return null;
  }

  console.log(`🔍 Pexels API: Searching for "${query}"`);
  console.log(`📝 API Key present:`, apiKey ? `Yes (${apiKey.substring(0, 10)}...)` : 'No');

  try {
    const url = `https://api.pexels.com/v1/search?query=${encodeURIComponent(query)}&per_page=3&orientation=square`;
    console.log(`📡 Pexels URL:`, url);

    const response = await fetch(url, {
      headers: {
        'Authorization': apiKey
      }
    });

    console.log(`📊 Pexels Response Status:`, response.status, response.statusText);

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`❌ Pexels API Error (${response.status}):`, errorText);
      return null;
    }

    const data = await response.json();
    console.log(`📦 Pexels Response:`, {
      total_results: data.total_results,
      photos_count: data.photos?.length || 0,
      page: data.page
    });

    if (data.photos && data.photos.length > 0) {
      const imageUrl = data.photos[0].src.medium || data.photos[0].src.original;
      console.log(`✅ Pexels Image Found:`, imageUrl.substring(0, 80) + '...');
      return imageUrl;
    }

    console.log(`⚠️ No photos found on Pexels for "${query}"`);
    return null;
  } catch (error) {
    console.error('❌ Pexels fetch exception:', error);
    return null;
  }
}

// Fetch image from Pixabay
async function fetchFromPixabay(query: string): Promise<string | null> {
  const apiKey = process.env.PIXABAY_API_KEY;

  if (!apiKey) {
    console.error('❌ Pixabay API key not configured!');
    console.log('Expected: process.env.PIXABAY_API_KEY');
    console.log('Got:', apiKey);
    return null;
  }

  console.log(`🔍 Pixabay API: Searching for "${query}"`);
  console.log(`📝 API Key present:`, apiKey ? `Yes (${apiKey.substring(0, 10)}...)` : 'No');

  try {
    const url = `https://pixabay.com/api/?key=${apiKey}&q=${encodeURIComponent(query)}&image_type=photo&per_page=5&safesearch=true`;
    console.log(`📡 Pixabay URL:`, url.replace(apiKey, 'API_KEY_HIDDEN'));

    const response = await fetch(url);

    console.log(`📊 Pixabay Response Status:`, response.status, response.statusText);

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`❌ Pixabay API Error (${response.status}):`, errorText);
      return null;
    }

    const data = await response.json();
    console.log(`📦 Pixabay Response:`, {
      total: data.total,
      totalHits: data.totalHits,
      hits_count: data.hits?.length || 0
    });

    if (data.hits && data.hits.length > 0) {
      const imageUrl = data.hits[0].webformatURL || data.hits[0].largeImageURL;
      console.log(`✅ Pixabay Image Found:`, imageUrl.substring(0, 80) + '...');
      return imageUrl;
    }

    console.log(`⚠️ No photos found on Pixabay for "${query}"`);
    return null;
  } catch (error) {
    console.error('❌ Pixabay fetch exception:', error);
    return null;
  }
}

// Generate SVG illustration as fallback (base64 encoded)
function generateIllustrativeSVG(word: string): string {
  const hash = word.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  const shapeType = hash % 4;
  const colorIndex = hash % 6;

  const colors = [
    { bg: '#dbeafe', accent: '#3b82f6' },
    { bg: '#d1fae5', accent: '#10b981' },
    { bg: '#fce7f3', accent: '#ec4899' },
    { bg: '#fef3c7', accent: '#f59e0b' },
    { bg: '#e0e7ff', accent: '#6366f1' },
    { bg: '#fee2e2', accent: '#ef4444' }
  ];

  const { bg, accent } = colors[colorIndex];

  let shape = '';
  if (shapeType === 0) {
    shape = `<circle cx="100" cy="100" r="40" fill="${accent}" opacity="0.8"/>`;
  } else if (shapeType === 1) {
    shape = `<rect x="60" y="60" width="80" height="80" rx="10" fill="${accent}" opacity="0.8"/>`;
  } else if (shapeType === 2) {
    shape = `<polygon points="100,60 140,140 60,140" fill="${accent}" opacity="0.8"/>`;
  } else {
    shape = `<ellipse cx="100" cy="100" rx="50" ry="35" fill="${accent}" opacity="0.8"/>`;
  }

  const svg = `
    <svg width="200" height="200" xmlns="http://www.w3.org/2000/svg">
      <rect width="200" height="200" fill="${bg}"/>
      ${shape}
    </svg>
  `;

  // Convert to base64 using modern approach
  return btoa(String.fromCharCode(...new TextEncoder().encode(svg)));
}

export const evaluateSpeaking = async (audioBlob: Blob, targetWord: string, lang: Language, mimeType: string = "audio/webm"): Promise<{ transcription: string, feedback: string, improved: string, isCorrect: boolean }> => {
  if (!process.env.API_KEY) throw new Error("API Key is missing.");
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const langName = lang === 'KR' ? 'Korean' : 'English';

  console.log('evaluateSpeaking - blob size:', audioBlob.size, 'mime:', mimeType);

  // Convert Blob to Base64
  const reader = new FileReader();
  const base64Audio = await new Promise<string>((resolve, reject) => {
    reader.onloadend = () => {
      const result = reader.result as string;
      if (!result) {
        reject(new Error('Failed to read audio blob'));
        return;
      }
      const base64 = result.split(',')[1];
      if (!base64) {
        reject(new Error('Failed to extract base64 from audio'));
        return;
      }
      console.log('Base64 audio length:', base64.length);
      resolve(base64);
    };
    reader.onerror = () => reject(new Error('FileReader error'));
    reader.readAsDataURL(audioBlob);
  });

  const schema: Schema = {
    type: Type.OBJECT,
    properties: {
      transcription: { type: Type.STRING },
      isCorrect: { type: Type.BOOLEAN, description: `True if the sentence is grammatically correct AND correctly uses the word '${targetWord}'.` },
      feedback: { type: Type.STRING, description: "Specific feedback on grammar and pronunciation." },
      improved: { type: Type.STRING, description: "A better, more natural version of the sentence." }
    },
    required: ["transcription", "isCorrect", "feedback", "improved"]
  };

  try {
    console.log('Sending request to Gemini with audio data...');
    const response = await retryWithBackoff(() =>
      ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: {
          parts: [
            { inlineData: { mimeType: mimeType, data: base64Audio } },
            { text: `The user is trying to say a sentence in ${langName} using the word "${targetWord}".

            IMPORTANT: If you cannot detect any speech or the audio is silent/corrupted, set transcription to "[No speech detected]" and provide helpful feedback.

            Otherwise: Transcribe the audio accurately, check if the grammar is correct and if the target word is used correctly. Provide constructive feedback and an improved version.` }
          ]
        },
        config: { responseMimeType: "application/json", responseSchema: schema }
      })
    );

    console.log('Gemini response received');

    if (!response.text) {
      throw new Error('No response text from Gemini');
    }

    const result = JSON.parse(response.text);
    console.log('Parsed result:', result);
    return result;
  } catch (error) {
    console.error('Gemini API error:', error);
    throw new Error(`Speech evaluation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
};

// Audio Utils for PCM decoding
function decodeBase64(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  let buffer = data.buffer;
  if (buffer.byteLength % 2 !== 0) {
    const newBuffer = new ArrayBuffer(buffer.byteLength + 1);
    new Uint8Array(newBuffer).set(data);
    buffer = newBuffer;
  }

  const dataInt16 = new Int16Array(buffer);
  const frameCount = dataInt16.length / numChannels;
  const audioBuffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = audioBuffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return audioBuffer;
}

export const playAudio = async (base64Audio: string, existingContext?: AudioContext): Promise<void> => {
  const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
  const context = existingContext || new AudioContextClass(); 

  try {
    const bytes = decodeBase64(base64Audio);
    const audioBuffer = await decodeAudioData(bytes, context, 24000, 1);
    
    const source = context.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(context.destination);
    
    return new Promise((resolve, reject) => {
      source.onended = () => {
        if (!existingContext) context.close();
        resolve();
      };
      
      if (context.state === 'suspended') {
        context.resume().then(() => source.start(0)).catch(reject);
      } else {
        source.start(0);
      }
    });
  } catch (e) {
    if (!existingContext) context.close();
    console.error("Audio playback failed", e);
    throw e;
  }
};
