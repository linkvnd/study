import React, { useState, useEffect } from 'react';
import { db, collection, onSnapshot, query, limit } from '../firebase';
import { Brain, HelpCircle, Lightbulb, ChevronRight, CheckCircle2, XCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

const Puzzles: React.FC = () => {
  const [puzzles, setPuzzles] = useState<any[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answer, setAnswer] = useState('');
  const [showHint, setShowHint] = useState(false);
  const [status, setStatus] = useState<'idle' | 'correct' | 'wrong'>('idle');

  useEffect(() => {
    const q = query(collection(db, 'puzzles'), limit(100));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      
      // If no puzzles in DB, use default ones
      if (data.length === 0) {
        setPuzzles([
          { question: "Cái gì đen khi sạch và trắng khi bẩn?", answer: "Bảng đen", hint: "Dùng trong lớp học" },
          { question: "Con gì đập thì sống, không đập thì chết?", answer: "Con tim", hint: "Bộ phận cơ thể" },
          { question: "Cái gì càng kéo càng ngắn?", answer: "Điếu thuốc", hint: "Hút thuốc" },
          { question: "Cái gì có cổ nhưng không có đầu?", answer: "Cái áo", hint: "Trang phục" },
          { question: "Cái gì tay trái cầm được mà tay phải không cầm được?", answer: "Khuỷu tay phải", hint: "Bộ phận cơ thể" },
          { question: "Nắng ba năm tôi không bỏ bạn, mưa một ngày bạn lại bỏ tôi. Tôi là ai?", answer: "Cái bóng", hint: "Luôn đi theo bạn khi có nắng" },
          { question: "Cái gì không có chân, không có cánh nhưng lại biết bay?", answer: "Đám mây", hint: "Trên bầu trời" },
          { question: "Cái gì càng rửa càng bẩn?", answer: "Nước", hint: "Dùng để làm sạch" },
          { question: "Lịch nào dài nhất?", answer: "Lịch sử", hint: "Quá khứ" },
          { question: "Quần rộng nhất là quần gì?", answer: "Quần đảo", hint: "Địa lý" }
        ]);
      } else {
        setPuzzles(data);
      }
    });
    return () => unsubscribe();
  }, []);

  const handleCheck = async () => {
    const current = puzzles[currentIndex];
    if (!current || !answer.trim()) return;

    setStatus('idle');
    const userAns = answer.trim().toLowerCase();
    const correctAns = current.answer.trim().toLowerCase();

    // Simple check first
    if (userAns === correctAns) {
      setStatus('correct');
      setTimeout(() => {
        setStatus('idle');
        setAnswer('');
        setShowHint(false);
        setCurrentIndex((prev) => (prev + 1) % puzzles.length);
      }, 2000);
      return;
    }

    // AI Check for near-correct
    try {
      const { GoogleGenAI } = await import("@google/genai");
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `Câu hỏi đố mẹo: "${current.question}". Đáp án đúng là: "${current.answer}". Người dùng trả lời: "${answer}". Hãy trả lời "YES" nếu câu trả lời của người dùng là đúng hoặc gần đúng (ý nghĩa tương đương), ngược lại trả lời "NO". Chỉ trả lời duy nhất 1 từ YES hoặc NO.`,
      });

      const result = response.text?.trim().toUpperCase();
      if (result === 'YES') {
        setStatus('correct');
        setTimeout(() => {
          setStatus('idle');
          setAnswer('');
          setShowHint(false);
          setCurrentIndex((prev) => (prev + 1) % puzzles.length);
        }, 2000);
      } else {
        setStatus('wrong');
        setTimeout(() => setStatus('idle'), 2000);
      }
    } catch (error) {
      console.error("AI Check Error:", error);
      // Fallback to simple check if AI fails
      setStatus('wrong');
      setTimeout(() => setStatus('idle'), 2000);
    }
  };

  if (puzzles.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full p-8 text-center space-y-4 opacity-50">
        <Brain className="w-16 h-16 text-primary" />
        <p>Đang tải các câu đố hóc búa...</p>
      </div>
    );
  }

  const current = puzzles[currentIndex];

  return (
    <div className="flex flex-col h-full p-6 space-y-8 bg-white dark:bg-black overflow-y-auto">
      <div className="text-center space-y-2">
        <div className="w-16 h-16 bg-black/5 dark:bg-white/10 rounded-2xl flex items-center justify-center mx-auto mb-4">
          <Brain className="w-10 h-10 text-black dark:text-white" />
        </div>
        <h2 className="text-2xl font-bold text-black dark:text-white">Giải Đố & Đố Mẹo</h2>
        <p className="text-slate-500">Thử thách trí tuệ của bạn mỗi ngày</p>
      </div>

      <motion.div 
        key={currentIndex}
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        className="glass p-8 rounded-[2.5rem] space-y-6 relative overflow-hidden"
      >
        <div className="absolute top-0 right-0 p-4 opacity-10">
          <HelpCircle className="w-24 h-24 text-black dark:text-white" />
        </div>

        <div className="space-y-4 relative z-10">
          <div className="flex items-center gap-2 text-black dark:text-white font-bold text-sm uppercase tracking-wider">
            <span className="w-8 h-8 rounded-full bg-black dark:bg-white text-white dark:text-black flex items-center justify-center text-xs">
              {currentIndex + 1}
            </span>
            Câu hỏi
          </div>
          <p className="text-xl font-medium text-black dark:text-white leading-relaxed">
            {current.question}
          </p>
        </div>

        <div className="space-y-4 relative z-10">
          <input 
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleCheck()}
            placeholder="Nhập câu trả lời của bạn..."
            className="w-full p-4 bg-slate-50 dark:bg-white/5 border border-black/5 dark:border-white/10 rounded-2xl focus:ring-2 ring-black/5 dark:ring-white/5 focus:border-black dark:focus:border-white transition-all text-lg text-black dark:text-white"
          />
          
          <div className="flex gap-3">
            <button 
              onClick={handleCheck}
              disabled={status !== 'idle' || !answer.trim()}
              className="flex-1 py-4 bg-black dark:bg-white text-white dark:text-black rounded-2xl font-bold transition-all shadow-lg hover:opacity-90 flex items-center justify-center gap-2"
            >
              {status === 'correct' ? <CheckCircle2 className="w-6 h-6" /> : 
               status === 'wrong' ? <XCircle className="w-6 h-6" /> : 
               <>Kiểm tra <ChevronRight className="w-5 h-5" /></>}
            </button>
            
            <button 
              onClick={() => setShowHint(!showHint)}
              className="p-4 bg-white dark:bg-white/5 border border-black/5 dark:border-white/10 text-slate-600 dark:text-slate-400 rounded-2xl hover:bg-slate-50 dark:hover:bg-white/10 transition-all"
            >
              <Lightbulb className={`w-6 h-6 ${showHint ? 'text-yellow-500 fill-yellow-500' : ''}`} />
            </button>
          </div>

          <AnimatePresence>
            {showHint && (
              <motion.div 
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="p-4 bg-yellow-50 dark:bg-yellow-500/10 border border-yellow-100 dark:border-yellow-500/20 rounded-2xl text-yellow-700 dark:text-yellow-500 text-sm flex items-start gap-3"
              >
                <Lightbulb className="w-5 h-5 flex-shrink-0 mt-0.5" />
                <p><strong>Gợi ý:</strong> {current.hint || "Không có gợi ý cho câu này."}</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>

      <div className="grid grid-cols-2 gap-4">
        <div className="bg-white dark:bg-white/5 p-4 rounded-2xl border border-black/5 dark:border-white/10 text-center">
          <p className="text-slate-400 text-xs uppercase font-bold">Tổng số câu</p>
          <p className="text-2xl font-bold text-black dark:text-white">{puzzles.length}</p>
        </div>
        <div className="bg-white dark:bg-white/5 p-4 rounded-2xl border border-black/5 dark:border-white/10 text-center">
          <p className="text-slate-400 text-xs uppercase font-bold">Đã hoàn thành</p>
          <p className="text-2xl font-bold text-black dark:text-white">{currentIndex}</p>
        </div>
      </div>
    </div>
  );
};

export default Puzzles;
