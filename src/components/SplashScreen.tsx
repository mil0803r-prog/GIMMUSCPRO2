import React from 'react';
import { Plan } from '../types';
import { motion } from 'motion/react';
import { ChevronRight, Crown, Dumbbell } from 'lucide-react';

interface SplashScreenProps {
  onStart: (plan: Plan) => void;
}

export default function SplashScreen({ onStart }: SplashScreenProps) {
  return (
    <div className="screen app-wrap relative overflow-hidden bg-bg">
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
      
      <div className="absolute top-0 left-0 right-0 h-[120px] bg-gradient-to-b from-black/70 to-transparent z-10" />

      {/* Status Bar */}
      <div className="relative z-30 flex items-center justify-between px-6 pt-5">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-green-primary rounded-lg flex items-center justify-center shadow-[0_0_15px_rgba(34,197,94,0.5)] border border-green-primary/30">
            <Dumbbell size={18} className="text-white drop-shadow-[0_0_5px_rgba(255,255,255,0.5)]" strokeWidth={2.5} />
          </div>
          <div className="font-display text-xl font-black tracking-widest text-white uppercase">
            MUSC GIM<span className="text-green-primary"> PRO</span>
          </div>
        </div>
        <div className="font-mono text-[9px] tracking-[0.14em] bg-green-primary/15 border border-green-primary/35 text-green-primary px-3 py-1 rounded-full">
          ⚡ SISTEMA PROFESIONAL
        </div>
      </div>

      {/* Hero Content */}
      <div className="relative z-30 mt-auto px-6 pb-8">
        <motion.div 
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
          className="inline-flex items-center gap-1.5 font-mono text-[10px] tracking-[0.16em] text-green-primary bg-green-primary/10 border border-green-primary/30 rounded-full px-3.5 py-1.5 mb-4"
        >
          🏋️ ENTRENAMIENTO CIENTÍFICO · 5 DÍAS / SEMANA
        </motion.div>

        <motion.h1 
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.18 }}
          className="font-display font-black text-6xl sm:text-7xl leading-[0.9] tracking-tight text-white mb-3 drop-shadow-2xl"
        >
          GANA<br/>
          <span className="text-green-primary">MASA</span><br/>
          <span className="text-white/55 text-[0.72em]">MUSCULAR</span>
        </motion.h1>

        <motion.p 
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.26 }}
          className="text-sm text-white/65 leading-relaxed mb-7 max-w-[310px]"
        >
          El sistema de entrenamiento definitivo diseñado para resultados reales. Coach IA incluido en Premium.
        </motion.p>

        {/* Stats */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.32 }}
          className="flex gap-6 mb-7"
        >
          <div className="flex flex-col">
            <div className="font-display text-3xl font-extrabold text-white leading-none">5<span className="text-sm text-green-primary ml-0.5">días</span></div>
            <div className="text-[10px] font-mono text-white/40 tracking-wider mt-1">POR SEMANA</div>
          </div>
          <div className="w-px bg-white/10 self-stretch" />
          <div className="flex flex-col">
            <div className="font-display text-3xl font-extrabold text-white leading-none">30<span className="text-sm text-green-primary ml-0.5">+</span></div>
            <div className="text-[10px] font-mono text-white/40 tracking-wider mt-1">EJERCICIOS</div>
          </div>
          <div className="w-px bg-white/10 self-stretch" />
          <div className="flex flex-col">
            <div className="font-display text-3xl font-extrabold text-white leading-none">∞</div>
            <div className="text-[10px] font-mono text-white/40 tracking-wider mt-1">PROGRESIÓN</div>
          </div>
        </motion.div>

        {/* Buttons */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.38 }}
          className="flex flex-col gap-3"
        >
          <button onClick={() => onStart('basic')} className="w-full py-5 rounded-[24px] bg-green-primary text-black font-display text-2xl font-black tracking-widest shadow-xl shadow-green-primary/20 active:scale-95 transition-all flex items-center justify-center gap-3">
            EMPEZAR <ChevronRight size={24} strokeWidth={3} />
          </button>

          <button onClick={() => onStart('premium')} className="w-full py-4 rounded-[20px] bg-white/5 border border-white/10 flex items-center justify-between px-6 group active:scale-95 transition-all">
            <div className="text-left">
              <div className="font-display text-base font-bold tracking-wider text-gold leading-none flex items-center gap-2">
                <Crown size={16} /> PROBAR PREMIUM
              </div>
              <div className="text-[9px] text-white/40 font-mono mt-1 uppercase tracking-widest">COACH IA · 10 EXTRAS · COMPLETO</div>
            </div>
            <div className="text-white/20 group-hover:text-gold transition-colors">›</div>
          </button>
        </motion.div>

        <motion.p 
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.44 }}
          className="text-[10px] text-white/30 text-center mt-4 font-mono tracking-wider"
        >
          Sin tarjeta de crédito · Cambia de plan en cualquier momento
        </motion.p>
      </div>
    </div>
  );
}
