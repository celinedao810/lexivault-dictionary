
import React, { useState, useEffect } from 'react';
import { WordEntry, WordSet } from '../types';
import { Volume2, BookmarkPlus, Check, Trash2, BookOpen, FolderInput, ArrowRightLeft, Lightbulb, Loader2, AlertCircle, X, Plus } from 'lucide-react';
import { generatePronunciation, playAudio, analyzeSentenceStructure, SentenceStructure } from '../services/geminiService';

interface WordDisplayProps {
  data: WordEntry;
  isSavedMode?: boolean;
  showBilingual?: boolean;
  availableSets?: WordSet[];
  onSave?: (entry: WordEntry, targetSetId?: string) => void;
  onCreateSet?: (name: string) => string; // Returns the new set ID
  onDelete?: (id: string) => void;
  onMove?: (wordId: string, targetSetId?: string) => void;
}

export const WordDisplay: React.FC<WordDisplayProps> = ({
  data,
  isSavedMode = false,
  showBilingual = false,
  availableSets = [],
  onSave,
  onCreateSet,
  onDelete,
  onMove
}) => {
  // Only allow selecting one definition at a time
  const [selectedDefId, setSelectedDefId] = useState<string>(
    data.definitions[0]?.id || ''
  );
  const [playingAccent, setPlayingAccent] = useState<'US' | 'UK' | null>(null);

  // Audio cache for both accents
  const [audioCacheUS, setAudioCacheUS] = useState<string | undefined>(undefined);
  const [audioCacheUK, setAudioCacheUK] = useState<string | undefined>(undefined);

  // Selection state for saving
  const [showSaveDropdown, setShowSaveDropdown] = useState(false);
  const [isCreatingNewSet, setIsCreatingNewSet] = useState(false);
  const [newSetName, setNewSetName] = useState("");

  // State for moving existing word
  const [isMoving, setIsMoving] = useState(false);

  // Sentence analysis state
  const [structures, setStructures] = useState<SentenceStructure[] | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [structureSetId, setStructureSetId] = useState<string>("");
  const [savedStructures, setSavedStructures] = useState<Set<string>>(new Set());

  const isSentence = data.type === 'sentence';
  const isStructure = data.type === 'structure';

  // Close dropdown when clicking outside
  useEffect(() => {
    if (!showSaveDropdown) return;

    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      // Check if click is outside the dropdown and save button
      if (!target.closest('.save-dropdown-container')) {
        setShowSaveDropdown(false);
        setIsCreatingNewSet(false);
        setNewSetName('');
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showSaveDropdown]);
  const language = data.language || 'EN'; // Default to EN if undefined (legacy)

  // Reset analysis when sentence changes
  useEffect(() => {
    if (isSentence) {
      setStructures(null);
      setAnalysisError(null);
      setSavedStructures(new Set());
    }
  }, [data.word, isSentence]);

  // Play pronunciation using Gemini TTS
  const playPronunciation = async (accent: 'US' | 'UK') => {
    if (playingAccent) return; // Prevent playing multiple at once

    console.log(`[WordDisplay] Starting pronunciation for "${data.word}" with ${accent} accent`);
    setPlayingAccent(accent);

    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      const context = new AudioContextClass();

      // Check if we have cached audio for this accent
      const cachedAudio = accent === 'US' ? audioCacheUS : audioCacheUK;

      let audioData = cachedAudio;
      if (!audioData) {
        console.log(`[WordDisplay] Generating ${accent} audio via Gemini TTS...`);
        audioData = await generatePronunciation(data.word, language, accent);

        // Cache the audio
        if (accent === 'US') {
          setAudioCacheUS(audioData);
        } else {
          setAudioCacheUK(audioData);
        }
        console.log(`[WordDisplay] Audio cached for ${accent}`);
      } else {
        console.log(`[WordDisplay] Using cached ${accent} audio`);
      }

      // Play the audio
      await playAudio(audioData, context);
      console.log(`[WordDisplay] Pronunciation completed successfully`);
      context.close();
    } catch (err) {
      console.error(`[WordDisplay] Pronunciation failed (${accent}):`, err);
      alert(`Failed to play pronunciation: ${err instanceof Error ? err.message : 'Unknown error'}\n\nPlease check your audio settings.`);
    } finally {
      setPlayingAccent(null);
    }
  };

  const selectDef = (id: string) => {
    if (isSavedMode) return;
    // Only one definition can be selected at a time (radio button behavior)
    setSelectedDefId(id);
  };

  const handleSaveToSet = (setId: string) => {
    if (!onSave) return;

    // Only save the single selected definition
    const filteredEntry: WordEntry = {
      ...data,
      definitions: data.definitions.filter(d => d.id === selectedDefId)
    };

    onSave(filteredEntry, setId);

    // Close dropdown
    setShowSaveDropdown(false);
  };

  const handleCreateAndSave = () => {
    if (!onSave || !onCreateSet || !newSetName.trim()) return;

    // Create the new set
    const newSetId = onCreateSet(newSetName.trim());

    // Only save the single selected definition
    const filteredEntry: WordEntry = {
      ...data,
      definitions: data.definitions.filter(d => d.id === selectedDefId)
    };

    onSave(filteredEntry, newSetId);

    // Close dropdown and reset
    setShowSaveDropdown(false);
    setIsCreatingNewSet(false);
    setNewSetName('');
  };

  const handleAnalyze = async () => {
    if (!isSentence || isAnalyzing) return;

    setIsAnalyzing(true);
    setAnalysisError(null);

    try {
      const result = await analyzeSentenceStructure(data.word, language);
      setStructures(result);
    } catch (err: any) {
      console.error('Analysis error:', err);

      // Provide more specific error messages
      let errorMessage = 'Failed to analyze sentence. Please try again.';

      if (err?.error?.code === 503 || err?.error?.status === 'UNAVAILABLE') {
        errorMessage = 'The AI service is experiencing high demand. All models were tried with retries. Please wait 1-2 minutes and try again.';
      } else if (err?.error?.code === 429 || err?.error?.status === 'RESOURCE_EXHAUSTED') {
        errorMessage = 'Rate limit reached. Please wait 1-2 minutes before trying again.';
      }

      setAnalysisError(errorMessage);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSaveStructure = (structure: SentenceStructure) => {
    if (!onSave) return;

    // Convert structure to WordEntry format
    const structureEntry: WordEntry = {
      id: Math.random().toString(36).substring(2, 9),
      word: structure.pattern,
      phonetic: '',
      definitions: [{
        id: Math.random().toString(36).substring(2, 9),
        partOfSpeech: 'Structure',
        definitionVn: structure.explanation,
        definitionEn: structure.explanation,
        example: structure.example
      }],
      fixedPhrases: [],
      wordFamily: [],
      type: 'structure',
      language: language,
      addedAt: Date.now()
    };

    onSave(structureEntry, structureSetId || undefined);

    // Mark this structure as saved
    setSavedStructures(prev => new Set(prev).add(structure.pattern));
  };

  const currentSetName = availableSets.find(s => s.id === data.setId)?.name || "No Set";

  return (
    <div className={`w-full max-w-4xl mx-auto ${isSavedMode ? '' : 'bg-slate-800 rounded-2xl shadow-xl border border-slate-700 overflow-hidden'}`}>
      
      {/* Header */}
      <div className={`p-8 border-b ${isSavedMode ? 'border-slate-800/50' : 'border-slate-700 bg-slate-900/50'}`}>
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-3">
              <h1 className={`${isSentence ? 'text-2xl md:text-3xl leading-relaxed italic' : isStructure ? 'text-3xl md:text-4xl font-bold font-mono' : 'text-4xl md:text-5xl font-bold'} font-serif ${isStructure ? 'text-purple-300' : 'text-white'}`}>
                {data.word}
              </h1>

              <div className="flex gap-2 self-start mt-1 shrink-0">
                 {/* Type Badge for Structures */}
                 {isStructure && (
                   <span className="px-2 py-0.5 rounded text-[10px] uppercase tracking-wider font-bold bg-purple-900/40 text-purple-200 border border-purple-800">
                     Structure
                   </span>
                 )}

                 {/* Language Badge */}
                 {!isStructure && (
                   <span className={`px-2 py-0.5 rounded text-[10px] uppercase tracking-wider font-bold border ${language === 'KR' ? 'bg-red-900/40 text-red-200 border-red-800' : 'bg-blue-900/40 text-blue-200 border-blue-800'}`}>
                      {language}
                   </span>
                 )}

                {isSavedMode && (
                  <span className="px-2 py-0.5 rounded text-[10px] uppercase tracking-wider font-bold bg-slate-700 text-slate-300 border border-slate-600">
                    {currentSetName}
                  </span>
                )}
              </div>
            </div>
            
            <div className="flex flex-col gap-3 text-slate-400">
              {/* Show phonetics for words only, not sentences or structures */}
              {!isSentence && !isStructure && language === 'EN' && (data.phoneticUS || data.phoneticUK) ? (
                <div className="flex flex-col gap-2">
                  {/* US Pronunciation */}
                  {data.phoneticUS && (
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-bold text-slate-500 uppercase w-8">US</span>
                      <span className="font-mono text-base text-indigo-400">
                        /{data.phoneticUS.replace(/\//g, '')}/
                      </span>
                      <button
                        onClick={() => playPronunciation('US')}
                        disabled={playingAccent !== null}
                        className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-700/50 hover:bg-slate-700 text-xs font-medium transition-colors hover:text-white disabled:opacity-50"
                      >
                        <Volume2 className={`w-3.5 h-3.5 ${playingAccent === 'US' ? 'text-indigo-400 animate-pulse' : ''}`} />
                        {playingAccent === 'US' ? (audioCacheUS ? 'Playing...' : 'Loading...') : 'Listen'}
                      </button>
                    </div>
                  )}

                  {/* UK Pronunciation */}
                  {data.phoneticUK && (
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-bold text-slate-500 uppercase w-8">UK</span>
                      <span className="font-mono text-base text-indigo-400">
                        /{data.phoneticUK.replace(/\//g, '')}/
                      </span>
                      <button
                        onClick={() => playPronunciation('UK')}
                        disabled={playingAccent !== null}
                        className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-700/50 hover:bg-slate-700 text-xs font-medium transition-colors hover:text-white disabled:opacity-50"
                      >
                        <Volume2 className={`w-3.5 h-3.5 ${playingAccent === 'UK' ? 'text-indigo-400 animate-pulse' : ''}`} />
                        {playingAccent === 'UK' ? (audioCacheUK ? 'Playing...' : 'Loading...') : 'Listen'}
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                /* Fallback for Korean or legacy words without US/UK phonetics */
                !isSentence && !isStructure && data.phonetic && (
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-lg text-indigo-400">/{data.phonetic.replace(/\//g, '')}/</span>
                    <button
                      onClick={() => playPronunciation('US')}
                      disabled={playingAccent !== null}
                      className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-700/50 hover:bg-slate-700 text-sm font-medium transition-colors hover:text-white disabled:opacity-50"
                    >
                      <Volume2 className={`w-4 h-4 ${playingAccent ? 'text-indigo-400 animate-pulse' : ''}`} />
                      {playingAccent ? 'Playing...' : 'Pronounce'}
                    </button>
                  </div>
                )
              )}
            </div>
          </div>
          
          <div className="flex flex-col gap-2 items-end shrink-0">
            {/* Analyze Button for Sentences */}
            {isSentence && !isSavedMode && (
              <button
                onClick={handleAnalyze}
                disabled={isAnalyzing}
                className="flex items-center gap-2 px-4 py-2.5 font-semibold text-white bg-purple-600 hover:bg-purple-500 disabled:bg-slate-700 disabled:text-slate-500 rounded-lg shadow-lg hover:shadow-purple-500/25 transition-all"
              >
                {isAnalyzing ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <Lightbulb className="w-5 h-5" />
                )}
                {isAnalyzing ? 'Analyzing...' : 'Analyze'}
              </button>
            )}

            {/* Save Mode Actions */}
            {!isSavedMode && onSave && (
              <div className="relative save-dropdown-container">
                <button
                  onClick={() => setShowSaveDropdown(!showSaveDropdown)}
                  className="flex items-center gap-2 px-6 py-2.5 font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-lg shadow-lg hover:shadow-indigo-500/25 transition-all"
                >
                  <BookmarkPlus className="w-5 h-5" />
                  Save to Notebook
                </button>

                {/* Dropdown Menu */}
                {showSaveDropdown && (
                  <div
                    className="absolute right-0 top-full mt-2 w-64 bg-slate-800 border border-slate-700 rounded-xl shadow-2xl overflow-hidden z-50 animate-in slide-in-from-top-2"
                    onMouseDown={(e) => e.preventDefault()} // Prevent blur on Save button
                  >
                    {/* Existing Word Sets */}
                    {availableSets.length > 0 && (
                      <div className="max-h-48 overflow-y-auto">
                        {availableSets.map(set => (
                          <button
                            key={set.id}
                            onClick={() => handleSaveToSet(set.id)}
                            className="w-full text-left px-4 py-2.5 hover:bg-slate-700 text-white text-sm transition-colors flex items-center gap-2"
                          >
                            <FolderInput className="w-4 h-4 text-slate-400" />
                            {set.name}
                          </button>
                        ))}
                      </div>
                    )}

                    {/* Divider */}
                    {availableSets.length > 0 && (
                      <div className="border-t border-slate-700"></div>
                    )}

                    {/* Create New Set Option */}
                    {!isCreatingNewSet ? (
                      <button
                        onClick={() => setIsCreatingNewSet(true)}
                        className="w-full text-left px-4 py-2.5 hover:bg-slate-700 text-indigo-300 text-sm font-medium transition-colors flex items-center gap-2"
                      >
                        <Plus className="w-4 h-4" />
                        Create new word set
                      </button>
                    ) : (
                      <div className="p-3 bg-slate-900">
                        <input
                          autoFocus
                          type="text"
                          value={newSetName}
                          onChange={(e) => setNewSetName(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && newSetName.trim()) {
                              handleCreateAndSave();
                            } else if (e.key === 'Escape') {
                              setIsCreatingNewSet(false);
                              setNewSetName('');
                              setShowSaveDropdown(false);
                            }
                          }}
                          placeholder="Word set name..."
                          className="w-full bg-slate-800 border border-slate-600 rounded-lg px-3 py-2 text-sm text-white outline-none focus:ring-2 focus:ring-indigo-500 placeholder-slate-500 mb-2"
                        />
                        <div className="flex gap-2 justify-end">
                          <button
                            onClick={() => {
                              setIsCreatingNewSet(false);
                              setNewSetName('');
                            }}
                            className="px-3 py-1 text-xs text-slate-400 hover:text-white rounded transition-colors"
                          >
                            Cancel
                          </button>
                          <button
                            onClick={handleCreateAndSave}
                            disabled={!newSetName.trim()}
                            className="px-3 py-1 text-xs bg-indigo-600 hover:bg-indigo-500 text-white rounded font-medium disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                          >
                            Create & Save
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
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
              <h3 className={`text-sm font-bold uppercase tracking-wider flex items-center gap-2 ${isStructure ? 'text-purple-400' : 'text-slate-500'}`}>
                <BookOpen className="w-4 h-4" /> {isStructure ? 'Pattern Details' : 'Definitions'}
              </h3>
              <div className="grid gap-4">
                {data.definitions.map((def, idx) => {
                  const isSelected = selectedDefId === def.id;
                  return (
                    <div
                      key={def.id}
                      onClick={() => !isSavedMode && !isStructure && selectDef(def.id)}
                      className={`
                        relative group p-6 rounded-xl border transition-all duration-200 ${isStructure ? '' : 'cursor-pointer'}
                        ${isStructure
                          ? 'bg-purple-900/10 border-purple-800/30'
                          : isSelected || isSavedMode
                          ? 'bg-slate-800/50 border-slate-600 ring-1 ring-slate-600'
                          : 'bg-transparent border-slate-800 opacity-60 hover:opacity-100 hover:border-slate-700'}
                      `}
                    >
                      {!isSavedMode && !isStructure && (
                        <div className={`absolute top-4 right-4 w-6 h-6 rounded-full border-2 flex items-center justify-center transition-colors ${isSelected ? 'bg-indigo-500 border-indigo-500' : 'border-slate-600'}`}>
                          {isSelected && <Check className="w-3.5 h-3.5 text-white" />}
                        </div>
                      )}
                      
                      <div className="flex items-baseline gap-3 mb-2">
                        <span className="text-slate-500 font-mono text-sm font-bold opacity-50">0{idx + 1}</span>
                        <span className={`px-2 py-0.5 rounded text-xs font-bold uppercase tracking-wide ${isStructure ? 'bg-purple-700/30 text-purple-300' : 'bg-slate-700 text-slate-300'}`}>
                          {def.partOfSpeech}
                        </span>
                      </div>

                      <p className={`text-lg mb-2 leading-relaxed font-medium ${isStructure ? 'text-purple-200' : 'text-slate-200'}`}>
                        {def.definitionVn}
                      </p>

                      {showBilingual && (
                        <p className="text-sm text-indigo-300/80 mb-3 italic">
                          {def.definitionEn}
                        </p>
                      )}

                      <p className={`text-slate-400 italic pl-4 border-l-2 text-sm mt-3 ${isStructure ? 'border-purple-700/50' : 'border-slate-700'}`}>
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

      {/* Sentence Structure Analysis Results */}
      {isSentence && (
        <div className="border-t border-slate-800">
          {analysisError && (
            <div className="p-6 bg-red-950/30 border-b border-red-900/50">
              <p className="text-red-400 text-sm">{analysisError}</p>
            </div>
          )}

          {structures && structures.length > 0 && (
            <div className="p-8 space-y-6">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500 flex items-center gap-2">
                  <Lightbulb className="w-4 h-4" /> Sentence Structures
                </h3>
                {!isSavedMode && onSave && availableSets.length > 0 && (
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-500">Save to:</span>
                    <select
                      value={structureSetId}
                      onChange={(e) => setStructureSetId(e.target.value)}
                      className="text-xs bg-slate-900 border border-slate-700 rounded px-2 py-1 text-slate-300 outline-none cursor-pointer hover:border-purple-500"
                    >
                      <option value="" className="text-slate-400">Select word set...</option>
                      {availableSets.map(set => (
                        <option key={set.id} value={set.id}>{set.name}</option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <div className="space-y-4">
                {structures.map((structure, idx) => {
                  const isSaved = savedStructures.has(structure.pattern);
                  return (
                    <div
                      key={idx}
                      className="p-6 rounded-xl bg-purple-900/10 border border-purple-800/30 hover:border-purple-700/50 transition-colors"
                    >
                      <div className="flex items-start gap-3 mb-3">
                        <span className="text-slate-500 font-mono text-sm font-bold opacity-50 shrink-0 mt-0.5">
                          0{idx + 1}
                        </span>
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <span className="px-3 py-1 rounded-full bg-purple-600/20 border border-purple-500/30 text-purple-300 text-sm font-bold font-mono">
                              {structure.pattern}
                            </span>
                          </div>
                          <p className="text-slate-300 text-sm leading-relaxed mb-3">
                            {structure.explanation}
                          </p>
                          <div className="pl-4 border-l-2 border-purple-700/50">
                            <p className="text-xs text-slate-500 uppercase tracking-wider font-bold mb-1">
                              Example
                            </p>
                            <p className="text-slate-400 italic text-sm">
                              "{structure.example}"
                            </p>
                          </div>
                        </div>
                        {!isSavedMode && onSave && (
                          <button
                            onClick={() => handleSaveStructure(structure)}
                            disabled={isSaved || !structureSetId}
                            className={`shrink-0 p-2 rounded-lg transition-colors ${
                              isSaved
                                ? 'bg-green-900/30 text-green-400 cursor-default'
                                : !structureSetId
                                  ? 'bg-slate-800 text-slate-600 cursor-not-allowed'
                                  : 'bg-purple-600/20 hover:bg-purple-600/40 text-purple-300 hover:text-purple-200'
                            }`}
                            title={isSaved ? 'Saved to notebook' : !structureSetId ? 'Select a word set first' : 'Save to notebook'}
                          >
                            {isSaved ? <Check className="w-4 h-4" /> : <BookmarkPlus className="w-4 h-4" />}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

    </div>
  );
};
