import React, { useState, useEffect } from 'react';
import { db, auth, doc, updateDoc, onSnapshot, storage, ref, uploadBytes, getDownloadURL } from '../firebase';
import { User, MapPin, Calendar, Hash, Save, Camera, CheckCircle2, ShieldCheck } from 'lucide-react';
import { motion } from 'motion/react';
import { toast } from 'react-toastify';

const Profile: React.FC = () => {
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    displayName: '',
    birthDate: '',
    location: '',
    photoURL: ''
  });

  useEffect(() => {
    if (!auth.currentUser) return;
    const unsubscribe = onSnapshot(doc(db, 'users', auth.currentUser.uid), (doc) => {
      if (doc.exists()) {
        const data = doc.data();
        setProfile(data);
        setFormData({
          displayName: data.displayName || '',
          birthDate: data.birthDate || '',
          location: data.location || '',
          photoURL: data.photoURL || ''
        });
      }
    });
    return () => unsubscribe();
  }, []);

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !auth.currentUser) return;

    setLoading(true);
    const toastId = toast.loading("Đang cập nhật ảnh đại diện...");
    try {
      const storageRef = ref(storage, `avatars/${auth.currentUser.uid}`);
      await uploadBytes(storageRef, file);
      const url = await getDownloadURL(storageRef);
      
      // Update DB immediately
      await updateDoc(doc(db, 'users', auth.currentUser.uid), { photoURL: url });
      
      setFormData({ ...formData, photoURL: url });
      toast.update(toastId, { render: "Đã cập nhật ảnh đại diện! 🔥", type: "success", isLoading: false, autoClose: 3000 });
    } catch (error) {
      console.error("Avatar Upload Error:", error);
      toast.update(toastId, { render: "Lỗi tải ảnh đại diện.", type: "error", isLoading: false, autoClose: 3000 });
    } finally {
      setLoading(false);
      e.target.value = ''; // Reset input
    }
  };

  const handleUpdate = async () => {
    if (!auth.currentUser) return;
    setLoading(true);
    try {
      await updateDoc(doc(db, 'users', auth.currentUser.uid), formData);
      toast.success("Cập nhật thông tin thành công!");
    } catch (error) {
      console.error("Update Error:", error);
      toast.error("Đã xảy ra lỗi khi cập nhật.");
    } finally {
      setLoading(false);
    }
  };

  if (!profile) return null;

  return (
    <div className="flex flex-col h-full p-6 space-y-8 bg-white dark:bg-black overflow-y-auto">
      <div className="text-center space-y-4">
        <div className="relative inline-block">
          <img 
            src={formData.photoURL || 'https://picsum.photos/seed/user/200/200'} 
            className="w-32 h-32 rounded-full border-4 border-black/5 dark:border-white/10 shadow-xl object-cover" 
            referrerPolicy="no-referrer"
          />
          <label className="absolute bottom-0 right-0 p-2 bg-black dark:bg-white text-white dark:text-black rounded-full shadow-lg border-2 border-white dark:border-black cursor-pointer hover:scale-110 transition-transform">
            <Camera className="w-5 h-5" />
            <input type="file" accept="image/*" className="hidden" onChange={handleAvatarChange} />
          </label>
        </div>
        <div>
          <h2 className="text-2xl font-bold text-black dark:text-white">{profile.displayName}</h2>
          <p className="text-slate-500 flex items-center justify-center gap-1 text-sm">
            <Hash className="w-4 h-4" /> ID: {profile.customId}
          </p>
        </div>
      </div>

      <div className="glass p-8 rounded-[2.5rem] space-y-6">
        <div className="flex items-center gap-2 text-black dark:text-white font-bold text-sm uppercase tracking-wider mb-2">
          <User className="w-5 h-5" /> Thông tin cá nhân
        </div>

        <div className="grid gap-6">
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-400 uppercase ml-1">Họ và tên</label>
            <div className="relative">
              <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input 
                value={formData.displayName}
                onChange={(e) => setFormData({...formData, displayName: e.target.value})}
                className="w-full pl-12 pr-4 py-4 bg-slate-50 dark:bg-white/5 border border-black/5 dark:border-white/10 rounded-2xl focus:ring-2 ring-black/5 dark:ring-white/5 focus:border-black dark:focus:border-white transition-all text-black dark:text-white"
                placeholder="Nhập họ tên của bạn"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-400 uppercase ml-1">Ngày sinh</label>
            <div className="relative">
              <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input 
                type="date"
                value={formData.birthDate}
                onChange={(e) => setFormData({...formData, birthDate: e.target.value})}
                className="w-full pl-12 pr-4 py-4 bg-slate-50 dark:bg-white/5 border border-black/5 dark:border-white/10 rounded-2xl focus:ring-2 ring-black/5 dark:ring-white/5 focus:border-black dark:focus:border-white transition-all text-black dark:text-white"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-400 uppercase ml-1">Nơi ở</label>
            <div className="relative">
              <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <select 
                value={formData.location}
                onChange={(e) => setFormData({...formData, location: e.target.value})}
                className="w-full pl-12 pr-4 py-4 bg-slate-50 dark:bg-white/5 border border-black/5 dark:border-white/10 rounded-2xl focus:ring-2 ring-black/5 dark:ring-white/5 focus:border-black dark:focus:border-white transition-all text-black dark:text-white appearance-none"
              >
                <option value="">Chọn nơi ở</option>
                <option value="Hà Nội">Hà Nội</option>
                <option value="TP. Hồ Chí Minh">TP. Hồ Chí Minh</option>
                <option value="Đà Nẵng">Đà Nẵng</option>
                <option value="Cần Thơ">Cần Thơ</option>
                <option value="Hải Phòng">Hải Phòng</option>
                <option value="Khác">Khác</option>
              </select>
            </div>
          </div>
        </div>

        <button 
          onClick={handleUpdate}
          disabled={loading}
          className="w-full py-4 bg-black dark:bg-white text-white dark:text-black rounded-2xl font-bold transition-all shadow-lg hover:opacity-90 flex items-center justify-center gap-2"
        >
          {loading ? <div className="w-6 h-6 border-2 border-current border-t-transparent rounded-full animate-spin" /> : 
           <><Save className="w-5 h-5" /> Lưu thay đổi</>}
        </button>
      </div>

      <div className="bg-slate-50 dark:bg-white/5 border border-black/5 dark:border-white/10 p-6 rounded-[2rem] flex items-center gap-4">
        <div className="p-3 bg-black dark:bg-white text-white dark:text-black rounded-2xl shadow-lg">
          <ShieldCheck className="w-8 h-8" />
        </div>
        <div>
          <p className="font-bold text-black dark:text-white">Tài khoản đã xác minh</p>
          <p className="text-xs text-slate-500">Tài khoản của bạn được bảo mật bởi Google và Firebase.</p>
        </div>
      </div>
    </div>
  );
};

export default Profile;
