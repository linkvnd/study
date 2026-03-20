import React, { useState, useEffect, useRef } from 'react';
import { GoogleGenAI } from "@google/genai";
import { db, auth, collection, addDoc, query, where, orderBy, onSnapshot, limit, doc, deleteDoc, getDocs } from '../firebase';
import { Send, Image as ImageIcon, FileText, History, Flame, Loader2, Paperclip, X, Trash2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import ReactMarkdown from 'react-markdown';
import { format } from 'date-fns';
import { useDropzone } from 'react-dropzone';
import { toast } from 'react-toastify';

const ChatAI: React.FC = () => {
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [attachments, setAttachments] = useState<any[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [history, setHistory] = useState<any[]>([]);
  const [streak, setStreak] = useState(0);
  const scrollRef = useRef<HTMLDivElement>(null);

  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

  useEffect(() => {
    if (!auth.currentUser) return;

    // Fetch user streak
    const unsubscribeUser = onSnapshot(doc(db, 'users', auth.currentUser.uid), (doc) => {
      if (doc.exists()) {
        setStreak(doc.data().streakCount || 0);
      }
    });

    // Fetch local chat history (for the current session)
    // In a real app, we'd fetch from Firestore
    const q = query(
      collection(db, 'chat_history'),
      where('userId', '==', auth.currentUser.uid),
      orderBy('timestamp', 'desc'),
      limit(50)
    );

    const unsubscribeHistory = onSnapshot(q, (snapshot) => {
      const historyData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setHistory(historyData);
    });

    return () => {
      unsubscribeUser();
      unsubscribeHistory();
    };
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const onDrop = (acceptedFiles: File[]) => {
    acceptedFiles.forEach(file => {
      const reader = new FileReader();
      reader.onload = () => {
        setAttachments(prev => [...prev, {
          file,
          preview: URL.createObjectURL(file),
          base64: (reader.result as string).split(',')[1],
          mimeType: file.type
        }]);
      };
      reader.readAsDataURL(file);
    });
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({ 
    onDrop,
    accept: {
      'image/*': [],
      'application/pdf': [],
      'text/plain': [],
      'application/msword': [],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': []
    }
  });

  const handleSend = async () => {
    if (!input.trim() && attachments.length === 0) return;
    if (!auth.currentUser) return;

    const userMessage = {
      role: 'user',
      content: input,
      attachments: attachments.map(a => ({ name: a.file.name, type: a.file.type })),
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setAttachments([]);
    setLoading(true);

    try {
      const model = ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: {
          parts: [
            { text: input || "Hãy phân tích file đính kèm này" },
            ...attachments.map(a => ({
              inlineData: {
                data: a.base64,
                mimeType: a.mimeType
              }
            }))
          ]
        }
      });

      const response = await model;
      const aiText = response.text || "Xin lỗi, tôi không thể trả lời câu hỏi này.";

      const aiMessage = {
        role: 'ai',
        content: aiText,
        timestamp: new Date()
      };

      setMessages(prev => [...prev, aiMessage]);

      // Save to Firestore history
      await addDoc(collection(db, 'chat_history'), {
        userId: auth.currentUser.uid,
        prompt: input,
        response: aiText,
        timestamp: new Date().toISOString(),
        hasAttachment: attachments.length > 0
      });

    } catch (error) {
      console.error("AI Error:", error);
      setMessages(prev => [...prev, {
        role: 'ai',
        content: "Đã xảy ra lỗi khi kết nối với AI. Vui lòng thử lại.",
        timestamp: new Date()
      }]);
    } finally {
      setLoading(false);
    }
  };

  const handleClearHistory = async () => {
    if (!auth.currentUser) return;
    if (!window.confirm("Bạn có chắc chắn muốn xóa toàn bộ lịch sử trò chuyện?")) return;

    try {
      const q = query(
        collection(db, 'chat_history'),
        where('userId', '==', auth.currentUser.uid)
      );
      const snapshot = await getDocs(q);
      const deletePromises = snapshot.docs.map(doc => deleteDoc(doc.ref));
      await Promise.all(deletePromises);
      toast.success("Đã xóa lịch sử! 🗑️");
      setShowHistory(false);
    } catch (error) {
      console.error("Clear History Error:", error);
      toast.error("Lỗi khi xóa lịch sử.");
    }
  };

  return (
    <div className="flex flex-col h-full relative">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-black/5 dark:border-white/10 bg-white/50 dark:bg-black/50 backdrop-blur-sm sticky top-0 z-10">
        <div className="flex items-center gap-2">
          {/* Removed robot icon container from here as requested */}
        </div>
        
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 bg-black/5 dark:bg-white/10 text-black dark:text-white px-3 py-1.5 rounded-2xl font-bold text-sm border border-black/10 dark:border-white/10 shadow-sm">
            <Flame className={`w-4 h-4 ${streak > 0 ? 'text-orange-500 animate-pulse' : 'text-slate-400'}`} />
            {streak}
          </div>
          <button 
            onClick={() => setShowHistory(!showHistory)}
            className="p-2.5 bg-black/5 dark:bg-white/10 hover:bg-black/10 dark:hover:bg-white/20 rounded-2xl transition-all relative text-black dark:text-white shadow-sm"
          >
            <History className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Chat Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-6 scrollbar-hide">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-center space-y-4 opacity-50">
            <p className="max-w-xs text-black dark:text-white font-medium">Bắt đầu trò chuyện với AI!</p>
          </div>
        )}
        
        {messages.map((msg, i) => (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            key={i}
            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div className={`max-w-[75%] px-4 py-3 rounded-[1.8rem] shadow-lg transition-all ${
              msg.role === 'user' 
                ? 'bg-black text-white dark:bg-white dark:text-black shadow-black/10 dark:shadow-white/5' 
                : 'bg-white dark:bg-black text-black dark:text-white border border-black/5 dark:border-white/10'
            }`}>
              <div className="prose prose-sm max-w-none dark:prose-invert prose-headings:text-inherit prose-p:text-inherit prose-strong:text-inherit leading-relaxed">
                <ReactMarkdown>{msg.content}</ReactMarkdown>
              </div>
              {msg.attachments?.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-2">
                  {msg.attachments.map((a: any, idx: number) => (
                    <div key={idx} className="flex items-center gap-1 bg-black/10 dark:bg-white/10 px-2 py-1 rounded text-[10px]">
                      <Paperclip className="w-3 h-3" />
                      {a.name}
                    </div>
                  ))}
                </div>
              )}
              <p className={`text-[10px] mt-2 opacity-60 ${msg.role === 'user' ? 'text-right' : 'text-left'}`}>
                {format(msg.timestamp, 'HH:mm')}
              </p>
            </div>
          </motion.div>
        ))}
        <div ref={scrollRef} />
      </div>

      {/* Input Area */}
      <div className="px-2 pt-2 pb-0 bg-white dark:bg-black border-t border-black/5 dark:border-white/10">
        <AnimatePresence>
          {attachments.length > 0 && (
            <motion.div 
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="flex gap-2 mb-3 overflow-x-auto pb-2 scrollbar-hide"
            >
              {attachments.map((a, i) => (
                <div key={i} className="relative group flex-shrink-0">
                  {a.file.type.startsWith('image/') ? (
                    <img src={a.preview} className="w-16 h-16 object-cover rounded-lg border border-black/10 dark:border-white/10" />
                  ) : (
                    <div className="w-16 h-16 bg-black/5 dark:bg-white/5 rounded-lg flex items-center justify-center border border-black/10 dark:border-white/10">
                      <FileText className="w-6 h-6 text-black/40 dark:text-white/40" />
                    </div>
                  )}
                  <button 
                    onClick={() => setAttachments(prev => prev.filter((_, idx) => idx !== i))}
                    className="absolute -top-2 -right-2 bg-black dark:bg-white text-white dark:text-black rounded-full p-1 shadow-md opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>

        <div className="flex items-end gap-2 bg-black/5 dark:bg-white/5 p-2 rounded-[2rem] border border-black/5 dark:border-white/10 shadow-inner">
          <div {...getRootProps()} className="p-2.5 hover:bg-black/10 dark:hover:bg-white/10 rounded-full cursor-pointer transition-colors">
            <input {...getInputProps()} />
            <Paperclip className="w-5 h-5 text-black/50 dark:text-white/50" />
          </div>
          
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder="Hỏi AI bất cứ điều gì..."
            className="flex-1 bg-transparent border-none focus:ring-0 resize-none py-2.5 px-1 max-h-32 text-sm text-black dark:text-white placeholder:text-black/30 dark:placeholder:text-white/30"
            rows={1}
          />

          <button
            onClick={handleSend}
            disabled={loading || (!input.trim() && attachments.length === 0)}
            className="p-3.5 bg-black dark:bg-white text-white dark:text-black rounded-full hover:opacity-80 transition-all disabled:opacity-30 shadow-md"
          >
            {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* History Sidebar/Modal */}
      <AnimatePresence>
        {showHistory && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowHistory(false)}
              className="absolute inset-0 bg-black/40 backdrop-blur-sm z-20"
            />
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              className="absolute top-0 right-0 w-80 sm:w-96 h-full bg-white dark:bg-black shadow-2xl z-30 flex flex-col border-l border-black/5 dark:border-white/10"
            >
              <div className="p-6 border-b border-black/5 dark:border-white/10 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-black dark:text-white text-lg">Lịch sử</h3>
                  {history.length > 0 && (
                    <button 
                      onClick={handleClearHistory}
                      className="p-1.5 text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-lg transition-colors"
                      title="Xóa tất cả"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
                <button onClick={() => setShowHistory(false)} className="p-2 hover:bg-black/5 dark:hover:bg-white/10 rounded-full text-black dark:text-white transition-colors">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-4 space-y-3 scrollbar-hide">
                {history.map((item) => (
                  <div key={item.id} className="p-4 bg-black/5 dark:bg-white/5 rounded-2xl border border-black/5 dark:border-white/10 hover:border-black/20 dark:hover:border-white/20 transition-all cursor-pointer group shadow-sm">
                    <p className="text-sm font-bold text-black dark:text-white line-clamp-2 group-hover:text-slate-600 dark:group-hover:text-slate-300 transition-colors">{item.prompt}</p>
                    <p className="text-[10px] text-black/40 dark:text-white/40 mt-2 flex items-center gap-1">
                      <History className="w-3 h-3" />
                      {format(new Date(item.timestamp), 'dd/MM/yyyy HH:mm')}
                    </p>
                  </div>
                ))}
                {history.length === 0 && (
                  <div className="flex flex-col items-center justify-center h-40 opacity-30">
                    <History className="w-12 h-12 mb-2" />
                    <p className="text-sm">Chưa có lịch sử</p>
                  </div>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
};

export default ChatAI;
