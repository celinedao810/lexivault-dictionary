
export interface Definition {
  id: string;
  partOfSpeech: string;
  definitionVn: string;
  definitionEn: string;
  example: string;
}

export interface WordSet {
  id: string;
  name: string;
  createdAt: number;
  sourceCollectionId?: string; // ID of the Featured Collection if imported
}

export type EntryType = 'word' | 'sentence' | 'structure';
export type Language = 'EN' | 'KR';

export interface WordEntry {
  id: string;
  word: string;
  phonetic: string;
  phoneticUS?: string; // US pronunciation (IPA)
  phoneticUK?: string; // UK pronunciation (IPA)
  definitions: Definition[];
  fixedPhrases: string[];
  wordFamily: string[];
  audioBase64?: string; // Raw PCM base64 data
  addedAt?: number;
  setId?: string; // ID of the WordSet, undefined means "Uncategorized"
  type?: EntryType; // default 'word'
  language?: Language; // default 'EN'
  learningProgress?: number; // 0 to 100
  lastLearnedAt?: number;
}
