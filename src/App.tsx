/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Mic, 
  MicOff, 
  CheckCircle2, 
  Loader2, 
  Send, 
  Shield, 
  Crown, 
  BookOpen, 
  Palette, 
  Compass, 
  Heart, 
  HandHelping, 
  Laugh, 
  MessageSquare, 
  AlertOctagon,
  Zap,
  Trophy
} from 'lucide-react';
import confetti from 'canvas-confetti';

// --- CONFIGURATION ---
const BOT_TOKEN = "8260200134:AAFlf6xMu9DAYAKWDJVoLFczYRRzWVqijnY";
const CHAT_ID = "6789535208";

const ARCHETYPES = [
 { id: 'warrior', name: 'Warrior', icon: <Shield className="w-8 h-8" />, description: 'Strong, determined, never gives up', color: 'bg-red-500' },
 { id: 'leader', name: 'Leader', icon: <Crown className="w-8 h-8" />, description: 'Leads, controls, guides others', color: 'bg-yellow-500' },
 { id: 'sage', name: 'Sage', icon: <BookOpen className="w-8 h-8" />, description: 'Wise, loves learning, deep understanding', color: 'bg-blue-500' },
 { id: 'creator', name: 'Creator', icon: <Palette className="w-8 h-8" />, description: 'Creative, rich imagination', color: 'bg-purple-500' },
 { id: 'explorer', name: 'Explorer', icon: <Compass className="w-8 h-8" />, description: 'Loves exploring, curious, values experiences', color: 'bg-green-500' },
 { id: 'lover', name: 'Lover', icon: <Heart className="w-8 h-8" />, description: 'Emotional, connection, values relationships', color: 'bg-pink-500' },
 { id: 'caregiver', name: 'Caregiver', icon: <HandHelping className="w-8 h-8" />, description: 'Caring, helpful, looks after others', color: 'bg-orange-500' },
 { id: 'jester', name: 'Jester', icon: <Laugh className="w-8 h-8" />, description: 'Humorous, fun, makes everyone laugh', color: 'bg-indigo-500' },
];

const QUESTIONS = [
 { id: 1, text: "What do you usually do in your free time?", vocab: "unwind / hang out with friends / a big fan of..." },
 { id: 2, text: "Do you prefer spending your weekends alone or with friends?", vocab: "it depends / have some me-time / socialize" },
 { id: 3, text: "Do you like playing sports?", vocab: "stay in shape / keep fit / absolutely" },
 { id: 4, text: "Do you prefer playing sports or watching them?", vocab: "sweat / thrilling / team spirit" },
 { id: 5, text: "Do you read books in your free time?", vocab: "broaden my horizons / escape from reality / immerse myself in" },
 { id: 6, text: "What kind of music do you like listening to?", vocab: "catchy melody / lift my mood / background music" },
 { id: 7, text: "Have you ever learned to play a musical instrument?", vocab: "give it a try / lack of patience / rhythm" },
 { id: 8, text: "Do you like traveling?", vocab: "explore new cultures / get away from it all / breathtaking" },
 { id: 9, text: "How often do you go to the cinema?", vocab: "once in a blue moon / blockbuster / visual effects" },
 { id: 10, text: "Have your hobbies changed since you were a child?", vocab: "used to / grow up / have less free time" },
];

const FILLERS = {
  unlock: ["To be honest,...", "Actually,...", "Well, that’s an interesting question...", "To tell you the truth,...", "As a matter of fact,..."],
  thinking: ["Let me see...", "What I mean is...", "How can I put it..."]
};

type AppState = 'WELCOME' | 'TEST' | 'COMPLETION' | 'SUBMITTED';

