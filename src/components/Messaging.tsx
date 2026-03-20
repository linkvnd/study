import React, { useState, useEffect, useRef } from 'react';
import { db, auth, collection, addDoc, query, orderBy, onSnapshot, limit, deleteDoc, doc, updateDoc, storage, ref, uploadBytes, getDownloadURL, getDoc } from '../firebase';
import { Send, Image as ImageIcon, FileText, Mic, Trash2, Smile, MoreVertical, Shield, User, X, Download, Play, Pause, Paperclip, Flame } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { format } from 'date-fns';
import { toast } from 'react-toastify';

const Messaging: React.FC<{ isAdmin: boolean }> = ({ isAdmin }) => {
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [showEmoji, setShowEmoji] = useState<string | null>(null);
  const [selectedProfile, setSelectedProfile] = useState<any | null>(null);
  const [settings, setSettings] = useState<any>({ messagingEnabled: true });
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Listen for global settings
    const unsubscribeSettings = onSnapshot(doc(db, 'settings', 'global'), (doc) => {
      if (doc.exists()) {
        setSettings(doc.data());
      }
    });

    // Listen for messages
    const q = query(collection(db, 'messages'), orderBy('timestamp', 'asc'), limit(100));
    const unsubscribeMessages = onSnapshot(q, (snapshot) => {
      const msgs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setMessages(msgs);
      setTimeout(() => scrollRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
    });

    return () => {
      unsubscribeSettings();
      unsubscribeMessages();
    };
  }, []);

  const handleSend = async (type: string = 'text', mediaUrl?: string, fileName?: string) => {
    if (!input.trim() && !mediaUrl) return;
    if (!auth.currentUser) return;
    if (!settings.messagingEnabled && !isAdmin) {
      alert("Nhắn tin hiện đang bị Admin khóa.");
      return;
    }

    try {
      await addDoc(collection(db, 'messages'), {
        text: input,
        senderId: auth.currentUser.uid,
        senderName: auth.currentUser.displayName,
        senderPhoto: auth.currentUser.photoURL,
        timestamp: new Date().toISOString(),
        type,
        mediaUrl: mediaUrl || null,
        fileName: fileName || null,
        reactions: {}
      });
      setInput('');
    } catch (error) {
      console.error("Send Error:", error);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, type: string) => {
    const file = e.target.files?.[0];
    if (!file || !auth.currentUser) return;

    setLoading(true);
    try {
      const storageRef = ref(storage, `chat/${Date.now()}_${file.name}`);
      await uploadBytes(storageRef, file);
      const url = await getDownloadURL(storageRef);
      await handleSend(type, url, file.name);
    } catch (error) {
      console.error("Upload Error:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleReaction = async (msgId: string, emoji: string) => {
    const msg = messages.find(m => m.id === msgId);
    if (!msg || !auth.currentUser) return;

    const reactions = { ...msg.reactions };
    const userReaction = reactions[emoji] || [];
    
    if (userReaction.includes(auth.currentUser.uid)) {
      reactions[emoji] = userReaction.filter((id: string) => id !== auth.currentUser.uid);
    } else {
      reactions[emoji] = [...userReaction, auth.currentUser.uid];
    }

    await updateDoc(doc(db, 'messages', msgId), { reactions });
  };

  const handleDelete = async (msgId: string) => {
    if (!isAdmin) {
      toast.error("Bạn không có quyền admin!");
      return;
    }
    if (window.confirm("Xóa tin nhắn này?")) {
      try {
        await deleteDoc(doc(db, 'messages', msgId));
        toast.success("Đã xóa tin nhắn!");
      } catch (error) {
        console.error("Delete Error:", error);
        toast.error("Lỗi khi xóa tin nhắn.");
      }
    }
  };

  const viewProfile = async (uid: string) => {
    const userDoc = await getDoc(doc(db, 'users', uid));
    if (userDoc.exists()) {
      setSelectedProfile(userDoc.data());
    }
  };

  return (
    <div className="flex flex-col h-full bg-white dark:bg-black relative overflow-hidden">
      {/* Header */}
      <div className="p-4 bg-white dark:bg-black border-b border-black/5 dark:border-white/10 flex items-center justify-between z-10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-black/5 dark:bg-white/10 rounded-full flex items-center justify-center">
            <Shield className="w-6 h-6 text-black dark:text-white" />
          </div>
          <div>
            <h2 className="font-bold text-black dark:text-white">{settings.chatTabName || "Cộng Đồng AI STUDY"}</h2>
            <p className="text-xs text-slate-500">
              {settings.messagingEnabled ? "Đang trực tuyến" : "Chế độ chỉ đọc (Admin khóa)"}
            </p>
          </div>
        </div>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((msg) => (
          <div key={msg.id} className={`flex gap-3 ${msg.senderId === auth.currentUser?.uid ? 'flex-row-reverse' : ''}`}>
            <img 
              src={msg.senderPhoto} 
              onClick={() => viewProfile(msg.senderId)}
              className="w-8 h-8 rounded-full cursor-pointer hover:ring-2 ring-primary transition-all" 
            />
            <div className={`max-w-[70%] space-y-1 ${msg.senderId === auth.currentUser?.uid ? 'items-end' : 'items-start'}`}>
              <p className="text-[10px] text-slate-400 px-1">{msg.senderName}</p>
              <div className={`p-3 rounded-2xl relative group ${
                msg.senderId === auth.currentUser?.uid 
                  ? 'bg-black text-white dark:bg-white dark:text-black rounded-tr-none' 
                  : 'bg-slate-50 dark:bg-white/5 text-black dark:text-white rounded-tl-none border border-black/5 dark:border-white/10'
              }`}>
                {msg.type === 'text' && <p className="text-sm whitespace-pre-wrap">{msg.text}</p>}
                {msg.type === 'image' && (
                  <img src={msg.mediaUrl} className="rounded-lg max-w-full cursor-pointer" onClick={() => window.open(msg.mediaUrl)} referrerPolicy="no-referrer" />
                )}
                {msg.type === 'file' && (
                  <a href={msg.mediaUrl} target="_blank" className="flex items-center gap-2 p-2 bg-black/5 dark:bg-white/10 rounded-lg text-xs">
                    <FileText className="w-4 h-4" />
                    <span className="truncate max-w-[150px]">{msg.fileName}</span>
                    <Download className="w-4 h-4" />
                  </a>
                )}
                {msg.type === 'voice' && (
                  <audio src={msg.mediaUrl} controls className="h-8 max-w-[200px]" />
                )}

                {/* Reactions Display */}
                <div className="flex flex-wrap gap-1 mt-1">
                  {Object.entries(msg.reactions || {}).map(([emoji, users]: [string, any]) => (
                    users.length > 0 && (
                      <button 
                        key={emoji} 
                        onClick={() => handleReaction(msg.id, emoji)}
                        className={`text-[10px] px-1.5 py-0.5 rounded-full border ${
                          users.includes(auth.currentUser?.uid) 
                            ? 'bg-black text-white dark:bg-white dark:text-black border-transparent' 
                            : 'bg-white dark:bg-black border-black/10 dark:border-white/10 text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        {emoji} {users.length}
                      </button>
                    )
                  ))}
                </div>

                {/* Hover Actions */}
                <div className={`absolute top-0 ${msg.senderId === auth.currentUser?.uid ? '-left-12' : '-right-12'} opacity-0 group-hover:opacity-100 transition-opacity flex flex-col gap-1`}>
                  <button onClick={() => setShowEmoji(msg.id)} className="p-1.5 bg-white dark:bg-black shadow-md rounded-full hover:bg-slate-100 dark:hover:bg-white/10 text-slate-600 dark:text-slate-300">
                    <Smile className="w-4 h-4" />
                  </button>
                  {isAdmin && (
                    <button onClick={() => handleDelete(msg.id)} className="p-1.5 bg-white dark:bg-black shadow-md rounded-full hover:bg-red-50 dark:hover:bg-red-500/10 text-red-500">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {/* Emoji Picker (Simple) */}
                <AnimatePresence>
                  {showEmoji === msg.id && (
                    <motion.div 
                      initial={{ scale: 0.8, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0.8, opacity: 0 }}
                      className="absolute bottom-full mb-2 left-0 bg-white dark:bg-black shadow-xl rounded-full p-1 flex gap-1 z-20 border border-black/5 dark:border-white/10"
                    >
                      {['❤️', '😂', '😮', '😢', '🔥', '👍'].map(emoji => (
                        <button 
                          key={emoji} 
                          onClick={() => { handleReaction(msg.id, emoji); setShowEmoji(null); }}
                          className="hover:scale-125 transition-transform p-1"
                        >
                          {emoji}
                        </button>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
              <p className="text-[9px] text-slate-400 px-1">{format(new Date(msg.timestamp), 'HH:mm')}</p>
            </div>
          </div>
        ))}
        <div ref={scrollRef} />
      </div>

      {/* Input Area */}
      <div className="p-4 bg-white dark:bg-black border-t border-black/5 dark:border-white/10">
        <div className="flex items-center gap-2">
          <div className="flex gap-1">
            <label className="p-2 hover:bg-slate-100 dark:hover:bg-white/5 rounded-full cursor-pointer text-slate-500">
              <ImageIcon className="w-5 h-5" />
              <input type="file" accept="image/*" className="hidden" onChange={(e) => handleFileUpload(e, 'image')} />
            </label>
            <label className="p-2 hover:bg-slate-100 dark:hover:bg-white/5 rounded-full cursor-pointer text-slate-500">
              <Paperclip className="w-5 h-5" />
              <input type="file" className="hidden" onChange={(e) => handleFileUpload(e, 'file')} />
            </label>
          </div>

          <div className="flex-1 bg-slate-100 dark:bg-white/5 rounded-2xl flex items-center px-4 py-2">
            <input 
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              placeholder={settings.messagingEnabled || isAdmin ? "Nhập tin nhắn..." : "Admin đã khóa nhắn tin"}
              disabled={!settings.messagingEnabled && !isAdmin}
              className="flex-1 bg-transparent border-none focus:ring-0 text-sm text-black dark:text-white"
            />
          </div>

          <button 
            onClick={() => handleSend()}
            disabled={!input.trim() || (!settings.messagingEnabled && !isAdmin)}
            className="p-3 bg-black dark:bg-white text-white dark:text-black rounded-full hover:opacity-90 transition-all disabled:opacity-50"
          >
            <Send className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Profile Modal */}
      <AnimatePresence>
        {selectedProfile && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setSelectedProfile(null)}
              className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white dark:bg-black rounded-[2.5rem] p-8 max-w-sm w-full relative z-10 text-center space-y-4 border border-black/5 dark:border-white/10"
            >
              <button onClick={() => setSelectedProfile(null)} className="absolute top-4 right-4 p-1 hover:bg-slate-100 dark:hover:bg-white/5 rounded-full">
                <X className="w-5 h-5 text-black dark:text-white" />
              </button>
              <img src={selectedProfile.photoURL || 'https://picsum.photos/seed/user/100/100'} className="w-24 h-24 rounded-full mx-auto border-4 border-black/5 dark:border-white/10 shadow-lg" referrerPolicy="no-referrer" />
              <div>
                <h3 className="text-xl font-bold text-black dark:text-white">{selectedProfile.displayName}</h3>
                <p className="text-sm text-slate-500">ID: {selectedProfile.customId}</p>
              </div>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div className="bg-slate-50 dark:bg-white/5 p-3 rounded-2xl">
                  <p className="text-slate-400 text-xs font-bold uppercase tracking-widest">Nơi ở</p>
                  <p className="font-semibold text-black dark:text-white">{selectedProfile.location || "Chưa cập nhật"}</p>
                </div>
                <div className="bg-slate-50 dark:bg-white/5 p-3 rounded-2xl">
                  <p className="text-slate-400 text-xs font-bold uppercase tracking-widest">Chuỗi lửa</p>
                  <p className="font-semibold flex items-center justify-center gap-1 text-black dark:text-white">
                    <Flame className="w-4 h-4 text-orange-500" /> {selectedProfile.streakCount || 0}
                  </p>
                </div>
              </div>
              <p className="text-xs text-slate-400 italic">"Học tập là chìa khóa của thành công"</p>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Messaging;
