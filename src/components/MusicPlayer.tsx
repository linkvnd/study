import React, { useState, useEffect, useRef } from 'react';
import { db, collection, onSnapshot, storage, ref, uploadBytes, getDownloadURL, addDoc } from '../firebase';
import { Music, Play, Pause, SkipForward, SkipBack, Volume2, ListMusic, X, Upload, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { toast } from 'react-toastify';

const MusicPlayer: React.FC<{ isAdmin?: boolean }> = ({ isAdmin }) => {
  const [songs, setSongs] = useState<any[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [showList, setShowList] = useState(false);
  const [uploading, setUploading] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, 'music'), (snapshot) => {
      setSongs(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (isPlaying && songs.length > 0) {
      audioRef.current?.play().catch(e => {
        console.error("Playback Error:", e);
        setIsPlaying(false);
      });
    } else {
      audioRef.current?.pause();
    }
  }, [isPlaying, currentIndex, songs.length]);

  const handleMusicUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    const toastId = toast.loading("Đang tải nhạc lên hệ thống...");
    try {
      const storageRef = ref(storage, `music/${Date.now()}_${file.name}`);
      await uploadBytes(storageRef, file);
      const url = await getDownloadURL(storageRef);
      await addDoc(collection(db, 'music'), {
        title: file.name.replace(/\.[^/.]+$/, ""), // Remove any extension
        url,
        uploadedBy: 'Admin',
        timestamp: new Date().toISOString()
      });
      toast.update(toastId, { render: "Tải nhạc lên thành công! 🔥", type: "success", isLoading: false, autoClose: 3000 });
    } catch (error) {
      console.error("Music Upload Error:", error);
      toast.update(toastId, { render: "Lỗi tải nhạc. Vui lòng thử lại.", type: "error", isLoading: false, autoClose: 3000 });
    } finally {
      setUploading(false);
      e.target.value = ''; // Reset input
    }
  };

  const nextSong = () => {
    if (songs.length === 0) return;
    setCurrentIndex((prev) => (prev + 1) % songs.length);
  };

  const currentSong = songs[currentIndex];

  const handleTogglePlay = () => {
    if (songs.length === 0) {
      toast.info("Chưa có nhạc nào được tải lên! 🔥");
      return;
    }
    setIsPlaying(!isPlaying);
  };

  return (
    <div className="fixed bottom-24 right-6 z-50 flex items-center gap-3">
      <AnimatePresence>
        {isPlaying && currentSong && (
          <motion.div 
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 'auto', opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            className="glass px-4 py-2 rounded-2xl shadow-xl flex items-center gap-3 overflow-hidden whitespace-nowrap"
          >
            <div className="w-8 h-8 bg-black/5 dark:bg-white/10 rounded-lg flex items-center justify-center animate-pulse">
              <Music className="w-4 h-4 text-black dark:text-white" />
            </div>
            <div>
              <p className="text-xs font-bold text-black dark:text-white max-w-[120px] truncate">{currentSong.title}</p>
              <p className="text-[10px] text-slate-500 font-medium uppercase tracking-wider">Đang phát...</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="relative">
        <button 
          onClick={handleTogglePlay}
          className={`w-14 h-14 rounded-full flex items-center justify-center shadow-2xl transition-all hover:scale-110 active:scale-95 ${
            isPlaying ? 'bg-black text-white dark:bg-white dark:text-black' : 'bg-white text-black dark:bg-black dark:text-white border border-black/10 dark:border-white/10'
          }`}
        >
          {isPlaying ? <Pause className="w-6 h-6" /> : <Play className="w-6 h-6 ml-1" />}
        </button>
        
        <button 
          onClick={() => setShowList(!showList)}
          className="absolute -top-2 -right-2 w-7 h-7 bg-white dark:bg-black shadow-lg rounded-full flex items-center justify-center text-slate-400 hover:text-black dark:hover:text-white transition-colors border border-black/5 dark:border-white/5"
        >
          <ListMusic className="w-4 h-4" />
        </button>
      </div>

      {currentSong && (
        <audio 
          ref={audioRef} 
          src={currentSong.url} 
          onEnded={nextSong}
        />
      )}

      <AnimatePresence>
        {showList && (
          <motion.div 
            initial={{ opacity: 0, y: 20, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.9 }}
            className="absolute bottom-20 right-0 w-64 bg-white dark:bg-black rounded-3xl shadow-2xl border border-black/5 dark:border-white/10 overflow-hidden z-50"
          >
            <div className="p-4 border-b border-black/5 dark:border-white/10 flex items-center justify-between bg-slate-50 dark:bg-white/5">
              <h3 className="font-bold text-sm text-black dark:text-white">Danh sách nhạc</h3>
              <button onClick={() => setShowList(false)} className="p-1 hover:bg-slate-200 dark:hover:bg-white/10 rounded-full">
                <X className="w-4 h-4 text-black dark:text-white" />
              </button>
            </div>
            <div className="max-h-64 overflow-y-auto p-2">
              {songs.map((song, i) => (
                <button 
                  key={song.id}
                  onClick={() => { setCurrentIndex(i); setIsPlaying(true); }}
                  className={`w-full flex items-center gap-3 p-3 rounded-xl transition-all text-left ${
                    currentIndex === i ? 'bg-black text-white dark:bg-white dark:text-black' : 'hover:bg-slate-50 dark:hover:bg-white/5 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <Music className="w-4 h-4 flex-shrink-0" />
                  <span className="text-xs font-medium truncate">{song.title}</span>
                </button>
              ))}
              {songs.length === 0 && (
                <p className="text-center text-xs text-slate-400 py-4 italic">Chưa có nhạc nào</p>
              )}
              
              {isAdmin && (
                <div className="p-2 border-t border-black/5 dark:border-white/10 mt-2">
                  <label className="w-full flex items-center justify-center gap-2 p-3 bg-black/5 dark:bg-white/5 rounded-xl text-xs font-bold text-slate-500 hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer transition-all">
                    {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                    {uploading ? "Đang tải..." : "Tải nhạc lên"}
                    <input type="file" className="hidden" onChange={handleMusicUpload} disabled={uploading} />
                  </label>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default MusicPlayer;
