
import { GoogleGenAI, Type, Schema, Modality } from "@google/genai";
import { WordEntry, Definition, Language } from "../types";

// Helper to generate IDs
const generateId = () => Math.random().toString(36).substring(2, 9);

export const lookupWord = async (word: string, level: string = 'B1', lang: Language = 'EN'): Promise<WordEntry | null> => {
  if (!process.env.API_KEY) {
    throw new Error("API Key is missing.");
  }

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const langName = lang === 'KR' ? 'Korean' : 'English';
  const levelSystem = lang === 'KR' ? 'TOPIK' : 'CEFR';
  const phoneticDesc = lang === 'KR' ? "Standard Romanization (e.g. 'annyeong')" : "IPA phonetic transcription (e.g. /kæt/)";
  const familyDesc = lang === 'KR' ? "Words sharing the same root/Hanja or related compounds." : "List of words sharing the same root.";

  const schema: Schema = {
    type: Type.OBJECT,
    properties: {
      word: { type: Type.STRING },
      phonetic: { type: Type.STRING, description: phoneticDesc },
      definitions: {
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
      },
      fixedPhrases: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
        description: "Idioms, phrasal verbs, or common collocations involving the word."
      },
      wordFamily: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
        description: familyDesc
      }
    },
    required: ["word", "phonetic", "definitions", "fixedPhrases", "wordFamily"]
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
    - List fixed phrases (idioms) if any exist.
    - List related words (Word Family).
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: schema,
        systemInstruction: `You are a bilingual lexicographer specialized in ${langName} and Vietnamese.`
      }
    });

    const text = response.text;
    if (!text) throw new Error("No response from Gemini");

    const data = JSON.parse(text);
    
    if (data.word === "NOT_FOUND") {
      return null;
    }
    
    // Transform to internal shape with IDs
    return {
      id: generateId(),
      word: data.word,
      phonetic: data.phonetic,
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
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: schema
      }
    });

    const text = response.text;
    if (!text) throw new Error("No response from Gemini");
    const data = JSON.parse(text);
    return data.sentence || "";
  } catch (error) {
    console.error("Sentence Builder Error:", error);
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
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: schema
      }
    });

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

export const generatePronunciation = async (word: string, lang: Language = 'EN'): Promise<string> => {
  if (!process.env.API_KEY) {
    throw new Error("API Key is missing.");
  }
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const langName = lang === 'KR' ? 'Korean' : 'English';
  // Use a voice that is generally good, or let the model decide based on text context provided in prompt
  const voiceName = lang === 'KR' ? 'Kore' : 'Kore'; 

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: {
        parts: [{ text: `Pronounce the ${langName} word: ${word}` }],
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
      console.warn("Full TTS Response:", response);
      throw new Error("No audio generated");
    }
    
    return audioPart.inlineData.data;
  } catch (error) {
    console.error("TTS Error:", error);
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
    Target Level: ${level}.
    
    1. Create 3 distractor words (same language, same part of speech) that are NOT the target word.
    2. Create a fill-in-the-gap style sentence using the word "${word}". Do NOT replace the word with a blank yet, return the full correct sentence.
       Ensure no vocabulary in the sentence exceeds the target level.
    3. Translate that sentence to Vietnamese.
  `;

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: prompt,
    config: { responseMimeType: "application/json", responseSchema: schema }
  });

  const data = JSON.parse(response.text || "{}");
  return {
    word,
    distractors: data.distractors || ["Option A", "Option B", "Option C"],
    sentenceEn: data.sentenceEn || `This is a sentence with ${word}.`,
    sentenceVn: data.sentenceVn || "Đây là câu mẫu."
  };
};

export const generateWordImage = async (word: string): Promise<string> => {
  if (!process.env.API_KEY) throw new Error("API Key is missing.");
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  // Prompt for image generation
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash-image',
    contents: {
      parts: [{ text: `A simple, clear, iconic vector-style illustration representing the concept of: "${word}". White background, minimal detail. Visual representation only. STRICTLY DO NOT INCLUDE ANY TEXT, LABELS, LETTERS, OR WORDS IN THE IMAGE.` }],
    },
    config: {
      imageConfig: { aspectRatio: "1:1" }
    },
  });

  for (const part of response.candidates?.[0]?.content?.parts || []) {
    if (part.inlineData) {
      return part.inlineData.data;
    }
  }
  throw new Error("No image generated");
};

export const evaluateSpeaking = async (audioBlob: Blob, targetWord: string, lang: Language, mimeType: string = "audio/webm"): Promise<{ transcription: string, feedback: string, improved: string, isCorrect: boolean }> => {
  if (!process.env.API_KEY) throw new Error("API Key is missing.");
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const langName = lang === 'KR' ? 'Korean' : 'English';

  // Convert Blob to Base64
  const reader = new FileReader();
  const base64Audio = await new Promise<string>((resolve) => {
    reader.onloadend = () => {
      const base64 = (reader.result as string).split(',')[1];
      resolve(base64);
    };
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

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: {
      parts: [
        { inlineData: { mimeType: mimeType, data: base64Audio } }, 
        { text: `The user is trying to say a sentence in ${langName} using the word "${targetWord}". Transcribe the audio, check if the grammar is correct and if the target word is used correctly. Provide constructive feedback and an improved version.` }
      ]
    },
    config: { responseMimeType: "application/json", responseSchema: schema }
  });

  return JSON.parse(response.text || "{}");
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
