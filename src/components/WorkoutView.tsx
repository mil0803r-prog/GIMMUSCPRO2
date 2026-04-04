import React, { useState, useMemo, useRef, useEffect } from 'react';
import { BodyType, Plan, Day, Workout, Exercise } from '../types';
import { ECTO_WORKOUTS, MESO_WORKOUTS, DAY_NAMES, DAY_LABELS, DAY_EMOJIS, REST_DAYS, DAY_COLORS, DAY_ACCENT } from '../constants';
import { motion, AnimatePresence } from 'motion/react';
import { Plus, Minus, ChevronLeft, ChevronRight, Info, Trash2, Pencil, Check, Lock, Calendar, RefreshCw, AlertCircle, Play } from 'lucide-react';

const MUSCLE_OPTIONS = ['Pecho', 'Espalda', 'Hombros', 'Brazos', 'Pierna', 'Glúteos', 'Pantorrilla', 'Core'];

const MUSCLE_COLORS: Record<string, string> = {
  'Pecho': 'text-red-500 bg-red-500/10 border-red-500/20',
  'Espalda': 'text-blue-500 bg-blue-500/10 border-blue-500/20',
  'Pierna': 'text-green-500 bg-green-500/10 border-green-500/20',
  'Hombros': 'text-yellow-500 bg-yellow-500/10 border-yellow-500/20',
  'Brazos': 'text-purple-500 bg-purple-500/10 border-purple-500/20',
  'Glúteos': 'text-pink-500 bg-pink-500/10 border-pink-500/20',
  'Pantorrilla': 'text-teal-500 bg-teal-500/10 border-teal-500/20',
  'Core': 'text-orange-500 bg-orange-500/10 border-orange-500/20',
};

interface WorkoutViewProps {
  plan: Plan;
  bodyType: BodyType;
  workouts: Partial<Record<Day, Workout>>;
  currentDay: Day;
  setCurrentDay: (day: Day) => void;
  dayLabels: Record<Day, string>;
  onUpdateDayLabel: (day: Day, newLabel: string) => void;
  currentWeek: number;
  setCurrentWeek: (week: number | ((prev: number) => number)) => void;
  calWeekOffset: number;
  setCalWeekOffset: (offset: number | ((prev: number) => number)) => void;
  checkedExercises: Record<string, boolean>;
  completedDays: Record<string, boolean>;
  selectedDateString: string;
  onToggleExercise: (id: string) => void;
  onUpdateExercise: (day: Day, exId: string, updates: Partial<Exercise>) => void;
  onUpdateGroupName: (day: Day, groupIndex: number, newName: string) => void;
  onAddExercise: (day: Day, exData?: Partial<Exercise>) => void;
  onDeleteExercise: (day: Day, exId: string) => void;
  onShowDone: () => void;
  onShowGate: () => void;
  onUpdateStreak: () => void;
  personalRecords: Record<string, number>;
  onUpdatePR: (id: string, name: string, weight: number) => void;
  onNotify: (icon: string, title: string, msg: string) => void;
  onStartWorkout: (groups: any[]) => void;
  weeklyProgress: number;
  key?: string;
}

