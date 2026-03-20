import React, { useState } from 'react';
import { auth, googleProvider, signInWithPopup, db, doc, getDoc, setDoc } from '../firebase';
import ReCAPTCHA from 'react-google-recaptcha';
import { LogIn, ShieldCheck } from 'lucide-react';
import { motion } from 'motion/react';

const Auth: React.FC = () => {
  const [captchaVerified, setCaptchaVerified] = useState(false);
  const [loading, setLoading] = useState(false);
  const siteKey = process.env.RECAPTCHA_SITE_KEY || "6LeIxAcTAAAAAJcZVRqyHh71UMIEGNQ_MXjiZKhI"; // Test key

  const handleLogin = async () => {
    if (!captchaVerified) {
      alert("Vui lòng xác minh bạn không phải là robot!");
      return;
    }

    setLoading(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const user = result.user;

      // Check if user exists in Firestore
      const userDoc = await getDoc(doc(db, 'users', user.uid));
      if (!userDoc.exists()) {
        // Create new user profile
        await setDoc(doc(db, 'users', user.uid), {
          uid: user.uid,
          displayName: user.displayName,
          email: user.email,
          photoURL: user.photoURL,
          role: 'user',
          birthDate: '',
          location: '',
          streakCount: 0,
          lastCheckIn: null,
          customId: `STU-${Math.floor(Math.random() * 1000000)}`,
          notificationsEnabled: true,
          createdAt: new Date().toISOString()
        });
      }
    } catch (error) {
      console.error("Login Error:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative z-10">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass p-8 rounded-3xl max-w-md w-full text-center space-y-6"
      >
        <div className="w-20 h-20 bg-black dark:bg-white rounded-full flex items-center justify-center mx-auto">
          <ShieldCheck className="w-10 h-10 text-white dark:text-black" />
        </div>
        
        <div className="space-y-2">
          <h1 className="text-3xl font-black tracking-tighter text-black dark:text-white">AI STUDY</h1>
          <p className="text-black/50 dark:text-white/50 font-medium">Đăng nhập để bắt đầu hành trình học tập</p>
        </div>

        <div className="flex justify-center">
          <ReCAPTCHA
            sitekey={siteKey}
            onChange={(val) => setCaptchaVerified(!!val)}
          />
        </div>

        <button
          onClick={handleLogin}
          disabled={loading}
          className="w-full py-4 bg-black dark:bg-white text-white dark:text-black rounded-2xl font-semibold flex items-center justify-center gap-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-xl shadow-black/10 dark:shadow-white/5"
        >
          {loading ? (
            <div className="w-6 h-6 border-2 border-current border-t-transparent rounded-full animate-spin" />
          ) : (
            <>
              <LogIn className="w-5 h-5" />
              Đăng nhập bằng Google
            </>
          )}
        </button>

        <p className="text-xs text-black/30 dark:text-white/30 font-bold uppercase tracking-widest">
          Bảo mật bởi Firebase & Google reCAPTCHA
        </p>
      </motion.div>
    </div>
  );
};

export default Auth;
