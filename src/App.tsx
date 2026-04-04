import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { BodyType, Plan, Day, Goal, Reminder, Message, Workout, Exercise, ProgressImage, WorkoutGroup } from './types';
import { DAY_NAMES, DAY_LABELS, DAY_EMOJIS, REST_DAYS, ECTO_WORKOUTS, MESO_WORKOUTS, ECTO_MOTIVATIONS, MESO_MOTIVATIONS } from './constants';
import { Trophy, Home, Dumbbell, Target, Beef, Bell, Bot, X, ChevronRight, Plus, Minus, ChevronLeft, Pencil, Trash2, Check, Lock, Star, Settings, Crown, Activity } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// --- Firebase ---
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import { doc, getDoc, onSnapshot, setDoc, updateDoc, collection, query, where, serverTimestamp, deleteDoc } from 'firebase/firestore';

// --- Components ---
import SplashScreen from './components/SplashScreen';
import Dashboard from './components/Dashboard';
import WorkoutView from './components/WorkoutView';
import GoalsView from './components/GoalsView';
import NutritionView from './components/NutritionView';
import RemindersView from './components/RemindersView';
import ChatView from './components/ChatView';
import SettingsView from './components/SettingsView';
import ActiveWorkoutView from './components/ActiveWorkoutView';
import NotificationToast from './components/Notification';
import PlanGate from './components/PlanGate';
import TypeSelector from './components/TypeSelector';
import { AuthView } from './components/AuthView';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [isStarted, setIsStarted] = useState(() => localStorage.getItem('isStarted') === 'true');
  const [showTypeSelector, setShowTypeSelector] = useState(false);
  const [bodyType, setBodyType] = useState<BodyType>('ecto');
  const [plan, setPlan] = useState<Plan>('basic');
  const [activeTab, setActiveTab] = useState(() => localStorage.getItem('activeTab') || 'home');
  const [currentDay, setCurrentDay] = useState<Day>('monday');
  const [currentWeek, setCurrentWeek] = useState(1);
  const [checkedExercises, setCheckedExercises] = useState<Record<string, boolean>>({});
  const [dayLabels, setDayLabels] = useState<Record<Day, string>>(DAY_LABELS);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [progressImages, setProgressImages] = useState<ProgressImage[]>([]);
  const [activeWorkoutGroups, setActiveWorkoutGroups] = useState<WorkoutGroup[] | null>(null);
  const [reminders, setReminders] = useState<Reminder[]>([
    { id: 'training', on: true, name: 'Entrenamiento', time: '07:00', msg: 'Hora de entrenar. No rompas la cadena.', icon: '🏋️', notified: false, repeat: 'daily' },
    { id: 'hydration', on: true, name: 'Hidratación', time: '10:00', msg: 'Hidrátate. Tu rendimiento depende de esto.', icon: '💧', notified: false, repeat: 'daily' },
    { id: 'nutrition', on: false, name: 'Alimentación', time: '13:00', msg: 'Sin calorías no hay masa. No te saltes comidas.', icon: '🍗', notified: false, repeat: 'daily' },
    { id: 'rest', on: true, name: 'Descanso', time: '22:30', msg: 'Dormir también construye músculo.', icon: '😴', notified: false, repeat: 'daily' },
  ]);
  const [showGate, setShowGate] = useState(false);
  const [notification, setNotification] = useState<{ icon: string; title: string; msg: string } | null>(null);
  const [showDoneOverlay, setShowDoneOverlay] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [completedDays, setCompletedDays] = useState<Record<string, boolean>>({});
  const [calWeekOffset, setCalWeekOffset] = useState(0);
  const [hydration, setHydration] = useState<number>(0);
  const [streak, setStreak] = useState<number>(0);
  const [personalRecords, setPersonalRecords] = useState<Record<string, number>>({});
  const [hectorQuote, setHectorQuote] = useState<string>('Hoy es un buen día para superar tus límites.');

  // User Settings State
  const [userName, setUserName] = useState('GUERRERO');
  const [userGoal, setUserGoal] = useState('GANAR MASA MUSCULAR');
  const [geminiKey, setGeminiKey] = useState('AIzaSyCD1dyqDlXU-dhJlN4bHxBFPqzOT7-Yt7s');
  const [openaiKey, setOpenaiKey] = useState('');
  const [units, setUnits] = useState<'kg' | 'lb'>('kg');

  // Persist state
  useEffect(() => {
    localStorage.setItem('isStarted', isStarted.toString());
  }, [isStarted]);

  useEffect(() => {
    localStorage.setItem('activeTab', activeTab);
  }, [activeTab]);

  // Firebase Auth Listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthLoading(false);
      if (!currentUser) {
        // Reset all user-specific state on logout
        setIsStarted(false);
        setBodyType('ecto');
        setPlan('basic');
        setActiveTab('home');
        setWorkouts(JSON.parse(JSON.stringify(ECTO_WORKOUTS)));
        setGoals([]);
        setProgressImages([]);
        setReminders([
          { id: 'training', on: true, name: 'Entrenamiento', time: '07:00', msg: 'Hora de entrenar. No rompas la cadena.', icon: '🏋️', notified: false, repeat: 'daily' },
          { id: 'hydration', on: true, name: 'Hidratación', time: '10:00', msg: 'Hidrátate. Tu rendimiento depende de esto.', icon: '💧', notified: false, repeat: 'daily' },
          { id: 'nutrition', on: false, name: 'Alimentación', time: '13:00', msg: 'Sin calorías no hay masa. No te saltes comidas.', icon: '🍗', notified: false, repeat: 'daily' },
          { id: 'rest', on: true, name: 'Descanso', time: '22:30', msg: 'Dormir también construye músculo.', icon: '😴', notified: false, repeat: 'daily' },
        ]);
        setCheckedExercises({});
        setHydration(0);
        setStreak(0);
        setPersonalRecords({});
        setUserName('GUERRERO');
        setUserGoal('GANAR MASA MUSCULAR');
        setGeminiKey('AIzaSyCD1dyqDlXU-dhJlN4bHxBFPqzOT7-Yt7s');
        setOpenaiKey('');
        setUnits('kg');
        localStorage.removeItem('isStarted');
        localStorage.removeItem('activeTab');
      }
    });
    return () => unsubscribe();
  }, []);

  // PWA Install Prompt
  useEffect(() => {
    const handler = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setDeferredPrompt(null);
    }
  };

  // Sync User Profile from Firestore
  useEffect(() => {
    if (!user) return;

    const userDocRef = doc(db, 'users', user.uid);
    const unsubscribe = onSnapshot(userDocRef, (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        setUserName(data.name || 'GUERRERO');
        setBodyType(data.bodyType || 'ecto');
        if (data.bodyType) {
          setIsStarted(true);
        }
        setPlan(data.plan || 'basic');
        setUnits(data.units || 'kg');
        setUserGoal(data.goal || 'GANAR MASA MUSCULAR');
        setGeminiKey(data.geminiKey || 'AIzaSyCD1dyqDlXU-dhJlN4bHxBFPqzOT7-Yt7s');
        setOpenaiKey(data.openaiKey || '');
        // Initial workouts load based on body type if not already set
        if (!workouts || Object.keys(workouts).length === 0) {
          const defaultWorkouts = data.bodyType === 'ecto' ? ECTO_WORKOUTS : MESO_WORKOUTS;
          setWorkouts(JSON.parse(JSON.stringify(defaultWorkouts)));
        }
      }
    }, (error) => handleFirestoreError(error, OperationType.GET, `users/${user.uid}`));

    return () => unsubscribe();
  }, [user]);

  // Sync Hydration from Firestore
  useEffect(() => {
    if (!user) return;
    const today = new Date().toISOString().split('T')[0];
    const hydrationDocId = `${user.uid}_${today}`;
    const hydrationDocRef = doc(db, 'hydration', hydrationDocId);
    
    const unsubscribe = onSnapshot(hydrationDocRef, (docSnap) => {
      if (docSnap.exists()) {
        setHydration(docSnap.data().count);
      } else {
        setHydration(0);
      }
    }, (error) => handleFirestoreError(error, OperationType.GET, `hydration/${hydrationDocId}`));

    return () => unsubscribe();
  }, [user]);

  // Sync Streak from Firestore
  useEffect(() => {
    if (!user) return;
    const streakDocRef = doc(db, 'streaks', user.uid);
    
    const unsubscribe = onSnapshot(streakDocRef, (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        const today = new Date().toISOString().split('T')[0];
        const lastUpdate = data.lastUpdate;
        
        // Simple streak logic: if last update was yesterday, keep streak. If today, keep. Else reset.
        const lastDate = new Date(lastUpdate);
        const currentDate = new Date(today);
        const diffTime = Math.abs(currentDate.getTime() - lastDate.getTime());
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        
        if (diffDays <= 1) {
          setStreak(data.current);
        } else {
          setStreak(0);
        }
      } else {
        setStreak(0);
      }
    }, (error) => handleFirestoreError(error, OperationType.GET, `streaks/${user.uid}`));

    return () => unsubscribe();
  }, [user]);

  // Sync PRs from Firestore
  useEffect(() => {
    if (!user) return;
    const prsQuery = query(collection(db, 'prs'), where('uid', '==', user.uid));
    
    const unsubscribe = onSnapshot(prsQuery, (snapshot) => {
      const prs: Record<string, number> = {};
      snapshot.docs.forEach(doc => {
        const data = doc.data();
        prs[data.exerciseId] = data.weight;
      });
      setPersonalRecords(prs);
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'prs'));

    return () => unsubscribe();
  }, [user]);

  // Update Hydration
  const updateHydration = async (newCount: number) => {
    if (!user) return;
    const today = new Date().toISOString().split('T')[0];
    const hydrationDocId = `${user.uid}_${today}`;
    try {
      await setDoc(doc(db, 'hydration', hydrationDocId), {
        uid: user.uid,
        date: today,
        count: newCount,
        target: 8
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `hydration/${hydrationDocId}`);
    }
  };

  // Update PR
  const updatePR = async (exerciseId: string, exerciseName: string, weight: number) => {
    if (!user) {
      console.warn('Cannot update PR: No user logged in');
      return;
    }
    
    // Update local state immediately for responsiveness
    setPersonalRecords(prev => ({
      ...prev,
      [exerciseId]: weight
    }));

    const prDocId = `${user.uid}_${exerciseId}`;
    try {
      await setDoc(doc(db, 'prs', prDocId), {
        uid: user.uid,
        exerciseId,
        exerciseName,
        weight,
        date: new Date().toISOString().split('T')[0]
      });
      console.log('PR updated in Firestore:', prDocId);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `prs/${prDocId}`);
    }
  };

  // Update Streak
  const updateStreak = useCallback(async () => {
    if (!user) return;
    const today = new Date().toISOString().split('T')[0];
    const streakDocRef = doc(db, 'streaks', user.uid);
    try {
      const docSnap = await getDoc(streakDocRef);
      if (docSnap.exists()) {
        const data = docSnap.data();
        if (data.lastUpdate !== today) {
          const lastDate = new Date(data.lastUpdate);
          const currentDate = new Date(today);
          const diffTime = Math.abs(currentDate.getTime() - lastDate.getTime());
          const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
          
          let newStreak = 1;
          if (diffDays === 1) {
            newStreak = data.current + 1;
            notify('🔥', '¡RACHA AUMENTADA!', `¡Llevas ${newStreak} días seguidos entrenando!`);
          }
          
          await updateDoc(streakDocRef, {
            current: newStreak,
            lastUpdate: today
          });
        }
      } else {
        await setDoc(streakDocRef, {
          uid: user.uid,
          current: 1,
          lastUpdate: today
        });
        notify('🔥', '¡PRIMERA RACHA!', '¡Has comenzado tu racha de entrenamiento!');
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `streaks/${user.uid}`);
    }
  }, [user]);

  // Hector IA Quote Logic
  useEffect(() => {
    const quotes = bodyType === 'ecto' ? ECTO_MOTIVATIONS : MESO_MOTIVATIONS;
    const randomQuote = quotes[Math.floor(Math.random() * quotes.length)];
    setHectorQuote(randomQuote);
  }, [bodyType]);

  // Sync Progress from Firestore
  useEffect(() => {
    if (!user || !bodyType) return;

    const progressQuery = query(
      collection(db, 'progress'), 
      where('uid', '==', user.uid),
      where('bodyType', '==', bodyType)
    );
    const unsubscribe = onSnapshot(progressQuery, (snapshot) => {
      const progress: Record<string, boolean> = {};
      snapshot.docs.forEach(doc => {
        const data = doc.data();
        progress[data.exerciseKey] = data.completed;
      });
      setCheckedExercises(progress);
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'progress'));

    return () => unsubscribe();
  }, [user, bodyType]);

  // Sync Workouts from Firestore
  useEffect(() => {
    if (!user || !bodyType) return;

    const workoutsQuery = query(
      collection(db, 'workouts'), 
      where('uid', '==', user.uid),
      where('bodyType', '==', bodyType)
    );
    const unsubscribe = onSnapshot(workoutsQuery, (snapshot) => {
      const syncedWorkouts: Partial<Record<Day, Workout>> = {};
      snapshot.docs.forEach(doc => {
        const data = doc.data();
        syncedWorkouts[data.day as Day] = { groups: data.groups };
      });
      
      if (Object.keys(syncedWorkouts).length > 0) {
        // When syncing from Firestore, we want to replace the defaults for the days we have data for
        setWorkouts(prev => ({ ...prev, ...syncedWorkouts }));
      }
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'workouts'));

    return () => unsubscribe();
  }, [user, bodyType]);

  // Initialize day
  useEffect(() => {
    const jsDay = new Date().getDay();
    const map: Record<number, Day> = { 0: 'sunday', 1: 'monday', 2: 'tuesday', 3: 'wednesday', 4: 'thursday', 5: 'friday', 6: 'saturday' };
    setCurrentDay(map[jsDay] || 'monday');
  }, []);

  const updateProfileField = async (field: string, value: any) => {
    if (!user) return;
    try {
      await updateDoc(doc(db, 'users', user.uid), { [field]: value });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
    }
  };

  const notify = (icon: string, title: string, msg: string) => {
    setNotification({ icon, title, msg });
    setTimeout(() => setNotification(null), 4000);
  };

  const showDone = useCallback(() => {
    setShowDoneOverlay(true);
  }, []);

  // Sync Reminders from Firestore
  useEffect(() => {
    if (!user) return;

    const remindersQuery = query(collection(db, 'reminders'), where('uid', '==', user.uid));
    const unsubscribe = onSnapshot(remindersQuery, (snapshot) => {
      const syncedReminders: Reminder[] = snapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: data.id,
          on: data.on,
          name: data.name,
          time: data.time,
          date: data.date,
          repeat: data.repeat || 'daily',
          msg: data.msg,
          icon: data.icon,
          notified: data.notified
        };
      });
      
      if (syncedReminders.length > 0) {
        setReminders(syncedReminders);
      }
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'reminders'));

    return () => unsubscribe();
  }, [user]);

  // Sync Goals from Firestore
  useEffect(() => {
    if (!user) return;

    const goalsQuery = query(collection(db, 'goals'), where('uid', '==', user.uid));
    const unsubscribe = onSnapshot(goalsQuery, (snapshot) => {
      const syncedGoals: Goal[] = snapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: data.id,
          name: data.name,
          type: data.type,
          startVal: data.startVal,
          targetVal: data.targetVal,
          currentVal: data.currentVal,
          dateStart: data.dateStart,
          dateEnd: data.dateEnd,
          notes: data.notes,
          done: data.done,
          createdAt: data.createdAt
        };
      });
      
      // Sort by creation date to keep order consistent
      setGoals(syncedGoals.sort((a, b) => b.createdAt - a.createdAt));
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'goals'));

    return () => unsubscribe();
  }, [user]);

  // Sync Progress Images from Firestore
  useEffect(() => {
    if (!user) return;

    const imagesQuery = query(collection(db, 'progress_images'), where('uid', '==', user.uid));
    const unsubscribe = onSnapshot(imagesQuery, (snapshot) => {
      const syncedImages: ProgressImage[] = snapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: data.id,
          url: data.url,
          date: data.date,
          weight: data.weight,
          learning: data.learning,
          annotations: data.annotations || []
        };
      });
      
      // Sort by date (descending)
      setProgressImages(syncedImages.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()));
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'progress_images'));

    return () => unsubscribe();
  }, [user]);

  const syncReminder = async (reminder: Reminder) => {
    if (!user) return;
    try {
      await setDoc(doc(db, 'reminders', `${user.uid}_${reminder.id}`), {
        ...reminder,
        uid: user.uid
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `reminders/${user.uid}_${reminder.id}`);
    }
  };

  const deleteReminderFromFirestore = async (id: string) => {
    if (!user) return;
    try {
      await deleteDoc(doc(db, 'reminders', `${user.uid}_${id}`));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `reminders/${user.uid}_${id}`);
    }
  };

  const syncGoal = async (goal: Goal) => {
    if (!user) return;
    try {
      await setDoc(doc(db, 'goals', `${user.uid}_${goal.id}`), {
        ...goal,
        uid: user.uid
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `goals/${user.uid}_${goal.id}`);
    }
  };

  const deleteGoalFromFirestore = async (id: string) => {
    if (!user) return;
    try {
      await deleteDoc(doc(db, 'goals', `${user.uid}_${id}`));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `goals/${user.uid}_${id}`);
    }
  };

  const syncProgressImage = async (image: ProgressImage) => {
    if (!user) return;
    try {
      await setDoc(doc(db, 'progress_images', `${user.uid}_${image.id}`), {
        ...image,
        uid: user.uid
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `progress_images/${user.uid}_${image.id}`);
    }
  };

  const deleteProgressImageFromFirestore = async (id: string) => {
    if (!user) return;
    try {
      await deleteDoc(doc(db, 'progress_images', `${user.uid}_${id}`));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `progress_images/${user.uid}_${id}`);
    }
  };

  const handleAddGoal = (goal: Goal) => {
    if (!user) return;
    setGoals(prev => [goal, ...prev]);
    syncGoal(goal);
  };

  const handleUpdateGoal = (goal: Goal) => {
    if (!user) return;
    setGoals(prev => prev.map(g => g.id === goal.id ? goal : g));
    syncGoal(goal);
  };

  const handleDeleteGoal = (id: string) => {
    if (!user) return;
    setGoals(prev => prev.filter(g => g.id !== id));
    deleteGoalFromFirestore(id);
  };

  const handleAddProgressImage = (image: ProgressImage) => {
    if (!user) return;
    setProgressImages(prev => [image, ...prev]);
    syncProgressImage(image);
  };

  const handleDeleteProgressImage = (id: string) => {
    if (!user) return;
    setProgressImages(prev => prev.filter(p => p.id !== id));
    deleteProgressImageFromFirestore(id);
  };

  const handleUpdateProgressImage = (image: ProgressImage) => {
    if (!user) return;
    setProgressImages(prev => prev.map(p => p.id === image.id ? image : p));
    syncProgressImage(image);
  };

  const handleSetReminders = (action: React.SetStateAction<Reminder[]>) => {
    setReminders(prev => {
      const next = typeof action === 'function' ? action(prev) : action;
      
      // Determine what changed to sync with Firestore
      // This is a bit complex for a simple setReminders, but we can compare
      if (next.length > prev.length) {
        // Added
        const added = next.find(n => !prev.find(p => p.id === n.id));
        if (added) syncReminder(added);
      } else if (next.length < prev.length) {
        // Deleted
        const deleted = prev.find(p => !next.find(n => n.id === p.id));
        if (deleted) deleteReminderFromFirestore(deleted.id);
      } else {
        // Updated
        next.forEach(n => {
          const p = prev.find(old => old.id === n.id);
          if (p && (p.on !== n.on || p.time !== n.time || p.date !== n.date || p.notified !== n.notified || p.repeat !== n.repeat)) {
            syncReminder(n);
          }
        });
      }
      
      return next;
    });
  };

  const startWorkout = (groups: WorkoutGroup[]) => {
    setActiveWorkoutGroups(groups);
  };

  const finishWorkout = (completed: boolean = true) => {
    if (activeWorkoutGroups && completed) {
      // Mark all exercises in the current workout as completed
      activeWorkoutGroups.forEach(group => {
        group.exercises.forEach(ex => {
          markExerciseComplete(ex.id);
        });
      });
    }
    setActiveWorkoutGroups(null);
    if (completed) {
      setTimeout(() => {
        setShowDoneOverlay(true);
      }, 300);
      notify('🏆', '¡Entrenamiento terminado!', 'Has completado tu sesión de hoy. ¡Excelente trabajo!');
    }
  };

  const handleStart = (selectedPlan: Plan) => {
    setPlan(selectedPlan);
    setShowTypeSelector(true);
  };

  const handleTypeSelect = async (type: BodyType) => {
    setBodyType(type);
    const defaultWorkouts = type === 'ecto' ? ECTO_WORKOUTS : MESO_WORKOUTS;
    setWorkouts(JSON.parse(JSON.stringify(defaultWorkouts)));
    setShowTypeSelector(false);
    setIsStarted(true);
    
    if (user) {
      await updateProfileField('bodyType', type);
    }

    notify('🏋️', plan === 'premium' ? '¡Plan Premium activo! 👑' : '¡Plan Basic activo!', plan === 'premium' ? 'Tienes acceso completo incluyendo a Hector IA.' : 'Rutina completa + 5 ejercicios extra.');
  };

  // Notification Scheduler
  useEffect(() => {
    const checkReminders = () => {
      const now = new Date();
      const currentHHmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      const currentDate = now.toISOString().split('T')[0];

      setReminders(prev => {
        let changed = false;
        const next = prev.map(r => {
          if (!r.on || r.notified) return r;

          const timeMatches = r.time === currentHHmm;
          const dateMatches = !r.date || r.date === currentDate;

          if (timeMatches && dateMatches) {
            // Trigger Notification
            const title = `MUSC GIM PRO: ${r.name}`;
            const options = {
              body: r.msg,
              icon: 'https://cdn-icons-png.flaticon.com/512/2964/2964514.png',
              badge: 'https://cdn-icons-png.flaticon.com/512/2964/2964514.png'
            };

            if ("serviceWorker" in navigator && navigator.serviceWorker.controller) {
              navigator.serviceWorker.ready.then(registration => {
                registration.showNotification(title, options);
              });
            } else if ("Notification" in window && window.Notification.permission === "granted") {
              new window.Notification(title, options);
            }
            
            // Also show in-app notification
            notify(r.icon, r.name, r.msg);
            
            changed = true;
            const updatedReminder: Reminder = { 
              ...r, 
              notified: true,
              on: r.repeat === 'once' ? false : r.on
            };
            syncReminder(updatedReminder); // Sync to Firestore
            return updatedReminder;
          }
          return r;
        });

        // Reset notified status for daily reminders when time passes
        const resetNext = next.map(r => {
          if (r.repeat === 'daily' && r.notified && r.time !== currentHHmm) {
             return { ...r, notified: false };
          }
          return r;
        });

        return changed ? resetNext : prev;
      });
    };

    const interval = setInterval(checkReminders, 30000); // Check every 30 seconds
    return () => clearInterval(interval);
  }, []);

  const requestNotificationPermission = async () => {
    if (!("Notification" in window)) {
      notify('⚠️', 'No soportado', 'Tu navegador no soporta notificaciones de escritorio.');
      return;
    }

    if (window.Notification.permission === "granted") {
      notify('✅', 'Permiso concedido', 'Ya tienes las notificaciones activadas.');
      return;
    }

    const permission = await window.Notification.requestPermission();
    if (permission === "granted") {
      notify('🔔', 'Notificaciones activas', 'Ahora recibirás alertas en tu dispositivo.');
    } else {
      notify('❌', 'Permiso denegado', 'No podremos enviarte alertas fuera de la app.');
    }
  };

  const [workouts, setWorkouts] = useState<Partial<Record<Day, Workout>>>(() => JSON.parse(JSON.stringify(ECTO_WORKOUTS)));

  const selectedDateString = useMemo(() => {
    const today = new Date();
    today.setHours(0,0,0,0);
    const getMonday = (d: Date) => {
      const date = new Date(d);
      const day = date.getDay();
      const diff = date.getDate() - day + (day === 0 ? -6 : 1);
      return new Date(date.setDate(diff));
    };
    const monday = getMonday(today);
    monday.setDate(monday.getDate() + calWeekOffset * 7);
    
    const dayOrder: Day[] = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
    const dayIndex = dayOrder.indexOf(currentDay);
    const selected = new Date(monday);
    selected.setDate(monday.getDate() + dayIndex);
    return selected.toISOString().split('T')[0];
  }, [calWeekOffset, currentDay]);

  // Track completed days
  useEffect(() => {
    const today = new Date();
    today.setHours(0,0,0,0);
    const getMonday = (d: Date) => {
      const date = new Date(d);
      const day = date.getDay();
      const diff = date.getDate() - day + (day === 0 ? -6 : 1);
      return new Date(date.setDate(diff));
    };
    const monday = getMonday(today);
    monday.setDate(monday.getDate() + calWeekOffset * 7);

    const dayOrder: Day[] = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

    setCompletedDays(prev => {
      const next = { ...prev };
      let changed = false;

      dayOrder.forEach((day, dayIndex) => {
        const workout = workouts[day];
        if (!workout) return;
        
        const total = workout.groups.reduce((acc, g) => acc + g.exercises.length, 0);
        if (total === 0) return;

        const d = new Date(monday);
        d.setDate(monday.getDate() + dayIndex);
        const dateStr = d.toISOString().split('T')[0];

        const doneCount = Object.keys(checkedExercises).filter(k => k.startsWith(`${dateStr}-`) && checkedExercises[k]).length;
        const isDone = doneCount === total;

        if (isDone && !prev[dateStr]) {
          next[dateStr] = true;
          changed = true;
          if (day === currentDay) {
            notify('✅', `DÍA COMPLETADO: ${DAY_NAMES[day].toUpperCase()}`, '¡Excelente trabajo! Has cumplido con todos los ejercicios de hoy.');
          }
        } else if (!isDone && prev[dateStr]) {
          next[dateStr] = false;
          changed = true;
        }
      });

      return changed ? next : prev;
    });
  }, [checkedExercises, workouts, calWeekOffset, currentDay]);

  const syncWorkout = async (day: Day, workout: Workout) => {
    if (!user || !bodyType) return;
    try {
      await setDoc(doc(db, 'workouts', `${user.uid}_${bodyType}_${day}`), {
        uid: user.uid,
        bodyType,
        day,
        groups: workout.groups
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `workouts/${user.uid}_${bodyType}_${day}`);
    }
  };

  const updateWorkoutGroupName = (day: Day, groupIndex: number, newName: string) => {
    setWorkouts(prev => {
      const dayWorkout = prev[day];
      if (!dayWorkout) return prev;

      const nextGroups = [...dayWorkout.groups];
      nextGroups[groupIndex] = {
        ...nextGroups[groupIndex],
        name: newName.toUpperCase()
      };

      const nextWorkout = { ...dayWorkout, groups: nextGroups };
      syncWorkout(day, nextWorkout);
      return {
        ...prev,
        [day]: nextWorkout
      };
    });
  };

  const updateDayLabel = (day: Day, newLabel: string) => {
    setDayLabels(prev => ({
      ...prev,
      [day]: newLabel.toUpperCase()
    }));
  };

  const toggleExercise = async (id: string) => {
    if (!user || !bodyType) return;
    const key = `${selectedDateString}-${id}`;
    const isCompleted = !checkedExercises[key];

    try {
      // Optimistic update
      setCheckedExercises(prev => ({ ...prev, [key]: isCompleted }));

      await setDoc(doc(db, 'progress', `${user.uid}_${bodyType}_${key}`), {
        uid: user.uid,
        bodyType,
        exerciseKey: key,
        completed: isCompleted,
        date: selectedDateString
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `progress/${user.uid}_${bodyType}_${key}`);
      // Rollback on error
      setCheckedExercises(prev => ({ ...prev, [key]: !isCompleted }));
    }
  };

  const markExerciseComplete = async (id: string) => {
    if (!user || !bodyType) return;
    const key = `${selectedDateString}-${id}`;
    if (checkedExercises[key]) return; // Already completed

    try {
      setCheckedExercises(prev => ({ ...prev, [key]: true }));

      await setDoc(doc(db, 'progress', `${user.uid}_${bodyType}_${key}`), {
        uid: user.uid,
        bodyType,
        exerciseKey: key,
        completed: true,
        date: selectedDateString
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `progress/${user.uid}_${bodyType}_${key}`);
      setCheckedExercises(prev => ({ ...prev, [key]: false }));
    }
  };

  const updateExercise = (day: Day, exId: string, updates: Partial<Exercise>) => {
    setWorkouts(prev => {
      const dayWorkout = prev[day];
      if (!dayWorkout) return prev;

      const nextGroups = dayWorkout.groups.map(group => ({
        ...group,
        exercises: group.exercises.map(ex => ex.id === exId ? { ...ex, ...updates } : ex)
      }));

      const nextWorkout = { ...dayWorkout, groups: nextGroups };
      syncWorkout(day, nextWorkout);
      return {
        ...prev,
        [day]: nextWorkout
      };
    });
  };

  const addExercise = (day: Day, exData?: Partial<Exercise>) => {
    setWorkouts(prev => {
      const dayWorkout = prev[day] || { groups: [{ name: 'NUEVA RUTINA', exercises: [] }] };
      const newId = `${day}-${Date.now()}`;
      const newEx: Exercise = {
        id: newId,
        name: exData?.name || 'Nuevo Ejercicio',
        sets: exData?.sets || '3',
        reps: exData?.reps || '12',
        muscle: exData?.muscle
      };

      const nextGroups = [...dayWorkout.groups];
      if (nextGroups.length === 0) {
        nextGroups.push({ name: 'NUEVA RUTINA', exercises: [newEx] });
      } else {
        nextGroups[0] = {
          ...nextGroups[0],
          exercises: [...nextGroups[0].exercises, newEx]
        };
      }

      const nextWorkout = { ...dayWorkout, groups: nextGroups };
      syncWorkout(day, nextWorkout);
      return {
        ...prev,
        [day]: nextWorkout
      };
    });
  };

  const deleteExercise = (day: Day, exId: string) => {
    setWorkouts(prev => {
      const dayWorkout = prev[day];
      if (!dayWorkout) return prev;

      const nextGroups = dayWorkout.groups.map(group => ({
        ...group,
        exercises: group.exercises.filter(ex => ex.id !== exId)
      }));

      const nextWorkout = { ...dayWorkout, groups: nextGroups };
      syncWorkout(day, nextWorkout);
      return {
        ...prev,
        [day]: nextWorkout
      };
    });
  };

  const currentDayProgress = useMemo(() => {
    const workout = workouts[currentDay];
    if (!workout) return 0;
    const total = workout.groups.reduce((acc, g) => acc + g.exercises.length, 0);
    const done = Object.keys(checkedExercises).filter(k => k.startsWith(`${selectedDateString}-`) && checkedExercises[k]).length;
    return total > 0 ? Math.round((done / total) * 100) : 0;
  }, [currentDay, checkedExercises, workouts, selectedDateString]);

  const weeklyProgress = useMemo(() => {
    let totalExercises = 0;
    let completedExercises = 0;

    const today = new Date();
    today.setHours(0,0,0,0);
    const getMonday = (d: Date) => {
      const date = new Date(d);
      const day = date.getDay();
      const diff = date.getDate() - day + (day === 0 ? -6 : 1);
      return new Date(date.setDate(diff));
    };
    const monday = getMonday(today);
    monday.setDate(monday.getDate() + calWeekOffset * 7);

    const dayOrder: Day[] = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
    dayOrder.forEach((day, dayIndex) => {
      const workout = workouts[day];
      if (!workout) return;
      
      const dayTotal = workout.groups.reduce((acc, g) => acc + g.exercises.length, 0);
      totalExercises += dayTotal;

      const d = new Date(monday);
      d.setDate(monday.getDate() + dayIndex);
      const dateStr = d.toISOString().split('T')[0];

      const dayDone = Object.keys(checkedExercises).filter(k => k.startsWith(`${dateStr}-`) && checkedExercises[k]).length;
      completedExercises += dayDone;
    });

    return totalExercises > 0 ? Math.round((completedExercises / totalExercises) * 100) : 0;
  }, [workouts, checkedExercises, calWeekOffset]);

  const handleLogout = async () => {
    try {
      await signOut(auth);
      setIsStarted(false);
      setActiveTab('home');
      setUser(null);
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const handleReset = async () => {
    if (!user) return;
    try {
      // Clear progress
      const progressQuery = query(collection(db, 'progress'), where('uid', '==', user.uid));
      const progressSnap = await getDoc(doc(db, 'progress', 'temp')); // This is just to get access to the collection
      // Actually we need to delete all docs in the query. Firestore doesn't have a simple "delete collection" on client.
      // For now, let's just reset local state and the user profile.
      
      await updateDoc(doc(db, 'users', user.uid), {
        bodyType: 'ecto',
        goal: 'GANAR MASA MUSCULAR',
        plan: 'basic',
        units: 'kg'
      });

      setCheckedExercises({});
      setGoals([]);
      setWorkouts(ECTO_WORKOUTS);
      setBodyType('ecto');
      setUserName('GUERRERO');
      setUserGoal('GANAR MASA MUSCULAR');
      setUnits('kg');
      setIsStarted(false);
      setShowTypeSelector(true);
      setActiveTab('home');
      notify('🔄', 'SISTEMA REINICIADO', 'Tus datos de perfil han sido reseteados.');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-bg flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-white/10 border-t-white rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) {
    return <AuthView onAuthSuccess={(uid) => {
      setIsStarted(false);
      setShowTypeSelector(true);
    }} bodyType={bodyType} />;
  }

  if (user && !isStarted && !showTypeSelector) {
    return <TypeSelector onSelect={handleTypeSelect} />;
  }

  if (!isStarted && !showTypeSelector) {
    return <SplashScreen onStart={handleStart} />;
  }

  if (showTypeSelector) {
    return <TypeSelector onSelect={handleTypeSelect} />;
  }

  const primaryColor = bodyType === 'ecto' ? 'text-green-primary' : 'text-blue-accent';
  const primaryBg = bodyType === 'ecto' ? 'bg-green-primary' : 'bg-blue-accent';
  const primaryGlow = bodyType === 'ecto' ? 'glow-green' : 'glow-blue';

  return (
    <div className="app-wrap bg-bg">
      {/* Topbar - Professional Glass Header */}
      <header className="sticky top-0 z-50 glass-header px-5 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 ${primaryBg} rounded-xl flex items-center justify-center shadow-lg ${bodyType === 'ecto' ? 'shadow-green-primary/40' : 'shadow-blue-accent/40'} border border-white/10`}>
            <Dumbbell size={24} className="text-white drop-shadow-[0_0_8px_rgba(255,255,255,0.4)]" strokeWidth={2.5} />
          </div>
          <div className="font-display text-xl font-black tracking-[0.15em] text-white uppercase">
            MUSC GIM<span className={primaryColor}> PRO</span>
          </div>
        </div>
        <button 
          onClick={() => plan === 'basic' && setShowGate(true)}
          className={`flex items-center gap-2 px-3.5 py-1.5 rounded-full text-[10px] font-mono font-bold tracking-widest transition-all duration-300 ${
            plan === 'premium' ? 'bg-gold/10 border border-gold/30 text-gold glow-gold' : 'bg-white/5 border border-white/10 text-text-secondary'
          }`}
        >
          {plan === 'premium' ? <><Crown size={12} className="text-gold" /> PREMIUM</> : 'BASIC · UPGRADE'}
        </button>
      </header>

      {/* Main Content */}
      <main className={`flex-1 overflow-y-auto no-scrollbar ${activeTab === 'chat' ? '' : 'pb-28'}`}>
        <AnimatePresence mode="wait">
          {activeTab === 'home' && (
            <Dashboard 
              key="home" 
              plan={plan} 
              bodyType={bodyType}
              currentDay={currentDay} 
              dayLabels={dayLabels}
              onSetTab={setActiveTab} 
              onShowGate={() => setShowGate(true)}
              checkedExercises={checkedExercises}
              completedDays={completedDays}
              calWeekOffset={calWeekOffset}
              userName={userName}
              workouts={workouts}
              streak={streak}
              hectorQuote={hectorQuote}
            />
          )}
          {activeTab === 'workout' && (
            <WorkoutView 
              key="workout" 
              plan={plan}
              bodyType={bodyType}
              workouts={workouts}
              currentDay={currentDay} 
              setCurrentDay={setCurrentDay}
              dayLabels={dayLabels}
              onUpdateDayLabel={updateDayLabel}
              currentWeek={currentWeek}
              setCurrentWeek={setCurrentWeek}
              calWeekOffset={calWeekOffset}
              setCalWeekOffset={setCalWeekOffset}
              checkedExercises={checkedExercises}
              selectedDateString={selectedDateString}
              completedDays={completedDays}
              onToggleExercise={toggleExercise}
              onUpdateExercise={updateExercise}
              onUpdateGroupName={updateWorkoutGroupName}
              onAddExercise={addExercise}
              onDeleteExercise={deleteExercise}
              onShowDone={showDone}
              onShowGate={() => setShowGate(true)}
              onUpdateStreak={updateStreak}
              personalRecords={personalRecords}
              onUpdatePR={updatePR}
              onNotify={notify}
              onStartWorkout={startWorkout}
              weeklyProgress={weeklyProgress}
            />
          )}
          {activeTab === 'goals' && (
            <GoalsView 
              key="goals" 
              goals={goals} 
              onAddGoal={handleAddGoal}
              onUpdateGoal={handleUpdateGoal}
              onDeleteGoal={handleDeleteGoal}
              progressImages={progressImages}
              onAddProgressImage={handleAddProgressImage}
              onDeleteProgressImage={handleDeleteProgressImage}
              onUpdateProgressImage={handleUpdateProgressImage}
              onNotify={notify}
              plan={plan}
              bodyType={bodyType}
              onShowGate={() => setShowGate(true)}
            />
          )}
          {activeTab === 'nutrition' && (
            <NutritionView 
              key="nutrition" 
              bodyType={bodyType} 
              geminiKey={geminiKey} 
              hydration={hydration}
              onUpdateHydration={updateHydration}
            />
          )}
          {activeTab === 'reminders' && (
            <RemindersView 
              key="reminders" 
              reminders={reminders} 
              setReminders={handleSetReminders} 
              onNotify={notify}
              bodyType={bodyType}
              onRequestPermission={requestNotificationPermission}
            />
          )}
          {activeTab === 'chat' && (
            <ChatView 
              key="chat" 
              plan={plan} 
              bodyType={bodyType}
              onShowGate={() => setShowGate(true)} 
              currentDay={currentDay}
              checkedExercises={checkedExercises}
              workouts={workouts as Record<string, Workout>}
              dayLabels={dayLabels}
              geminiKey={geminiKey}
              openaiKey={openaiKey}
              userName={userName}
            />
          )}
          {activeTab === 'settings' && (
            <SettingsView 
              key="settings"
              userName={userName}
              setUserName={(name) => { setUserName(name); updateProfileField('name', name); }}
              userGoal={userGoal}
              setUserGoal={(goal) => { setUserGoal(goal); updateProfileField('goal', goal); }}
              bodyType={bodyType}
              geminiKey={geminiKey}
              setGeminiKey={(key) => { setGeminiKey(key); updateProfileField('geminiKey', key); }}
              openaiKey={openaiKey}
              setOpenaiKey={(key) => { setOpenaiKey(key); updateProfileField('openaiKey', key); }}
              units={units}
              setUnits={(u) => { setUnits(u); updateProfileField('units', u); }}
              plan={plan}
              onShowGate={() => setShowGate(true)}
              onLogout={handleLogout}
              onReset={handleReset}
              onNotify={notify}
              installAvailable={!!deferredPrompt}
              onInstall={handleInstall}
            />
          )}
        </AnimatePresence>
      </main>

      {/* Navigation - Pro Bottom Bar */}
      <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] z-50 bg-bg/90 backdrop-blur-3xl border-t border-white/5 flex px-2 pb-2">
        <TabButton active={activeTab === 'home'} onClick={() => setActiveTab('home')} label="🏠 Inicio" bodyType={bodyType} />
        <TabButton active={activeTab === 'workout'} onClick={() => setActiveTab('workout')} label="🏋️ Entrena" bodyType={bodyType} />
        <TabButton active={activeTab === 'goals'} onClick={() => setActiveTab('goals')} label="🎯 Metas" bodyType={bodyType} />
        <TabButton active={activeTab === 'nutrition'} onClick={() => setActiveTab('nutrition')} label="🍗 Nutri" bodyType={bodyType} />
        <TabButton active={activeTab === 'reminders'} onClick={() => setActiveTab('reminders')} label="🔔 Alarmas" bodyType={bodyType} />
        <TabButton active={activeTab === 'chat'} onClick={() => setActiveTab('chat')} label="🤖 Hector" bodyType={bodyType} />
        <TabButton active={activeTab === 'settings'} onClick={() => setActiveTab('settings')} label="⚙️ Ajustes" bodyType={bodyType} />
      </nav>

      {/* Overlays */}
      <PlanGate show={showGate} onClose={() => setShowGate(false)} onUpgrade={() => { setPlan('premium'); setShowGate(false); }} />
      <NotificationToast data={notification} onClose={() => setNotification(null)} />
      
      <AnimatePresence>
        {activeWorkoutGroups && (
          <ActiveWorkoutView 
            workoutGroups={activeWorkoutGroups}
            onFinish={finishWorkout}
            onExerciseComplete={markExerciseComplete}
            bodyType={bodyType}
            onNotify={notify}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showDoneOverlay && (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-xl flex items-center justify-center p-8"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }}
              className={`bg-bg2 border ${bodyType === 'ecto' ? 'border-green-primary/30' : 'border-blue-accent/30'} rounded-[32px] p-10 text-center max-w-xs w-full shadow-2xl ${bodyType === 'ecto' ? 'shadow-green-primary/10' : 'shadow-blue-accent/10'}`}
            >
              <div className="text-6xl mb-6">🏆</div>
              <h2 className={`font-display text-4xl font-black ${primaryColor} leading-none mb-4`}>¡SESIÓN<br/>COMPLETA!</h2>
              <p className="text-text-secondary text-sm mb-8">Has terminado todos los ejercicios de hoy. Descansa, come bien y recupérate.</p>
              <button 
                onClick={() => setShowDoneOverlay(false)}
                className={`w-full py-3.5 rounded-full ${primaryBg} text-black font-display text-lg font-bold tracking-wide`}
              >
                CERRAR
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function TabButton({ active, onClick, label, bodyType }: { active: boolean; onClick: () => void; label: string; bodyType: BodyType }) {
  const [emoji, ...textParts] = label.split(' ');
  const text = textParts.join(' ');
  const activeColor = bodyType === 'ecto' ? 'text-green-primary' : 'text-blue-accent';

  return (
    <button onClick={onClick} className={`tab-btn ${active ? 'active ' + activeColor : ''}`}>
      <span className="text-2xl mb-0.5">{emoji}</span>
      <span className="tab-label">{text}</span>
    </button>
  );
}
