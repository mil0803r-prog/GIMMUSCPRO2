import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Mail, Lock, User, Dumbbell, ArrowRight, Eye, EyeOff, Sparkles, CheckCircle2 } from 'lucide-react';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  updateProfile,
  setPersistence,
  browserLocalPersistence,
  signInWithPopup,
  getRedirectResult
} from 'firebase/auth';
import { doc, setDoc, serverTimestamp, getDoc } from 'firebase/firestore';
import { googleProvider } from '../firebase';

interface AuthViewProps {
  onAuthSuccess: (uid: string) => void;
  bodyType: 'ecto' | 'meso';
}

export const AuthView: React.FC<AuthViewProps> = ({ onAuthSuccess, bodyType }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [rememberMe, setRememberMe] = useState(true);

  React.useEffect(() => {
    // No longer using redirect result as we switched to popup
  }, []);

  const accentColor = bodyType === 'ecto' ? 'text-green-primary' : 'text-blue-accent';
  const bgAccent = bodyType === 'ecto' ? 'bg-green-primary' : 'bg-blue-accent';
  const glowAccent = bodyType === 'ecto' ? 'glow-green' : 'glow-blue';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      if (rememberMe) {
        await setPersistence(auth, browserLocalPersistence);
      }

      if (isLogin) {
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        onAuthSuccess(userCredential.user.uid);
      } else {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        await updateProfile(userCredential.user, { displayName: name });
        
        // Create user profile in Firestore
        try {
          await setDoc(doc(db, 'users', userCredential.user.uid), {
            uid: userCredential.user.uid,
            email,
            name,
            bodyType,
            plan: 'basic',
            units: 'kg',
            createdAt: serverTimestamp()
          });
        } catch (fsErr) {
          handleFirestoreError(fsErr, OperationType.WRITE, `users/${userCredential.user.uid}`);
        }

        onAuthSuccess(userCredential.user.uid);
      }
    } catch (err: any) {
      console.error('Auth error:', err);
      if (err.code === 'auth/wrong-password' || err.code === 'auth/user-not-found' || err.code === 'auth/invalid-credential') {
        setError('Correo o contraseña incorrectos. Por favor, verifica tus datos.');
      } else if (err.code === 'auth/email-already-in-use') {
        setError('Este correo ya está registrado.');
      } else if (err.code === 'auth/weak-password') {
        setError('La contraseña debe tener al menos 6 caracteres.');
      } else if (err.code === 'auth/operation-not-allowed') {
        setError('El inicio de sesión con correo está desactivado. Por favor, actívalo en tu consola de Firebase o usa el botón de Google.');
      } else {
        setError(`Error: ${err.message || 'Ocurrió un error inesperado. Inténtalo de nuevo.'}`);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setLoading(true);
    setError(null);
    try {
      await setPersistence(auth, browserLocalPersistence);
      const result = await signInWithPopup(auth, googleProvider);
      const user = result.user;
      
      // Check if user profile exists, if not create it
      const userDoc = await getDoc(doc(db, 'users', user.uid));
      if (!userDoc.exists()) {
        await setDoc(doc(db, 'users', user.uid), {
          uid: user.uid,
          email: user.email,
          name: user.displayName || 'GUERRERO',
          bodyType,
          plan: 'basic',
          units: 'kg',
          createdAt: serverTimestamp()
        });
      }
      onAuthSuccess(user.uid);
    } catch (err: any) {
      console.error('Google Auth error:', err);
      if (err.code === 'auth/unauthorized-domain') {
        setError(`Dominio no autorizado (${window.location.hostname}). Por favor, añade este dominio a la consola de Firebase.`);
      } else {
        setError('Error al iniciar sesión con Google. Inténtalo de nuevo.');
      }
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-bg flex items-center justify-center p-6 relative overflow-hidden">
      {/* Background Hero Image */}
      <div 
        className="absolute inset-0 z-0"
        style={{
          background: `linear-gradient(180deg, rgba(8,8,16,0.9) 0%, rgba(8,8,16,0.75) 30%, rgba(8,8,16,0.92) 60%, rgba(8,8,16,0.99) 95%, #080810 100%), url('https://wallpapers.com/images/hd/muscular-man-in-gym-showcasing-physique-2nyhc9ohalra1trf.jpg') center center / cover no-repeat`
        }}
      />

      {/* Cap Branding Overlay (Simulated) */}
      <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden">
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.8 }}
          transition={{ delay: 1 }}
          className="absolute top-[27.5%] left-[51.2%] -translate-x-1/2 -translate-y-1/2 rotate-[-4deg]"
        >
          <span className="font-display text-[9px] font-black tracking-[0.4em] text-white/60 uppercase whitespace-nowrap select-none drop-shadow-[0_0_8px_rgba(255,255,255,0.3)]">
            MUSC GIM PRO
          </span>
        </motion.div>
      </div>
      
      {/* Background Elements Overlay */}
      <div className={`absolute top-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full opacity-15 blur-[120px] ${bgAccent} z-0`} />
      <div className={`absolute bottom-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full opacity-15 blur-[120px] ${bgAccent} z-0`} />

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md z-10"
      >
        <div className="text-center mb-10">
          <motion.div 
            initial={{ scale: 0.8 }}
            animate={{ scale: 1 }}
            className={`inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-green-primary border border-white/10 mb-6 glow-green`}
          >
            <Dumbbell className={`w-8 h-8 text-white`} strokeWidth={2.5} />
          </motion.div>
          <h1 className="font-display text-3xl font-black tracking-widest text-white mb-2 uppercase">
            MUSC GIM<span className="text-green-primary"> PRO</span>
          </h1>
          <p className="text-text-secondary font-mono text-xs tracking-widest uppercase">
            {isLogin ? 'Bienvenido de nuevo' : 'Crea tu cuenta profesional'}
          </p>
        </div>

        <div className="glass-card p-8 rounded-3xl border border-white/10 relative overflow-hidden">
          <form onSubmit={handleSubmit} className="space-y-6">
            <AnimatePresence mode="wait">
              {!isLogin && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="space-y-2"
                >
                  <label className="text-[10px] font-mono font-bold text-text-secondary tracking-widest uppercase ml-1">Nombre Completo</label>
                  <div className="relative group">
                    <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-text-secondary group-focus-within:text-white transition-colors" />
                    <input 
                      type="text" 
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Tu nombre"
                      className="w-full bg-white/5 border border-white/10 rounded-xl py-3.5 pl-12 pr-4 text-white placeholder:text-white/20 focus:outline-none focus:border-white/30 transition-all"
                    />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="space-y-2">
              <label className="text-[10px] font-mono font-bold text-text-secondary tracking-widest uppercase ml-1">Correo Electrónico</label>
              <div className="relative group">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-text-secondary group-focus-within:text-white transition-colors" />
                <input 
                  type="email" 
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="ejemplo@correo.com"
                  className="w-full bg-white/5 border border-white/10 rounded-xl py-3.5 pl-12 pr-4 text-white placeholder:text-white/20 focus:outline-none focus:border-white/30 transition-all"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-mono font-bold text-text-secondary tracking-widest uppercase ml-1">Contraseña</label>
              <div className="relative group">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-text-secondary group-focus-within:text-white transition-colors" />
                <input 
                  type={showPassword ? "text" : "password"} 
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-white/5 border border-white/10 rounded-xl py-3.5 pl-12 pr-12 text-white placeholder:text-white/20 focus:outline-none focus:border-white/30 transition-all"
                />
                <button 
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-text-secondary hover:text-white transition-colors"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between px-1">
              <label className="flex items-center gap-2 cursor-pointer group">
                <div 
                  onClick={() => setRememberMe(!rememberMe)}
                  className={`w-4 h-4 rounded border flex items-center justify-center transition-all ${rememberMe ? bgAccent + ' border-transparent' : 'border-white/20 group-hover:border-white/40'}`}
                >
                  {rememberMe && <CheckCircle2 size={12} className="text-bg" />}
                </div>
                <span className="text-[10px] font-mono text-text-secondary tracking-wider uppercase group-hover:text-white transition-colors">Recordarme</span>
              </label>
              {isLogin && (
                <button type="button" className={`text-[10px] font-mono tracking-wider uppercase ${accentColor} hover:brightness-125 transition-all`}>
                  ¿Olvidaste tu contraseña?
                </button>
              )}
            </div>

            <AnimatePresence>
              {error && (
                <motion.div 
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="bg-red-500/10 border border-red-500/20 rounded-xl p-3 text-center"
                >
                  <p className="text-red-400 text-xs font-medium">{error}</p>
                </motion.div>
              )}
            </AnimatePresence>

            <button 
              type="submit"
              disabled={loading}
              className={`w-full py-4 rounded-xl font-display font-black tracking-[0.2em] text-bg flex items-center justify-center gap-2 transition-all active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed ${bgAccent} ${glowAccent}`}
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-bg/30 border-t-bg rounded-full animate-spin" />
              ) : (
                <>
                  {isLogin ? 'INICIAR SESIÓN' : 'REGISTRARSE'}
                  <ArrowRight size={18} />
                </>
              )}
            </button>

            <div className="relative my-6">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-white/5"></div>
              </div>
              <div className="relative flex justify-center text-[10px] uppercase font-mono tracking-widest">
                <span className="bg-bg px-4 text-text-muted">O continúa con</span>
              </div>
            </div>

            <button 
              type="button"
              onClick={handleGoogleSignIn}
              disabled={loading}
              className="w-full py-4 rounded-xl bg-white/5 border border-white/10 text-white font-display font-black tracking-[0.2em] flex items-center justify-center gap-3 hover:bg-white/10 transition-all active:scale-[0.98] disabled:opacity-50"
            >
              <img src="https://www.gstatic.com/firebase/anonymous-scan.png" className="w-5 h-5 hidden" alt="" />
              <svg className="w-5 h-5" viewBox="0 0 24 24">
                <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="currentColor" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="currentColor" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" />
                <path fill="currentColor" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
              </svg>
              CONTINUAR CON GOOGLE
            </button>
          </form>

          <div className="mt-8 pt-6 border-t border-white/5 text-center">
            <p className="text-text-secondary text-xs font-medium mb-4">
              {isLogin ? '¿No tienes una cuenta?' : '¿Ya tienes una cuenta?'}
            </p>
            <button 
              onClick={() => setIsLogin(!isLogin)}
              className="w-full py-3 rounded-xl bg-white/5 border border-white/10 text-white text-xs font-bold tracking-widest uppercase hover:bg-white/10 transition-all"
            >
              {isLogin ? 'Crear Cuenta Nueva' : 'Volver al Inicio de Sesión'}
            </button>
          </div>
        </div>

        <p className="mt-8 text-center text-text-secondary text-[10px] font-mono tracking-widest uppercase opacity-50">
          Al continuar, aceptas nuestros términos y condiciones
        </p>
      </motion.div>
    </div>
  );
};
