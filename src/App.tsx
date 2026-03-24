import React, { useState, useEffect, useRef, Component, ErrorInfo, ReactNode, useCallback } from 'react';
import { 
  Dumbbell, 
  ChevronRight, 
  LayoutDashboard, 
  MessageSquare, 
  Settings, 
  CheckCircle2, 
  Flame, 
  Trophy, 
  Info, 
  ArrowLeft,
  Send,
  Plus,
  Zap,
  Clock,
  Droplets,
  Utensils,
  Lock,
  X,
  Eye,
  Trash2,
  Weight,
  Layers,
  Repeat,
  Bell,
  BellRing,
  Edit2,
  Check,
  Home,
  Activity,
  User as UserIcon,
  ChevronLeft,
  LogOut,
  Mail,
  Lock as LockIcon,
  Chrome
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  Cell
} from 'recharts';
import { INITIAL_ROUTINE } from './constants';
import { UserState, Plan, Exercise, Message, WorkoutDay, WorkoutHistory, PersonalRecord } from './types';
import { chatWithHector, generateExerciseImage } from './services/aiService';
import ReactMarkdown from 'react-markdown';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { 
  auth, 
  db, 
  googleProvider, 
  handleFirestoreError, 
  OperationType 
} from './firebase';
import { 
  onAuthStateChanged, 
  signInWithPopup, 
  signInWithRedirect,
  getRedirectResult,
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut,
  User as FirebaseUser
} from 'firebase/auth';
import { doc, getDoc, setDoc, onSnapshot, collection, query, where, orderBy, limit, getDocFromServer, writeBatch, getDocs, deleteDoc } from 'firebase/firestore';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Error Boundary Component
class ErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean, error: Error | null }> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("ErrorBoundary caught an error:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      let errorMessage = "Algo salió mal. Por favor, recarga la página.";
      let errorDetail = "";

      try {
        if (this.state.error) {
          const parsed = JSON.parse(this.state.error.message);
          if (parsed.error) {
            errorMessage = "Error de base de datos: " + parsed.error;
            errorDetail = `Operación: ${parsed.operationType} en ${parsed.path}`;
          }
        }
      } catch (e) {
        // Not a JSON error
        errorMessage = this.state.error?.message || errorMessage;
      }

      return (
        <div className="min-h-screen bg-brand-dark flex flex-col items-center justify-center p-8 text-center text-white">
          <div className="w-20 h-20 bg-red-500/20 rounded-3xl flex items-center justify-center mb-6 text-red-500">
            <X size={40} />
          </div>
          <h1 className="text-3xl font-black uppercase tracking-tighter mb-4 italic">¡UPS! ALGO SALIÓ MAL</h1>
          <p className="text-white/60 mb-8 max-w-xs mx-auto font-bold">{errorMessage}</p>
          {errorDetail && <p className="text-[10px] text-white/20 uppercase tracking-widest mb-8">{errorDetail}</p>}
          <button 
            onClick={() => window.location.reload()}
            className="btn-primary px-10 py-4"
          >
            REINTENTAR
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

function App() {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [isUserSyncing, setIsUserSyncing] = useState(true);
  const [authView, setAuthView] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const [user, setUser] = useState<UserState>(() => {
    const saved = localStorage.getItem('ectomass_user');
    const defaultStats = {
      sessions: 0,
      streak: 0,
      achievements: 0,
      xp: 0
    };
    const defaultSettings = {
      workoutTime: '08:00',
      remindersEnabled: true,
      alarmEnabled: false,
      reminderFrequency: 'daily' as const
    };

    const defaultDailyStats = {
      water: 0,
      calories: 0,
      steps: 0
    };

    if (saved) {
      const parsed = JSON.parse(saved);
      // Migration: Ensure stats and settings exist for older versions
      if (!parsed.stats) {
        parsed.stats = defaultStats;
      }
      if (!parsed.settings) {
        parsed.settings = defaultSettings;
      }
      if (!parsed.dailyStats) {
        parsed.dailyStats = defaultDailyStats;
      }
      if (!parsed.createdAt && parsed.onboarded) {
        parsed.createdAt = new Date().toISOString();
      }
      return parsed;
    }

    return {
      name: '',
      plan: 'basic',
      currentWeek: 1,
      workoutRoutine: INITIAL_ROUTINE,
      onboarded: false,
      stats: defaultStats,
      settings: defaultSettings,
      dailyStats: defaultDailyStats
    };
  });

  const userRef = useRef(user);
  useEffect(() => {
    userRef.current = user;
  }, [user]);

  const [view, setView] = useState<'dashboard' | 'routine' | 'plans' | 'chat' | 'profile'>('dashboard');
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [workoutHistory, setWorkoutHistory] = useState<WorkoutHistory[]>([]);
  const [personalRecords, setPersonalRecords] = useState<PersonalRecord[]>([]);

  // Auth Listener
  useEffect(() => {
    // Test connection to Firestore on boot
    const testConnection = async () => {
      try {
        await getDocFromServer(doc(db, 'test', 'connection'));
      } catch (error) {
        if (error instanceof Error && error.message.includes('the client is offline')) {
          console.error("Please check your Firebase configuration.");
        }
      }
    };
    testConnection();

    const unsubscribe = onAuthStateChanged(auth, (fUser) => {
      setFirebaseUser(fUser);
      setIsAuthReady(true);
      if (!fUser) setIsUserSyncing(false);
    });

    // Handle redirect result
    getRedirectResult(auth).catch((error) => {
      console.error("Error en redirección de Google:", error);
      setAuthError("Error al volver de Google: " + error.message);
    });

    return () => unsubscribe();
  }, []);

  // Sync User Data, History and Records from Firestore
  useEffect(() => {
    if (!firebaseUser) return;

    setIsUserSyncing(true);
    const userRef = doc(db, 'users', firebaseUser.uid);
    const unsubUser = onSnapshot(userRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.data();
        setUser(prev => ({
          ...prev,
          ...data,
          createdAt: data.createdAt || prev.createdAt || new Date().toISOString(),
          onboarded: data.onboarded ?? prev.onboarded
        }));
      }
      setIsUserSyncing(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, `users/${firebaseUser.uid}`);
      setIsUserSyncing(false);
    });

    const historyRef = collection(db, 'users', firebaseUser.uid, 'history');
    const qHistory = query(historyRef, orderBy('date', 'desc'), limit(50));
    const unsubHistory = onSnapshot(qHistory, (snapshot) => {
      const history = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as WorkoutHistory));
      setWorkoutHistory(history);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, `users/${firebaseUser.uid}/history`);
    });

    const recordsRef = collection(db, 'users', firebaseUser.uid, 'records');
    const unsubRecords = onSnapshot(recordsRef, (snapshot) => {
      const records = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as PersonalRecord));
      setPersonalRecords(records);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, `users/${firebaseUser.uid}/records`);
    });

    return () => {
      unsubUser();
      unsubHistory();
      unsubRecords();
    };
  }, [firebaseUser]);

  // Handle Auth Actions
  const handleGoogleLogin = async () => {
    setIsLoading(true);
    setAuthError('');
    try {
      // Usamos redirect en lugar de popup para máxima compatibilidad con celulares
      await signInWithRedirect(auth, googleProvider);
    } catch (error: any) {
      setAuthError(error.message);
      setIsLoading(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setAuthError('');
    try {
      if (authView === 'login') {
        await signInWithEmailAndPassword(auth, email, password);
      } else {
        const { user: newUser } = await createUserWithEmailAndPassword(auth, email, password);
        // Initialize Firestore profile
        const userRef = doc(db, 'users', newUser.uid);
        await setDoc(userRef, {
          uid: newUser.uid,
          email: newUser.email,
          createdAt: new Date().toISOString(),
          onboarded: false,
          stats: { sessions: 0, streak: 0, achievements: 0, xp: 0 },
          settings: { workoutTime: '08:00', remindersEnabled: true, alarmEnabled: false, reminderFrequency: 'daily' },
          dailyStats: { water: 0, calories: 0, steps: 0 }
        });
      }
    } catch (error: any) {
      setAuthError(error.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      setView('dashboard');
    } catch (error: any) {
      console.error('Logout error:', error);
    }
  };

  const handleUpdateUser = useCallback(async (updates: Partial<UserState> | ((prev: UserState) => UserState)) => {
    setUser(prev => {
      const newUser = typeof updates === 'function' ? updates(prev) : { ...prev, ...updates };
      
      // Sync to Firestore
      if (firebaseUser && newUser.onboarded) {
        const docRef = doc(db, 'users', firebaseUser.uid);
        setDoc(docRef, {
          ...newUser,
          uid: firebaseUser.uid,
          email: firebaseUser.email
        }, { merge: true }).catch(err => console.error('Error updating user in Firestore:', err));
      }
      
      return newUser;
    });
  }, [firebaseUser]);

  const getMonday = (d: Date) => {
    const date = new Date(d);
    const day = date.getDay();
    const diff = date.getDate() - day + (day === 0 ? -6 : 1);
    return new Date(date.setDate(diff));
  };

  const selectedDayIndex = (selectedDate.getDay() + 6) % 7;
  
  const handleSetSelectedDayIndex = (index: number) => {
    const currentMonday = getMonday(selectedDate);
    const newDate = new Date(currentMonday);
    newDate.setDate(currentMonday.getDate() + index);
    setSelectedDate(newDate);
  };

  const [isAddingExercise, setIsAddingExercise] = useState(false);
  const [guideExercise, setGuideExercise] = useState<Exercise | null>(null);
  const [isFinishing, setIsFinishing] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'info' } | null>(null);
  const [confirmModal, setConfirmModal] = useState<{ 
    message: string; 
    onConfirm: () => void; 
    confirmText?: string;
    cancelText?: string;
  } | null>(null);

  const showToast = (message: string, type: 'success' | 'info' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  useEffect(() => {
    localStorage.setItem('ectomass_user', JSON.stringify(user));
  }, [user]);

  if (!isAuthReady || (firebaseUser && isUserSyncing)) {
    return (
      <div className="min-h-screen bg-brand-dark flex flex-col items-center justify-center p-6 text-center">
        <motion.div 
          animate={{ rotate: 360 }}
          transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
          className="w-16 h-16 border-4 border-brand-primary border-t-transparent rounded-full mb-6"
        />
        <h2 className="text-2xl font-black uppercase tracking-widest italic">Cargando...</h2>
      </div>
    );
  }

  if (!firebaseUser) {
    return (
      <LoginView 
        view={authView} 
        setView={setAuthView} 
        email={email} 
        setEmail={setEmail} 
        password={password} 
        setPassword={setPassword} 
        error={authError} 
        onEmailAuth={handleEmailAuth} 
        onGoogleAuth={handleGoogleLogin} 
        isLoading={isLoading}
      />
    );
  }

    if (!user.onboarded) {
    return <OnboardingView onComplete={(name, plan) => {
      handleUpdateUser({ 
        name, 
        plan, 
        onboarded: true,
        createdAt: user.createdAt || new Date().toISOString(),
        stats: { sessions: 0, streak: 0, achievements: 0, xp: 0 },
        settings: { workoutTime: '08:00', remindersEnabled: true, alarmEnabled: false, reminderFrequency: 'daily' as const },
        dailyStats: { water: 0, calories: 0, steps: 0 }
      });
    }} />;
  }

  const handleToggleExercise = async (dayId: string, exerciseId: string) => {
    if (!firebaseUser) return;

    const dateKey = selectedDate.toISOString().split('T')[0];
    const existingHistory = workoutHistory.find(h => h.date === dateKey && h.dayId === dayId);
    
    let newCompletedExercises: string[] = [];
    if (existingHistory) {
      if (existingHistory.completedExercises.includes(exerciseId)) {
        newCompletedExercises = existingHistory.completedExercises.filter(id => id !== exerciseId);
      } else {
        newCompletedExercises = [...existingHistory.completedExercises, exerciseId];
      }
    } else {
      newCompletedExercises = [exerciseId];
    }

    try {
      const historyId = existingHistory?.id || `${dateKey}_${dayId}`;
      const historyRef = doc(db, 'users', firebaseUser.uid, 'history', historyId);
      await setDoc(historyRef, {
        userId: firebaseUser.uid,
        date: dateKey,
        dayId,
        completedExercises: newCompletedExercises,
        isFinished: false, // Reset finished state when toggling
        timestamp: new Date().toISOString()
      }, { merge: true });

      // Update local history state for immediate feedback
      setWorkoutHistory(prev => {
        const index = prev.findIndex(h => h.date === dateKey && h.dayId === dayId);
        if (index !== -1) {
          const newHistory = [...prev];
          newHistory[index] = { 
            ...newHistory[index], 
            completedExercises: newCompletedExercises, 
            isFinished: false, // Reset finished state locally
            timestamp: new Date().toISOString() 
          };
          return newHistory;
        } else {
          return [...prev, {
            id: historyId,
            userId: firebaseUser.uid,
            date: dateKey,
            dayId,
            completedExercises: newCompletedExercises,
            isFinished: false,
            timestamp: new Date().toISOString()
          }];
        }
      });

      // Show toast if newly completed
      if (!existingHistory?.completedExercises.includes(exerciseId) && newCompletedExercises.includes(exerciseId)) {
        const dayExercises = user.workoutRoutine.find(d => d.id === dayId)?.exercises || [];
        const isAllCompleted = dayExercises.length > 0 && dayExercises.every(ex => newCompletedExercises.includes(ex.id));
        
        if (isAllCompleted) {
          showToast("¡Día completado! Estás en buen camino. 🔥", 'success');
        } else {
          showToast("¡Ejercicio completado! 💪", 'info');
        }
      }
    } catch (error) {
      console.error('Error updating workout history:', error);
    }
  };

  const handleAddExercise = (dayId: string, name: string, sets: number, reps: string, category: string, weight?: number, unit?: string) => {
    const day = user.workoutRoutine.find(d => d.id === dayId);
    const extraCount = day?.exercises.filter(e => e.isExtra).length || 0;
    const limit = user.plan === 'basic' ? 5 : 10;

    if (extraCount >= limit) {
      showToast("Has alcanzado el límite de tu plan. Mejora a Premium para desbloquear más.", 'info');
      return;
    }

    const newExercise: Exercise = {
      id: Math.random().toString(36).substr(2, 9),
      name,
      sets,
      reps,
      weight,
      unit: unit || 'kg',
      category,
      completed: false,
      isExtra: true
    };

    const newRoutine = user.workoutRoutine.map(d => {
      if (d.id !== dayId) return d;
      return { ...d, exercises: [...d.exercises, newExercise] };
    });

    handleUpdateUser({ workoutRoutine: newRoutine });
    setIsAddingExercise(false);
  };

  const handleSetPR = async (exerciseName: string, value: number, unit: string) => {
    if (!firebaseUser) return;

    const newPR: PersonalRecord = {
      userId: firebaseUser.uid,
      exerciseName,
      value,
      unit,
      date: new Date().toISOString()
    };

    try {
      const existingPR = personalRecords.find(r => r.exerciseName === exerciseName);
      const prId = existingPR?.id || `${firebaseUser.uid}_${exerciseName.replace(/\s+/g, '_')}`;
      
      await setDoc(doc(db, 'users', firebaseUser.uid, 'records', prId), newPR, { merge: true });
      showToast(`¡Nuevo Récord Personal en ${exerciseName}! 🏆`, 'success');
    } catch (error) {
      console.error('Error setting PR:', error);
    }
  };

  const handleDeleteExercise = (dayId: string, exerciseId: string) => {
    const newRoutine = user.workoutRoutine.map(day => {
      if (day.id !== dayId) return day;
      return {
        ...day,
        exercises: day.exercises.filter(ex => ex.id !== exerciseId)
      };
    });

    handleUpdateUser({ workoutRoutine: newRoutine });
  };

  const handleUpdateExercise = (dayId: string, exerciseId: string, updates: Partial<Exercise>) => {
    const newRoutine = user.workoutRoutine.map(day => {
      if (day.id !== dayId) return day;
      return {
        ...day,
        exercises: day.exercises.map(ex => {
          if (ex.id !== exerciseId) return ex;
          return { ...ex, ...updates };
        })
      };
    });

    handleUpdateUser({ workoutRoutine: newRoutine });
  };

  const handleFinishSession = async (dayId: string) => {
    if (!firebaseUser) return;
    setIsFinishing(true);

    try {
      const dateKey = selectedDate.toISOString().split('T')[0];
      console.log('Finishing session for:', dateKey, 'dayId:', dayId);
      
      const existingHistory = workoutHistory.find(h => h.date === dateKey && h.dayId === dayId);
      const historyId = existingHistory?.id || `${dateKey}_${dayId}`;
      
      // Check if already finished today to avoid double stats
      if (existingHistory?.isFinished) {
        showToast("Esta sesión ya fue finalizada hoy. ¡Sigue así! 🔥", 'info');
        setIsFinishing(false);
        return;
      }

      const dayExercises = user.workoutRoutine.find(d => d.id === dayId)?.exercises || [];
      const completedExercises = existingHistory?.completedExercises || [];
      const isAllCompleted = dayExercises.length > 0 && dayExercises.every(ex => completedExercises.includes(ex.id));

      const newStats = {
        ...user.stats,
        sessions: (user.stats?.sessions || 0) + 1,
        streak: isAllCompleted ? (user.stats?.streak || 0) + 1 : (user.stats?.streak || 0),
        xp: isAllCompleted ? (user.stats?.xp || 0) + 50 : (user.stats?.xp || 0)
      };

      // Update user stats via handleUpdateUser
      await handleUpdateUser({ stats: newStats });

      // Mark history as finished
      await setDoc(doc(db, 'users', firebaseUser.uid, 'history', historyId), {
        userId: firebaseUser.uid,
        date: dateKey,
        dayId,
        completedExercises: completedExercises,
        isFinished: true,
        timestamp: new Date().toISOString()
      }, { merge: true });

      // Update local history state
      setWorkoutHistory(prev => {
        const index = prev.findIndex(h => h.date === dateKey && h.dayId === dayId);
        if (index !== -1) {
          const newHistory = [...prev];
          newHistory[index] = { ...newHistory[index], isFinished: true, timestamp: new Date().toISOString() };
          return newHistory;
        } else {
          return [...prev, {
            id: historyId,
            userId: firebaseUser.uid,
            date: dateKey,
            dayId,
            completedExercises: completedExercises,
            isFinished: true,
            timestamp: new Date().toISOString()
          }];
        }
      });

      if (isAllCompleted) {
        showToast("¡Día completado! Has ganado +50 XP. 🔥", 'success');
      } else {
        showToast("Sesión guardada. ¡Sigue esforzándote! 💪", 'info');
      }
      console.log('Session finished successfully');
    } catch (error) {
      console.error('Error finishing session:', error);
      showToast("Hubo un error al guardar la sesión. Por favor, intenta de nuevo.", 'info');
    } finally {
      console.log('Resetting isFinishing state');
      setIsFinishing(false);
    }
  };

  const handleResetAll = async () => {
    if (!firebaseUser) return;
    
    setConfirmModal({
      message: '¿Estás seguro de que quieres reiniciar todo? Se perderán tus rachas, puntos e historial.',
      confirmText: 'REINICIAR TODO',
      cancelText: 'CANCELAR',
      onConfirm: async () => {
        try {
          // 1. Reset user stats and routine in Firestore
          const userRef = doc(db, 'users', firebaseUser.uid);
          await setDoc(userRef, {
            stats: { sessions: 0, streak: 0, achievements: 0, xp: 0 },
            onboarded: false,
            currentWeek: 1,
            workoutRoutine: INITIAL_ROUTINE
          }, { merge: true });

          // 2. Clear history and records
          const historySnap = await getDocs(collection(db, 'users', firebaseUser.uid, 'history'));
          const recordsSnap = await getDocs(collection(db, 'users', firebaseUser.uid, 'records'));

          const batch = writeBatch(db);
          historySnap.forEach((doc) => batch.delete(doc.ref));
          recordsSnap.forEach((doc) => batch.delete(doc.ref));
          
          await batch.commit();

          showToast("¡Aplicación reiniciada con éxito! 🔄", 'info');
          
          // Force reload to ensure everything is fresh
          setTimeout(() => window.location.reload(), 1500);
        } catch (error) {
          console.error('Error resetting app:', error);
          showToast('Hubo un error al reiniciar. Por favor intenta de nuevo.', 'info');
        } finally {
          setConfirmModal(null);
        }
      }
    });
  };

  return (
    <div className="min-h-screen bg-brand-dark text-white flex flex-col max-w-md mx-auto relative shadow-2xl shadow-black overflow-hidden">
      {/* Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.2 } }}
            className="fixed bottom-24 left-6 right-6 z-[100] pointer-events-none flex justify-center"
          >
            <div className={cn(
              "px-6 py-4 rounded-2xl shadow-2xl border backdrop-blur-xl flex items-center gap-3 max-w-xs text-center",
              toast.type === 'success' 
                ? "bg-brand-primary/20 border-brand-primary/30 text-brand-primary" 
                : "bg-white/10 border-white/10 text-white"
            )}>
              <div className={cn(
                "w-8 h-8 rounded-full flex items-center justify-center shrink-0",
                toast.type === 'success' ? "bg-brand-primary text-black" : "bg-white/10 text-white"
              )}>
                {toast.type === 'success' ? <Trophy size={16} /> : <Info size={16} />}
              </div>
              <span className="text-sm font-black uppercase tracking-tight leading-tight italic">
                {toast.message}
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col overflow-hidden">
        <AnimatePresence mode="wait">
          {view === 'dashboard' && (
            <DashboardView 
              key="dashboard"
              user={user}
              setUser={handleUpdateUser}
              onStartWorkout={() => setView('routine')}
              workoutHistory={workoutHistory}
              personalRecords={personalRecords}
              onReset={handleResetAll}
            />
          )}
          {view === 'routine' && (
            <WorkoutView 
              key="routine" 
              user={user} 
              selectedDate={selectedDate}
              setSelectedDate={setSelectedDate}
              selectedDayIndex={selectedDayIndex}
              setSelectedDayIndex={handleSetSelectedDayIndex}
              workoutHistory={workoutHistory}
              onToggle={handleToggleExercise}
              onAdd={() => setIsAddingExercise(true)}
              onShowGuide={setGuideExercise}
              onDelete={handleDeleteExercise}
              onFinish={handleFinishSession}
              onUpdate={handleUpdateExercise}
              onSetPR={handleSetPR}
              isFinishing={isFinishing}
            />
          )}
          {view === 'plans' && (
            <PlansView 
              key="plans" 
              user={user} 
              setUser={handleUpdateUser}
            />
          )}
          {view === 'chat' && (
            <ChatView 
              key="chat" 
              user={user} 
            />
          )}
          {view === 'profile' && (
            <ProfileView 
              key="profile" 
              user={user} 
              setUser={handleUpdateUser}
              onLogout={handleLogout}
              firebaseUser={firebaseUser}
              onReset={handleResetAll}
            />
          )}
        </AnimatePresence>
      </main>

      {/* Bottom Navigation */}
      <nav className="h-24 bg-brand-card/95 backdrop-blur-3xl border-t border-white/5 px-6 flex justify-around items-center z-50">
        <button onClick={() => setView('dashboard')} className={cn("flex flex-col items-center gap-1.5 transition-all duration-300", view === 'dashboard' ? 'text-brand-primary' : 'text-white/20')}>
          <div className={cn("p-2 rounded-2xl transition-all duration-300", view === 'dashboard' && "bg-brand-primary/10")}>
            <Home size={24} className={cn(view === 'dashboard' && "scale-110")} />
          </div>
          <span className="text-[8px] font-black uppercase tracking-[0.2em]">Inicio</span>
        </button>
        <button onClick={() => setView('routine')} className={cn("flex flex-col items-center gap-1.5 transition-all duration-300", view === 'routine' ? 'text-brand-primary' : 'text-white/20')}>
          <div className={cn("p-2 rounded-2xl transition-all duration-300", view === 'routine' && "bg-brand-primary/10")}>
            <Dumbbell size={24} className={cn(view === 'routine' && "scale-110")} />
          </div>
          <span className="text-[8px] font-black uppercase tracking-[0.2em]">Rutina</span>
        </button>
        <button onClick={() => setView('plans')} className={cn("flex flex-col items-center gap-1.5 transition-all duration-300", view === 'plans' ? 'text-brand-secondary' : 'text-white/20')}>
          <div className={cn("p-2 rounded-2xl transition-all duration-300", view === 'plans' && "bg-brand-secondary/10")}>
            <Zap size={24} className={cn(view === 'plans' && "scale-110")} />
          </div>
          <span className="text-[8px] font-black uppercase tracking-[0.2em]">Planes</span>
        </button>
        <button onClick={() => setView('chat')} className={cn("flex flex-col items-center gap-1.5 transition-all duration-300", view === 'chat' ? 'text-brand-accent' : 'text-white/20')}>
          <div className={cn("p-2 rounded-2xl transition-all duration-300", view === 'chat' && "bg-brand-accent/10")}>
            <MessageSquare size={24} className={cn(view === 'chat' && "scale-110")} />
          </div>
          <span className="text-[8px] font-black uppercase tracking-[0.2em]">Hector</span>
        </button>
        <button onClick={() => setView('profile')} className={cn("flex flex-col items-center gap-1.5 transition-all duration-300", view === 'profile' ? 'text-white' : 'text-white/20')}>
          <div className={cn("p-2 rounded-2xl transition-all duration-300", view === 'profile' && "bg-white/10")}>
            <UserIcon size={24} className={cn(view === 'profile' && "scale-110")} />
          </div>
          <span className="text-[8px] font-black uppercase tracking-[0.2em]">Perfil</span>
        </button>
      </nav>

      {/* Modals */}
      <AnimatePresence>
        {confirmModal && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-6 bg-brand-dark/90 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="w-full max-w-sm glass-card p-8 bg-brand-card border border-white/10 text-center"
            >
              <div className="w-16 h-16 rounded-2xl bg-red-500/10 flex items-center justify-center text-red-500 mx-auto mb-6">
                <Info size={32} />
              </div>
              <h3 className="text-xl font-black uppercase tracking-widest mb-4 italic">¿Confirmar Acción?</h3>
              <p className="text-white/60 text-sm font-medium leading-relaxed mb-8">
                {confirmModal.message}
              </p>
              <div className="space-y-3">
                <button 
                  onClick={confirmModal.onConfirm}
                  className="w-full py-4 bg-red-500 text-white font-black rounded-xl text-[10px] uppercase tracking-[0.3em] shadow-xl shadow-red-500/20 hover:scale-[1.02] active:scale-[0.98] transition-all"
                >
                  {confirmModal.confirmText || 'CONFIRMAR'}
                </button>
                <button 
                  onClick={() => setConfirmModal(null)}
                  className="w-full py-4 bg-white/5 text-white/40 font-black rounded-xl text-[10px] uppercase tracking-[0.3em] hover:bg-white/10 transition-all"
                >
                  {confirmModal.cancelText || 'CANCELAR'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
        {isAddingExercise && (
          <AddExerciseModal 
            onClose={() => setIsAddingExercise(false)} 
            onAdd={(name, sets, reps, category, weight, unit) => handleAddExercise(user.workoutRoutine[selectedDayIndex].id, name, sets, reps, category, weight, unit)}
          />
        )}
        {guideExercise && (
          <ExerciseGuideModal 
            exercise={guideExercise} 
            onClose={() => setGuideExercise(null)} 
          />
        )}
      </AnimatePresence>
    </div>
  );
}

export default function AppWithErrorBoundary() {
  return (
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  );
}

function OnboardingView({ onComplete }: { onComplete: (name: string, plan: Plan) => void }) {
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [plan, setPlan] = useState<Plan>('basic');

  return (
    <div className="min-h-screen bg-brand-dark flex flex-col max-w-md mx-auto relative overflow-hidden font-sans">
      {/* Background Glows */}
      <div className="absolute top-[-10%] left-[-10%] w-[80%] h-[40%] bg-brand-primary/20 rounded-full blur-[120px] -z-10 animate-pulse" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[80%] h-[40%] bg-brand-secondary/20 rounded-full blur-[120px] -z-10" />

      <div className="flex-1 flex flex-col p-8 relative z-10">
        <AnimatePresence mode="wait">
          {step === 0 && (
            <motion.div 
              key="step0"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="flex-1 flex flex-col justify-center items-center text-center"
            >
              <motion.div 
                initial={{ rotate: -12, scale: 0.8 }}
                animate={{ rotate: 12, scale: 1 }}
                transition={{ duration: 0.8, ease: "easeOut" }}
                className="w-28 h-28 bg-brand-primary rounded-[2.5rem] flex items-center justify-center mb-10 shadow-[0_0_50px_rgba(204,255,0,0.3)]"
              >
                <Dumbbell size={56} className="text-black" />
              </motion.div>
              <h1 className="text-7xl font-black mb-4 tracking-tighter leading-[0.85] font-display italic">
                GIM<span className="text-brand-primary"> MUSC</span><br />
                <span className="text-white/20">PRO</span>
              </h1>
              <p className="text-gray-400 mb-12 text-lg font-medium max-w-[280px] leading-tight">
                La transformación definitiva para <span className="text-brand-primary">ectomorfos y mesomorfos</span>. Domina tu genética y alcanza tu máximo potencial.
              </p>
              <button 
                onClick={() => setStep(1)}
                className="w-full btn-primary flex items-center justify-center gap-3 group h-16"
              >
                COMENZAR AHORA
                <ChevronRight size={24} className="group-hover:translate-x-1 transition-transform" />
              </button>
            </motion.div>
          )}

          {step === 1 && (
            <motion.div 
              key="step1"
              initial={{ opacity: 0, x: 40 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -40 }}
              className="flex-1 flex flex-col justify-center"
            >
              <div className="mb-12">
                <h2 className="text-brand-primary text-xs font-black uppercase tracking-[0.4em] mb-4 font-display">Paso 01/02</h2>
                <h1 className="text-6xl font-black leading-[0.9] tracking-tighter font-display">¿Cómo te <br /><span className="text-brand-primary italic">llamamos?</span></h1>
              </div>
              <div className="relative group">
                <input 
                  type="text" 
                  value={name}
                  autoFocus
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Tu nombre aquí..."
                  className="w-full bg-white/5 border-2 border-white/10 rounded-[2rem] p-8 text-2xl font-bold focus:outline-none focus:border-brand-primary transition-all placeholder:text-white/10 group-hover:border-white/20"
                />
              </div>
              <button 
                disabled={!name}
                onClick={() => setStep(2)}
                className="w-full mt-10 btn-primary h-16 disabled:opacity-20 disabled:grayscale"
              >
                SIGUIENTE
              </button>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div 
              key="step2"
              initial={{ opacity: 0, x: 40 }}
              animate={{ opacity: 1, x: 0 }}
              className="flex-1 flex flex-col justify-center"
            >
              <div className="mb-10">
                <h2 className="text-brand-secondary text-xs font-black uppercase tracking-[0.4em] mb-4 font-display">Paso 02/02</h2>
                <h1 className="text-6xl font-black leading-[0.9] tracking-tighter font-display">Elige tu <br /><span className="text-brand-secondary italic">plan</span></h1>
              </div>
              <div className="space-y-4">
                <button 
                  onClick={() => setPlan('basic')}
                  className={cn(
                    "w-full p-8 rounded-[2.5rem] border-2 text-left transition-all relative overflow-hidden group", 
                    plan === 'basic' ? 'border-brand-primary bg-brand-primary/10' : 'border-white/5 bg-white/5'
                  )}
                >
                  <div className="flex justify-between items-center mb-3">
                    <span className="text-3xl font-black font-display">BASIC</span>
                    <span className="text-brand-primary font-black text-[10px] tracking-[0.2em] uppercase bg-brand-primary/20 px-3 py-1 rounded-full">GRATIS</span>
                  </div>
                  <p className="text-sm text-gray-400 font-medium leading-tight">Rutina base + 5 extras.<br />Sin Coach IA.</p>
                </button>
                <button 
                  onClick={() => setPlan('premium')}
                  className={cn(
                    "w-full p-8 rounded-[2.5rem] border-2 text-left transition-all relative overflow-hidden group", 
                    plan === 'premium' ? 'border-brand-secondary bg-brand-secondary/10' : 'border-white/5 bg-white/5'
                  )}
                >
                  <div className="flex justify-between items-center mb-3">
                    <span className="text-3xl font-black font-display">PREMIUM</span>
                    <span className="text-brand-secondary font-black text-[10px] tracking-[0.2em] uppercase bg-brand-secondary/20 px-3 py-1 rounded-full">$9.99/MES</span>
                  </div>
                  <p className="text-sm text-gray-400 font-medium leading-tight">Acceso total + 10 extras.<br />Coach Hector IA.</p>
                </button>
              </div>
              <button 
                onClick={() => onComplete(name, plan)}
                className="w-full mt-12 btn-primary h-16 shadow-[0_20px_40px_rgba(204,255,0,0.2)]"
              >
                EMPEZAR AHORA
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

function DashboardView({ user, setUser, onStartWorkout, workoutHistory, personalRecords, onReset }: { 
  user: UserState, 
  setUser: any,
  onStartWorkout: () => void,
  workoutHistory: WorkoutHistory[],
  personalRecords: PersonalRecord[],
  onReset: () => void
}) {
  const [isEditingName, setIsEditingName] = useState(false);
  const [newName, setNewName] = useState(user.name);

  const handleSaveName = () => {
    if (newName.trim()) {
      setUser((prev: UserState) => ({ ...prev, name: newName.trim() }));
      setIsEditingName(false);
    }
  };

  const today = new Date();
  const dateString = today.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
  
  const currentDayIndex = today.getDay() === 0 ? 6 : today.getDay() - 1;
  const currentDay = user.workoutRoutine[currentDayIndex];
  const isRestDay = currentDay.exercises.length === 0;

  // Prepare chart data from history
  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const dateStr = d.toISOString().split('T')[0];
    const history = workoutHistory.filter(h => h.date === dateStr);
    const totalCompleted = history.reduce((acc, h) => acc + h.completedExercises.length, 0);
    return {
      name: d.toLocaleDateString('es-ES', { weekday: 'short' }),
      completed: totalCompleted,
      date: dateStr
    };
  });

  const updateDailyStat = (key: keyof NonNullable<UserState['dailyStats']>, amount: number) => {
    setUser((prev: UserState) => ({
      ...prev,
      dailyStats: {
        ...prev.dailyStats!,
        [key]: Math.max(0, (prev.dailyStats?.[key] || 0) + amount)
      }
    }));
  };

  const dailyStats = [
    { 
      key: 'water' as const,
      label: 'Agua', 
      value: user.dailyStats?.water || 0, 
      target: 3000, 
      unit: 'ml', 
      icon: Droplets, 
      color: 'text-blue-400', 
      bg: 'bg-blue-400/10',
      increment: 250
    },
    { 
      key: 'calories' as const,
      label: 'Calorías', 
      value: user.dailyStats?.calories || 0, 
      target: 2500, 
      unit: 'kcal', 
      icon: Flame, 
      color: 'text-orange-400', 
      bg: 'bg-orange-400/10',
      increment: 100
    },
    { 
      key: 'steps' as const,
      label: 'Pasos', 
      value: user.dailyStats?.steps || 0, 
      target: 10000, 
      unit: 'pasos', 
      icon: Activity, 
      color: 'text-emerald-400', 
      bg: 'bg-emerald-400/10',
      increment: 500
    },
  ];

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="flex-1 p-6 overflow-y-auto pb-32 relative"
    >
      <div className="relative z-10">
        <header className="mb-10 mt-4">
        {/* Hero Image */}
        <div className="relative h-48 rounded-[2.5rem] overflow-hidden mb-8 group border border-white/5 shadow-2xl shadow-black/50">
          <img 
            src="https://i.pinimg.com/originals/68/74/03/687403143108b928d32eabf910c25f48.jpg" 
            alt="Motivación" 
            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
            referrerPolicy="no-referrer"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-brand-dark via-brand-dark/20 to-transparent" />
          <div className="absolute bottom-6 left-8">
            <h2 className="text-brand-primary text-[10px] font-black uppercase tracking-[0.3em] mb-1">Motivación Diaria</h2>
            <p className="text-2xl font-black tracking-tighter leading-none">SIN EXCUSAS</p>
          </div>
          <div className="absolute top-4 right-4 bg-brand-primary/20 backdrop-blur-md px-3 py-1 rounded-full border border-brand-primary/30">
            <span className="text-[8px] font-black text-brand-primary uppercase tracking-widest">Enfoque</span>
          </div>
        </div>

        {/* Background Image Overlay - Starts from the greeting area */}
        <div className="absolute inset-x-[-24px] top-60 -bottom-32 pointer-events-none -z-10 overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-b from-brand-dark via-transparent to-brand-dark z-10" />
          <img 
            src="https://images.unsplash.com/photo-1599058917233-35833f3b2832?q=80&w=2070&auto=format&fit=crop" 
            alt="Background Training"
            className="w-full h-full object-cover opacity-[0.1] grayscale contrast-125"
            referrerPolicy="no-referrer"
          />
        </div>

        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-brand-primary animate-pulse" />
            <h2 className="text-brand-primary text-[10px] font-black uppercase tracking-[0.3em]">{dateString}</h2>
          </div>
          <button 
            onClick={onReset}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 text-white/20 hover:text-red-400 hover:bg-red-400/10 transition-all group"
          >
            <Repeat size={12} className="group-hover:rotate-180 transition-transform duration-500" />
            <span className="text-[8px] font-black uppercase tracking-widest">Reiniciar</span>
          </button>
        </div>
        
        {isEditingName ? (
          <div className="flex items-center gap-2">
            <input 
              type="text" 
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="bg-white/10 border border-brand-primary/50 rounded-xl px-4 py-2 text-3xl font-black tracking-tighter focus:outline-none w-full max-w-[250px] text-white"
              autoFocus
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSaveName();
                if (e.key === 'Escape') {
                  setIsEditingName(false);
                  setNewName(user.name);
                }
              }}
            />
            <button 
              onClick={handleSaveName}
              className="w-10 h-10 rounded-xl bg-brand-primary text-black flex items-center justify-center shadow-lg shadow-brand-primary/20"
            >
              <Check size={20} />
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-3 group/name">
            <h1 
              onClick={() => setIsEditingName(true)}
              className="text-4xl font-black tracking-tighter leading-none cursor-pointer hover:text-brand-primary transition-colors"
            >
              HOLA, {user.name.toUpperCase()}!
            </h1>
            <button 
              onClick={() => setIsEditingName(true)}
              className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center text-white/20 hover:text-brand-primary hover:bg-brand-primary/10 transition-all opacity-0 group-hover/name:opacity-100"
            >
              <Edit2 size={14} />
            </button>
          </div>
        )}
      </header>

      {/* Daily Progress Rings */}
      <div className="grid grid-cols-3 gap-4 mb-10">
        {dailyStats.map((stat, i) => {
          const progress = Math.min((stat.value / stat.target) * 100, 100);
          return (
            <button 
              key={i} 
              onClick={() => updateDailyStat(stat.key, stat.increment)}
              className="glass-card p-4 flex flex-col items-center text-center bg-white/[0.02] border-white/5 hover:bg-white/5 transition-all active:scale-95 group"
            >
              <div className="relative w-16 h-16 mb-3">
                <svg className="w-full h-full transform -rotate-90">
                  <circle
                    cx="32"
                    cy="32"
                    r="28"
                    stroke="currentColor"
                    strokeWidth="4"
                    fill="transparent"
                    className="text-white/5"
                  />
                  <motion.circle
                    cx="32"
                    cy="32"
                    r="28"
                    stroke="currentColor"
                    strokeWidth="4"
                    fill="transparent"
                    strokeDasharray={175.9}
                    initial={{ strokeDashoffset: 175.9 }}
                    animate={{ strokeDashoffset: 175.9 - (175.9 * progress) / 100 }}
                    transition={{ duration: 1, delay: 0.5 }}
                    className={stat.color}
                  />
                </svg>
                <div className={cn("absolute inset-0 flex items-center justify-center", stat.color)}>
                  <stat.icon size={18} className="group-hover:scale-125 transition-transform" />
                </div>
              </div>
              <span className="text-[10px] font-black uppercase tracking-widest text-white/40 mb-1">{stat.label}</span>
              <span className="text-xs font-black">{stat.value} <span className="text-[8px] text-white/20">{stat.unit}</span></span>
              <div className="mt-2 text-[8px] font-black text-white/10 uppercase tracking-tighter">+ {stat.increment}</div>
            </button>
          );
        })}
      </div>

      {/* Weekly Activity Chart */}
      <div className="mb-10">
        <h3 className="text-[10px] font-black text-white/40 uppercase tracking-[0.3em] mb-6 ml-2">Actividad Semanal</h3>
        <div className="glass-card p-6 bg-white/[0.02] border-white/5 h-48">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={last7Days}>
              <defs>
                <linearGradient id="colorCompleted" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#CCFF00" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#CCFF00" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#ffffff05" vertical={false} />
              <XAxis 
                dataKey="name" 
                axisLine={false} 
                tickLine={false} 
                tick={{ fill: '#ffffff40', fontSize: 10, fontWeight: 900 }} 
                dy={10}
              />
              <Tooltip 
                contentStyle={{ backgroundColor: '#111', border: '1px solid #ffffff10', borderRadius: '12px' }}
                itemStyle={{ color: '#CCFF00', fontWeight: 900 }}
              />
              <Area 
                type="monotone" 
                dataKey="completed" 
                stroke="#CCFF00" 
                strokeWidth={3}
                fillOpacity={1} 
                fill="url(#colorCompleted)" 
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Today's Workout Card */}
      <div className="mb-10 relative">
        <h3 className="text-[10px] font-black text-white/40 uppercase tracking-[0.3em] mb-6 ml-2">Entrenamiento de Hoy</h3>
        
        <div className="glass-card p-8 bg-gradient-to-br from-brand-card to-brand-dark border border-white/10 relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-32 h-32 bg-brand-primary/10 blur-[60px] rounded-full -mr-16 -mt-16 group-hover:bg-brand-primary/20 transition-colors" />
          <div className="relative z-10">
            <div className="flex justify-between items-start mb-6">
              <div>
                <h4 className="text-3xl font-black tracking-tighter leading-none mb-2 uppercase">{currentDay.title}</h4>
                <div className="flex items-center gap-2">
                  <div className="w-1.5 h-1.5 rounded-full bg-brand-primary" />
                  <span className="text-[10px] font-black text-white/40 uppercase tracking-widest">
                    {isRestDay ? 'Día de Descanso' : `${currentDay.exercises.length} Ejercicios`}
                  </span>
                </div>
              </div>
              <div className={cn("p-3 rounded-2xl", isRestDay ? "bg-white/5 text-white/20" : "bg-brand-primary/10 text-brand-primary")}>
                <Dumbbell size={24} />
              </div>
            </div>
            
            {!isRestDay && (
              <button 
                onClick={onStartWorkout}
                className="w-full py-4 bg-brand-primary text-black font-black rounded-2xl text-[10px] uppercase tracking-[0.2em] shadow-xl shadow-brand-primary/20 hover:scale-[1.02] active:scale-[0.98] transition-all"
              >
                Empezar Sesión
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Personal Records */}
      {personalRecords.length > 0 && (
        <div className="mb-10">
          <h3 className="text-[10px] font-black text-white/40 uppercase tracking-[0.3em] mb-6 ml-2">Récords Personales</h3>
          <div className="space-y-3">
            {personalRecords.map((record, i) => (
              <div key={i} className="glass-card p-4 flex items-center justify-between bg-white/[0.02] border-white/5">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl bg-brand-secondary/10 flex items-center justify-center text-brand-secondary">
                    <Trophy size={20} />
                  </div>
                  <div>
                    <h4 className="text-sm font-black uppercase tracking-tight">{record.exerciseName}</h4>
                    <p className="text-[10px] text-white/40 font-bold">{new Date(record.date).toLocaleDateString()}</p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-xl font-black text-brand-secondary">{record.value}</span>
                  <span className="text-[10px] font-black text-white/20 ml-1 uppercase">{record.unit}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Hector's Tip */}
      <div className="glass-card p-6 bg-brand-accent/5 border-brand-accent/20 relative overflow-hidden">
        <div className="absolute top-0 right-0 p-4 opacity-10 text-brand-accent">
          <MessageSquare size={48} />
        </div>
        <div className="flex gap-4 items-start relative z-10">
          <div className="w-10 h-10 rounded-xl bg-brand-accent/20 flex items-center justify-center text-brand-accent flex-shrink-0">
            <Zap size={20} fill="currentColor" />
          </div>
          <div>
            <h4 className="text-[10px] font-black text-brand-accent uppercase tracking-[0.3em] mb-2">Tip de Hector</h4>
            <p className="text-xs font-medium text-white/70 leading-relaxed italic">
              "Recuerda que el descanso es donde ocurre el crecimiento. No te saltes tus horas de sueño y mantén la hidratación al máximo."
            </p>
          </div>
        </div>
      </div>
      </div>
    </motion.div>
  );
}

function WeeklyCalendar({ 
  selectedDate, 
  onSelectDate, 
  user,
  workoutHistory
}: { 
  selectedDate: Date, 
  onSelectDate: (d: Date) => void,
  user: UserState,
  workoutHistory: WorkoutHistory[]
}) {
  const [weekOffset, setWeekOffset] = useState(0);

  const getMonday = (d: Date) => {
    const date = new Date(d);
    const day = date.getDay();
    const diff = date.getDate() - day + (day === 0 ? -6 : 1);
    return new Date(date.setDate(diff));
  };

  const currentMonday = getMonday(new Date());
  const displayMonday = new Date(currentMonday);
  displayMonday.setDate(currentMonday.getDate() + (weekOffset * 7));

  const days = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(displayMonday);
    d.setDate(displayMonday.getDate() + i);
    days.push(d);
  }

  const dayNames = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const completedWorkouts = days.filter(d => {
    const dateKey = d.toISOString().split('T')[0];
    const history = workoutHistory.find(h => h.date === dateKey);
    const routineDay = user.workoutRoutine.find(rd => rd.id === history?.dayId);
    return history && routineDay && history.completedExercises.length >= routineDay.exercises.length && routineDay.exercises.length > 0;
  }).length;

  return (
    <div className="mb-8">
      <div className="flex items-center justify-between mb-4 px-2">
        <div className="flex flex-col">
          <span className="text-[10px] font-black text-brand-primary uppercase tracking-[0.3em]">
            {completedWorkouts} de 5 entrenamientos completados
          </span>
          <span className="text-xl font-black tracking-tighter">
            {displayMonday.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' }).toUpperCase()}
          </span>
        </div>
        <div className="flex gap-2">
          <button 
            onClick={() => setWeekOffset(prev => prev - 1)}
            className="w-8 h-8 rounded-xl bg-white/5 flex items-center justify-center text-white/40 hover:text-white hover:bg-white/10 transition-all"
          >
            <ChevronLeft size={16} />
          </button>
          <button 
            onClick={() => setWeekOffset(prev => prev + 1)}
            className="w-8 h-8 rounded-xl bg-white/5 flex items-center justify-center text-white/40 hover:text-white hover:bg-white/10 transition-all"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      <div className="flex justify-between gap-2 overflow-x-auto pb-2 no-scrollbar scroll-smooth">
        <motion.div 
          className="flex justify-between gap-2 min-w-full"
          drag="x"
          dragConstraints={{ left: 0, right: 0 }}
          onDragEnd={(e, info) => {
            if (info.offset.x > 50) setWeekOffset(prev => prev - 1);
            if (info.offset.x < -50) setWeekOffset(prev => prev + 1);
          }}
          initial={false}
          animate={{ x: 0 }}
        >
          {days.map((date, i) => {
            const isSelected = selectedDate.toDateString() === date.toDateString();
            const isToday = today.toDateString() === date.toDateString();
            const isRestDay = i === 3 || i === 6; // Jueves, Domingo
            const routineDay = user.workoutRoutine[i];
            
            const dateKey = date.toISOString().split('T')[0];
            const dayHistory = workoutHistory.find(h => h.date === dateKey);
            const isCompleted = dayHistory && routineDay.exercises.length > 0 && dayHistory.completedExercises.length >= routineDay.exercises.length;
            const isFinished = dayHistory?.isFinished;

            return (
              <button
                key={i}
                onClick={() => onSelectDate(date)}
                className={cn(
                  "flex-1 min-w-[48px] flex flex-col items-center py-4 rounded-[1.5rem] transition-all duration-300 border relative overflow-hidden group",
                  isSelected 
                    ? isFinished
                      ? "bg-brand-accent border-brand-accent text-black shadow-xl shadow-brand-accent/20 scale-105 z-10"
                      : "bg-brand-primary border-brand-primary text-black shadow-xl shadow-brand-primary/20 scale-105 z-10" 
                    : isToday
                      ? "bg-brand-primary/20 border-brand-primary/40 text-brand-primary"
                      : isFinished
                        ? "bg-brand-accent/20 border-brand-accent/40 text-brand-accent"
                        : "bg-white/10 border-white/10 text-white/70 hover:bg-white/20",
                  isRestDay && !isSelected && !isFinished && "opacity-60 grayscale"
                )}
              >
                <span className={cn("text-[9px] font-black uppercase mb-1 tracking-widest", isSelected ? "text-black/60" : isFinished ? "text-brand-accent/60" : "text-white/30")}>{dayNames[i]}</span>
                <span className="text-base font-black tracking-tighter">{date.getDate()}</span>
                
                {isFinished && (
                  <div className={cn(
                    "absolute -top-1 -right-1 w-5 h-5 rounded-full flex items-center justify-center shadow-lg border-2",
                    isSelected ? "bg-black text-brand-primary border-brand-primary" : "bg-brand-accent text-white border-brand-accent/50"
                  )}>
                    <Check size={10} strokeWidth={4} />
                  </div>
                )}

                {isCompleted && !isFinished && !isSelected && (
                  <div className="absolute bottom-1.5 w-1 h-1 rounded-full bg-brand-primary" />
                )}
                {isToday && !isSelected && !isFinished && (
                  <div className="absolute top-1.5 w-1 h-1 rounded-full bg-brand-primary animate-ping" />
                )}
              </button>
            );
          })}
        </motion.div>
      </div>
    </div>
  );
}

function WorkoutView({ user, selectedDate, setSelectedDate, selectedDayIndex, setSelectedDayIndex, workoutHistory, onToggle, onAdd, onShowGuide, onDelete, onFinish, onUpdate, onSetPR, isFinishing }: { 
  user: UserState, 
  selectedDate: Date,
  setSelectedDate: (d: Date) => void,
  selectedDayIndex: number, 
  setSelectedDayIndex: (i: number) => void,
  workoutHistory: WorkoutHistory[],
  onToggle: (dayId: string, exId: string) => void,
  onAdd: () => void,
  onShowGuide: (ex: Exercise) => void,
  onDelete: (dayId: string, exId: string) => void,
  onFinish: (dayId: string) => void,
  onUpdate: (dayId: string, exId: string, updates: Partial<Exercise>) => void,
  onSetPR: (name: string, value: number, unit: string) => void,
  isFinishing: boolean
}) {
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const days = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
  const currentDay = user.workoutRoutine[selectedDayIndex];
  
  const dateKey = selectedDate.toISOString().split('T')[0];
  const dayHistory = workoutHistory.find(h => h.date === dateKey && h.dayId === currentDay.id);
  const completedCount = dayHistory ? dayHistory.completedExercises.length : 0;
  const isFinished = dayHistory?.isFinished;
  
  const totalCount = currentDay.exercises.length;
  const progress = totalCount > 0 ? (completedCount / totalCount) * 100 : 0;

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="flex-1 overflow-y-auto p-6 pb-32 relative"
    >
      {/* Background Image Overlay - Positioned from progress section upwards */}
      <div className="absolute inset-x-0 top-0 h-[580px] pointer-events-none z-0 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-brand-dark/20 via-brand-dark/40 to-brand-dark z-10" />
        <img 
          src="https://images.unsplash.com/photo-1532029837206-abbe2b7620e3?q=80&w=2070&auto=format&fit=crop" 
          alt="Background Routine"
          className="w-full h-full object-cover opacity-[0.55] contrast-125 brightness-90"
          referrerPolicy="no-referrer"
        />
      </div>

      <div className="relative z-10">
        <header className="flex justify-between items-center mb-8 mt-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h2 className="text-brand-primary text-[10px] font-black uppercase tracking-[0.3em]">Gim Musc Premium</h2>
            {isFinished && (
              <span className="bg-brand-accent text-black text-[8px] font-black px-2 py-0.5 rounded-full uppercase tracking-widest">Finalizado</span>
            )}
          </div>
          <h1 className="text-4xl font-black tracking-tighter leading-none">MI RUTINA</h1>
        </div>
        <div className="flex items-center gap-2 bg-white/5 px-4 py-2 rounded-2xl border border-white/10 backdrop-blur-md">
          <Flame size={16} className="text-brand-secondary animate-pulse" />
          <span className="text-sm font-black tracking-tighter">{(user.stats?.streak || 0)} DÍAS</span>
        </div>
      </header>

      <WeeklyCalendar 
        selectedDate={selectedDate}
        onSelectDate={setSelectedDate}
        user={user}
        workoutHistory={workoutHistory}
      />

      {/* Session Finished Banner */}
      {isFinished && (
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8 p-6 bg-brand-accent/10 border border-brand-accent/30 rounded-[2rem] backdrop-blur-md flex items-center justify-between overflow-hidden relative group"
        >
          <div className="absolute top-0 right-0 w-32 h-32 bg-brand-accent/20 blur-3xl rounded-full -mr-16 -mt-16" />
          <div className="flex items-center gap-4 relative z-10">
            <div className="w-12 h-12 rounded-2xl bg-brand-accent text-black flex items-center justify-center shadow-lg shadow-brand-accent/40">
              <Trophy size={24} />
            </div>
            <div>
              <h4 className="text-lg font-black tracking-tighter uppercase leading-none mb-1 text-brand-accent">Sesión Finalizada</h4>
              <p className="text-[10px] font-black text-white/40 uppercase tracking-widest">¡Excelente trabajo hoy!</p>
            </div>
          </div>
          <div className="flex flex-col items-end relative z-10">
            <span className="text-[8px] font-black text-white/30 uppercase tracking-widest mb-1">Completado el</span>
            <span className="text-[10px] font-black uppercase text-brand-accent">{dayHistory.timestamp ? new Date(dayHistory.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '--:--'}</span>
          </div>
        </motion.div>
      )}

      {/* Day Selector */}
      <div className="flex justify-between mb-8 bg-white/5 p-1.5 rounded-[2rem] border border-white/5 backdrop-blur-md">
        {days.map((day, i) => (
          <button 
            key={i}
            onClick={() => setSelectedDayIndex(i)}
            className={cn(
              "w-11 h-14 rounded-[1.5rem] flex flex-col items-center justify-center transition-all duration-300",
              selectedDayIndex === i 
                ? 'bg-brand-primary text-black font-black shadow-xl shadow-brand-primary/20 scale-105' 
                : 'text-white/70 hover:text-white hover:bg-white/10'
            )}
          >
            <span className="text-[11px] font-black">{day}</span>
          </button>
        ))}
      </div>

      {/* Progress Card */}
      <div className="glass-card p-8 mb-8 bg-gradient-to-br from-brand-card to-brand-dark border border-white/10 relative overflow-hidden group">
        <div className="absolute top-0 right-0 w-32 h-32 bg-brand-primary/10 blur-[60px] rounded-full -mr-16 -mt-16 group-hover:bg-brand-primary/20 transition-colors" />
        <div className="relative z-10">
          <div className="flex justify-between items-end mb-6">
            <div>
              <h3 className="text-2xl font-black leading-none mb-2 uppercase tracking-tighter">{currentDay.title}</h3>
              <p className="text-[10px] font-black text-white/40 uppercase tracking-[0.2em]">Progreso de la sesión</p>
            </div>
            <div className="text-right">
              <span className="text-3xl font-black text-brand-primary tabular-nums">{Math.round(progress)}%</span>
            </div>
          </div>
          <div className="h-3 bg-white/5 rounded-full overflow-hidden p-0.5 border border-white/5">
            <motion.div 
              initial={{ width: 0 }}
              animate={{ width: `${progress}%` }}
              className="h-full bg-gradient-to-r from-brand-primary to-brand-accent rounded-full shadow-[0_0_15px_rgba(204,255,0,0.3)]"
            />
          </div>
        </div>
        <Dumbbell className="absolute -bottom-6 -right-6 text-white/5 rotate-12 group-hover:rotate-45 transition-transform duration-700" size={120} />
      </div>

      <div className="space-y-8">
        {currentDay.exercises.length === 0 ? (
          <div className="glass-card p-16 text-center border-dashed border-white/10 flex flex-col items-center justify-center bg-white/[0.02]">
            <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center mb-6">
              <Clock size={32} className="text-white/20" />
            </div>
            <p className="text-white font-black uppercase text-xs tracking-[0.2em] mb-2">Día de Descanso</p>
            <p className="text-white/40 text-[11px] font-medium max-w-[200px] leading-relaxed">Recupera fibras, hidrátate y prepárate para la próxima batalla.</p>
          </div>
        ) : (
          Object.entries(
            currentDay.exercises.reduce((acc, ex) => {
              const cat = ex.category || 'Otros';
              if (!acc[cat]) acc[cat] = [];
              acc[cat].push(ex);
              return acc;
            }, {} as Record<string, Exercise[]>)
          ).map(([category, exercises]) => (
            <div key={category} className="space-y-4">
              <div className="flex items-center gap-3 ml-2">
                <div className="h-[1px] flex-1 bg-white/5" />
                <h3 className="text-[10px] font-black text-brand-primary uppercase tracking-[0.3em] whitespace-nowrap">{category}</h3>
                <div className="h-[1px] flex-1 bg-white/5" />
              </div>
              <div className="space-y-4">
                {exercises.map((ex) => {
                  const isCompleted = dayHistory?.completedExercises.includes(ex.id);
                  return (
                      <div 
                        key={ex.id} 
                        className={cn(
                          "exercise-card group p-5 rounded-3xl transition-all duration-300 relative",
                          isFinished 
                            ? 'bg-black/60 border-brand-accent/20 opacity-40 grayscale' 
                            : isCompleted 
                              ? 'bg-white/5 border-brand-primary/20 opacity-60 grayscale-[0.3]'
                              : 'bg-white/5 border-white/5 hover:border-brand-primary/30'
                        )}
                      >
                      {/* Delete Controls - Top Right Corner */}
                      <div className="absolute top-3 right-3 z-20">
                        {confirmDeleteId === ex.id ? (
                          <motion.div 
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            className="flex items-center gap-2 bg-red-500 p-1.5 rounded-xl shadow-lg shadow-red-500/20 border border-red-400/50"
                          >
                            <span className="text-[8px] font-black text-white uppercase tracking-tighter px-2">¿ELIMINAR?</span>
                            <div className="flex gap-1">
                              <button 
                                onClick={() => {
                                  onDelete(currentDay.id, ex.id);
                                  setConfirmDeleteId(null);
                                }}
                                className="w-6 h-6 rounded-lg bg-white text-red-500 flex items-center justify-center hover:bg-white/90 transition-all"
                              >
                                <Check size={12} strokeWidth={4} />
                              </button>
                              <button 
                                onClick={() => setConfirmDeleteId(null)}
                                className="w-6 h-6 rounded-lg bg-black/20 text-white flex items-center justify-center hover:bg-black/30 transition-all"
                              >
                                <X size={12} strokeWidth={4} />
                              </button>
                            </div>
                          </motion.div>
                        ) : (
                          <button 
                            onClick={() => setConfirmDeleteId(ex.id)}
                            className="w-6 h-6 rounded-lg bg-red-500/10 flex items-center justify-center text-red-500/40 hover:text-red-500 hover:bg-red-500/20 transition-all opacity-0 group-hover:opacity-100"
                            title="Eliminar ejercicio"
                          >
                            <Trash2 size={12} />
                          </button>
                        )}
                      </div>

                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-5 flex-1 cursor-pointer" onClick={() => onToggle(currentDay.id, ex.id)}>
                          <div className={cn(
                            "w-10 h-10 rounded-2xl border-2 flex items-center justify-center transition-all duration-300",
                            isCompleted 
                              ? 'bg-brand-primary border-brand-primary text-black shadow-lg shadow-brand-primary/20' 
                              : 'border-white/10 text-transparent group-hover:border-brand-primary/50'
                          )}>
                            <CheckCircle2 size={20} strokeWidth={3} />
                          </div>
                          <div className="flex-1">
                            <input 
                              type="text"
                              value={ex.name}
                              readOnly={isFinished}
                              onClick={(e) => e.stopPropagation()}
                              onChange={(e) => onUpdate(currentDay.id, ex.id, { name: e.target.value })}
                              className={cn(
                                "bg-transparent border-none p-0 font-black text-lg leading-tight focus:ring-0 w-full transition-all",
                                isFinished ? 'text-brand-accent/40' : isCompleted ? 'line-through text-white/40' : 'text-white'
                              )}
                            />
                            <div className="flex items-center gap-3 mt-1">
                              <div className="flex items-center gap-1">
                                <input 
                                  type="number"
                                  value={ex.sets}
                                  readOnly={isFinished}
                                  onClick={(e) => e.stopPropagation()}
                                  onChange={(e) => onUpdate(currentDay.id, ex.id, { sets: parseInt(e.target.value) || 0 })}
                                  className={cn(
                                    "w-8 bg-transparent border-none p-0 text-[11px] font-black uppercase tracking-widest focus:ring-0 text-center [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none",
                                    isFinished ? "text-brand-accent/40" : "text-brand-primary"
                                  )}
                                />
                                <span className="text-[11px] font-black text-brand-primary uppercase tracking-widest">SERIES</span>
                              </div>
                              <div className="w-1 h-1 rounded-full bg-white/10" />
                              <div className="flex items-center gap-1">
                                <input 
                                  type="text"
                                  value={ex.reps}
                                  readOnly={isFinished}
                                  onClick={(e) => e.stopPropagation()}
                                  onChange={(e) => onUpdate(currentDay.id, ex.id, { reps: e.target.value })}
                                  className={cn(
                                    "w-16 bg-transparent border-none p-0 text-[11px] font-black uppercase tracking-widest focus:ring-0",
                                    isFinished ? "text-brand-accent/40" : "text-white/40"
                                  )}
                                />
                                <span className="text-[11px] font-black text-white/40 uppercase tracking-widest">REPS</span>
                              </div>
                              <div className="w-1 h-1 rounded-full bg-white/10" />
                              <div className="flex items-center gap-1">
                                <input 
                                  type="number"
                                  value={ex.weight || 0}
                                  readOnly={isFinished}
                                  onClick={(e) => e.stopPropagation()}
                                  onChange={(e) => onUpdate(currentDay.id, ex.id, { weight: parseFloat(e.target.value) || 0 })}
                                  className={cn(
                                    "w-12 bg-transparent border-none p-0 text-[11px] font-black uppercase tracking-widest focus:ring-0 text-center [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none",
                                    isFinished ? "text-brand-accent/40" : "text-brand-secondary"
                                  )}
                                />
                                <span className="text-[11px] font-black text-brand-secondary uppercase tracking-widest">{ex.unit || 'KG'}</span>
                              </div>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button 
                            onClick={() => onSetPR(ex.name, ex.weight || 0, ex.unit || 'kg')}
                            className="w-10 h-10 rounded-2xl bg-white/5 flex items-center justify-center text-white/30 hover:text-brand-secondary hover:bg-brand-secondary/10 transition-all"
                            title="Guardar como Récord Personal"
                          >
                            <Trophy size={18} />
                          </button>
                          <button 
                            onClick={() => onShowGuide(ex)}
                            className="w-10 h-10 rounded-2xl bg-white/5 flex items-center justify-center text-white/30 hover:text-brand-primary hover:bg-brand-primary/10 transition-all"
                          >
                            <Eye size={20} />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </div>

      <button 
        onClick={onAdd}
        disabled={isFinished}
        className={cn(
          "w-full mt-8 py-6 border-2 border-dashed rounded-3xl flex items-center justify-center gap-4 transition-all duration-500 group",
          isFinished 
            ? "border-white/5 text-white/10 cursor-not-allowed" 
            : "border-white/10 text-white/30 hover:border-brand-primary hover:text-brand-primary hover:bg-brand-primary/5"
        )}
      >
        <div className={cn(
          "w-8 h-8 rounded-xl flex items-center justify-center transition-all",
          isFinished ? "bg-white/5 text-white/10" : "bg-white/5 group-hover:bg-brand-primary group-hover:text-black"
        )}>
          <Plus size={20} className={cn(!isFinished && "group-hover:rotate-90 transition-transform duration-500")} />
        </div>
        <span className="text-xs font-black uppercase tracking-[0.2em]">Agregar Ejercicio</span>
      </button>

      <div className="mt-12 text-center px-8 py-12 bg-gradient-to-b from-white/5 to-transparent rounded-[3rem] border-t border-white/10 relative overflow-hidden">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-32 h-1 bg-brand-primary/30 rounded-full blur-sm" />
        <h3 className="text-5xl font-black text-brand-primary uppercase tracking-tighter leading-[0.85] mb-8 italic animate-pulse">
          ¡DOMINA TU MENTE,<br />CONQUISTA TU CUERPO!
        </h3>
        <p className="text-lg font-bold text-white leading-snug max-w-[300px] mx-auto italic drop-shadow-lg">
          "El músculo crece en el descanso, pero se gana en la batalla. No viniste aquí para ser promedio, viniste para ser una leyenda."
        </p>
      </div>

      {totalCount > 0 && !isFinished && (
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-10 p-8 bg-gradient-to-br from-brand-primary/10 to-brand-accent/10 border border-white/10 rounded-[2.5rem] text-center relative overflow-hidden"
        >
          <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_center,rgba(0,240,255,0.05)_0%,transparent_70%)]" />
          <div className="relative z-10">
            <div className={cn(
              "w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6 shadow-2xl transition-all duration-500",
              progress === 100 ? "bg-brand-primary shadow-brand-primary/40" : "bg-white/10 shadow-black/40"
            )}>
              <Trophy className={progress === 100 ? "text-black" : "text-white/40"} size={40} />
            </div>
            <h4 className="text-2xl font-black text-white mb-2 tracking-tighter uppercase">
              {progress === 100 ? '¡SESIÓN COMPLETADA!' : 'FINALIZAR SESIÓN'}
            </h4>
            <p className="text-xs font-bold text-white/40 uppercase tracking-[0.2em] mb-8">
              {progress === 100 ? 'Has ganado +50 XP de masa muscular' : `Progreso actual: ${progress}%`}
            </p>
            <button 
              onClick={() => onFinish(currentDay.id)}
              disabled={isFinishing}
              className={cn(
                "w-full py-5 font-black rounded-2xl text-sm uppercase tracking-[0.2em] shadow-2xl transition-all active:scale-[0.98] flex items-center justify-center gap-3",
                isFinishing ? "bg-white/5 text-white/20 cursor-not-allowed" :
                progress === 100 
                  ? "bg-brand-primary text-black shadow-brand-primary/30 hover:scale-[1.02]" 
                  : "bg-white/10 text-white hover:bg-white/20"
              )}
            >
              {isFinishing ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                  Guardando...
                </>
              ) : (
                'Guardar y Finalizar'
              )}
            </button>
          </div>
        </motion.div>
      )}
      </div>
    </motion.div>
  );
}

function PlansView({ user, setUser }: { user: UserState, setUser: any }) {
  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="flex-1 p-6 overflow-y-auto pb-32 relative"
    >
      {/* Background Image Overlay - Starts from below header */}
      <div className="absolute inset-x-0 top-[180px] bottom-0 pointer-events-none z-0 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-brand-dark via-transparent to-brand-dark z-10" />
        <img 
          src="https://images.unsplash.com/photo-1541534741688-6078c6bfb5c5?q=80&w=2069&auto=format&fit=crop" 
          alt="Background Plans"
          className="w-full h-full object-cover opacity-[0.08] grayscale contrast-125"
          referrerPolicy="no-referrer"
        />
      </div>

      <div className="relative z-10">
        <header className="mb-10 mt-4">
        <h2 className="text-brand-secondary text-[10px] font-black uppercase tracking-[0.3em] mb-1">Membresía</h2>
        <h1 className="text-4xl font-black tracking-tighter leading-none">PLANES ELITE</h1>
      </header>

      <div className="space-y-8 pb-10">
        {/* Basic Plan */}
        <div className={cn(
          "glass-card p-8 border-2 transition-all duration-500 relative overflow-hidden group",
          user.plan === 'basic' ? 'border-brand-primary bg-brand-primary/5' : 'border-white/5 bg-white/[0.02]'
        )}>
          {user.plan === 'basic' && (
            <div className="absolute top-0 right-0 bg-brand-primary text-black text-[9px] font-black px-4 py-1.5 rounded-bl-2xl uppercase tracking-widest shadow-lg">
              Plan Actual
            </div>
          )}
          <div className="flex justify-between items-start mb-6">
            <div>
              <h3 className="text-3xl font-black tracking-tighter">BASIC</h3>
              <p className="text-[10px] font-black text-white/40 uppercase tracking-widest mt-1">Transformación Inicial</p>
            </div>
            <span className="text-brand-primary font-black text-xl">GRATIS</span>
          </div>
          <ul className="space-y-4 mb-8">
            <PlanFeature text="Rutina base completa" active />
            <PlanFeature text="Hasta 5 ejercicios extra" active />
            <PlanFeature text="Recordatorios básicos" active />
            <PlanFeature text="Coach Hector IA" active={false} />
            <PlanFeature text="Guías visuales limitadas" active={false} />
          </ul>
          {user.plan !== 'basic' && (
            <button 
              onClick={() => setUser((prev: any) => ({ ...prev, plan: 'basic' }))}
              className="w-full py-4 bg-white/5 text-white/60 font-black rounded-2xl text-xs uppercase tracking-widest hover:bg-white/10 hover:text-white transition-all border border-white/5"
            >
              Cambiar a Basic
            </button>
          )}
        </div>

        {/* Premium Plan */}
        <div className={cn(
          "glass-card p-10 border-2 transition-all duration-500 relative overflow-hidden group",
          user.plan === 'premium' ? 'border-brand-secondary bg-brand-secondary/5' : 'border-brand-secondary/30 bg-brand-secondary/[0.02]'
        )}>
          <div className="absolute top-0 right-0 bg-brand-secondary text-white text-[9px] font-black px-4 py-1.5 rounded-bl-2xl uppercase tracking-widest shadow-2xl">
            {user.plan === 'premium' ? 'Plan Actual' : 'Recomendado'}
          </div>
          
          <div className="absolute -top-24 -left-24 w-64 h-64 bg-brand-secondary/10 blur-[100px] rounded-full group-hover:bg-brand-secondary/20 transition-colors duration-700" />

          <div className="relative z-10">
            <div className="flex justify-between items-start mb-6">
              <div>
                <h3 className="text-4xl font-black tracking-tighter text-white">PREMIUM</h3>
                <p className="text-[10px] font-black text-brand-secondary uppercase tracking-[0.2em] mt-1">Acceso Ilimitado Elite</p>
              </div>
              <div className="text-right">
                <div className="flex items-start justify-end">
                  <span className="text-sm font-black text-brand-secondary mt-1">$</span>
                  <span className="text-4xl font-black text-brand-secondary tracking-tighter">9.99</span>
                </div>
                <span className="text-[10px] font-bold text-white/30 block uppercase tracking-widest">por mes</span>
              </div>
            </div>
            
            <div className="mb-8 p-5 bg-brand-secondary/10 rounded-3xl border border-brand-secondary/20 backdrop-blur-sm">
              <p className="text-xs font-bold text-white/80 uppercase tracking-wide leading-relaxed">
                Diseñado para resultados masivos. Desbloquea todo el potencial de tu genética con Hector AI.
              </p>
            </div>

            <ul className="grid grid-cols-1 gap-4 mb-10">
              <PlanFeature text="Rutina base completa" active />
              <PlanFeature text="Hasta 10 ejercicios extra" active />
              <PlanFeature text="Recordatorios personalizados" active />
              <PlanFeature text="Coach Hector IA (Ilimitado)" active />
              <PlanFeature text="Guías visuales HD generadas por IA" active />
              <PlanFeature text="Soporte prioritario 24/7" active />
            </ul>

            {user.plan !== 'premium' ? (
              <button 
                onClick={() => setUser((prev: any) => ({ ...prev, plan: 'premium' }))}
                className="w-full py-5 bg-brand-secondary text-white font-black rounded-2xl text-sm uppercase tracking-[0.2em] shadow-2xl shadow-brand-secondary/40 hover:scale-[1.02] active:scale-[0.98] transition-all duration-300"
              >
                Mejorar a Premium
              </button>
            ) : (
              <div className="w-full py-5 bg-brand-secondary/20 text-brand-secondary font-black rounded-2xl text-sm uppercase tracking-[0.2em] text-center border border-brand-secondary/30 backdrop-blur-md">
                Suscripción Activa
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  </motion.div>
);
}

function PlanFeature({ text, active }: { text: string, active: boolean }) {
  return (
    <li className={cn("flex items-center gap-3 text-xs font-bold", active ? 'text-white' : 'text-gray-600')}>
      {active ? <CheckCircle2 size={14} className="text-brand-primary" /> : <Lock size={14} />}
      {text}
    </li>
  );
}

function ChatView({ user }: { user: UserState }) {
  const [messages, setMessages] = useState<Message[]>([
    { role: 'model', text: `¡Hola ${user.name}! Soy Hector, tu coach personal. ¿En qué puedo ayudarte hoy con tu transformación? 🔥` }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || loading) return;
    
    const userMsg = input;
    setInput('');
    setMessages(prev => [...prev, { role: 'user', text: userMsg }]);
    setLoading(true);

    try {
      const response = await chatWithHector(userMsg, messages);
      // Split by double line breaks for "multi-message" feel
      const parts = response.split('\n\n').filter(p => p.trim());
      
      setLoading(false);
      
      for (let i = 0; i < parts.length; i++) {
        if (i > 0) await new Promise(r => setTimeout(r, 1000)); // Delay between messages for natural feel
        setMessages(prev => [...prev, { role: 'model', text: parts[i].trim() }]);
      }
    } catch (error) {
      setLoading(false);
      setMessages(prev => [...prev, { role: 'model', text: "Lo siento, tuve un problema de conexión. ¡Sigue dándole duro!" }]);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="flex-1 flex flex-col h-full overflow-hidden bg-brand-dark"
    >
      <header className="p-6 border-b border-white/5 flex items-center gap-4 bg-brand-dark/80 backdrop-blur-2xl z-20">
        <div className="flex items-center gap-4">
          <div className="relative">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-brand-primary to-brand-accent flex items-center justify-center text-black font-black text-xl shadow-lg shadow-brand-primary/20">
              H
            </div>
            <div className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-brand-dark flex items-center justify-center">
              <div className="w-2.5 h-2.5 rounded-full bg-brand-primary animate-pulse" />
            </div>
          </div>
          <div>
            <h3 className="font-black text-base tracking-tight">Hector AI Coach</h3>
            <span className="text-[10px] font-black text-brand-primary uppercase tracking-[0.2em]">Elite Personal Trainer</span>
          </div>
        </div>
      </header>

      <div ref={scrollRef} className="flex-1 overflow-y-auto p-6 space-y-6 pb-40 scroll-smooth">
        {messages.map((msg, i) => (
          <motion.div 
            key={i}
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.4, ease: "easeOut" }}
            className={cn(
              "max-w-[85%] p-5 rounded-[2rem] relative",
              msg.role === 'user' 
                ? 'bg-brand-primary text-black ml-auto rounded-tr-none font-bold shadow-xl shadow-brand-primary/10' 
                : 'bg-white/5 text-white mr-auto rounded-tl-none border border-white/5 backdrop-blur-md'
            )}
          >
            <div className="prose prose-invert text-sm leading-relaxed font-medium">
              <ReactMarkdown>
                {msg.text}
              </ReactMarkdown>
            </div>
            <span className={cn(
              "text-[8px] font-black uppercase tracking-widest mt-2 block opacity-40",
              msg.role === 'user' ? 'text-black/60' : 'text-white/40'
            )}>
              {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </span>
          </motion.div>
        ))}
        {loading && (
          <div className="bg-white/5 text-white mr-auto rounded-[2rem] rounded-tl-none border border-white/5 p-5 flex gap-1.5 items-center">
            <motion.div animate={{ scale: [1, 1.5, 1], opacity: [0.4, 1, 0.4] }} transition={{ repeat: Infinity, duration: 1 }} className="w-1.5 h-1.5 bg-brand-primary rounded-full" />
            <motion.div animate={{ scale: [1, 1.5, 1], opacity: [0.4, 1, 0.4] }} transition={{ repeat: Infinity, duration: 1, delay: 0.2 }} className="w-1.5 h-1.5 bg-brand-primary rounded-full" />
            <motion.div animate={{ scale: [1, 1.5, 1], opacity: [0.4, 1, 0.4] }} transition={{ repeat: Infinity, duration: 1, delay: 0.4 }} className="w-1.5 h-1.5 bg-brand-primary rounded-full" />
          </div>
        )}
      </div>

      <div className="fixed bottom-24 left-1/2 -translate-x-1/2 w-full max-w-md px-6 z-30">
        <div className="relative group">
          <div className="absolute -inset-1 bg-gradient-to-r from-brand-primary to-brand-accent rounded-[2rem] blur opacity-20 group-focus-within:opacity-40 transition-opacity" />
          <div className="relative flex items-center">
            <input 
              type="text" 
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSend()}
              placeholder="Pregúntale a Hector..."
              className="w-full bg-brand-dark border border-white/10 rounded-[2rem] py-5 px-8 pr-16 text-sm font-medium focus:outline-none focus:border-brand-primary/50 transition-all placeholder:text-white/20"
            />
            <button 
              onClick={handleSend}
              disabled={!input.trim() || loading}
              className="absolute right-2.5 w-11 h-11 bg-brand-primary text-black rounded-full flex items-center justify-center shadow-lg shadow-brand-primary/20 hover:scale-105 active:scale-95 transition-all disabled:opacity-50 disabled:grayscale"
            >
              <Send size={20} strokeWidth={2.5} />
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

function ProfileView({ user, setUser, onLogout, firebaseUser, onReset }: { user: UserState, setUser: any, onLogout: () => void, firebaseUser: FirebaseUser | null, onReset: () => void }) {
  const [isEditingName, setIsEditingName] = useState(false);
  const [newName, setNewName] = useState(user.name);

  const handleSaveName = () => {
    if (newName.trim()) {
      setUser((prev: UserState) => ({ ...prev, name: newName.trim() }));
      setIsEditingName(false);
    }
  };

  const stats = [
    { label: 'Sesiones', value: user.stats?.sessions || 0, icon: Dumbbell, color: 'text-brand-primary', bg: 'bg-brand-primary/10' },
    { label: 'Racha', value: `${user.stats?.streak || 0}d`, icon: Flame, color: 'text-brand-secondary', bg: 'bg-brand-secondary/10' },
    { label: 'Logros', value: user.stats?.achievements || 0, icon: Trophy, color: 'text-brand-accent', bg: 'bg-brand-accent/10' },
    { label: 'Puntos XP', value: `${((user.stats?.xp || 0) / 1000).toFixed(1)}k`, icon: Zap, color: 'text-yellow-400', bg: 'bg-yellow-400/10' },
  ];

  const recentAchievements = [
    { title: 'Madrugador', date: 'Hoy', icon: Zap, color: 'text-brand-primary' },
    { title: 'Guerrero de Hierro', date: 'Ayer', icon: Dumbbell, color: 'text-brand-accent' },
    { title: 'Racha de 7 Días', date: 'Hace 2 días', icon: Flame, color: 'text-brand-secondary' },
  ];

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="flex-1 p-6 overflow-y-auto pb-32"
    >
      <header className="mb-10 mt-4 flex justify-between items-center bg-white/[0.02] p-6 rounded-[2.5rem] border border-white/5 relative overflow-hidden group">
        <div className="absolute -top-24 -right-24 w-48 h-48 bg-brand-primary/10 rounded-full blur-3xl group-hover:bg-brand-primary/20 transition-all duration-700" />
        <div className="relative z-10">
          <div className="flex items-center gap-2 mb-2">
            <div className="px-2 py-0.5 bg-brand-primary text-black text-[8px] font-black uppercase tracking-tighter rounded-full">NIVEL 1</div>
            <h2 className="text-brand-primary text-[10px] font-black uppercase tracking-[0.3em]">Tu Perfil</h2>
          </div>
          
          {isEditingName ? (
            <div className="flex items-center gap-2 mb-2">
              <input 
                type="text" 
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="bg-white/10 border border-brand-primary/50 rounded-xl px-4 py-2 text-2xl font-black tracking-tighter focus:outline-none w-full max-w-[200px] text-white"
                autoFocus
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSaveName();
                  if (e.key === 'Escape') {
                    setIsEditingName(false);
                    setNewName(user.name);
                  }
                }}
              />
              <button 
                onClick={handleSaveName}
                className="w-10 h-10 rounded-xl bg-brand-primary text-black flex items-center justify-center shadow-lg shadow-brand-primary/20"
              >
                <Check size={20} />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-3 mb-2 group/name">
              <h1 className="text-4xl font-black tracking-tighter leading-none">{user.name.toUpperCase() || 'GUERRERO'}</h1>
              <button 
                onClick={() => setIsEditingName(true)}
                className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center text-white/20 hover:text-brand-primary hover:bg-brand-primary/10 transition-all opacity-0 group-hover/name:opacity-100"
              >
                <Edit2 size={14} />
              </button>
            </div>
          )}

          <div className="flex items-center gap-2">
            <span className="text-[10px] font-black text-white/40 uppercase tracking-widest">{firebaseUser?.email}</span>
            <div className="w-1 h-1 rounded-full bg-white/10" />
            <span className={cn("text-[10px] font-black uppercase tracking-widest flex items-center gap-1", user.plan === 'premium' ? 'text-brand-secondary' : 'text-white/30')}>
              {user.plan === 'premium' && <Zap size={10} fill="currentColor" />}
              Plan {user.plan}
            </span>
          </div>
        </div>
        <div className="relative">
          <div className="w-20 h-20 rounded-[2.5rem] bg-gradient-to-br from-brand-primary via-brand-accent to-brand-secondary p-[2px] shadow-2xl shadow-brand-primary/20 group-hover:rotate-6 transition-transform duration-500">
            <div className="w-full h-full rounded-[2.4rem] bg-brand-dark flex items-center justify-center text-white font-black text-3xl overflow-hidden">
              {firebaseUser?.photoURL ? (
                <img src={firebaseUser.photoURL} alt="Avatar" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
              ) : (
                (user.name || firebaseUser?.email || '?').charAt(0).toUpperCase()
              )}
            </div>
          </div>
          {user.plan === 'premium' && (
            <div className="absolute -bottom-1 -right-1 w-8 h-8 bg-brand-secondary text-white rounded-full flex items-center justify-center border-4 border-brand-dark shadow-lg">
              <Trophy size={14} fill="currentColor" />
            </div>
          )}
        </div>
      </header>

      <div className="grid grid-cols-2 gap-4 mb-10">
        {stats.map((stat, i) => (
          <motion.div 
            key={i}
            whileHover={{ y: -5 }}
            className="glass-card p-6 bg-white/[0.02] border border-white/5 flex flex-col items-center text-center group hover:border-brand-primary/30 transition-all duration-300 relative overflow-hidden"
          >
            <div className={cn("absolute -bottom-4 -right-4 w-16 h-16 opacity-5 group-hover:opacity-10 transition-opacity", stat.color)}>
              <stat.icon size={64} />
            </div>
            <div className={cn("w-14 h-14 rounded-2xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform shadow-inner", stat.bg, stat.color)}>
              <stat.icon size={28} />
            </div>
            <span className="text-3xl font-black mb-1 tabular-nums tracking-tighter">{stat.value}</span>
            <span className="text-[10px] font-black text-white/30 uppercase tracking-widest">{stat.label}</span>
          </motion.div>
        ))}
      </div>

      <div className="mb-10">
        <h3 className="text-[10px] font-black text-white/40 uppercase tracking-[0.3em] mb-6 ml-2">Logros Recientes</h3>
        <div className="space-y-3">
          {recentAchievements.map((achievement, i) => (
            <div key={i} className="flex items-center justify-between p-4 rounded-2xl bg-white/[0.02] border border-white/5 hover:bg-white/[0.05] transition-all group">
              <div className="flex items-center gap-4">
                <div className={cn("w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center group-hover:scale-110 transition-transform", achievement.color)}>
                  <achievement.icon size={20} />
                </div>
                <div>
                  <h4 className="text-sm font-bold">{achievement.title}</h4>
                  <p className="text-[10px] text-white/30 font-medium uppercase tracking-wider">{achievement.date}</p>
                </div>
              </div>
              <ChevronRight size={16} className="text-white/10 group-hover:text-white/40 transition-colors" />
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-4">
        <h3 className="text-[10px] font-black text-white/40 uppercase tracking-[0.3em] mb-6 ml-2">Ajustes de Cuenta</h3>
        
        <button className="w-full glass-card p-5 flex items-center justify-between group hover:bg-white/5 transition-all">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center text-white/40 group-hover:text-brand-primary transition-colors">
              <Settings size={20} />
            </div>
            <span className="font-bold text-sm">Configuración General</span>
          </div>
          <ChevronRight size={18} className="text-white/20 group-hover:text-white transition-colors" />
        </button>

        <h3 className="text-[10px] font-black text-white/40 uppercase tracking-[0.3em] mb-6 mt-8 ml-2">Horarios y Recordatorios</h3>
        
        <div className="glass-card p-5 space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center text-brand-primary">
                <Clock size={20} />
              </div>
              <div>
                <span className="font-bold text-sm block">Hora de Entrenamiento</span>
                <span className="text-[10px] text-white/30 uppercase font-black">Notificación diaria</span>
              </div>
            </div>
            <input 
              type="time" 
              value={user.settings?.workoutTime || '08:00'}
              onChange={(e) => setUser((prev: UserState) => ({
                ...prev,
                settings: { ...prev.settings!, workoutTime: e.target.value }
              }))}
              className="bg-white/10 border border-white/10 rounded-lg px-3 py-1 text-sm font-bold focus:outline-none focus:border-brand-primary text-white"
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center transition-colors", user.settings?.remindersEnabled ? "bg-brand-secondary/20 text-brand-secondary" : "bg-white/5 text-white/20")}>
                <Bell size={20} />
              </div>
              <div>
                <span className="font-bold text-sm block">Recordatorios</span>
                <span className="text-[10px] text-white/30 uppercase font-black">Alertas de actividad</span>
              </div>
            </div>
            <button 
              onClick={() => setUser((prev: UserState) => ({
                ...prev,
                settings: { ...prev.settings!, remindersEnabled: !prev.settings?.remindersEnabled }
              }))}
              className={cn(
                "w-12 h-6 rounded-full relative transition-all duration-300 border",
                user.settings?.remindersEnabled ? "bg-brand-secondary/20 border-brand-secondary/30" : "bg-white/5 border-white/10"
              )}
            >
              <motion.div 
                animate={{ x: user.settings?.remindersEnabled ? 24 : 4 }}
                className={cn("absolute top-1 w-4 h-4 rounded-full shadow-lg", user.settings?.remindersEnabled ? "bg-brand-secondary" : "bg-white/20")}
              />
            </button>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center transition-colors", user.settings?.alarmEnabled ? "bg-brand-accent/20 text-brand-accent" : "bg-white/5 text-white/20")}>
                <BellRing size={20} />
              </div>
              <div>
                <span className="font-bold text-sm block">Alarmas</span>
                <span className="text-[10px] text-white/30 uppercase font-black">Sonido de alta intensidad</span>
              </div>
            </div>
            <button 
              onClick={() => setUser((prev: UserState) => ({
                ...prev,
                settings: { ...prev.settings!, alarmEnabled: !prev.settings?.alarmEnabled }
              }))}
              className={cn(
                "w-12 h-6 rounded-full relative transition-all duration-300 border",
                user.settings?.alarmEnabled ? "bg-brand-accent/20 border-brand-accent/30" : "bg-white/5 border-white/10"
              )}
            >
              <motion.div 
                animate={{ x: user.settings?.alarmEnabled ? 24 : 4 }}
                className={cn("absolute top-1 w-4 h-4 rounded-full shadow-lg", user.settings?.alarmEnabled ? "bg-brand-accent" : "bg-white/20")}
              />
            </button>
          </div>
        </div>

        <button 
          onClick={onReset}
          className="w-full mt-4 py-6 border border-white/10 text-white/40 font-black text-[10px] uppercase tracking-[0.3em] hover:bg-white/5 hover:text-white rounded-[1.5rem] transition-all duration-300 flex items-center justify-center gap-3"
        >
          <Repeat size={16} />
          Reiniciar Todo
        </button>

        <button 
          onClick={onLogout}
          className="w-full mt-4 py-6 border border-red-500/20 text-red-500 font-black text-[10px] uppercase tracking-[0.3em] hover:bg-red-500 hover:text-white rounded-[1.5rem] transition-all duration-300 flex items-center justify-center gap-3"
        >
          <LogOut size={16} />
          Cerrar Sesión
        </button>
      </div>
    </motion.div>
  );
}

function LoginView({ 
  view, 
  setView, 
  email, 
  setEmail, 
  password, 
  setPassword, 
  error, 
  onEmailAuth, 
  onGoogleAuth, 
  isLoading 
}: any) {
  return (
    <div className="min-h-screen bg-brand-dark flex flex-col p-6 overflow-y-auto relative">
      {/* Fondo con imagen de Jeff Seid */}
      <div className="fixed inset-0 z-0">
        <img 
          src="https://cambiatufisico.com/wp-content/uploads/jeff-seid-1.jpg" 
          alt="Background" 
          className="w-full h-full object-cover opacity-40 grayscale-[0.3]"
          referrerPolicy="no-referrer"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-brand-dark via-brand-dark/80 to-transparent" />
      </div>

      <div className="flex-1 flex flex-col justify-center relative z-10 max-w-md mx-auto w-full">
        <header className="text-center mb-12">
          <motion.div 
            initial={{ scale: 0.8, rotate: -10 }}
            animate={{ scale: 1, rotate: 0 }}
            className="w-20 h-20 bg-brand-primary rounded-[2rem] flex items-center justify-center mx-auto mb-6 shadow-2xl shadow-brand-primary/20"
          >
            <Dumbbell size={40} className="text-black" />
          </motion.div>
          <h1 className="text-5xl font-black italic tracking-tighter uppercase leading-none mb-2">
            GIM<span className="text-brand-primary"> MUSC</span>
          </h1>
          <p className="text-white/40 text-[10px] font-black uppercase tracking-[0.3em]">Elite Training System</p>
        </header>

        <div className="glass-card p-8 bg-white/[0.02] border border-white/5">
          <h2 className="text-2xl font-black uppercase tracking-widest mb-8 text-center italic">
            {view === 'login' ? 'Bienvenido de Nuevo' : 'Crea tu Cuenta'}
          </h2>

          <form onSubmit={onEmailAuth} className="space-y-6">
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-white/30 ml-2">Email</label>
              <div className="relative">
                <Mail className="absolute left-5 top-1/2 -translate-y-1/2 text-white/20" size={18} />
                <input 
                  type="email" 
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 pl-14 pr-6 text-sm font-bold focus:outline-none focus:border-brand-primary transition-all"
                  placeholder="tu@email.com"
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-white/30 ml-2">Contraseña</label>
              <div className="relative">
                <LockIcon className="absolute left-5 top-1/2 -translate-y-1/2 text-white/20" size={18} />
                <input 
                  type="password" 
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 pl-14 pr-6 text-sm font-bold focus:outline-none focus:border-brand-primary transition-all"
                  placeholder="••••••••"
                  required
                />
              </div>
            </div>

            {error && (
              <p className="text-red-500 text-[10px] font-black uppercase tracking-widest text-center bg-red-500/10 py-3 rounded-xl border border-red-500/20">
                {error}
              </p>
            )}

            <button 
              type="submit"
              disabled={isLoading}
              className="w-full py-5 bg-brand-primary text-black font-black rounded-2xl text-[10px] uppercase tracking-[0.3em] shadow-xl shadow-brand-primary/20 hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50"
            >
              {isLoading ? 'Procesando...' : view === 'login' ? 'Iniciar Sesión' : 'Registrarse'}
            </button>
          </form>

          <div className="relative my-10">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-white/5"></div>
            </div>
            <div className="relative flex justify-center text-[10px] uppercase font-black tracking-widest">
              <span className="bg-brand-dark px-4 text-white/20 italic">O continúa con</span>
            </div>
          </div>

          <button 
            onClick={onGoogleAuth}
            disabled={isLoading}
            className="w-full py-5 bg-white/5 border border-white/10 text-white font-black rounded-2xl text-[10px] uppercase tracking-[0.3em] hover:bg-white/10 transition-all flex items-center justify-center gap-3"
          >
            <Chrome size={18} />
            Google
          </button>

          <p className="mt-10 text-center text-[10px] font-black uppercase tracking-widest text-white/20">
            {view === 'login' ? '¿No tienes cuenta?' : '¿Ya tienes cuenta?'}
            <button 
              onClick={() => setView(view === 'login' ? 'signup' : 'login')}
              className="ml-2 text-brand-primary hover:underline"
            >
              {view === 'login' ? 'Regístrate' : 'Inicia Sesión'}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}

function AddExerciseModal({ onClose, onAdd }: { onClose: () => void, onAdd: (name: string, sets: number, reps: string, category: string, weight?: number, unit?: string) => void }) {
  const [name, setName] = useState('');
  const [sets, setSets] = useState(3);
  const [reps, setReps] = useState('12');
  const [weight, setWeight] = useState(0);
  const [unit, setUnit] = useState('kg');
  const [category, setCategory] = useState('Tren Superior');

  const suggestions = [
    { name: 'Press de Banca', sets: 4, reps: '8-10', weight: 60, icon: '🏋️‍♂️', category: 'Tren Superior' },
    { name: 'Sentadillas', sets: 4, reps: '10-12', weight: 80, icon: '🦵', category: 'Tren Inferior' },
    { name: 'Peso Muerto', sets: 3, reps: '6-8', weight: 100, icon: '🔥', category: 'Tren Inferior' },
    { name: 'Dominadas', sets: 3, reps: 'Fallo', weight: 0, icon: '🧗‍♂️', category: 'Tren Superior' },
    { name: 'Press Militar', sets: 4, reps: '10', weight: 40, icon: '💪', category: 'Tren Superior' },
    { name: 'Curl de Bíceps', sets: 3, reps: '12', weight: 15, icon: '💪', category: 'Tren Superior' },
    { name: 'Copa Tríceps', sets: 3, reps: '12', weight: 20, icon: '⚡', category: 'Tren Superior' },
    { name: 'Elevaciones Laterales', sets: 4, reps: '15', weight: 10, icon: '🕊️', category: 'Tren Superior' },
    { name: 'Remo con Mancuerna', sets: 3, reps: '10', weight: 25, icon: '🚣‍♂️', category: 'Tren Superior' },
    { name: 'Zancadas', sets: 3, reps: '12', weight: 40, icon: '🏃‍♂️', category: 'Tren Inferior' },
  ];

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] bg-brand-dark/95 backdrop-blur-xl flex items-end sm:items-center justify-center p-4"
    >
      <motion.div 
        initial={{ y: 200, scale: 0.95 }}
        animate={{ y: 0, scale: 1 }}
        exit={{ y: 200, scale: 0.95 }}
        className="w-full max-w-lg bg-brand-card rounded-[3rem] p-8 pb-12 border border-white/10 max-h-[90vh] overflow-y-auto relative shadow-[0_0_100px_rgba(0,0,0,0.5)]"
      >
        <div className="absolute top-4 left-1/2 -translate-x-1/2 w-12 h-1.5 bg-white/10 rounded-full" />
        
        <div className="flex justify-between items-center mb-10 mt-4">
          <div>
            <h3 className="text-3xl font-black tracking-tighter uppercase leading-none">Nuevo Ejercicio</h3>
            <p className="text-[10px] font-black text-brand-primary uppercase tracking-widest mt-2">Personaliza tu rutina</p>
          </div>
          <button onClick={onClose} className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center text-white/40 hover:text-white hover:bg-white/10 transition-all border border-white/5">
            <X size={24} />
          </button>
        </div>

        <div className="space-y-8">
          <div>
            <div className="flex items-center justify-between mb-4">
              <label className="text-[10px] font-black uppercase tracking-[0.2em] text-white/30">Sugerencias Rápidas</label>
              <span className="text-[8px] font-bold text-white/20 uppercase">Desliza para ver más</span>
            </div>
            <div className="flex gap-3 overflow-x-auto pb-4 no-scrollbar -mx-2 px-2">
              {suggestions.map((s, i) => (
                <button 
                  key={i}
                  onClick={() => {
                    setName(s.name);
                    setSets(s.sets);
                    setReps(s.reps);
                    setWeight(s.weight);
                    setCategory(s.category);
                  }}
                  className="flex-shrink-0 px-6 py-4 bg-white/[0.03] border border-white/5 rounded-2xl flex flex-col items-center gap-2 hover:border-brand-primary/50 hover:bg-brand-primary/5 transition-all group"
                >
                  <span className="text-xl group-hover:scale-125 transition-transform">{s.icon}</span>
                  <span className="text-[10px] font-black uppercase tracking-widest whitespace-nowrap">{s.name}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-6">
            <div>
              <label className="text-[10px] font-black uppercase tracking-[0.2em] text-white/30 mb-3 block ml-2">Categoría</label>
              <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar">
                {['Tren Superior', 'Tren Inferior', 'Core', 'Otros'].map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setCategory(cat)}
                    className={cn(
                      "flex-shrink-0 px-5 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all border whitespace-nowrap",
                      category === cat 
                        ? "bg-brand-primary text-black border-brand-primary shadow-lg shadow-brand-primary/20" 
                        : "bg-white/5 text-white/40 border-white/5 hover:bg-white/10"
                    )}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="relative">
              <label className="text-[10px] font-black uppercase tracking-[0.2em] text-white/30 mb-3 block ml-2">Nombre del Ejercicio</label>
              <div className="relative">
                <div className="absolute left-5 top-1/2 -translate-y-1/2 text-brand-primary">
                  <Dumbbell size={20} />
                </div>
                <input 
                  type="text" 
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ej: Press Francés..."
                  className="w-full bg-white/5 border border-white/10 rounded-[1.5rem] py-5 pl-14 pr-6 text-xl font-black focus:outline-none focus:border-brand-primary transition-all placeholder:text-white/10"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-6">
              <div className="relative">
                <label className="text-[10px] font-black uppercase tracking-[0.2em] text-white/30 mb-3 block ml-2">Series</label>
                <div className="relative">
                  <div className="absolute left-5 top-1/2 -translate-y-1/2 text-brand-secondary">
                    <Layers size={20} />
                  </div>
                  <input 
                    type="number" 
                    value={sets}
                    onChange={(e) => setSets(parseInt(e.target.value) || 0)}
                    className="w-full bg-white/5 border border-white/10 rounded-[1.5rem] py-5 pl-14 pr-6 text-xl font-black focus:outline-none focus:border-brand-primary transition-all"
                  />
                </div>
              </div>
              <div className="relative">
                <label className="text-[10px] font-black uppercase tracking-[0.2em] text-white/30 mb-3 block ml-2">Reps</label>
                <div className="relative">
                  <div className="absolute left-5 top-1/2 -translate-y-1/2 text-brand-accent">
                    <Repeat size={20} />
                  </div>
                  <input 
                    type="text" 
                    value={reps}
                    onChange={(e) => setReps(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-[1.5rem] py-5 pl-14 pr-6 text-xl font-black focus:outline-none focus:border-brand-primary transition-all"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-6">
              <div className="relative">
                <label className="text-[10px] font-black uppercase tracking-[0.2em] text-white/30 mb-3 block ml-2">Peso Inicial</label>
                <div className="relative">
                  <div className="absolute left-5 top-1/2 -translate-y-1/2 text-brand-secondary">
                    <Weight size={20} />
                  </div>
                  <input 
                    type="number" 
                    value={weight}
                    onChange={(e) => setWeight(parseFloat(e.target.value) || 0)}
                    className="w-full bg-white/5 border border-white/10 rounded-[1.5rem] py-5 pl-14 pr-6 text-xl font-black focus:outline-none focus:border-brand-primary transition-all"
                  />
                </div>
              </div>
              <div className="relative">
                <label className="text-[10px] font-black uppercase tracking-[0.2em] text-white/30 mb-3 block ml-2">Unidad</label>
                <div className="flex gap-2 mt-1">
                  {['kg', 'lb'].map(u => (
                    <button
                      key={u}
                      onClick={() => setUnit(u)}
                      className={cn(
                        "flex-1 py-4 rounded-2xl text-xs font-black uppercase tracking-widest border transition-all",
                        unit === u ? "bg-brand-secondary text-white border-brand-secondary" : "bg-white/5 text-white/30 border-white/5"
                      )}
                    >
                      {u}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <button 
            disabled={!name}
            onClick={() => {
              onAdd(name, sets, reps, category, weight, unit);
              onClose();
            }}
            className="w-full py-6 bg-brand-primary text-black font-black rounded-[1.5rem] text-sm uppercase tracking-[0.2em] shadow-2xl shadow-brand-primary/20 hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-30 disabled:grayscale relative overflow-hidden group"
          >
            <div className="absolute inset-0 bg-white/20 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700 skew-x-12" />
            <span className="relative z-10">Agregar a la Rutina</span>
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

function ExerciseGuideModal({ exercise, onClose }: { exercise: Exercise, onClose: () => void }) {
  const [imageUrl, setImageUrl] = useState<string | null>(null);

  useEffect(() => {
    generateExerciseImage(exercise.name).then(setImageUrl);
  }, [exercise.name]);

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] bg-brand-dark/95 backdrop-blur-xl flex flex-col p-6 overflow-y-auto"
    >
      <header className="flex justify-between items-center mb-10 mt-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <div className="w-2 h-2 rounded-full bg-brand-primary animate-pulse" />
            <h2 className="text-brand-primary text-[10px] font-black uppercase tracking-[0.3em]">Guía Visual IA</h2>
          </div>
          <h1 className="text-3xl font-black tracking-tighter uppercase leading-none">{exercise.name}</h1>
        </div>
        <button onClick={onClose} className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center border border-white/10 hover:bg-white/10 transition-all">
          <X size={24} />
        </button>
      </header>

      <div className="space-y-8 pb-10">
        <div className="relative group">
          <div className="absolute -inset-1 bg-gradient-to-r from-brand-primary to-brand-accent rounded-[2.5rem] blur opacity-20 group-hover:opacity-40 transition-opacity" />
          <div className="relative aspect-video w-full rounded-[2.5rem] overflow-hidden bg-brand-card border border-white/10 shadow-2xl">
            {imageUrl ? (
              <motion.img 
                initial={{ scale: 1.1, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                src={imageUrl} 
                alt={exercise.name} 
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-4">
                <div className="w-10 h-10 border-4 border-brand-primary border-t-transparent rounded-full animate-spin" />
                <span className="text-[10px] font-black text-white/20 uppercase tracking-widest">Generando Guía...</span>
              </div>
            )}
            <div className="absolute bottom-6 left-6 flex gap-2">
              <div className="bg-black/60 backdrop-blur-md px-4 py-2 rounded-xl border border-white/10 flex items-center gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-brand-primary" />
                <span className="text-[8px] font-black uppercase tracking-widest text-white">Referencia IA</span>
              </div>
              <div className="bg-brand-primary/20 backdrop-blur-md px-4 py-2 rounded-xl border border-brand-primary/30 flex items-center gap-2">
                <span className="text-[8px] font-black uppercase tracking-widest text-brand-primary">HD 4K</span>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4">
          <div className="glass-card p-4 flex flex-col items-center text-center border-white/5">
            <Dumbbell size={16} className="text-brand-primary mb-2" />
            <span className="text-[8px] font-black text-white/30 uppercase tracking-widest mb-1">Músculo</span>
            <span className="text-[10px] font-black uppercase">Principal</span>
          </div>
          <div className="glass-card p-4 flex flex-col items-center text-center border-white/5">
            <Zap size={16} className="text-brand-secondary mb-2" />
            <span className="text-[8px] font-black text-white/30 uppercase tracking-widest mb-1">Intensidad</span>
            <span className="text-[10px] font-black uppercase">Alta</span>
          </div>
          <div className="glass-card p-4 flex flex-col items-center text-center border-white/5">
            <Flame size={16} className="text-brand-accent mb-2" />
            <span className="text-[8px] font-black text-white/30 uppercase tracking-widest mb-1">Dificultad</span>
            <span className="text-[10px] font-black uppercase">Media</span>
          </div>
        </div>

        <div className="glass-card p-8 border border-white/5 relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-32 h-32 bg-brand-primary/5 rounded-full -mr-16 -mt-16 blur-3xl group-hover:bg-brand-primary/10 transition-all" />
          <h4 className="font-black mb-6 uppercase text-xs tracking-[0.3em] text-brand-primary flex items-center gap-2">
            <div className="w-4 h-[1px] bg-brand-primary" />
            Protocolo de Ejecución
          </h4>
          <ul className="space-y-4">
            {[
              'Controla el peso en todo momento.',
              'Rango de movimiento completo.',
              'Conexión mente-músculo enfocada.',
              'Respiración rítmica y profunda.'
            ].map((step, i) => (
              <li key={i} className="flex gap-4 items-start group/item">
                <div className="w-6 h-6 rounded-lg bg-white/5 flex items-center justify-center text-[10px] font-black text-brand-primary border border-white/5 group-hover/item:border-brand-primary/30 transition-all">
                  {i + 1}
                </div>
                <p className="text-sm text-white/60 font-medium leading-relaxed group-hover/item:text-white transition-colors">{step}</p>
              </li>
            ))}
          </ul>
        </div>

        <div className="p-8 bg-gradient-to-br from-brand-secondary/10 to-transparent border border-brand-secondary/20 rounded-[2rem] relative overflow-hidden group">
          <div className="absolute -bottom-10 -right-10 opacity-10 group-hover:scale-110 transition-transform duration-700">
            <Info size={120} />
          </div>
          <div className="relative z-10">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-brand-secondary/20 flex items-center justify-center text-brand-secondary">
                <Info size={20} />
              </div>
              <h4 className="font-black text-sm uppercase tracking-[0.2em] text-brand-secondary">Tip de Hector</h4>
            </div>
            <p className="text-sm text-white/50 italic leading-relaxed">
              "Para ectomorfos y mesomorfos, la forma es más importante que el peso. Si no sientes el músculo trabajar, baja la carga y concéntrate en la contracción."
            </p>
          </div>
        </div>

        <button 
          onClick={onClose} 
          className="w-full py-6 bg-white text-black font-black rounded-[1.5rem] text-xs uppercase tracking-[0.3em] shadow-2xl hover:bg-brand-primary transition-all duration-300"
        >
          ENTENDIDO
        </button>
      </div>
    </motion.div>
  );
}
