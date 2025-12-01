
import React, { useState, useEffect } from 'react';
import { WordEntry, WordSet } from '../types';
import { Volume2, BookmarkPlus, Check, Trash2, BookOpen, FolderInput, ArrowRightLeft } from 'lucide-react';
import { playAudio, generatePronunciation } from '../services/geminiService';

interface WordDisplayProps {
  data: WordEntry;
  isSavedMode?: boolean;
  showBilingual?: boolean;
  availableSets?: WordSet[];
  onSave?: (entry: WordEntry, targetSetId?: string) => void;
  onDelete?: (id: string) => void;
  onMove?: (wordId: string, targetSetId?: string) => void;
}

export const WordDisplay: React.FC<WordDisplayProps> = ({ 
  data, 
  isSavedMode = false, 
  showBilingual = false,
  availableSets = [],
  onSave, 
  onDelete,
  onMove
}) => {
  const [selectedDefIds, setSelectedDefIds] = useState<Set<string>>(
    new Set(data.definitions.map(d => d.id))
  );
  const [isPlaying, setIsPlaying] = useState(false);
  const [loadingAudio, setLoadingAudio] = useState(false);
  const [audioCache, setAudioCache] = useState<string | undefined>(data.audioBase64);
  
  // Selection state for saving
  const [targetSetId, setTargetSetId] = useState<string>(""); 
  
  // State for moving existing word
  const [isMoving, setIsMoving] = useState(false);

  const isSentence = data.type === 'sentence';
  const language = data.language || 'EN'; // Default to EN if undefined (legacy)

  // Initialize AudioContext helper
  const playAudioFile = async () => {
    if (isPlaying) return;
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    const context = new AudioContextClass();
    setIsPlaying(true);
    setLoadingAudio(true);
    try {
      let audioData = audioCache;
      if (!audioData) {
        // Pass language to ensure correct pronunciation model/accent
        audioData = await generatePronunciation(data.word, language);
        setAudioCache(audioData);
      }
      setLoadingAudio(false);
      if (audioData) await playAudio(audioData, context);
    } catch (err) {
      console.error("Playback failed:", err);
    } finally {
      setIsPlaying(false);
      setLoadingAudio(false);
      context.close();
    }
  };

  const toggleDef = (id: string) => {
    if (isSavedMode) return;
    const next = new Set(selectedDefIds);
    if (next.has(id)) {
      if (next.size > 1) next.delete(id);
    } else {
      next.add(id);
    }
    setSelectedDefIds(next);
  };

  const handleSave = () => {
    if (!onSave) return;
    const filteredEntry: WordEntry = {
      ...data,
      definitions: data.definitions.filter(d => selectedDefIds.has(d.id)),
      audioBase64: audioCache
    };
    onSave(filteredEntry, targetSetId || undefined);
  };

  const currentSetName = availableSets.find(s => s.id === data.setId)?.name || "Uncategorized";

  return (
    <div className={`w-full max-w-4xl mx-auto ${isSavedMode ? '' : 'bg-slate-800 rounded-2xl shadow-xl border border-slate-700 overflow-hidden'}`}>
      
      {/* Header */}
      <div className={`p-8 border-b ${isSavedMode ? 'border-slate-800/50' : 'border-slate-700 bg-slate-900/50'}`}>
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-3">
              <h1 className={`${isSentence ? 'text-2xl md:text-3xl leading-relaxed italic' : 'text-4xl md:text-5xl font-bold'} font-serif text-white`}>
                {data.word}
              </h1>
              
              <div className="flex gap-2 self-start mt-1 shrink-0">
                 {/* Language Badge */}
                 <span className={`px-2 py-0.5 rounded text-[10px] uppercase tracking-wider font-bold border ${language === 'KR' ? 'bg-red-900/40 text-red-200 border-red-800' : 'bg-blue-900/40 text-blue-200 border-blue-800'}`}>
                    {language}
                 </span>

                {isSavedMode && (
                  <span className="px-2 py-0.5 rounded text-[10px] uppercase tracking-wider font-bold bg-slate-700 text-slate-300 border border-slate-600">
                    {currentSetName}
                  </span>
                )}
              </div>
            </div>
            
            <div className="flex items-center gap-4 text-slate-400">
              {/* Only show phonetic for words, not sentences */}
              {!isSentence && data.phonetic && (
                <span className="font-mono text-lg text-indigo-400">/{data.phonetic.replace(/\//g, '')}/</span>
              )}
              
              <button 
                onClick={playAudioFile}
                disabled={isPlaying || loadingAudio}
                className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-700/50 hover:bg-slate-700 text-sm font-medium transition-colors hover:text-white disabled:opacity-50"
              >
                <Volume2 className={`w-4 h-4 ${isPlaying ? 'text-indigo-400 animate-pulse' : ''}`} />
                {loadingAudio ? 'Loading...' : isPlaying ? 'Playing...' : (isSentence ? 'Read Aloud' : 'Pronounce')}
              </button>
            </div>
          </div>
          
          <div className="flex flex-col gap-2 items-end shrink-0">
            {/* Save Mode Actions */}
            {!isSavedMode && onSave && (
              <div className="flex items-center bg-indigo-600 rounded-lg shadow-lg hover:shadow-indigo-500/25 transition-all p-0.5">
                {availableSets.length > 0 && (
                  <div className="relative border-r border-indigo-500/50">
                    <select
                      value={targetSetId}
                      onChange={(e) => setTargetSetId(e.target.value)}
                      className="appearance-none bg-transparent text-white text-sm font-medium py-2.5 pl-3 pr-8 outline-none cursor-pointer hover:bg-indigo-500 rounded-l-md"
                    >
                      <option value="" className="bg-slate-800 text-slate-300">General</option>
                      {availableSets.map(set => (
                        <option key={set.id} value={set.id} className="bg-slate-800 text-white">{set.name}</option>
                      ))}
                    </select>
                    <FolderInput className="w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none text-indigo-200" />
                  </div>
                )}
                <button 
                  onClick={handleSave}
                  className={`flex items-center gap-2 px-4 py-2.5 font-semibold text-white hover:bg-indigo-500 ${availableSets.length > 0 ? 'rounded-r-md' : 'rounded-lg'}`}
                >
                  <BookmarkPlus className="w-5 h-5" />
                  Save
                </button>
              </div>
            )}

            {/* Saved Mode Actions */}
            {isSavedMode && (
              <div className="flex items-center gap-2">
                 {/* Move Action */}
                 {onMove && availableSets.length > 0 && (
                  <div className="relative">
                    {isMoving ? (
                      <div className="flex items-center bg-slate-800 border border-slate-600 rounded-lg overflow-hidden animate-in fade-in zoom-in duration-200">
                        <select
                          className="bg-transparent text-xs text-white p-2 pr-8 outline-none appearance-none cursor-pointer w-32"
                          value={data.setId || ""}
                          onChange={(e) => {
                            onMove(data.id, e.target.value || undefined);
                            setIsMoving(false);
                          }}
                          autoFocus
                          onBlur={() => setIsMoving(false)}
                        >
                          <option value="" className="bg-slate-800">Uncategorized</option>
                          {availableSets.map(s => (
                            <option key={s.id} value={s.id} className="bg-slate-800">{s.name}</option>
                          ))}
                        </select>
                        <FolderInput className="w-3 h-3 absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                      </div>
                    ) : (
                      <button 
                        onClick={() => setIsMoving(true)}
                        className="p-2 text-slate-400 hover:text-indigo-400 hover:bg-slate-800 rounded-lg transition-colors"
                        title="Move to Set"
                      >
                        <ArrowRightLeft className="w-5 h-5" />
                      </button>
                    )}
                  </div>
                )}

                {/* Delete Action */}
                {onDelete && (
                  <button 
                    onClick={() => onDelete(data.id)}
                    className="p-2 text-slate-400 hover:text-red-400 hover:bg-red-950/30 rounded-lg transition-colors"
                    title="Remove from notebook"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Content */}
      {(data.definitions.length > 0 || data.fixedPhrases.length > 0 || data.wordFamily.length > 0) && (
        <div className="p-8 space-y-8">
          {/* Definitions */}
          {data.definitions.length > 0 && (
            <div className="space-y-6">
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500 flex items-center gap-2">
                <BookOpen className="w-4 h-4" /> Definitions
              </h3>
              <div className="grid gap-4">
                {data.definitions.map((def, idx) => {
                  const isSelected = selectedDefIds.has(def.id);
                  return (
                    <div 
                      key={def.id}
                      onClick={() => !isSavedMode && toggleDef(def.id)}
                      className={`
                        relative group p-6 rounded-xl border transition-all duration-200 cursor-pointer
                        ${isSelected || isSavedMode
                          ? 'bg-slate-800/50 border-slate-600 ring-1 ring-slate-600' 
                          : 'bg-transparent border-slate-800 opacity-60 hover:opacity-100 hover:border-slate-700'}
                      `}
                    >
                      {!isSavedMode && (
                        <div className={`absolute top-4 right-4 w-6 h-6 rounded-full border-2 flex items-center justify-center transition-colors ${isSelected ? 'bg-indigo-500 border-indigo-500' : 'border-slate-600'}`}>
                          {isSelected && <Check className="w-3.5 h-3.5 text-white" />}
                        </div>
                      )}
                      
                      <div className="flex items-baseline gap-3 mb-2">
                        <span className="text-slate-500 font-mono text-sm font-bold opacity-50">0{idx + 1}</span>
                        <span className="px-2 py-0.5 rounded text-xs font-bold uppercase tracking-wide bg-slate-700 text-slate-300">
                          {def.partOfSpeech}
                        </span>
                      </div>
                      
                      <p className="text-lg text-slate-200 mb-2 leading-relaxed font-medium">
                        {def.definitionVn}
                      </p>

                      {showBilingual && (
                        <p className="text-sm text-indigo-300/80 mb-3 italic">
                          {def.definitionEn}
                        </p>
                      )}
                      
                      <p className="text-slate-400 italic pl-4 border-l-2 border-slate-700 text-sm mt-3">
                        "{def.example}"
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className={`grid md:grid-cols-2 gap-8 ${data.definitions.length > 0 ? 'pt-8 border-t border-slate-800' : ''}`}>
            {data.fixedPhrases.length > 0 && (
              <div>
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500 mb-4">Fixed Phrases</h3>
                <ul className="space-y-2">
                  {data.fixedPhrases.map((phrase, i) => (
                    <li key={i} className="flex items-start gap-2 text-slate-300">
                      <span className="block mt-2 w-1.5 h-1.5 rounded-full bg-indigo-500 shrink-0" />
                      <span>{phrase}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {data.wordFamily.length > 0 && (
              <div>
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500 mb-4">
                    {language === 'KR' ? 'Related Words / Roots' : 'Word Family'}
                </h3>
                <div className="flex flex-wrap gap-2">
                  {data.wordFamily.map((word, i) => (
                    <span key={i} className="px-3 py-1 rounded-full bg-slate-900 border border-slate-700 text-slate-300 text-sm">
                      {word}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
