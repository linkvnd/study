import React, { useState, useEffect } from 'react';
import { auth, onAuthStateChanged, db, doc, getDoc } from './firebase';
import Auth from './components/Auth';
import ChatAI from './components/ChatAI';
import SakuraEffect from './components/SakuraEffect';
import { motion, AnimatePresence } from 'motion/react';
import { LogOut, Bot, User, Loader2 } from 'lucide-react';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

const App: React.FC = () => {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [darkMode] = useState(localStorage.getItem('darkMode') === 'true');

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (u) => {
      if (u) {
        const userDoc = await getDoc(doc(db, 'users', u.uid));
        if (userDoc.exists()) {
          setUser(userDoc.data());
        }
      } else {
        setUser(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white dark:bg-black">
        <div className="w-16 h-16 border-4 border-black dark:border-white border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <SakuraEffect />
        <Auth />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-white dark:bg-black flex flex-col relative overflow-hidden transition-colors duration-300">
      <SakuraEffect />
      <ToastContainer position="top-right" autoClose={3000} theme={darkMode ? 'dark' : 'light'} />

      {/* Header */}
      <header className="bg-white/80 dark:bg-black/80 backdrop-blur-md border-b border-black/5 dark:border-white/10 p-4 flex items-center justify-between z-20">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-black dark:bg-white rounded-2xl flex items-center justify-center shadow-xl shadow-black/10 dark:shadow-white/5">
            <Loader2 className="w-6 h-6 text-white dark:text-black" />
          </div>
          <div>
            <h1 className="text-xl font-black text-black dark:text-white tracking-tighter">AI STUDY</h1>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Gia Bảo K24</p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="hidden sm:flex items-center gap-3 px-3 py-1.5 bg-slate-50 dark:bg-white/5 rounded-2xl border border-black/5 dark:border-white/10">
            <img 
              src={user.photoURL || 'https://picsum.photos/seed/user/100/100'} 
              className="w-6 h-6 rounded-full border border-white dark:border-black shadow-sm" 
              referrerPolicy="no-referrer" 
            />
            <span className="text-xs font-bold text-black dark:text-white truncate max-w-[100px]">{user.displayName}</span>
          </div>
          <button 
            onClick={() => auth.signOut()} 
            className="p-2.5 bg-red-50 dark:bg-red-500/10 text-red-500 rounded-2xl hover:bg-red-100 dark:hover:bg-red-500/20 transition-all shadow-sm"
            title="Đăng xuất"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 relative z-10 overflow-hidden flex flex-col">
        <ChatAI />
      </main>
    </div>
  );
};

export default App;
