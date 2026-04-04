import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Play, 
  Pause, 
  SkipForward, 
  SkipBack, 
  CheckCircle2, 
  Timer, 
  X, 
  ChevronRight, 
  ChevronLeft, 
  Edit2, 
  Save,
  Flame,
  Trophy,
  Activity
} from 'lucide-react';
import { Exercise, BodyType, WorkoutGroup } from '../types';

interface ActiveWorkoutViewProps {
  workoutGroups: WorkoutGroup[];
  onFinish: (completed?: boolean) => void;
  onExerciseComplete: (exerciseId: string) => void;
  bodyType: BodyType;
  onNotify: (icon: string, title: string, msg: string) => void;
}

export default function ActiveWorkoutView({ workoutGroups, onFinish, onExerciseComplete, bodyType, onNotify }: ActiveWorkoutViewProps) {
  const isEcto = bodyType === 'ecto';
  const primaryColor = isEcto ? 'text-green-primary' : 'text-blue-accent';
  const primaryBg = isEcto ? 'bg-green-primary' : 'bg-blue-accent';
  const primaryBorder = isEcto ? 'border-green-primary' : 'border-blue-accent';
  const primaryGlow = isEcto ? 'glow-green' : 'glow-blue';

  // Flatten exercises for easier navigation
  const allExercises = workoutGroups.flatMap(group => 
    group.exercises.map(ex => ({ ...ex, groupName: group.name }))
  );

  const [currentIndex, setCurrentIndex] = useState(0);
  const [currentSet, setCurrentSet] = useState(1);
  const [isResting, setIsResting] = useState(false);
  const [timeLeft, setTimeLeft] = useState(60);
  const [customRestTime, setCustomRestTime] = useState(60);
  const [isEditingRest, setIsEditingRest] = useState(false);
  const [completedSets, setCompletedSets] = useState<Record<string, number>>({});
  const [showExitConfirm, setShowExitConfirm] = useState(false);

  const currentExercise = allExercises[currentIndex];
  const totalExercises = allExercises.length;
  const progress = totalExercises > 0 ? ((currentIndex) / totalExercises) * 100 : 0;

  // Handle empty workout
  useEffect(() => {
    if (totalExercises === 0) {
      onNotify('⚠️', 'Sin ejercicios', 'No hay ejercicios en este entrenamiento.');
      onFinish();
    }
  }, [totalExercises, onNotify, onFinish]);

  // Timer logic
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (isResting && timeLeft > 0) {
      timer = setInterval(() => {
        setTimeLeft(prev => prev - 1);
      }, 1000);
    } else if (timeLeft === 0 && isResting) {
      setIsResting(false);
      onNotify('🔔', '¡Descanso terminado!', 'Es hora de la siguiente serie.');
      // Play a subtle sound if possible, but we'll stick to notification for now
    }
    return () => clearInterval(timer);
  }, [isResting, timeLeft]);

  const handleSetDone = () => {
    if (!currentExercise) return;
    const totalSets = parseInt(currentExercise.sets) || 1;
    
    if (currentSet < totalSets) {
      setCurrentSet(prev => prev + 1);
      setTimeLeft(currentExercise.restTime || customRestTime);
      setIsResting(true);
    } else {
      // Finished all sets for this exercise
      onExerciseComplete(currentExercise.id);
      if (currentIndex < totalExercises - 1) {
        onNotify('✅', 'Ejercicio completado', currentExercise.name);
        setCurrentIndex(prev => prev + 1);
        setCurrentSet(1);
        setTimeLeft(currentExercise.restTime || customRestTime);
        setIsResting(true);
      } else {
        // Finished workout
        onFinish();
      }
    }
  };

  const skipRest = () => {
    setIsResting(false);
    setTimeLeft(0);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }} 
      animate={{ opacity: 1 }} 
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[200] bg-bg1 flex flex-col overflow-hidden"
    >
      {/* Header */}
      <div className="p-6 flex items-center justify-between border-b border-white/5">
        <div className="flex items-center gap-3">
          <div className={`p-2 rounded-lg ${primaryBg}/10 ${primaryColor}`}>
            <Activity size={20} />
          </div>
          <div>
            <h2 className="font-display text-lg font-black text-white leading-none">MODO ENFOQUE</h2>
            <p className="font-mono text-[10px] tracking-widest text-text-muted uppercase">Entrenamiento Activo</p>
          </div>
        </div>
        <button 
          onClick={() => setShowExitConfirm(true)}
          className="p-2 rounded-xl bg-white/5 text-text-muted hover:text-white transition-colors"
        >
          <X size={24} />
        </button>
      </div>

      {/* Exit Confirmation Overlay */}
      <AnimatePresence>
        {showExitConfirm && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[300] bg-black/80 backdrop-blur-sm flex items-center justify-center p-6"
          >
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-bg2 border border-white/10 rounded-[32px] p-8 w-full max-w-sm text-center shadow-2xl"
            >
              <div className="w-20 h-20 rounded-full bg-red-500/10 text-red-500 flex items-center justify-center mx-auto mb-6">
                <X size={40} />
              </div>
              <h2 className="font-display text-2xl font-black text-white mb-2 uppercase">¿TERMINAR ENTRENAMIENTO?</h2>
              <p className="text-text-secondary text-sm mb-8">
                Tu progreso actual no se guardará si sales ahora. ¿Estás seguro?
              </p>
              <div className="flex flex-col gap-3">
                <button 
                  onClick={() => onFinish(false)}
                  className="w-full py-4 rounded-2xl bg-red-500 text-white font-display font-black tracking-wider active:scale-95 transition-all"
                >
                  SÍ, TERMINAR
                </button>
                <button 
                  onClick={() => setShowExitConfirm(false)}
                  className="w-full py-4 rounded-2xl bg-white/5 text-white font-display font-black tracking-wider active:scale-95 transition-all"
                >
                  CONTINUAR ENTRENANDO
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Progress Bar */}
      <div className="h-1 w-full bg-white/5">
        <motion.div 
          initial={{ width: 0 }}
          animate={{ width: `${progress}%` }}
          className={`h-full ${primaryBg} ${primaryGlow}`}
        />
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col p-6 overflow-y-auto">
        {currentExercise ? (
          <AnimatePresence mode="wait">
            {!isResting ? (
              <motion.div 
                key="exercise"
                initial={{ x: 20, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: -20, opacity: 0 }}
                className="flex-1 flex flex-col"
              >
                <div className="mb-8">
                  <span className={`font-mono text-[10px] tracking-[0.2em] ${primaryColor} uppercase mb-2 block`}>
                    {currentExercise.groupName} · {currentIndex + 1} de {totalExercises}
                  </span>
                  <h1 className="font-display text-4xl font-black text-white leading-tight tracking-tight mb-2">
                    {currentExercise.name.toUpperCase()}
                  </h1>
                  {currentExercise.muscle && (
                    <div className="flex items-center gap-2 text-text-muted">
                      <Flame size={14} className="text-orange-accent" />
                      <span className="text-xs font-medium uppercase tracking-wider">{currentExercise.muscle}</span>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-4 mb-12">
                  <div className="bg-bg2 border border-white/5 rounded-3xl p-6 flex flex-col items-center justify-center">
                    <span className="font-mono text-[10px] tracking-widest text-text-muted uppercase mb-1">Series</span>
                    <span className="font-display text-4xl font-black text-white">
                      {currentSet}<span className="text-text-muted text-2xl">/{currentExercise.sets}</span>
                    </span>
                  </div>
                  <div className="bg-bg2 border border-white/5 rounded-3xl p-6 flex flex-col items-center justify-center">
                    <span className="font-mono text-[10px] tracking-widest text-text-muted uppercase mb-1">Reps</span>
                    <span className="font-display text-4xl font-black text-white">
                      {currentExercise.reps || '--'}
                    </span>
                  </div>
                </div>

                {/* Big Action Button */}
                <button 
                  onClick={handleSetDone}
                  className={`mt-auto w-full py-8 rounded-[32px] ${primaryBg} text-black font-display text-2xl font-black tracking-wide shadow-2xl ${isEcto ? 'shadow-green-primary/20' : 'shadow-blue-accent/20'} active:scale-95 transition-all flex items-center justify-center gap-4`}
                >
                  <CheckCircle2 size={32} />
                  SERIE COMPLETADA
                </button>
              </motion.div>
            ) : (
              <motion.div 
                key="rest"
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 1.1, opacity: 0 }}
                className="flex-1 flex flex-col items-center justify-center text-center"
              >
                <div className="relative mb-8">
                  <div className={`absolute inset-0 rounded-full ${primaryBg}/10 animate-ping`} />
                  <div className={`relative w-48 h-48 rounded-full border-4 ${primaryBorder} flex flex-col items-center justify-center bg-bg2 shadow-2xl ${primaryGlow}`}>
                    <Timer size={32} className={`${primaryColor} mb-2`} />
                    <span className="font-display text-5xl font-black text-white">
                      {formatTime(timeLeft)}
                    </span>
                  </div>
                </div>

                <h2 className="font-display text-3xl font-black text-white mb-2 tracking-tight">TIEMPO DE DESCANSO</h2>
                <p className="text-text-muted text-sm mb-8 max-w-[240px]">Aprovecha para hidratarte y preparar la siguiente serie.</p>

                <div className="flex flex-col gap-4 w-full max-w-xs">
                  <div className="flex items-center gap-3">
                    {isEditingRest ? (
                      <div className="flex-1 flex items-center gap-2 bg-white/5 p-2 rounded-2xl border border-white/10">
                        <input 
                          type="number" 
                          value={customRestTime}
                          onChange={(e) => setCustomRestTime(parseInt(e.target.value) || 0)}
                          className="flex-1 bg-transparent text-white font-display text-xl font-bold px-3 outline-none"
                          autoFocus
                        />
                        <button 
                          onClick={() => {
                            setIsEditingRest(false);
                            setTimeLeft(customRestTime);
                          }}
                          className={`p-2 rounded-xl ${primaryBg} text-black`}
                        >
                          <Save size={20} />
                        </button>
                      </div>
                    ) : (
                      <button 
                        onClick={() => setIsEditingRest(true)}
                        className="flex-1 py-4 rounded-2xl bg-white/5 border border-white/10 text-white font-display font-bold flex items-center justify-center gap-2 hover:bg-white/10 transition-all"
                      >
                        <Edit2 size={18} />
                        AJUSTAR TIEMPO
                      </button>
                    )}
                  </div>

                  <button 
                    onClick={skipRest}
                    className={`w-full py-4 rounded-2xl border-2 ${primaryBorder} ${primaryColor} font-display font-bold flex items-center justify-center gap-2 active:scale-95 transition-all`}
                  >
                    <SkipForward size={18} />
                    SALTAR DESCANSO
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        ) : (
          <div className="flex-1 flex items-center justify-center text-text-muted">
            Cargando ejercicios...
          </div>
        )}
      </div>

      {/* Footer Navigation */}
      {!isResting && (
        <div className="p-6 bg-bg2 border-t border-white/5 flex items-center justify-between gap-4">
          <button 
            disabled={currentIndex === 0}
            onClick={() => {
              setCurrentIndex(prev => prev - 1);
              setCurrentSet(1);
            }}
            className="flex-1 py-4 rounded-2xl bg-white/5 text-text-muted font-display font-bold flex items-center justify-center gap-2 disabled:opacity-20"
          >
            <ChevronLeft size={20} />
            ANTERIOR
          </button>
          <button 
            disabled={currentIndex === totalExercises - 1}
            onClick={() => {
              setCurrentIndex(prev => prev + 1);
              setCurrentSet(1);
            }}
            className="flex-1 py-4 rounded-2xl bg-white/5 text-text-muted font-display font-bold flex items-center justify-center gap-2 disabled:opacity-20"
          >
            SIGUIENTE
            <ChevronRight size={20} />
          </button>
        </div>
      )}
    </motion.div>
  );
}
