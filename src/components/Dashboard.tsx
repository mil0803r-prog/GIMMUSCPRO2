import React from 'react';
import { BodyType, Plan, Day } from '../types';
import { ECTO_WORKOUTS, MESO_WORKOUTS, DAY_NAMES, DAY_LABELS, DAY_EMOJIS, REST_DAYS, ECTO_MOTIVATIONS, MESO_MOTIVATIONS } from '../constants';
import { motion } from 'motion/react';
import { Star, Check, Lock, Crown } from 'lucide-react';

interface DashboardProps {
  plan: Plan;
  bodyType: BodyType;
  currentDay: Day;
  dayLabels: Record<Day, string>;
  onSetTab: (tab: string) => void;
  onShowGate: () => void;
  checkedExercises: Record<string, boolean>;
  completedDays: Record<string, boolean>;
  calWeekOffset: number;
  userName: string;
  workouts: any;
  streak: number;
  hectorQuote: string;
  key?: string;
}

export default function Dashboard({ plan, bodyType, currentDay, dayLabels, onSetTab, onShowGate, checkedExercises, completedDays, calWeekOffset, userName, workouts, streak, hectorQuote }: DashboardProps) {
  const todayName = DAY_NAMES[currentDay];
  const todayLabel = dayLabels[currentDay];
  const todayEmoji = DAY_EMOJIS[currentDay];
  
  const workout = workouts[currentDay];
  const hasExercises = workout?.groups.some((g: any) => g.exercises.length > 0);
  const isRest = !hasExercises && REST_DAYS[currentDay];

  const dayOrder: Day[] = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
  const dayShort = ['LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB', 'DOM'];
  const dayIcons = ['💪', '🏃', '🔥', '⚡', '🔴', '🏋️', '🔥'];

  const primaryColor = bodyType === 'ecto' ? 'text-green-primary' : 'text-blue-accent';
  const primaryBg = bodyType === 'ecto' ? 'bg-green-primary' : 'bg-blue-accent';
  const primaryBorder = bodyType === 'ecto' ? 'border-green-primary' : 'border-blue-accent';

  return (
    <motion.div 
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="flex flex-col bg-bg min-h-screen"
    >
      {/* Hero Banner */}
      <div className="relative h-[65vw] max-h-[320px] min-h-[220px] overflow-hidden shrink-0">
        <div 
          className="absolute inset-0 z-0"
          style={{
            background: `linear-gradient(180deg, rgba(8,8,16,0.2) 0%, rgba(8,8,16,0.15) 30%, rgba(8,8,16,0.88) 80%, #080810 100%), url('https://us.123rf.com/450wm/lightfieldstudios/lightfieldstudios1912/lightfieldstudios191225733/136808359-vista-parcial-del-culturista-con-espalda-musculosa-aislado-en-negro.jpg?ver=6') center top / cover no-repeat`
          }}
        />
        <div className="absolute bottom-6 left-5 right-5 z-10">
          <div className={`inline-flex items-center font-mono text-[10px] tracking-[0.2em] ${bodyType === 'ecto' ? 'text-green-primary bg-green-primary/15 border-green-primary/40' : 'text-blue-accent bg-blue-accent/15 border-blue-accent/40'} border rounded-full px-3.5 py-1.5 mb-2.5`}>
            ⚡ {bodyType === 'ecto' ? 'ECTOGIM' : 'MESOGIM'}
          </div>
          <h1 className="font-display text-5xl font-black tracking-wider text-white leading-none drop-shadow-2xl">
            HOLA,<br/><span className={primaryColor}>{userName}</span>
          </h1>
          <div className="flex items-center gap-3 mt-3">
            <p className="text-[11px] text-white/80 font-mono tracking-[0.15em] uppercase flex items-center gap-2">
              HOY: {todayName} <span className="text-gold">{todayEmoji}</span> {todayLabel}
            </p>
            {streak > 0 && (
              <div className="flex items-center gap-1 bg-orange-500/20 border border-orange-500/40 rounded-full px-2 py-0.5">
                <span className="text-xs">🔥</span>
                <span className="text-[10px] font-black text-orange-500 font-mono">{streak}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="px-4 py-4 space-y-6">
        {/* Today's Workout Summary */}
        <motion.div 
          whileTap={{ scale: 0.98 }}
          onClick={() => onSetTab('workout')}
          className={`relative overflow-hidden rounded-3xl p-5 border ${primaryBorder}/30 bg-gradient-to-r ${bodyType === 'ecto' ? 'from-green-primary/10 to-transparent' : 'from-blue-accent/10 to-transparent'}`}
        >
          <div className="relative z-10">
            <div className="text-[10px] font-mono tracking-widest text-text-muted uppercase mb-1">ENTRENAMIENTO DE HOY</div>
            <div className="font-display text-2xl font-black text-white uppercase tracking-tight">
              {isRest ? 'DÍA DE DESCANSO' : todayLabel}
            </div>
            {!isRest && workout && (
              <div className="flex flex-wrap gap-2 mt-3">
                {workout.groups.map((g: any, i: number) => (
                  <span key={i} className="text-[9px] font-mono bg-white/5 border border-white/10 px-2 py-1 rounded-lg text-text-secondary uppercase tracking-widest">
                    {g.name}
                  </span>
                ))}
              </div>
            )}
            <div className={`mt-4 flex items-center gap-2 text-[10px] font-black tracking-widest uppercase ${primaryColor}`}>
              {isRest ? 'VER RUTINA COMPLETA' : 'EMPEZAR AHORA'} →
            </div>
          </div>
          <div className="absolute top-1/2 -translate-y-1/2 -right-4 opacity-10 text-8xl grayscale">
            {todayEmoji}
          </div>
        </motion.div>

        {/* Hector IA Quote Widget */}
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-bg2 border border-white/5 rounded-3xl p-5 relative overflow-hidden shadow-xl"
        >
          <div className={`absolute top-0 right-0 w-24 h-24 ${primaryBg}/5 rounded-full -mr-12 -mt-12 blur-3xl`} />
          <div className="flex items-center gap-2 mb-3">
            <div className={`w-6 h-6 rounded-lg ${primaryBg}/20 flex items-center justify-center`}>
              <Star size={12} className={primaryColor} />
            </div>
            <span className="text-[9px] font-mono font-bold text-text-muted tracking-widest uppercase">HECTOR IA · MOTIVACIÓN</span>
          </div>
          <p className="text-sm font-medium text-white italic leading-relaxed">
            "{hectorQuote}"
          </p>
          <div className="mt-3 flex items-center gap-2">
            <div className={`w-1.5 h-1.5 rounded-full ${primaryBg} animate-pulse`} />
            <span className="text-[8px] font-mono text-text-dark uppercase tracking-widest">GENERADO PARA TU TIPO DE CUERPO</span>
          </div>
        </motion.div>
        {/* Plan Selection */}
        <div>
          <div className="text-[10px] font-mono tracking-[0.2em] text-text-muted mb-3.5 uppercase">ELIGE TU PLAN</div>
          <div className="grid grid-cols-2 gap-3">
            {/* Basic */}
            <div 
              onClick={() => plan === 'premium' && onShowGate()}
              className={`card-base p-4 flex flex-col gap-2 relative overflow-hidden cursor-pointer transition-all ${plan === 'basic' ? `${primaryBorder}/40 ${primaryBg}/5` : 'opacity-60 grayscale'}`}
            >
              <div className="flex items-center gap-2 mb-1">
                <div className="w-8 h-8 bg-blue-accent rounded-lg flex items-center justify-center text-[10px] font-black text-white">FREE</div>
                <span className="font-display text-xl font-black tracking-wider leading-none">BASIC</span>
              </div>
              <div className="text-[10px] font-mono tracking-widest text-text-muted uppercase">GRATIS</div>
              <ul className="flex-1 flex flex-col gap-2 my-2">
                <li className="text-[11px] text-text-secondary flex items-center gap-2"><Check size={10} className={primaryColor} /> Rutina completa 7 días</li>
                <li className="text-[11px] text-text-secondary flex items-center gap-2"><Check size={10} className={primaryColor} /> +12 ejercicios extra</li>
                <li className="text-[11px] text-text-secondary flex items-center gap-2"><Check size={10} className={primaryColor} /> Recordatorios</li>
              </ul>
              <div className="text-[9px] font-mono text-text-dark bg-white/5 border border-white/10 rounded-full px-2.5 py-1 w-fit mb-3">Sin Coach IA</div>
              <button className="w-full py-2.5 rounded-xl bg-white/10 text-white font-display text-xs font-black tracking-widest uppercase border border-white/10">
                EMPEZAR GRATIS
              </button>
            </div>

            {/* Premium */}
            <div 
              onClick={() => plan === 'basic' && onShowGate()}
              className={`card-base p-4 flex flex-col gap-2 relative overflow-hidden cursor-pointer transition-all ${plan === 'premium' ? 'border-gold/50 bg-gold/5' : 'bg-gradient-to-br from-[#1a142e] to-[#12121a]'}`}
            >
              <div className="absolute top-2 right-2 bg-gold text-black text-[8px] font-mono font-black px-2 py-0.5 rounded-full tracking-tighter flex items-center gap-1">
                <Star size={8} fill="currentColor" /> RECOMENDADO
              </div>
              <div className="flex items-center gap-2 mb-1">
                <Crown size={24} className="text-gold" />
                <span className="font-display text-xl font-black tracking-wider leading-none text-gold">PREMIUM</span>
              </div>
              <div className="text-[10px] font-mono tracking-widest text-gold/70 uppercase">COMPLETO</div>
              <ul className="flex-1 flex flex-col gap-2 my-2">
                <li className="text-[11px] text-text-secondary flex items-center gap-2"><Check size={10} className={primaryColor} /> Todo lo del Basic</li>
                <li className="text-[11px] text-text-secondary flex items-center gap-2"><Check size={10} className={primaryColor} /> +15 ejercicios extra</li>
                <li className="text-[11px] text-text-secondary flex items-center gap-2"><Check size={10} className={primaryColor} /> Coach IA <strong>Hector</strong></li>
              </ul>
              <div className="text-[9px] font-mono text-gold/80 bg-gold/10 border border-gold/20 rounded-full px-2.5 py-1 w-fit mb-3">Acceso total</div>
              <button className="w-full py-2.5 rounded-xl bg-gold text-black font-display text-xs font-black tracking-widest uppercase shadow-[0_0_15px_rgba(255,215,0,0.3)]">
                ACTIVAR PREMIUM
              </button>
            </div>
          </div>
        </div>

        {/* Quick Access */}
        <div>
          <div className="text-[10px] font-mono tracking-[0.2em] text-text-muted mb-3.5 uppercase">ACCESO RÁPIDO</div>
          <div className="grid grid-cols-2 gap-3">
            <QuickCard color={bodyType === 'ecto' ? 'green' : 'celeste'} icon="🏋️" label="ENTRENAR" sub="Rutina de hoy" onClick={() => onSetTab('workout')} />
            <QuickCard color="gold" icon="🤖" label="HECTOR IA" sub="Tu coach" onClick={() => onSetTab('chat')} />
            <QuickCard color="blue" icon="🥩" label="NUTRICIÓN" sub="Consejos" onClick={() => onSetTab('nutrition')} />
            <QuickCard color="purple" icon="🔔" label="ALARMAS" sub="Recordatorios" onClick={() => onSetTab('reminders')} />
          </div>
        </div>

        {/* Week Dots */}
        <div>
          <div className="text-[10px] font-mono tracking-[0.2em] text-text-muted mb-3.5 uppercase">ESTA SEMANA</div>
          <div className="bg-bg2/50 border border-white/5 rounded-3xl p-5 flex justify-between items-center backdrop-blur-sm">
            {dayOrder.map((day, i) => {
              const isToday = day === currentDay;
              const dayWorkout = workouts[day];
              const dayHasExercises = dayWorkout?.groups.some((g: any) => g.exercises.length > 0);
              const dayIsRest = !dayHasExercises && REST_DAYS[day];
              
              // Calculate date for this day dot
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
              const d = new Date(monday);
              d.setDate(monday.getDate() + i);
              const dateStr = d.toISOString().split('T')[0];
              
              const isCompleted = completedDays[dateStr];
              
              return (
                <div key={day} className="flex flex-col items-center gap-2.5">
                  <div className={`w-10 h-10 rounded-2xl border flex items-center justify-center transition-all duration-300 relative ${
                    isToday 
                      ? `${primaryBorder} ${primaryBg}/20 shadow-[0_0_20px_${bodyType === 'ecto' ? 'rgba(0,230,118,0.4)' : 'rgba(0,210,255,0.4)'}] scale-110` 
                      : isCompleted
                        ? 'border-blue-accent bg-blue-accent/20'
                        : 'border-white/10 bg-bg3/50'
                  } ${dayIsRest ? 'border-dashed opacity-50' : ''}`}>
                    <span className="text-lg">{isCompleted ? '✅' : dayIcons[i]}</span>
                    {isCompleted && !isToday && (
                      <div className="absolute -top-1 -right-1 w-4 h-4 bg-blue-accent rounded-full flex items-center justify-center">
                        <Check size={10} className="text-white" />
                      </div>
                    )}
                  </div>
                  <span className={`font-mono text-[9px] tracking-widest ${isToday ? primaryColor + ' font-black' : isCompleted ? 'text-blue-accent' : 'text-text-muted'}`}>{dayShort[i]}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Hector IA Quote */}
        <div className="bg-bg2/80 border border-white/10 rounded-3xl p-6 relative overflow-hidden shadow-2xl">
          <div className={`absolute top-0 left-0 w-1 h-full ${primaryBg}`} />
          <div className="flex items-start gap-4">
            <div className={`shrink-0 w-12 h-12 ${bodyType === 'ecto' ? 'bg-green-primary/10' : 'bg-blue-accent/10'} rounded-2xl flex items-center justify-center text-2xl shadow-inner`}>
              🤖
            </div>
            <div>
              <div className="text-[10px] font-mono tracking-[0.2em] text-text-muted mb-2 uppercase">CONSEJO DE HECTOR IA</div>
              <p className="font-display text-lg font-black text-white leading-tight tracking-wide uppercase italic">
                "{hectorQuote}"
              </p>
            </div>
          </div>
        </div>
      </div>
      
      {/* Bottom Spacer for Nav */}
      <div className="h-24" />
    </motion.div>
  );
}

function QuickCard({ color, icon, label, sub, onClick }: { color: string; icon: string; label: string; sub: string; onClick: () => void }) {
  const colors: Record<string, string> = {
    green: 'border-green-primary/20 bg-green-primary/5 text-green-primary',
    celeste: 'border-blue-accent/20 bg-blue-accent/5 text-blue-accent',
    gold: 'border-gold/20 bg-gold/5 text-gold',
    blue: 'border-blue-accent/15 bg-blue-accent/5 text-blue-accent',
    purple: 'border-purple-accent/15 bg-purple-accent/5 text-purple-accent',
  };

  return (
    <button onClick={onClick} className={`flex flex-col items-start gap-1 p-5 rounded-3xl border transition-all hover:-translate-y-1 active:scale-95 text-left ${colors[color]}`}>
      <span className="text-2xl mb-2">{icon}</span>
      <span className="font-display text-lg font-black tracking-widest leading-none">{label}</span>
      <span className="text-[10px] font-mono opacity-50 mt-1 uppercase tracking-wider">{sub}</span>
    </button>
  );
}
