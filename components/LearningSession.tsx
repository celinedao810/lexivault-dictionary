
import React, { useState, useEffect, useRef } from 'react';
import { WordEntry, Language } from '../types';
import { generateLearningMaterials, generateWordImage, evaluateSpeaking } from '../services/geminiService';
import { Loader2, Mic, Square, CheckCircle2, AlertCircle, RefreshCw, Volume2, MoveRight, HelpCircle, XCircle, ArrowRight } from 'lucide-react';

interface LearningSessionProps {
  words: WordEntry[];
  userLevel: string;
  onComplete: (completedIds: string[]) => void;
  onExit: () => void;
}

type Step = 'image-mcq' | 'gap-fill' | 'sentence-scramble' | 'speaking' | 'summary';

export const LearningSession: React.FC<LearningSessionProps> = ({ words, userLevel, onComplete, onExit }) => {
  const [currentWordIdx, setCurrentWordIdx] = useState(0);
  const [step, setStep] = useState<Step>('image-mcq');
  
  // Navigation State
  const [isStepComplete, setIsStepComplete] = useState(false);
  
  // Content State
  const [loading, setLoading] = useState(false);
  const [material, setMaterial] = useState<{distractors: string[], sentenceEn: string, sentenceVn: string, imageBase64?: string} | null>(null);
  
  // Step A: MCQ State
  const [mcqOptions, setMcqOptions] = useState<string[]>([]);
  const [selectedMcq, setSelectedMcq] = useState<string | null>(null);
  
  // Step B: Gap Fill Extras
  const [showGapFillSuccess, setShowGapFillSuccess] = useState(false);

  // Step C: Scramble State
  const [scrambledWords, setScrambledWords] = useState<string[]>([]);
  const [userSentence, setUserSentence] = useState<string[]>([]);
  const [scrambleError, setScrambleError] = useState(false);
  
  // Step D: Speaking State
  const [isRecording, setIsRecording] = useState(false);
  const [speakingResult, setSpeakingResult] = useState<{transcription: string, feedback: string, improved: string, isCorrect: boolean} | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  // Batch Review State
  const [matchPairs, setMatchPairs] = useState<{id: string, word: string, def: string, matched: boolean}[]>([]);
  const [selectedWordId, setSelectedWordId] = useState<string | null>(null);
  const [selectedDefId, setSelectedDefId] = useState<string | null>(null);

  const currentWord = words[currentWordIdx];

  // Initialize Word Content
  useEffect(() => {
    if (step === 'summary') {
      initializeMatchingGame();
      return;
    }
    
    // Reset step state when word changes or step changes
    setIsStepComplete(false);

    if (step === 'image-mcq' && currentWord) {
      loadWordMaterial();
    }
  }, [currentWordIdx, step]);

  const loadWordMaterial = async () => {
    setLoading(true);
    setMaterial(null);
    setShowGapFillSuccess(false);
    setScrambleError(false);
    setSelectedMcq(null);
    setIsStepComplete(false);
    
    try {
      // Parallel fetch for speed
      const [mat, imgBase64] = await Promise.all([
        generateLearningMaterials(currentWord.word, userLevel, currentWord.language || 'EN'),
        generateWordImage(currentWord.word)
      ]);
      
      const fullMaterial = { ...mat, imageBase64: imgBase64 };
      setMaterial(fullMaterial);
      
      // Prep MCQ
      const opts = [...mat.distractors, currentWord.word].sort(() => Math.random() - 0.5);
      setMcqOptions(opts);

    } catch (e) {
      console.error(e);
      // Fallback if AI fails
      setMaterial({
        distractors: ["Error", "Loading", "Data"],
        sentenceEn: `This is a sample sentence for ${currentWord.word}.`,
        sentenceVn: "Đây là câu mẫu.",
        imageBase64: undefined
      });
      setMcqOptions(["Error", "Loading", "Data", currentWord.word]);
    } finally {
      setLoading(false);
    }
  };

  // --- STEP HANDLERS ---

  const handleContinue = () => {
    setIsStepComplete(false);
    switch (step) {
      case 'image-mcq':
        setStep('gap-fill');
        break;
      case 'gap-fill':
        // Prepare Scramble Data before switching
        if (material) {
             const sentenceWords = material.sentenceEn
                .replace(/[.,/#!$%^&*;:{}=\-_`~()?"'‘’“”]/g, "")
                .trim()
                .split(/\s+/)
                .filter(w => w.length > 0)
                .sort(() => Math.random() - 0.5);
            setScrambledWords(sentenceWords);
            setUserSentence([]);
            setScrambleError(false);
        }
        setStep('sentence-scramble');
        break;
      case 'sentence-scramble':
        setStep('speaking');
        break;
      case 'speaking':
        handleNextWord();
        break;
      default:
        break;
    }
  };

  const handleMcqSelect = (opt: string) => {
    if (isStepComplete) return; // Prevent changing after correct
    setSelectedMcq(opt);
    if (opt === currentWord.word) {
      setIsStepComplete(true);
    }
  };

  const handleGapFillSelect = (opt: string) => {
    if (isStepComplete) return;
    if (opt === currentWord.word) {
      // Show success and translation
      setShowGapFillSuccess(true);
      setIsStepComplete(true);
    }
  };

  const handleScrambleWordClick = (word: string, fromBank: boolean) => {
    if (isStepComplete) return; 
    if (fromBank) {
      setScrambledWords(prev => prev.filter((w, i) => i !== prev.indexOf(word)));
      setUserSentence(prev => [...prev, word]);
    } else {
      setUserSentence(prev => prev.filter((w, i) => i !== prev.indexOf(word)));
      setScrambledWords(prev => [...prev, word]);
    }
    setScrambleError(false);
  };

  const checkScramble = () => {
    if (!material) return;
    
    const normalize = (str: string) => str
      .replace(/[.,/#!$%^&*;:{}=\-_`~()?"'‘’“”]/g, "")
      .trim()
      .split(/\s+/)
      .join(" ")
      .toLowerCase();

    const cleanTarget = normalize(material.sentenceEn);
    const userStr = userSentence.join(" ").toLowerCase();
    
    if (cleanTarget === userStr) {
       setScrambleError(false);
       setIsStepComplete(true);
    } else {
      setScrambleError(true);
      setTimeout(() => setScrambleError(false), 2000);
    }
  };

  // Recording Logic
  const getSupportedMimeType = () => {
    if (MediaRecorder.isTypeSupported('audio/webm')) return 'audio/webm';
    if (MediaRecorder.isTypeSupported('audio/mp4')) return 'audio/mp4';
    if (MediaRecorder.isTypeSupported('audio/ogg')) return 'audio/ogg';
    return ''; // Let browser decide default
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = getSupportedMimeType();
      const options = mimeType ? { mimeType } : undefined;
      const recorder = new MediaRecorder(stream, options);
      
      mediaRecorderRef.current = recorder;
      chunksRef.current = [];
      
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = async () => {
        const finalMimeType = recorder.mimeType || mimeType || 'audio/webm'; 
        const blob = new Blob(chunksRef.current, { type: finalMimeType });
        setLoading(true);
        try {
          const result = await evaluateSpeaking(blob, currentWord.word, currentWord.language || 'EN', finalMimeType);
          setSpeakingResult(result);
          // Allow manual continue after speaking result is back
          // Note: Speaking step doesn't force "Correct" to continue, just completion of the task.
          setIsStepComplete(true); 
        } catch (e) {
          console.error(e);
        } finally {
          setLoading(false);
        }
      };
      
      recorder.start();
      setIsRecording(true);
    } catch (e) {
      console.error("Mic error", e);
      alert("Could not access microphone. Please allow permissions in the prompt above.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const handleNextWord = () => {
    setSpeakingResult(null);
    setIsStepComplete(false);
    if (currentWordIdx < words.length - 1) {
      setCurrentWordIdx(prev => prev + 1);
      setStep('image-mcq');
    } else {
      setStep('summary');
    }
  };

  // --- MATCHING GAME ---

  const initializeMatchingGame = () => {
    const pairs = words.map(w => ({
      id: w.id,
      word: w.word,
      def: w.definitions[0]?.definitionVn || "Definition",
      matched: false
    }));
    setMatchPairs(pairs);
  };

  const handleMatchClick = (type: 'word' | 'def', id: string) => {
    if (type === 'word') {
      if (selectedWordId === id) setSelectedWordId(null);
      else {
        setSelectedWordId(id);
        if (selectedDefId) checkMatch(id, selectedDefId);
      }
    } else {
      if (selectedDefId === id) setSelectedDefId(null);
      else {
        setSelectedDefId(id);
        if (selectedWordId) checkMatch(selectedWordId, id);
      }
    }
  };

  const checkMatch = (wordId: string, defId: string) => {
    if (wordId === defId) {
      setMatchPairs(prev => prev.map(p => p.id === wordId ? { ...p, matched: true } : p));
      setSelectedWordId(null);
      setSelectedDefId(null);
    } else {
      setTimeout(() => {
        setSelectedWordId(null);
        setSelectedDefId(null);
      }, 500);
    }
  };
  
  const allMatched = matchPairs.every(p => p.matched);

  // --- RENDER ---

  if (loading && !material && step !== 'speaking') {
    return (
      <div className="flex flex-col items-center justify-center h-full min-h-[400px]">
        <Loader2 className="w-10 h-10 text-indigo-500 animate-spin mb-4" />
        <p className="text-slate-400">Generating AI Lesson Content...</p>
      </div>
    );
  }

  // Helper for rendering the continue button consistently
  const renderContinueButton = () => (
    <div className="flex justify-center mt-8 animate-in fade-in slide-in-from-bottom-2">
      <button 
        onClick={handleContinue}
        className="flex items-center gap-2 px-8 py-3 bg-white hover:bg-indigo-50 text-slate-900 rounded-full font-bold shadow-xl transition-all transform hover:scale-105"
      >
        Continue <ArrowRight className="w-5 h-5" />
      </button>
    </div>
  );

  return (
    <div className="flex flex-col h-full bg-slate-900 rounded-2xl overflow-hidden border border-slate-700 shadow-2xl relative">
      {/* Progress Bar */}
      <div className="absolute top-0 left-0 w-full h-1 bg-slate-800">
        <div 
          className="h-full bg-indigo-500 transition-all duration-500" 
          style={{ width: `${((currentWordIdx + (step === 'summary' ? 1 : 0)) / words.length) * 100}%` }} 
        />
      </div>

      <div className="flex-1 p-6 md:p-10 flex flex-col items-center justify-center relative overflow-y-auto custom-scrollbar">
        
        {/* STEP A: IMAGE MCQ */}
        {step === 'image-mcq' && material && (
          <div className="w-full max-w-lg mx-auto text-center space-y-6 animate-in fade-in slide-in-from-bottom-4">
            <h2 className="text-2xl font-serif font-bold text-white mb-2">What is this?</h2>
            {material.imageBase64 ? (
               <img 
                 src={`data:image/png;base64,${material.imageBase64}`} 
                 alt="Quiz" 
                 className="w-48 h-48 mx-auto rounded-xl object-cover shadow-lg border-2 border-slate-700"
               />
            ) : (
                <div className="w-48 h-48 mx-auto rounded-xl bg-slate-800 flex items-center justify-center border-2 border-slate-700">
                    <HelpCircle className="w-12 h-12 text-slate-600" />
                </div>
            )}
            
            <div className="grid grid-cols-2 gap-3 mt-6">
              {mcqOptions.map((opt, i) => {
                const isSelected = selectedMcq === opt;
                const isCorrect = opt === currentWord.word;
                let btnClass = 'bg-slate-800 hover:bg-slate-700 text-slate-200';
                
                if (isStepComplete && isCorrect) btnClass = 'bg-green-600 text-white';
                else if (isSelected && !isCorrect) btnClass = 'bg-red-600 text-white';
                else if (isStepComplete && !isCorrect) btnClass = 'bg-slate-800 text-slate-500 opacity-50';

                return (
                  <button
                    key={i}
                    disabled={isStepComplete}
                    onClick={() => handleMcqSelect(opt)}
                    className={`p-4 rounded-xl text-lg font-bold transition-all ${btnClass}`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>

            {isStepComplete && renderContinueButton()}
          </div>
        )}

        {/* STEP B: GAP FILL */}
        {step === 'gap-fill' && material && (
          <div className="w-full max-w-xl mx-auto text-center space-y-8 animate-in fade-in slide-in-from-right-4">
             <h2 className="text-2xl font-serif font-bold text-white">Fill in the gap</h2>
             
             <div className="p-6 bg-slate-800 rounded-xl border border-slate-700 relative overflow-hidden">
               <p className="text-xl md:text-2xl leading-relaxed text-slate-200">
                 {(() => {
                   // Create regex to match the word with word boundaries (case insensitive)
                   const regex = new RegExp(`\\b${currentWord.word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'gi');
                   const parts = material.sentenceEn.split(regex);
                   const matches = material.sentenceEn.match(regex) || [];

                   return parts.map((part, i) => (
                     <React.Fragment key={i}>
                       {part}
                       {i < parts.length - 1 && (
                         <span className={`inline-block border-b-2 mx-2 font-bold min-w-[6rem] text-center ${showGapFillSuccess ? 'border-green-500' : 'border-indigo-500'}`}>
                           ______
                         </span>
                       )}
                     </React.Fragment>
                   ));
                 })()}
               </p>

               {/* Translation Reveal */}
               {showGapFillSuccess && (
                 <div className="mt-4 pt-4 border-t border-slate-700 animate-in slide-in-from-bottom-2 fade-in">
                    <p className="text-indigo-300 italic text-lg">{material.sentenceVn}</p>
                 </div>
               )}
             </div>

             <div className="grid grid-cols-2 gap-3">
               {mcqOptions.map((opt, i) => (
                  <button
                    key={i}
                    disabled={isStepComplete}
                    onClick={() => handleGapFillSelect(opt)}
                    className={`p-3 rounded-lg font-medium transition-all ${
                        showGapFillSuccess && opt === currentWord.word 
                        ? 'bg-green-600 text-white' 
                        : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
             </div>

             {isStepComplete && renderContinueButton()}
          </div>
        )}

        {/* STEP C: SCRAMBLE */}
        {step === 'sentence-scramble' && material && (
           <div className="w-full max-w-2xl mx-auto space-y-8 animate-in fade-in slide-in-from-right-4">
             <div className="text-center">
                <h2 className="text-xl font-bold text-slate-400 uppercase tracking-wider mb-2">Translate to English</h2>
                <p className="text-2xl text-white font-serif italic">"{material.sentenceVn}"</p>
             </div>

             {/* Drop Zone */}
             <div className={`min-h-[80px] p-4 bg-slate-800/50 rounded-xl border-2 border-dashed ${scrambleError ? 'border-red-500/50 bg-red-900/10' : (isStepComplete ? 'border-green-500/50 bg-green-900/10' : 'border-slate-600')} flex flex-wrap gap-2 items-center justify-center transition-colors duration-300`}>
                {userSentence.length === 0 && <span className="text-slate-600 text-sm">Tap words to build sentence</span>}
                {userSentence.map((word, i) => (
                  <button key={i} onClick={() => handleScrambleWordClick(word, false)} disabled={isStepComplete} className="px-3 py-1.5 bg-indigo-600 text-white rounded-lg shadow-sm font-medium animate-in zoom-in duration-200">{word}</button>
                ))}
             </div>

             {/* Word Bank */}
             <div className="flex flex-wrap gap-2 justify-center">
                {scrambledWords.map((word, i) => (
                  <button key={i} onClick={() => handleScrambleWordClick(word, true)} disabled={isStepComplete} className="px-3 py-1.5 bg-slate-700 hover:bg-slate-600 text-slate-200 rounded-lg shadow-sm font-medium transition-colors">{word}</button>
                ))}
             </div>

             {scrambleError && (
               <div className="flex items-center justify-center gap-2 text-red-400 font-bold animate-pulse">
                 <XCircle className="w-5 h-5" />
                 Incorrect order. Keep trying!
               </div>
             )}

             {!isStepComplete && scrambledWords.length === 0 && (
               <div className="flex justify-center">
                  <button onClick={checkScramble} className={`px-8 py-3 ${scrambleError ? 'bg-red-600 hover:bg-red-500' : 'bg-green-600 hover:bg-green-500'} text-white rounded-full font-bold shadow-lg transition-all flex items-center gap-2`}>
                    {scrambleError ? 'Try Again' : 'Check Answer'} <CheckCircle2 className="w-5 h-5" />
                  </button>
               </div>
             )}
             
             {isStepComplete && (
               <div className="flex flex-col items-center">
                 <div className="flex items-center justify-center gap-2 text-green-400 font-bold mb-4">
                    <CheckCircle2 className="w-5 h-5" />
                    Correct!
                 </div>
                 {renderContinueButton()}
               </div>
             )}
           </div>
        )}

        {/* STEP D: SPEAKING */}
        {step === 'speaking' && (
           <div className="w-full max-w-xl mx-auto text-center space-y-8 animate-in fade-in slide-in-from-right-4">
              <h2 className="text-2xl font-bold text-white">Make a sentence with "{currentWord.word}"</h2>
              
              <div className="flex justify-center">
                <button 
                  onClick={isRecording ? stopRecording : startRecording}
                  disabled={loading || isStepComplete}
                  className={`w-24 h-24 rounded-full flex items-center justify-center transition-all ${isRecording ? 'bg-red-500 animate-pulse ring-8 ring-red-900/50' : 'bg-indigo-600 hover:bg-indigo-500 shadow-xl disabled:opacity-50 disabled:cursor-not-allowed'}`}
                >
                  {loading ? <Loader2 className="w-8 h-8 text-white animate-spin" /> : isRecording ? <Square className="w-8 h-8 text-white fill-current" /> : <Mic className="w-8 h-8 text-white" />}
                </button>
              </div>
              <p className="text-slate-400">{isRecording ? "Listening..." : "Tap microphone to record"}</p>

              {speakingResult && (
                <div className="bg-slate-800 rounded-xl p-6 text-left border border-slate-700 animate-in slide-in-from-bottom-4">
                   <div className="mb-4">
                      <p className="text-xs font-bold text-slate-500 uppercase">You said:</p>
                      <p className="text-white text-lg">"{speakingResult.transcription}"</p>
                   </div>
                   
                   <div className={`p-4 rounded-lg mb-4 ${speakingResult.isCorrect ? 'bg-green-900/20 border border-green-800' : 'bg-yellow-900/20 border border-yellow-800'}`}>
                      <div className="flex items-start gap-3">
                         {speakingResult.isCorrect ? <CheckCircle2 className="w-5 h-5 text-green-500 mt-0.5" /> : <AlertCircle className="w-5 h-5 text-yellow-500 mt-0.5" />}
                         <div>
                            <p className={`font-bold ${speakingResult.isCorrect ? 'text-green-400' : 'text-yellow-400'}`}>{speakingResult.isCorrect ? 'Good Job!' : 'Needs Improvement'}</p>
                            <p className="text-slate-300 text-sm mt-1">{speakingResult.feedback}</p>
                         </div>
                      </div>
                   </div>

                   <div className="mb-2">
                      <p className="text-xs font-bold text-slate-500 uppercase">Better version:</p>
                      <p className="text-indigo-300 italic">"{speakingResult.improved}"</p>
                   </div>
                   
                   {isStepComplete && renderContinueButton()}
                </div>
              )}
           </div>
        )}

        {/* STEP E: SUMMARY MATCHING */}
        {step === 'summary' && (
           <div className="w-full max-w-3xl mx-auto animate-in fade-in">
              <h2 className="text-3xl font-serif font-bold text-center text-white mb-8">Review Review</h2>
              
              <div className="flex gap-8 justify-between">
                 {/* Words Column */}
                 <div className="flex-1 space-y-3">
                    {matchPairs.map(p => (
                       <button
                         key={p.id}
                         disabled={p.matched}
                         onClick={() => handleMatchClick('word', p.id)}
                         className={`w-full p-4 rounded-xl text-left font-bold transition-all ${
                            p.matched ? 'bg-slate-900/50 text-slate-600 opacity-50' : 
                            selectedWordId === p.id ? 'bg-indigo-600 text-white shadow-lg scale-105' : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                         }`}
                       >
                         {p.word}
                       </button>
                    ))}
                 </div>

                 {/* Definitions Column */}
                 <div className="flex-1 space-y-3">
                    {[...matchPairs].sort((a,b) => a.def.localeCompare(b.def)).map(p => (
                       <button
                         key={p.id}
                         disabled={p.matched}
                         onClick={() => handleMatchClick('def', p.id)}
                         className={`w-full p-4 rounded-xl text-left text-sm transition-all ${
                            p.matched ? 'bg-slate-900/50 text-slate-600 opacity-50' : 
                            selectedDefId === p.id ? 'bg-indigo-600 text-white shadow-lg scale-105' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                         }`}
                       >
                         {p.def}
                       </button>
                    ))}
                 </div>
              </div>

              {allMatched && (
                 <div className="mt-10 text-center animate-bounce-in">
                    <p className="text-xl text-green-400 font-bold mb-4">Batch Complete! +30% Memory</p>
                    <button 
                      onClick={() => onComplete(words.map(w => w.id))} 
                      className="px-8 py-3 bg-white text-slate-900 rounded-full font-bold hover:bg-indigo-50 transition-colors"
                    >
                      Continue Learning
                    </button>
                 </div>
              )}
           </div>
        )}
      </div>
      
      {/* Footer controls */}
      <div className="p-4 bg-slate-950 border-t border-slate-800 flex justify-between items-center z-10 relative">
         <button onClick={onExit} className="text-slate-500 hover:text-white text-sm font-medium px-4 py-2">Exit Session</button>
         <div className="text-slate-600 text-xs uppercase font-bold tracking-widest">
            {step === 'summary' ? 'Final Review' : `Word ${currentWordIdx + 1} of ${words.length}`}
         </div>
      </div>
    </div>
  );
};