export default function WorkoutView({ 
  plan,
  bodyType,
  workouts,
  currentDay, 
  setCurrentDay, 
  dayLabels,
  onUpdateDayLabel,
  currentWeek, 
  setCurrentWeek, 
  calWeekOffset,
  setCalWeekOffset,
  checkedExercises, 
  completedDays,
  selectedDateString,
  onToggleExercise,
  onUpdateExercise,
  onUpdateGroupName,
  onAddExercise,
  onDeleteExercise,
  onShowDone,
  onShowGate,
  onUpdateStreak,
  personalRecords,
  onUpdatePR,
  onNotify,
  onStartWorkout,
  weeklyProgress
}: WorkoutViewProps) {
  const [editingEx, setEditingEx] = useState<Exercise | null>(null);
  const [editingGroupName, setEditingGroupName] = useState<{ index: number, name: string } | null>(null);
  const [editingDayLabel, setEditingDayLabel] = useState<string | null>(null);
  const [isAddingExercise, setIsAddingExercise] = useState(false);
  const [restTimer, setRestTimer] = useState<{ active: boolean; seconds: number } | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const lastToggledId = useRef<string | null>(null);

  useEffect(() => {
    let interval: any;
    if (restTimer?.active && restTimer.seconds > 0) {
      interval = setInterval(() => {
        setRestTimer(prev => prev ? { ...prev, seconds: prev.seconds - 1 } : null);
      }, 1000);
    } else if (restTimer?.seconds === 0) {
      setRestTimer(null);
      // Play a small sound or vibration if possible
      if ("vibrate" in navigator) navigator.vibrate(200);
    }
    return () => clearInterval(interval);
  }, [restTimer]);

  useEffect(() => {
    const activeButton = scrollContainerRef.current?.querySelector(`[data-day="${currentDay}"]`);
    if (activeButton) {
      activeButton.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }, [currentDay]);

  const workout = workouts[currentDay];
  const hasExercises = workout?.groups.some(g => g.exercises.length > 0);
  const isRest = !hasExercises && REST_DAYS[currentDay];
  const todayEmoji = DAY_EMOJIS[currentDay];
  const colorClass = `bg-${DAY_COLORS[currentDay]}-accent/10 border-${DAY_COLORS[currentDay]}-accent/20`;
  const accentColor = DAY_ACCENT[currentDay];
  const isEcto = bodyType === 'ecto';
  const primaryColor = isEcto ? 'text-green-primary' : 'text-blue-accent';
  const primaryBg = isEcto ? 'bg-green-primary' : 'bg-blue-accent';
  const primaryBorder = isEcto ? 'border-green-primary' : 'border-blue-accent';

  // Filter exercises based on plan
  const filteredWorkout = useMemo(() => {
    if (!workout) return null;
    const limit = plan === 'premium' ? 15 : 12;
    return {
      ...workout,
      groups: workout.groups.map(group => ({
        ...group,
        exercises: group.exercises.slice(0, limit)
      }))
    };
  }, [workout, plan]);

  useEffect(() => {
    if (!filteredWorkout || !lastToggledId.current) return;
    
    const allExs = filteredWorkout.groups.flatMap(g => g.exercises);
    const lastExId = allExs[allExs.length - 1]?.id;
    
    // Only trigger if the last toggled exercise was the last one in the list
    // and it was just marked as completed (not unchecked)
    if (lastToggledId.current === lastExId && checkedExercises[`${selectedDateString}-${lastExId}`]) {
      const total = allExs.length;
      const doneCount = allExs.filter(ex => checkedExercises[`${selectedDateString}-${ex.id}`]).length;
      
      if (doneCount === total && total > 0) {
        onUpdateStreak();
        onShowDone();
        lastToggledId.current = null; // Reset to avoid re-triggering
      }
    }
  }, [checkedExercises, filteredWorkout, selectedDateString, onUpdateStreak, onShowDone]);

  // Calendar logic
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

  const weekDays = useMemo(() => {
    const days = [];
    const weekDayNames = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
    const weekDayKeys: Day[] = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
    
    for (let i = 0; i < 7; i++) {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      const dateStr = d.toISOString().split('T')[0];
      days.push({
        date: d.getDate(),
        jsDate: d,
        name: weekDayNames[i],
        key: weekDayKeys[i],
        isToday: d.getTime() === today.getTime(),
        isActive: weekDayKeys[i] === currentDay,
        isCompleted: !!completedDays[dateStr]
      });
    }
    return days;
  }, [monday, currentDay, completedDays]);

  const monthLabel = useMemo(() => {
    const months = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
    return `${months[monday.getMonth()]} ${monday.getFullYear()}`;
  }, [monday]);

  const dailyProgress = useMemo(() => {
    if (isRest || !filteredWorkout) return 0;
    const total = filteredWorkout.groups.reduce((acc, g) => acc + g.exercises.length, 0);
    const done = Object.keys(checkedExercises).filter(k => k.startsWith(`${selectedDateString}-`) && checkedExercises[k]).length;
    return total > 0 ? Math.round((done / total) * 100) : 0;
  }, [currentDay, checkedExercises, filteredWorkout, isRest, selectedDateString]);

  const handleToggle = (id: string) => {
    const wasDone = !!checkedExercises[`${selectedDateString}-${id}`];
    lastToggledId.current = id;
    onToggleExercise(id);
    
    // Start rest timer if marking as done
    if (!wasDone) {
      setRestTimer({ active: true, seconds: 60 });
    }
  };

  const handleSaveEdit = (updates: Partial<Exercise>) => {
    if (editingEx) {
      onUpdateExercise(currentDay, editingEx.id, updates);
      setEditingEx(null);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="flex flex-col"
    >
      {/* 1. Hero Title */}
      <div className="relative h-[58vw] max-h-[260px] min-h-[190px] overflow-hidden border-b border-white/5">
        <div 
          className="absolute inset-0 z-0"
          style={{
            background: `linear-gradient(180deg, rgba(8,8,16,0.2) 0%, rgba(8,8,16,0.1) 20%, rgba(8,8,16,0.55) 60%, #080810 100%), url('https://wallpapers.com/images/hd/muscular-man-in-gym-showcasing-physique-2nyhc9ohalra1trf.jpg') center 20% / cover no-repeat`
          }}
        />
        <div className="absolute bottom-4 left-5 right-5 z-10">
          <div className={`font-mono text-[9px] tracking-[0.16em] ${isEcto ? 'text-green-primary' : 'text-blue-accent'} opacity-90 mb-1 uppercase`}>
            {isEcto ? 'ECTOMUSC' : 'MESOMUSC'} PRO · SEMANA EN PROGRESO
          </div>
          <h1 className="font-display text-4xl font-black tracking-wider text-white leading-none drop-shadow-2xl">
            HOY ES DÍA DE<br/>
            {editingDayLabel !== null ? (
              <input 
                autoFocus
                value={editingDayLabel}
                onChange={e => setEditingDayLabel(e.target.value)}
                onBlur={() => {
                  onUpdateDayLabel(currentDay, editingDayLabel);
                  setEditingDayLabel(null);
                }}
                onKeyDown={e => {
                  if (e.key === 'Enter') {
                    onUpdateDayLabel(currentDay, editingDayLabel);
                    setEditingDayLabel(null);
                  }
                }}
                className={`bg-transparent border-b ${isEcto ? 'border-green-primary text-green-primary' : 'border-blue-accent text-blue-accent'} outline-none w-full uppercase`}
              />
            ) : (
              <span 
                onClick={() => setEditingDayLabel(dayLabels[currentDay])}
                className={`${isEcto ? 'text-green-primary' : 'text-blue-accent'} cursor-pointer hover:opacity-80 transition-opacity flex items-center gap-2`}
              >
                {dayLabels[currentDay]}
                <Pencil size={20} className="opacity-30" />
              </span>
            )}
          </h1>
        </div>
      </div>

      {/* 2. Calendar */}
      <div className="bg-bg2 border-b border-white/5 p-4 sticky top-[52px] z-40">
        <div className="flex items-center justify-between mb-3 px-1">
          <button onClick={() => setCalWeekOffset(v => v - 1)} className={`w-7 h-7 flex items-center justify-center rounded-lg bg-bg3 border border-white/5 text-text-secondary hover:${primaryColor} transition-colors`}>
            <ChevronLeft size={16} />
          </button>
          <div className="font-mono text-[10px] tracking-widest text-text-secondary uppercase">{monthLabel}</div>
          <button onClick={() => setCalWeekOffset(v => v + 1)} className={`w-7 h-7 flex items-center justify-center rounded-lg bg-bg3 border border-white/5 text-text-secondary hover:${primaryColor} transition-colors`}>
            <ChevronRight size={16} />
          </button>
        </div>
        <div className="grid grid-cols-7 gap-1.5">
          {weekDays.map(d => (
            <div 
              key={d.key} 
              onClick={() => setCurrentDay(d.key)}
              className={`flex flex-col items-center gap-1.5 py-2 rounded-xl border transition-all cursor-pointer ${
                d.isActive 
                  ? `${primaryBorder} ${primaryBg}/10` 
                  : d.isCompleted 
                    ? 'border-blue-accent bg-blue-accent/10 border-2' 
                    : 'border-transparent'
              } ${REST_DAYS[d.key] ? 'opacity-40' : ''}`}
            >
              <span className={`font-mono text-[9px] tracking-widest ${
                d.isActive 
                  ? `${primaryColor} font-bold` 
                  : d.isCompleted 
                    ? 'text-blue-accent font-black' 
                    : 'text-text-muted'
              }`}>{d.name}</span>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center font-display text-base font-bold relative ${
                d.isActive 
                  ? `${primaryBg} text-black` 
                  : d.isCompleted 
                    ? 'bg-blue-accent text-white' 
                    : d.isToday 
                      ? `border ${primaryBorder} ${primaryColor}` 
                      : 'text-text-secondary'
              }`}>
                {d.isCompleted && !d.isActive ? (
                  <div className="absolute -top-1 -right-1 w-4 h-4 bg-white rounded-full flex items-center justify-center shadow-lg">
                    <Check size={10} className="text-blue-accent" />
                  </div>
                ) : null}
                {d.date}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 3. Week + Progress */}
      <div className="flex items-stretch bg-bg2 border-b border-white/5">
        <div className="flex items-center gap-3 p-4 shrink-0">
          <button onClick={() => setCurrentWeek(v => Math.max(1, v - 1))} className={`w-9 h-9 flex items-center justify-center rounded-xl border border-white/10 bg-bg3 text-text-primary hover:${primaryBorder} transition-all active:scale-90`}>
            <Minus size={18} />
          </button>
          <div className="text-center min-w-[50px]">
            <div className="text-[9px] font-mono tracking-widest text-text-muted">SEMANA</div>
            <div className={`font-display text-3xl font-black ${primaryColor} leading-none`}>{currentWeek}</div>
          </div>
          <button onClick={() => setCurrentWeek(v => v + 1)} className={`w-9 h-9 flex items-center justify-center rounded-xl ${primaryBg} text-black transition-all active:scale-90`}>
            <Plus size={18} />
          </button>
        </div>
        <div className="w-px bg-white/5 my-4 shrink-0" />
        <div className="flex-1 p-4 flex flex-col justify-center gap-1.5">
          <div className="flex justify-between items-center font-mono text-[10px] tracking-wider">
            <span className="text-text-muted uppercase">Progreso semanal</span>
            <span className={`${primaryColor} font-bold`}>{weeklyProgress}%</span>
          </div>
          <div className="h-1.5 bg-bg3 rounded-full overflow-hidden">
            <motion.div 
              initial={{ width: 0 }} animate={{ width: `${weeklyProgress}%` }}
              className={`h-full bg-gradient-to-r ${isEcto ? 'from-green-secondary to-green-primary' : 'from-blue-accent to-blue-accent/80'} rounded-full`}
            />
          </div>
          <div className="text-[9px] font-mono text-text-dark">
            Hoy: {dailyProgress}% completado
          </div>
        </div>
      </div>

      {/* 4. Day Tabs (Quick Jump) */}
      <div className="p-4 border-b border-white/5">
        <div className="text-[9px] font-mono tracking-widest text-text-muted mb-3">TODA LA SEMANA</div>
        <div ref={scrollContainerRef} className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
          {Object.keys(DAY_NAMES).map((day) => (
            <button 
              key={day}
              data-day={day}
              onClick={() => setCurrentDay(day as Day)}
              className={`shrink-0 px-4 py-2 rounded-full border text-xs font-medium transition-all whitespace-nowrap ${
                currentDay === day 
                  ? `bg-${DAY_COLORS[day as Day]}-accent text-black border-${DAY_COLORS[day as Day]}-accent font-bold` 
                  : 'bg-transparent border-white/10 text-text-muted hover:text-text-secondary hover:border-white/20'
              }`}
              style={currentDay === day ? { backgroundColor: DAY_ACCENT[day as Day] } : {}}
            >
              {day === 'monday' && '🟢 '}
              {day === 'tuesday' && '🔵 '}
              {day === 'wednesday' && '🟡 '}
              {day === 'thursday' && '⚡ '}
              {day === 'friday' && '🔴 '}
              {day === 'saturday' && '🟣 '}
              {day === 'sunday' && '🔥 '}
              {DAY_NAMES[day as Day]}
            </button>
          ))}
        </div>
      </div>

      {/* 5. Workout Content */}
      <div className="p-5">
        {isRest ? (
          <div className="space-y-6">
            <div className="bg-gradient-to-br from-bg2 to-bg3 border border-orange-accent/20 rounded-3xl p-8 text-center">
              <div className="text-5xl mb-4">😴</div>
              <h2 className="font-display text-3xl font-black text-orange-accent tracking-wide mb-2">DÍA DE DESCANSO</h2>
              <p className="text-sm text-text-secondary leading-relaxed mb-8">El músculo se reconstruye mientras descansas. La recuperación es parte del entrenamiento.</p>
              <div className="space-y-3 text-left mb-8">
                <RestTip icon="🍗" text="Come tu proteína igualmente — el músculo se repara hoy" />
                <RestTip icon="💧" text="2.5–3L de agua aunque no entrenes" />
                <RestTip icon="😴" text="7–9 horas de sueño — pico de hormona de crecimiento" />
              </div>
              
              <div className="pt-6 border-t border-white/5">
                <p className="text-[10px] font-mono text-text-muted uppercase mb-4 tracking-widest">¿Quieres entrenar hoy?</p>
                <button 
                  onClick={() => setIsAddingExercise(true)}
                  className={`w-full py-4 rounded-2xl border-2 border-dashed ${primaryBorder}/20 ${primaryBg}/5 flex items-center justify-center gap-2 transition-all active:scale-95 group hover:${primaryBorder}/40`}
                >
                  <Plus size={18} className={primaryColor} />
                  <span className={`font-display text-sm font-bold tracking-wider ${primaryColor}`}>
                    AGREGAR EJERCICIO EXTRA
                  </span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            <div className={`flex items-center gap-4 rounded-2xl p-5 border ${colorClass}`}>
              <div className="text-4xl">{todayEmoji}</div>
              <div className="flex-1">
                <div className="font-mono text-[10px] tracking-widest text-text-muted uppercase">HOY · SEMANA {currentWeek}</div>
                <div className="font-display text-2xl font-black tracking-wide leading-none mt-1">{dayLabels[currentDay]}</div>
              </div>
              {filteredWorkout && filteredWorkout.groups.length > 0 && (
                <button 
                  onClick={() => onStartWorkout(filteredWorkout.groups)}
                  className={`flex items-center gap-2 px-4 py-3 rounded-xl ${primaryBg} text-black font-display text-xs font-black tracking-wider shadow-lg ${isEcto ? 'shadow-green-primary/20' : 'shadow-blue-accent/20'} active:scale-95 transition-all`}
                >
                  <Play size={14} fill="currentColor" />
                  ENTRENAR
                </button>
              )}
            </div>

            {filteredWorkout?.groups.map((group, groupIndex) => {
              const exercises = group.exercises;

              return (
                <div key={groupIndex} className="space-y-3">
                  <div className="flex items-center justify-between group/title">
                    {editingGroupName?.index === groupIndex ? (
                      <div className="flex items-center gap-2 flex-1">
                        <input 
                          autoFocus
                          value={editingGroupName.name}
                          onChange={e => setEditingGroupName({ ...editingGroupName, name: e.target.value })}
                          onBlur={() => {
                            onUpdateGroupName(currentDay, groupIndex, editingGroupName.name);
                            setEditingGroupName(null);
                          }}
                          onKeyDown={e => {
                            if (e.key === 'Enter') {
                              onUpdateGroupName(currentDay, groupIndex, editingGroupName.name);
                              setEditingGroupName(null);
                            }
                          }}
                          className={`bg-bg3 border ${primaryBorder}/30 rounded-lg px-2 py-1 text-[10px] font-mono tracking-[0.2em] text-white outline-none w-full uppercase`}
                        />
                      </div>
                    ) : (
                      <div 
                        onClick={() => setEditingGroupName({ index: groupIndex, name: group.name })}
                        className={`font-mono text-[10px] tracking-[0.2em] text-text-muted border-l-2 border-white/10 pl-3 uppercase py-1 flex items-center gap-2 cursor-pointer hover:${primaryColor} transition-colors`}
                      >
                        📍 {group.name}
                        <Pencil size={10} className="md:opacity-0 md:group-hover/title:opacity-100 transition-opacity" />
                      </div>
                    )}
                  </div>
                  {exercises.map((ex, index) => {
                    return (
                      <ExerciseCard 
                        key={ex.id}
                        id={ex.id}
                        name={ex.name}
                        sets={ex.sets}
                        reps={ex.reps}
                        muscle={ex.muscle}
                        done={!!checkedExercises[`${selectedDateString}-${ex.id}`]}
                        onToggle={() => handleToggle(ex.id)}
                        onEdit={() => setEditingEx(ex)}
                        onDelete={() => onDeleteExercise(currentDay, ex.id)}
                        onShowGate={onShowGate}
                        accentColor={accentColor}
                        bodyType={bodyType}
                        pr={personalRecords[ex.id]}
                        onUpdatePR={(weight) => onUpdatePR(ex.id, ex.name, weight)}
                        onNotify={onNotify}
                      />
                    );
                  })}
                </div>
              );
            })}

            {/* Rest Timer Overlay */}
            <AnimatePresence>
              {restTimer && (
                <motion.div 
                  initial={{ y: 50, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: 50, opacity: 0 }}
                  className="fixed bottom-24 left-5 right-5 z-[60] bg-bg2 border border-white/10 rounded-2xl p-4 flex items-center justify-between shadow-2xl backdrop-blur-lg"
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-xl ${primaryBg} flex items-center justify-center text-black`}>
                      <RefreshCw size={20} className="animate-spin-slow" />
                    </div>
                    <div>
                      <div className="text-[10px] font-mono tracking-widest text-text-muted uppercase">TIEMPO DE DESCANSO</div>
                      <div className="font-display text-xl font-black text-white">
                        {Math.floor(restTimer.seconds / 60)}:{String(restTimer.seconds % 60).padStart(2, '0')}
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button 
                      onClick={() => setRestTimer(prev => prev ? { ...prev, seconds: prev.seconds + 30 } : null)}
                      className="px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-[10px] font-mono font-bold text-text-secondary"
                    >
                      +30s
                    </button>
                    <button 
                      onClick={() => setRestTimer(null)}
                      className="px-3 py-2 rounded-lg bg-red-500/10 border border-red-500/20 text-[10px] font-mono font-bold text-red-500"
                    >
                      SALTAR
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Add Exercise Section - Moved outside loop to the end */}
            {(() => {
              const totalExtraExCount = filteredWorkout?.groups.reduce((acc, group) => {
                const initialExCount = (isEcto ? ECTO_WORKOUTS : MESO_WORKOUTS)[currentDay]?.groups.find(g => g.name === group.name)?.exercises.length || 0;
                return acc + Math.max(0, group.exercises.length - initialExCount);
              }, 0) || 0;
              const extraLimit = plan === 'premium' ? 15 : 12;
              const canAdd = totalExtraExCount < extraLimit;

              return (
                <div className="mt-8 space-y-4">
                  <div className="flex items-center justify-between px-1">
                    <div className="font-mono text-[10px] tracking-widest text-text-muted uppercase">
                      Ejercicios extra ({totalExtraExCount}/{extraLimit})
                    </div>
                    <div className={`px-2 py-0.5 rounded-full ${primaryBg}/20 border ${primaryBorder}/30 text-[10px] font-mono font-bold ${primaryColor}`}>
                      {totalExtraExCount}/{extraLimit}
                    </div>
                  </div>

                  <button 
                    onClick={() => canAdd ? setIsAddingExercise(true) : onShowGate()}
                    className={`w-full py-4 rounded-2xl border-2 border-dashed ${primaryBorder}/20 ${primaryBg}/5 flex items-center justify-center gap-2 transition-all active:scale-95 group hover:${primaryBorder}/40`}
                  >
                    <Plus size={18} className={primaryColor} />
                    <span className={`font-display text-sm font-bold tracking-wider ${primaryColor}`}>
                      {canAdd ? 'Agregar ejercicio' : 'LÍMITE ALCANZADO'}
                    </span>
                  </button>
                </div>
              );
            })()}
          </div>
        )}

        {!isRest && (
          <div className="mt-8 space-y-3">
            <div className="bg-bg2 border border-white/5 rounded-2xl p-4 flex items-center gap-4">
              <div className="text-2xl">🔥</div>
              <div className={`font-display text-base font-black ${primaryColor} tracking-wider uppercase`}>
                SUBE EL PESO. SIEMPRE.
              </div>
            </div>
            <div className={`${primaryBg}/5 border ${primaryBorder}/10 rounded-2xl p-4 text-center`}>
              <p className="text-[11px] font-mono text-text-secondary">
                Cada semana intenta subir <span className={`${primaryColor} font-bold`}>1 rep</span> o aumentar el peso.
              </p>
            </div>
          </div>
        )}

        {/* Motivation Block */}
        <div className={`mt-10 p-8 bg-gradient-to-br from-[#0f0f1a] to-[#0a0a12] border ${primaryBorder}/15 rounded-[32px] relative overflow-hidden`}>
          <div className={`absolute top-0 left-0 right-0 h-1 bg-gradient-to-r ${isEcto ? 'from-green-secondary via-green-primary to-green-accent' : 'from-blue-accent/80 via-blue-accent to-blue-accent/60'}`} />
          <div className="font-display text-6xl font-black text-white/5 leading-none mb-[-10px]">NO TE</div>
          <div className="font-display text-6xl font-black text-white leading-none mb-6">SALTES<br/><span className={primaryColor}>DÍAS</span></div>
          <div className={`w-10 h-1 ${primaryBg} rounded-full mb-6`} />
          <p className="text-sm text-text-secondary leading-relaxed mb-6">
            Cada entrenamiento que completas es un ladrillo.<br/>
            Cada día que saltas es uno que <strong className="text-white">nunca vuelve</strong>.<br/>
            El cuerpo que quieres se construye con <strong className="text-white">consistencia brutal</strong> — no con perfección ocasional.
          </p>
          <div className={`font-mono text-[11px] italic ${primaryColor}/80 border-l-2 ${primaryBorder}/30 pl-4 leading-relaxed`}>
            "La disciplina es hacer lo que hay que hacer aunque no tengas ganas."
          </div>
        </div>
      </div>


      <AnimatePresence>
        {editingEx && (
          <EditExerciseModal 
            exercise={editingEx} 
            onClose={() => setEditingEx(null)} 
            onSave={handleSaveEdit} 
            bodyType={bodyType}
          />
        )}
        {isAddingExercise && (
          <AddExerciseModal 
            currentDay={currentDay}
            onClose={() => setIsAddingExercise(false)}
            onAdd={(day, ex) => {
              onAddExercise(day, ex); 
              setIsAddingExercise(false);
            }}
            bodyType={bodyType}
          />
        )}
      </AnimatePresence>
    </motion.div>
  );
}

function RestTip({ icon, text }: { icon: string; text: string }) {
  return (
    <div className="flex items-center gap-4 p-3.5 rounded-xl bg-white/5 border border-white/5 text-xs text-text-secondary">
      <span className="text-xl shrink-0">{icon}</span>
      <span className="leading-tight">{text}</span>
    </div>
  );
}

function ExerciseCard({ id, name, sets, reps, muscle, done, onToggle, onEdit, onDelete, onShowGate, accentColor, bodyType, pr, onUpdatePR, onNotify }: { id: string; name: string; sets: string; reps?: string; muscle?: string; done: boolean; onToggle: () => void; onEdit: () => void; onDelete: () => void; onShowGate?: () => void; accentColor: string; bodyType: BodyType; pr?: number; onUpdatePR: (weight: number) => void; onNotify: (icon: string, title: string, msg: string) => void; key?: string }) {
  const isEcto = bodyType === 'ecto';
  const primaryColor = isEcto ? 'text-green-primary' : 'text-blue-accent';
  const primaryBg = isEcto ? 'bg-green-primary' : 'bg-blue-accent';
  const primaryBorder = isEcto ? 'border-green-primary' : 'border-blue-accent';

  const [isEditingPR, setIsEditingPR] = useState(false);
  const [tempPR, setTempPR] = useState(pr?.toString() || '');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  return (
    <div 
      className={`group relative flex flex-col gap-3 p-4 rounded-2xl border transition-all duration-200 ${
        done ? `${primaryBg}/5 ${primaryBorder}/20` : 'bg-bg2 border-white/5 hover:border-white/15'
      }`}
    >
      <div className="flex items-start gap-4">
        <div 
          onClick={onToggle}
          className={`shrink-0 w-6 h-6 rounded-lg border-2 flex items-center justify-center transition-all mt-0.5 cursor-pointer ${
            done ? `${primaryBg} ${primaryBorder} text-black` : 'border-white/10'
          }`}
        >
          {done && <Check size={14} strokeWidth={4} />}
        </div>
        <div className="flex-1 min-w-0" onClick={onToggle}>
          {muscle && (
            <div className={`text-[9px] font-mono font-black uppercase tracking-[0.15em] mb-1 ${MUSCLE_COLORS[muscle]?.split(' ')[0] || 'text-text-muted'}`}>
              {muscle}
            </div>
          )}
          <div className={`text-sm font-semibold transition-all ${done ? 'text-text-muted line-through' : 'text-white'}`}>{name}</div>
          <div className="text-[11px] font-mono font-bold mt-0.5" style={{ color: done ? 'var(--color-text-dark)' : accentColor }}>
            {sets} SERIES {reps ? `× ${reps}` : ''}
          </div>
        </div>
        <div className="flex gap-1">
          <button 
            onClick={(e) => { e.stopPropagation(); onEdit(); }}
            className="shrink-0 p-2 rounded-xl bg-white/5 text-text-muted md:opacity-0 md:group-hover:opacity-100 transition-opacity hover:text-white"
          >
            <Pencil size={14} />
          </button>
          <button 
            onClick={(e) => { e.stopPropagation(); setShowDeleteConfirm(true); }}
            className="shrink-0 p-2 rounded-xl bg-white/5 text-text-muted md:opacity-0 md:group-hover:opacity-100 transition-opacity hover:text-red-400"
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>

      {/* Delete Confirmation Overlay */}
      <AnimatePresence>
        {showDeleteConfirm && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="absolute inset-0 z-10 bg-bg1/95 backdrop-blur-sm rounded-2xl flex flex-col items-center justify-center p-4 text-center"
          >
            <div className="text-red-500 mb-2">
              <AlertCircle size={24} />
            </div>
            <div className="text-[11px] font-mono font-bold text-white uppercase tracking-wider mb-3">
              ¿Eliminar ejercicio?
            </div>
            <div className="flex gap-2 w-full">
              <button 
                onClick={(e) => { e.stopPropagation(); setShowDeleteConfirm(false); }}
                className="flex-1 py-2 rounded-lg bg-white/5 border border-white/10 text-[10px] font-mono font-bold text-text-secondary"
              >
                CANCELAR
              </button>
              <button 
                onClick={(e) => { 
                  e.stopPropagation(); 
                  onDelete(); 
                  setShowDeleteConfirm(false); 
                  onNotify('🗑️', 'Ejercicio eliminado', 'Se ha borrado el ejercicio de tu rutina.');
                }}
                className="flex-1 py-2 rounded-lg bg-red-500 text-white text-[10px] font-mono font-bold"
              >
                ELIMINAR
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* PR Section */}
      <div className="flex items-center justify-between pt-2 border-t border-white/5">
        <div className="flex items-center gap-2">
          <span className="text-[9px] font-mono text-text-muted uppercase tracking-widest">Récord Personal:</span>
          {isEditingPR ? (
            <div className="flex items-center gap-2">
              <input 
                autoFocus
                type="number"
                value={tempPR}
                onChange={e => setTempPR(e.target.value)}
                onBlur={() => {
                  if (tempPR !== pr?.toString()) {
                    onUpdatePR(parseFloat(tempPR) || 0);
                  }
                  setIsEditingPR(false);
                }}
                className="w-16 bg-bg3 border border-white/10 rounded px-1.5 py-0.5 text-[10px] text-white outline-none"
              />
              <span className="text-[9px] font-mono text-text-muted">KG</span>
            </div>
          ) : (
            <div 
              onClick={() => setIsEditingPR(true)}
              className={`text-[10px] font-mono font-black ${primaryColor} cursor-pointer hover:underline`}
            >
              {pr ? `${pr} KG` : 'N/A'}
            </div>
          )}
        </div>
        {!done && (
          <div className="text-[8px] font-mono text-text-dark uppercase tracking-tighter">Toca para marcar</div>
        )}
      </div>
    </div>
  );
}

function AddExerciseModal({ currentDay, onClose, onAdd, bodyType }: { currentDay: Day; onClose: () => void; onAdd: (day: Day, ex: Partial<Exercise>) => void; bodyType: BodyType }) {
  const [name, setName] = useState('');
  const [sets, setSets] = useState('4');
  const [reps, setReps] = useState('10-12');
  const [selectedMuscle, setSelectedMuscle] = useState<string | null>(null);
  const [selectedDay, setSelectedDay] = useState<Day>(currentDay);
  const [restTime, setRestTime] = useState(60);
  const [frequency, setFrequency] = useState<'once' | 'always'>('once');

  const isEcto = bodyType === 'ecto';
  const primaryColor = isEcto ? 'text-green-primary' : 'text-blue-accent';
  const primaryBg = isEcto ? 'bg-green-primary' : 'bg-blue-accent';
  const primaryBorder = isEcto ? 'border-green-primary' : 'border-blue-accent';

  const handleAdd = () => {
    onAdd(selectedDay, { name, sets, reps, muscle: selectedMuscle || undefined, restTime });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} className="absolute inset-0 bg-black/80 backdrop-blur-md" />
      <motion.div 
        initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ type: 'spring', damping: 25, stiffness: 200 }}
        className="relative w-full max-w-[430px] bg-bg1 border-t border-white/10 rounded-t-[32px] p-6 pb-10 overflow-y-auto max-h-[90vh] no-scrollbar"
      >
        <div className="w-10 h-1 bg-white/10 rounded-full mx-auto mb-6" />
        <h2 className="font-display text-2xl font-black text-white mb-6 uppercase tracking-wider">Nuevo ejercicio</h2>
        
        <div className="space-y-6">
          <div>
            <label className="block font-mono text-[10px] tracking-widest text-text-muted mb-2 uppercase">NOMBRE DEL EJERCICIO</label>
            <input 
              type="text" value={name} onChange={e => setName(e.target.value)}
              className={`w-full bg-bg3 border border-white/5 rounded-xl p-4 text-sm text-white outline-none focus:${primaryBorder}/30 transition-all font-bold`}
              placeholder="Ej: Press inclinado"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block font-mono text-[10px] tracking-widest text-text-muted mb-2 uppercase">SERIES</label>
              <input 
                type="text" value={sets} onChange={e => setSets(e.target.value)}
                className={`w-full bg-bg3 border border-white/5 rounded-xl p-4 text-sm text-white outline-none focus:${primaryBorder}/30 transition-all`}
                placeholder="4"
              />
            </div>
            <div>
              <label className="block font-mono text-[10px] tracking-widest text-text-muted mb-2 uppercase">REPETICIONES</label>
              <input 
                type="text" value={reps} onChange={e => setReps(e.target.value)}
                className={`w-full bg-bg3 border border-white/5 rounded-xl p-4 text-sm text-white outline-none focus:${primaryBorder}/30 transition-all`}
                placeholder="10-12"
              />
            </div>
            <div className="col-span-2">
              <label className="block font-mono text-[10px] tracking-widest text-text-muted mb-2 uppercase">DESCANSO (SEGUNDOS)</label>
              <input 
                type="number" value={restTime} onChange={e => setRestTime(parseInt(e.target.value) || 0)}
                className={`w-full bg-bg3 border border-white/5 rounded-xl p-4 text-sm text-white outline-none focus:${primaryBorder}/30 transition-all`}
                placeholder="60"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-3">
              <label className="block font-mono text-[10px] tracking-widest uppercase text-text-muted">
                🔹 GRUPO MUSCULAR (OPCIONAL)
              </label>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {MUSCLE_OPTIONS.map(m => (
                <button 
                  key={m}
                  onClick={() => setSelectedMuscle(selectedMuscle === m ? null : m)}
                  className={`py-3 rounded-xl border text-[9px] font-black tracking-tighter uppercase transition-all duration-300 ${
                    selectedMuscle === m 
                      ? `${primaryBg} text-black ${primaryBorder} shadow-lg shadow-green-primary/20 scale-95` 
                      : 'bg-bg3 border-white/5 text-text-secondary hover:border-white/20'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block font-mono text-[10px] tracking-widest text-text-muted mb-2 uppercase">DÍA</label>
            <div className="relative">
              <select 
                value={selectedDay} 
                onChange={e => setSelectedDay(e.target.value as Day)}
                className={`w-full bg-bg3 border border-white/5 rounded-xl p-4 text-sm text-white outline-none focus:${primaryBorder}/30 transition-all appearance-none font-bold`}
              >
                {Object.entries(DAY_NAMES).map(([key, label]) => (
                  <option key={key} value={key}>{label} – {DAY_LABELS[key as Day]}</option>
                ))}
              </select>
              <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-text-muted">
                <ChevronRight size={18} className="rotate-90" />
              </div>
            </div>
          </div>

          <div>
            <label className="block font-mono text-[10px] tracking-widest text-text-muted mb-3 uppercase">¿CUÁNDO QUIERES ESTE EJERCICIO?</label>
            <div className="grid grid-cols-2 gap-3">
              <button 
                onClick={() => setFrequency('once')}
                className={`flex flex-col items-center gap-3 p-4 rounded-2xl border transition-all text-center ${
                  frequency === 'once' ? `${primaryBorder} ${primaryBg}/5` : 'border-white/5 bg-bg3'
                }`}
              >
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${frequency === 'once' ? `${primaryBg} text-black` : 'bg-white/5 text-text-muted'}`}>
                  <Calendar size={20} />
                </div>
                <div>
                  <div className={`text-[11px] font-black tracking-tight mb-0.5 ${frequency === 'once' ? 'text-white' : 'text-text-secondary'}`}>Solo esta semana</div>
                  <div className="text-[8px] font-mono text-text-muted leading-tight">Solo aparece en la semana 1</div>
                </div>
              </button>
              <button 
                onClick={() => setFrequency('always')}
                className={`flex flex-col items-center gap-3 p-4 rounded-2xl border transition-all text-center ${
                  frequency === 'always' ? `${primaryBorder} ${primaryBg}/5` : 'border-white/5 bg-bg3'
                }`}
              >
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${frequency === 'always' ? `${primaryBg} text-black` : 'bg-white/5 text-text-muted'}`}>
                  <RefreshCw size={20} />
                </div>
                <div>
                  <div className={`text-[11px] font-black tracking-tight mb-0.5 ${frequency === 'always' ? 'text-white' : 'text-text-secondary'}`}>Todas las semanas</div>
                  <div className="text-[8px] font-mono text-text-muted leading-tight">Aparece siempre en ese día</div>
                </div>
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 mt-8">
          <button 
            onClick={handleAdd}
            className={`py-4 rounded-2xl ${primaryBg} text-black font-display text-lg font-black tracking-widest shadow-xl shadow-green-primary/20 active:scale-95 transition-all`}
          >
            AGREGAR
          </button>
          <button 
            onClick={onClose}
            className="py-4 rounded-2xl bg-bg3 border border-white/10 text-text-secondary font-display text-lg font-bold tracking-widest active:scale-95 transition-all"
          >
            Cancelar
          </button>
        </div>
      </motion.div>
    </div>
  );
}

function EditExerciseModal({ exercise, onClose, onSave, bodyType }: { exercise: Exercise; onClose: () => void; onSave: (updates: Partial<Exercise>) => void; bodyType: BodyType }) {
  const [name, setName] = useState(exercise.name);
  const [sets, setSets] = useState(exercise.sets);
  const [reps, setReps] = useState(exercise.reps || '');
  const [muscle, setMuscle] = useState(exercise.muscle || '');
  const [restTime, setRestTime] = useState(exercise.restTime || 60);

  const isEcto = bodyType === 'ecto';
  const primaryColor = isEcto ? 'text-green-primary' : 'text-blue-accent';
  const primaryBg = isEcto ? 'bg-green-primary' : 'bg-blue-accent';
  const primaryBorder = isEcto ? 'border-green-primary' : 'border-blue-accent';

  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} className="absolute inset-0 bg-black/80 backdrop-blur-md" />
      <motion.div 
        initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ type: 'spring', damping: 25, stiffness: 200 }}
        className="relative w-full max-w-[430px] bg-bg1 border-t border-white/10 rounded-t-[32px] p-6 pb-10 overflow-y-auto max-h-[90vh] no-scrollbar"
      >
        <div className="w-10 h-1 bg-white/10 rounded-full mx-auto mb-6" />
        <h2 className="font-display text-2xl font-black text-white mb-6 uppercase tracking-wider">EDITAR EJERCICIO</h2>
        
        <div className="space-y-6">
          <div>
            <label className="block font-mono text-[10px] tracking-widest text-text-muted mb-2 uppercase">Nombre del Ejercicio</label>
            <input 
              type="text" value={name} onChange={e => setName(e.target.value)}
              className={`w-full bg-bg3 border border-white/5 rounded-xl p-4 text-sm text-white outline-none focus:${primaryBorder}/30 transition-all font-bold`}
              placeholder="Ej: Press de Banca"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block font-mono text-[10px] tracking-widest text-text-muted mb-2 uppercase">Series</label>
              <input 
                type="text" value={sets} onChange={e => setSets(e.target.value)}
                className={`w-full bg-bg3 border border-white/5 rounded-xl p-4 text-sm text-white outline-none focus:${primaryBorder}/30 transition-all`}
                placeholder="Ej: 4"
              />
            </div>
            <div>
              <label className="block font-mono text-[10px] tracking-widest text-text-muted mb-2 uppercase">Reps / Tiempo</label>
              <input 
                type="text" value={reps} onChange={e => setReps(e.target.value)}
                className={`w-full bg-bg3 border border-white/5 rounded-xl p-4 text-sm text-white outline-none focus:${primaryBorder}/30 transition-all`}
                placeholder="Ej: 12"
              />
            </div>
            <div className="col-span-2">
              <label className="block font-mono text-[10px] tracking-widest text-text-muted mb-2 uppercase">Descanso (Segundos)</label>
              <input 
                type="number" value={restTime} onChange={e => setRestTime(parseInt(e.target.value) || 0)}
                className={`w-full bg-bg3 border border-white/5 rounded-xl p-4 text-sm text-white outline-none focus:${primaryBorder}/30 transition-all`}
                placeholder="Ej: 60"
              />
            </div>
          </div>

          <div>
            <label className="block font-mono text-[10px] tracking-widest text-text-muted mb-3 uppercase">🔹 GRUPO MUSCULAR</label>
            <div className="grid grid-cols-4 gap-2">
              {MUSCLE_OPTIONS.map(m => (
                <button 
                  key={m}
                  onClick={() => setMuscle(m)}
                  className={`py-3 rounded-xl border text-[9px] font-black tracking-tighter uppercase transition-all duration-300 ${
                    muscle === m 
                      ? `${primaryBg} text-black ${primaryBorder} shadow-lg shadow-green-primary/20 scale-95` 
                      : 'bg-bg3 border-white/5 text-text-secondary hover:border-white/20'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>
        </div>

        <button 
          onClick={() => onSave({ name, sets, reps, muscle, restTime })}
          className={`w-full py-4 rounded-2xl ${primaryBg} text-black font-display text-xl font-black tracking-wide shadow-xl shadow-green-primary/20 active:scale-95 transition-all mt-8`}
        >
          GUARDAR CAMBIOS
        </button>
      </motion.div>
    </div>
  );
}
