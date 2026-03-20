import React, { useState, useEffect } from 'react';
import { db, collection, addDoc, onSnapshot, doc, updateDoc, storage, ref, uploadBytes, getDownloadURL, deleteDoc } from '../firebase';
import { Shield, MessageSquare, Music, Brain, Users, Save, Trash2, Plus, Upload, Loader2, CheckCircle2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { toast } from 'react-toastify';

const Admin: React.FC = () => {
  const [settings, setSettings] = useState<any>({ messagingEnabled: true, chatTabName: 'Cộng Đồng' });
  const [users, setUsers] = useState<any[]>([]);
  const [music, setMusic] = useState<any[]>([]);
  const [puzzles, setPuzzles] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'settings' | 'users' | 'music' | 'puzzles'>('settings');

  // New Puzzle State
  const [newPuzzle, setNewPuzzle] = useState({ question: '', answer: '', hint: '' });

  useEffect(() => {
    const unsubscribeSettings = onSnapshot(doc(db, 'settings', 'global'), (doc) => {
      if (doc.exists()) setSettings(doc.data());
    });
    const unsubscribeUsers = onSnapshot(collection(db, 'users'), (snapshot) => {
      setUsers(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });
    const unsubscribeMusic = onSnapshot(collection(db, 'music'), (snapshot) => {
      setMusic(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });
    const unsubscribePuzzles = onSnapshot(collection(db, 'puzzles'), (snapshot) => {
      setPuzzles(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    return () => {
      unsubscribeSettings();
      unsubscribeUsers();
      unsubscribeMusic();
      unsubscribePuzzles();
    };
  }, []);

  const handleUpdateSettings = async () => {
    setLoading(true);
    try {
      await updateDoc(doc(db, 'settings', 'global'), settings);
      toast.success("Cập nhật cài đặt thành công!");
    } catch (error) {
      console.error("Settings Error:", error);
      toast.error("Lỗi cập nhật cài đặt.");
    } finally {
      setLoading(false);
    }
  };

  const handleMusicUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setLoading(true);
    try {
      const storageRef = ref(storage, `music/${Date.now()}_${file.name}`);
      await uploadBytes(storageRef, file);
      const url = await getDownloadURL(storageRef);
      await addDoc(collection(db, 'music'), {
        title: file.name.replace('.mp3', ''),
        url,
        uploadedBy: 'Admin',
        timestamp: new Date().toISOString()
      });
      toast.success("Tải nhạc lên thành công!");
    } catch (error) {
      console.error("Music Upload Error:", error);
      toast.error("Lỗi tải nhạc.");
    } finally {
      setLoading(false);
    }
  };

  const handleAddPuzzle = async () => {
    if (!newPuzzle.question || !newPuzzle.answer) return;
    setLoading(true);
    try {
      await addDoc(collection(db, 'puzzles'), newPuzzle);
      setNewPuzzle({ question: '', answer: '', hint: '' });
      toast.success("Thêm câu đố thành công!");
    } catch (error) {
      console.error("Puzzle Error:", error);
      toast.error("Lỗi thêm câu đố.");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (coll: string, id: string) => {
    if (window.confirm("Bạn có chắc chắn muốn xóa?")) {
      await deleteDoc(doc(db, coll, id));
      toast.info("Đã xóa.");
    }
  };

  return (
    <div className="flex flex-col h-full bg-white dark:bg-black overflow-hidden">
      <div className="p-6 bg-white dark:bg-black border-b border-black/5 dark:border-white/10 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-black dark:bg-white rounded-xl flex items-center justify-center">
            <Shield className="w-6 h-6 text-white dark:text-black" />
          </div>
          <div>
            <h2 className="font-bold text-black dark:text-white">Quản Lý Hệ Thống</h2>
            <p className="text-xs text-slate-500">Admin Dashboard</p>
          </div>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        <div className="w-20 md:w-64 bg-white dark:bg-black border-r border-black/5 dark:border-white/10 p-4 space-y-2">
          {[
            { id: 'settings', icon: MessageSquare, label: 'Cài đặt Chat' },
            { id: 'users', icon: Users, label: 'Người dùng' },
            { id: 'music', icon: Music, label: 'Quản lý Nhạc' },
            { id: 'puzzles', icon: Brain, label: 'Câu đố' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`w-full flex items-center gap-3 p-3 rounded-2xl transition-all ${
                activeTab === tab.id ? 'bg-black dark:bg-white text-white dark:text-black shadow-xl' : 'text-slate-500 hover:bg-slate-50 dark:hover:bg-white/5'
              }`}
            >
              <tab.icon className="w-5 h-5" />
              <span className="hidden md:inline font-medium">{tab.label}</span>
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          <AnimatePresence mode="wait">
            {activeTab === 'settings' && (
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-6">
                <div className="glass p-6 rounded-[2rem] space-y-6">
                  <h3 className="font-bold text-black dark:text-white flex items-center gap-2">
                    <MessageSquare className="w-5 h-5" /> Cấu hình Nhắn tin
                  </h3>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-white/5 rounded-2xl">
                      <div>
                        <p className="font-bold text-black dark:text-white">Cho phép nhắn tin</p>
                        <p className="text-xs text-slate-500">Bật/tắt khả năng gửi tin nhắn của người dùng</p>
                      </div>
                      <button 
                        onClick={() => setSettings({...settings, messagingEnabled: !settings.messagingEnabled})}
                        className={`w-12 h-6 rounded-full transition-colors relative ${settings.messagingEnabled ? 'bg-black dark:bg-white' : 'bg-slate-300 dark:bg-white/20'}`}
                      >
                        <div className={`absolute top-1 w-4 h-4 rounded-full transition-all ${settings.messagingEnabled ? 'right-1 bg-white dark:bg-black' : 'left-1 bg-white'}`} />
                      </button>
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-400 uppercase">Tên Tab Nhắn tin</label>
                      <input 
                        value={settings.chatTabName}
                        onChange={(e) => setSettings({...settings, chatTabName: e.target.value})}
                        className="w-full p-4 bg-slate-50 dark:bg-white/5 border border-black/5 dark:border-white/10 rounded-2xl focus:ring-2 ring-black/5 dark:ring-white/5 focus:border-black dark:focus:border-white transition-all text-black dark:text-white"
                      />
                    </div>
                    <button 
                      onClick={handleUpdateSettings}
                      disabled={loading}
                      className="w-full py-4 bg-black dark:bg-white text-white dark:text-black rounded-2xl font-bold flex items-center justify-center gap-2"
                    >
                      {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <><Save className="w-5 h-5" /> Lưu cài đặt</>}
                    </button>
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'users' && (
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-4">
                <h3 className="font-bold text-black dark:text-white">Danh sách người dùng ({users.length})</h3>
                <div className="grid gap-3">
                  {users.map(user => (
                    <div key={user.id} className="bg-white dark:bg-white/5 p-4 rounded-2xl border border-black/5 dark:border-white/10 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <img src={user.photoURL || 'https://picsum.photos/seed/user/100/100'} className="w-10 h-10 rounded-full" referrerPolicy="no-referrer" />
                        <div>
                          <p className="font-bold text-black dark:text-white">{user.displayName}</p>
                          <p className="text-[10px] text-slate-400">{user.email} | ID: {user.customId}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`px-2 py-1 rounded-full text-[10px] font-bold ${user.role === 'admin' ? 'bg-black text-white dark:bg-white dark:text-black' : 'bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-400'}`}>
                          {user.role}
                        </span>
                        <button onClick={() => handleDelete('users', user.id)} className="p-2 text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-full">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}

            {activeTab === 'music' && (
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-6">
                <div className="glass p-6 rounded-[2rem] space-y-4">
                  <h3 className="font-bold text-black dark:text-white flex items-center gap-2">
                    <Music className="w-5 h-5" /> Tải nhạc hệ thống
                  </h3>
                  <label className="w-full h-32 border-2 border-dashed border-black/5 dark:border-white/10 rounded-3xl flex flex-col items-center justify-center cursor-pointer hover:border-black dark:hover:border-white transition-colors">
                    {loading ? <Loader2 className="w-8 h-8 text-black dark:text-white animate-spin" /> : <Upload className="w-8 h-8 text-slate-400 mb-2" />}
                    <p className="text-sm text-slate-500">Chọn file MP3 để tải lên</p>
                    <input type="file" accept="audio/mpeg,audio/mp3" className="hidden" onChange={handleMusicUpload} />
                  </label>
                </div>
                <div className="space-y-3">
                  {music.map(item => (
                    <div key={item.id} className="bg-white dark:bg-white/5 p-4 rounded-2xl border border-black/5 dark:border-white/10 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-black/5 dark:bg-white/10 rounded-lg text-black dark:text-white">
                          <Music className="w-4 h-4" />
                        </div>
                        <p className="font-bold text-sm text-black dark:text-white">{item.title}</p>
                      </div>
                      <button onClick={() => handleDelete('music', item.id)} className="p-2 text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-full">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}

            {activeTab === 'puzzles' && (
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-6">
                <div className="glass p-6 rounded-[2rem] space-y-4">
                  <h3 className="font-bold text-black dark:text-white flex items-center gap-2">
                    <Plus className="w-5 h-5" /> Thêm câu đố mới
                  </h3>
                  <div className="space-y-3">
                    <input 
                      placeholder="Câu hỏi"
                      value={newPuzzle.question}
                      onChange={(e) => setNewPuzzle({...newPuzzle, question: e.target.value})}
                      className="w-full p-3 bg-slate-50 dark:bg-white/5 border border-black/5 dark:border-white/10 rounded-xl text-black dark:text-white"
                    />
                    <input 
                      placeholder="Đáp án"
                      value={newPuzzle.answer}
                      onChange={(e) => setNewPuzzle({...newPuzzle, answer: e.target.value})}
                      className="w-full p-3 bg-slate-50 dark:bg-white/5 border border-black/5 dark:border-white/10 rounded-xl text-black dark:text-white"
                    />
                    <input 
                      placeholder="Gợi ý (tùy chọn)"
                      value={newPuzzle.hint}
                      onChange={(e) => setNewPuzzle({...newPuzzle, hint: e.target.value})}
                      className="w-full p-3 bg-slate-50 dark:bg-white/5 border border-black/5 dark:border-white/10 rounded-xl text-black dark:text-white"
                    />
                    <button 
                      onClick={handleAddPuzzle}
                      disabled={loading || !newPuzzle.question || !newPuzzle.answer}
                      className="w-full py-3 bg-black dark:bg-white text-white dark:text-black rounded-xl font-bold"
                    >
                      Thêm câu đố
                    </button>
                  </div>
                </div>
                <div className="space-y-3">
                  {puzzles.map(p => (
                    <div key={p.id} className="bg-white dark:bg-white/5 p-4 rounded-2xl border border-black/5 dark:border-white/10 flex items-center justify-between">
                      <div className="flex-1">
                        <p className="font-bold text-sm text-black dark:text-white line-clamp-1">{p.question}</p>
                        <p className="text-[10px] text-slate-500">Đáp án: {p.answer}</p>
                      </div>
                      <button onClick={() => handleDelete('puzzles', p.id)} className="p-2 text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-full">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};

export default Admin;