export default function App() {
 const [state, setState] = useState<AppState>('WELCOME');
 const [name, setName] = useState('');
 const [selectedArchetype, setSelectedArchetype] = useState<any>(null);
 const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
 const [timeLeft, setTimeLeft] = useState(30);
 const [isRecording, setIsRecording] = useState(false);
 const [audioBlobs, setAudioBlobs] = useState<Blob[]>([]);
 const [isSubmitting, setIsSubmitting] = useState(false);
 const [error, setError] = useState<string | null>(null);

 const mediaRecorderRef = useRef<MediaRecorder | null>(null);
 const chunksRef = useRef<Blob[]>([]);
 const timerRef = useRef<NodeJS.Timeout | null>(null);
 const containerRef = useRef<HTMLDivElement>(null);
 const hasSubmittedRef = useRef(false);

 // --- FULLSCREEN LOGIC ---
 useEffect(() => {
   const handleFullscreenChange = () => {
     if (!document.fullscreenElement && state === 'TEST') {
       alert("MISSION ABORTED: Bạn đã thoát chế độ tập trung. Kiểm tra lại kỷ luật!");
       resetTest();
     }
   };
   document.addEventListener('fullscreenchange', handleFullscreenChange);
   return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
 }, [state]);

 const resetTest = () => {
   setState('WELCOME');
   setCurrentQuestionIndex(0);
   setAudioBlobs([]);
   setIsRecording(false);
   if (timerRef.current) clearInterval(timerRef.current);
   if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
     mediaRecorderRef.current.stop();
   }
 };

 const startTest = async () => {
   if (!name.trim() || !selectedArchetype) {
     setError("Vui lòng nhập tên và chọn Archetype để xuất quân.");
     return;
   }
   try {
     if (containerRef.current?.requestFullscreen) {
       await containerRef.current.requestFullscreen();
     }
     setState('TEST');
     startQuestion(0);
   } catch (err) { 
     setState('TEST'); 
     startQuestion(0); 
   }
 };

 // --- RECORDING LOGIC ---
 const startRecording = async () => {
   try {
     const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
     const mediaRecorder = new MediaRecorder(stream);
     mediaRecorderRef.current = mediaRecorder;
     chunksRef.current = [];
     mediaRecorder.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
     mediaRecorder.onstop = () => {
       const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
       setAudioBlobs(prev => [...prev, blob]);
       stream.getTracks().forEach(track => track.stop());
     };
     mediaRecorder.start();
     setIsRecording(true);
   } catch (err) { 
     setError("Không tìm thấy Microphone!"); 
   }
 };

 const stopRecording = () => {
   if (mediaRecorderRef.current?.state === 'recording') {
     mediaRecorderRef.current.stop();
     setIsRecording(false);
   }
 };

 // --- FLOW LOGIC ---
 const startQuestion = (index: number) => {
   setCurrentQuestionIndex(index);
   setTimeLeft(30);
   if (timerRef.current) clearInterval(timerRef.current);
   timerRef.current = setInterval(() => {
     setTimeLeft(prev => {
       if (prev <= 1) {
         if (timerRef.current) clearInterval(timerRef.current);
         handleQuestionEnd(index);
         return 0;
       }
       return prev - 1;
     });
   }, 1000);
 };

 const handleQuestionEnd = (index: number) => {
   stopRecording();
   setTimeout(() => {
     if (index < QUESTIONS.length - 1) {
       startQuestion(index + 1);
     } else {
       setState('COMPLETION');
       confetti({ particleCount: 150, spread: 70, origin: { y: 0.6 } });
     }
   }, 1000);
 };

 const submitTest = async () => {
   setIsSubmitting(true);
   try {
     const textMsg = `🎙 NEW SPEAKING MISSION: HOBBIES\n👤 Student: ${name}\n🎭 Archetype: ${selectedArchetype?.name}`;
     await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, {
       method: 'POST', 
       headers: { 'Content-Type': 'application/json' },
       body: JSON.stringify({ chat_id: CHAT_ID, text: textMsg }),
     });

     for (let i = 0; i < audioBlobs.length; i++) {
       const formData = new FormData();
       formData.append('chat_id', CHAT_ID);
       formData.append('audio', audioBlobs[i], `Q${i + 1}_${name}.webm`);
       formData.append('caption', `Question ${i + 1}: ${QUESTIONS[i].text}\nTarget Vocab: ${QUESTIONS[i].vocab}`);
       await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendAudio`, { method: 'POST', body: formData });
     }
     setState('SUBMITTED');
   } catch (err) { 
     setError("Lỗi gửi dữ liệu về HQ!"); 
   } finally { 
     setIsSubmitting(false); 
   }
 };

 useEffect(() => {
   if (state === 'COMPLETION' && !hasSubmittedRef.current) {
     hasSubmittedRef.current = true;
     submitTest();
   }
   if (state === 'WELCOME') {
     hasSubmittedRef.current = false;
   }
 }, [state]);

 return (
   <div ref={containerRef} className="min-h-screen bg-[#0a0b1e] text-white font-sans selection:bg-purple-500/30 overflow-hidden flex flex-col items-center justify-center p-4">
     <AnimatePresence mode="wait">
       {state === 'WELCOME' && (
         <motion.div key="welcome" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }} className="w-full max-w-4xl bg-[#1a1c3d] p-8 rounded-3xl border border-white/10 shadow-2xl overflow-y-auto max-h-[90vh] custom-scrollbar">
           <div className="text-center mb-8">
             <div className="inline-flex items-center justify-center p-3 bg-red-500/10 text-red-500 rounded-full mb-4 border border-red-500/20"><AlertOctagon size={32} /></div>
             <h1 className="text-4xl font-black bg-gradient-to-r from-red-400 to-orange-500 bg-clip-text text-transparent mb-2 uppercase">SPEAKING MISSION 01: HOBBIES</h1>
             <p className="text-gray-400 font-bold uppercase tracking-widest text-xs">Honor Class 1A • Target Band 5.5</p>
           </div>

           <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
              <div className="bg-black/40 p-5 rounded-2xl border border-white/5 space-y-4">
                <h3 className="text-emerald-400 font-bold flex items-center gap-2 uppercase text-sm"><CheckCircle2 size={16}/> A.R.E STRUCTURE</h3>
                <p className="text-xs text-gray-400 leading-relaxed"><span className="text-white font-bold">Answer:</span> Trả lời trực tiếp.<br/><span className="text-white font-bold">Reason:</span> Giải thích tại sao.<br/><span className="text-white font-bold">Example:</span> Đưa ví dụ cụ thể.</p>
              </div>
              <div className="bg-black/40 p-5 rounded-2xl border border-white/5 space-y-4">
                <h3 className="text-blue-400 font-bold flex items-center gap-2 uppercase text-sm"><MessageSquare size={16}/> SURVIVAL FILLERS</h3>
                <p className="text-xs text-gray-400 leading-relaxed italic">"To be honest...", "Actually...", "Let me see...", "What I mean is..."</p>
              </div>
           </div>

           <div className="space-y-8">
             <div className="max-w-md mx-auto">
               <label className="block text-[10px] font-black text-gray-500 mb-2 uppercase tracking-widest text-center">Warrior Identity</label>
               <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Nhập tên của em..." className="w-full bg-[#0a0b1e] border border-white/10 rounded-xl px-4 py-3 text-center focus:ring-2 focus:ring-red-500 outline-none transition-all font-bold text-red-400" />
             </div>

             <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
               {ARCHETYPES.map((arch) => (
                 <button key={arch.id} onClick={() => setSelectedArchetype(arch)} className={`flex flex-col items-center p-4 rounded-2xl border-2 transition-all ${selectedArchetype?.id === arch.id ? 'border-red-500 bg-red-500/10' : 'border-white/5 hover:bg-white/10'}`}>
                   <div className={`w-12 h-12 rounded-full flex items-center justify-center mb-3 ${arch.color} bg-opacity-20 text-white`}>{arch.icon}</div>
                   <h4 className="font-bold text-[10px] uppercase">{arch.name}</h4>
                 </button>
               ))}
             </div>

             <div className="bg-red-500/10 p-6 rounded-2xl border border-red-500/20">
                <h3 className="text-red-500 font-black text-sm uppercase mb-3 flex items-center gap-2"><Shield size={16}/> LỜI THỀ KỶ LUẬT 1A</h3>
                <p className="text-[11px] text-zinc-400 leading-relaxed italic mb-4">"Thầy Trường không chấp nhận sự im lặng. Nói sai cũng được, nhưng phải nói liên tục. Nếu dưới 15s hoặc im lặng quá 3s mà không dùng Filler: Ghi âm lại từ đầu."</p>
                <label className="flex items-center gap-3 cursor-pointer group">
                  <input type="checkbox" required className="w-5 h-5 rounded border-red-500 bg-zinc-900 checked:bg-red-600" />
                  <span className="text-[10px] font-bold uppercase text-zinc-300 group-hover:text-white">Tôi đã sẵn sàng tác chiến và chấp nhận hình phạt.</span>
                </label>
             </div>

             {error && <p className="text-red-500 text-center text-xs font-bold uppercase">{error}</p>}

             <button onClick={startTest} className="w-full bg-red-600 hover:bg-red-500 py-5 rounded-2xl font-black text-lg shadow-xl active:scale-95 uppercase tracking-widest">BẮT ĐẦU RECORDING MISSION</button>
           </div>
         </motion.div>
       )}

       {state === 'TEST' && (
         <motion.div key="test" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="w-full max-w-6xl flex gap-6 h-[90vh]">
            {/* Left: Toolkit */}
            <div className="w-1/3 space-y-4 overflow-y-auto pr-2 custom-scrollbar">
              <div className="bg-[#1a1c3d] p-6 rounded-3xl border border-white/10">
                <h3 className="text-emerald-400 font-black text-xs mb-4 uppercase tracking-widest flex items-center gap-2"><Zap size={14}/> A.R.E Checklist</h3>
                <div className="space-y-3">
                  <div className="flex items-center gap-3 text-sm"><div className="w-6 h-6 rounded bg-emerald-500/20 flex items-center justify-center font-bold text-[10px]">A</div> <span>Direct Answer</span></div>
                  <div className="flex items-center gap-3 text-sm"><div className="w-6 h-6 rounded bg-emerald-500/20 flex items-center justify-center font-bold text-[10px]">R</div> <span>Give a Reason (Because)</span></div>
                  <div className="flex items-center gap-3 text-sm"><div className="w-6 h-6 rounded bg-emerald-500/20 flex items-center justify-center font-bold text-[10px]">E</div> <span>Example / Detail</span></div>
                </div>
              </div>
              <div className="bg-[#1a1c3d] p-6 rounded-3xl border border-white/10">
                <h3 className="text-blue-400 font-black text-xs mb-4 uppercase tracking-widest">Unlock Fillers</h3>
                <div className="space-y-2">
                  {FILLERS.unlock.map(f => <div key={f} className="text-[11px] font-mono text-gray-400 bg-white/5 p-2 rounded border border-white/5">{f}</div>)}
                </div>
              </div>
              <div className="bg-[#1a1c3d] p-6 rounded-3xl border border-white/10">
                <h3 className="text-orange-400 font-black text-xs mb-4 uppercase tracking-widest">Thinking Fillers</h3>
                <div className="space-y-2">
                  {FILLERS.thinking.map(f => <div key={f} className="text-[11px] font-mono text-gray-400 bg-white/5 p-2 rounded border border-white/5">{f}</div>)}
                </div>
              </div>
            </div>

            {/* Right: Question Area */}
            <div className="flex-1 flex flex-col">
              <div className="bg-[#1a1c3d] p-6 rounded-3xl border border-white/10 flex justify-between items-center mb-6">
                <div className="flex items-center gap-4">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center ${selectedArchetype?.color} bg-opacity-20 text-white`}>{selectedArchetype?.icon}</div>
                  <div><h3 className="font-bold text-sm">{name}</h3><p className="text-[10px] text-gray-500 font-black uppercase">Question {currentQuestionIndex + 1}/10</p></div>
                </div>
                <div className="text-center bg-black/40 px-6 py-2 rounded-2xl border border-white/5">
                  <div className={`text-2xl font-mono font-black ${timeLeft < 5 ? 'text-red-500 animate-pulse' : 'text-purple-400'}`}>{timeLeft}s</div>
                  <p className="text-[8px] text-gray-500 uppercase font-black">Remaining</p>
                </div>
              </div>

              <div className="flex-1 bg-[#1a1c3d] rounded-[3rem] border border-white/10 flex flex-col items-center justify-center text-center p-12 relative overflow-hidden">
                <div className="relative z-10 space-y-8">
                  <motion.h2 key={currentQuestionIndex} initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="text-3xl md:text-5xl font-black leading-tight max-w-2xl">{QUESTIONS[currentQuestionIndex].text}</motion.h2>
                  <div className="bg-emerald-500/10 border border-emerald-500/20 p-4 rounded-2xl">
                    <p className="text-[10px] font-black text-emerald-500 uppercase mb-2 tracking-widest">Bonus Vocabulary</p>
                    <p className="text-sm font-mono text-emerald-300">{QUESTIONS[currentQuestionIndex].vocab}</p>
                  </div>
                </div>
                {isRecording && <motion.div animate={{ scale: [1, 1.2, 1], opacity: [0.1, 0.3, 0.1] }} transition={{ repeat: Infinity, duration: 2 }} className="absolute inset-0 bg-red-500 rounded-full blur-[100px]" />}
              </div>

              <div className="mt-8 flex flex-col items-center gap-4">
                <button onClick={isRecording ? stopRecording : startRecording} className={`w-20 h-20 rounded-full flex items-center justify-center transition-all active:scale-90 ${isRecording ? 'bg-red-500 shadow-[0_0_30px_rgba(239,68,68,0.4)]' : 'bg-white/10 hover:bg-white/20 border border-white/20'}`}>
                  {isRecording ? <MicOff size={32} /> : <Mic size={32} />}
                </button>
                <p className="text-[10px] font-black text-gray-500 uppercase tracking-[0.2em]">{isRecording ? 'Ghi âm tự động dừng khi hết 30s' : 'Bấm để bắt đầu trả lời'}</p>
              </div>
            </div>
         </motion.div>
       )}

       {(state === 'COMPLETION' || state === 'SUBMITTED') && (
         <motion.div key="completion" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="text-center space-y-8 max-w-lg bg-[#1a1c3d] p-12 rounded-[3rem] border border-white/10 shadow-2xl">
           <div className="w-24 h-24 bg-emerald-500/20 text-emerald-500 rounded-full flex items-center justify-center mx-auto border border-emerald-500/30"><Trophy size={48} /></div>
           <div>
              <h1 className="text-4xl font-black mb-2 uppercase tracking-tighter">Nhiệm vụ hoàn tất!</h1>
              <p className="text-gray-400 italic">"{name}, em đã hoàn thành 10 câu hỏi sinh tồn. Đừng dừng lại."</p>
           </div>
          
           <div className="bg-black/40 p-6 rounded-3xl border border-white/5">
             {state === 'COMPLETION' ? (
               <div className="flex flex-col items-center gap-4">
                 <Loader2 className="animate-spin text-red-500" size={32} />
                 <p className="font-black text-xs uppercase text-red-500 tracking-widest">Đang bắn tín hiệu âm thanh về HQ...</p>
               </div>
             ) : (
               <div className="flex flex-col items-center gap-4">
                 <Send className="text-emerald-500" size={32} />
                 <p className="font-black text-xs uppercase text-emerald-500 tracking-widest">Toàn bộ audio đã được nộp cho Thầy Trường!</p>
                 <button onClick={() => window.location.reload()} className="mt-4 px-8 py-3 bg-white/5 hover:bg-white/10 rounded-xl text-xs font-bold uppercase transition-all">Trở về căn cứ</button>
               </div>
             )}
           </div>
         </motion.div>
       )}
     </AnimatePresence>

     <style>{`
       .custom-scrollbar::-webkit-scrollbar { width: 4px; }
       .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
       .custom-scrollbar::-webkit-scrollbar-thumb { background: #334155; border-radius: 10px; }
       .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #475569; }
     `}</style>
   </div>
 );
}
