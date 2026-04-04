import React from 'react';
import { BodyType } from '../types';
import { motion } from 'motion/react';
import { ChevronRight, Zap, Target, Dumbbell } from 'lucide-react';

interface TypeSelectorProps {
  onSelect: (type: BodyType) => void;
}

export default function TypeSelector({ onSelect }: TypeSelectorProps) {
  return (
    <div className="screen app-wrap relative overflow-hidden bg-bg flex flex-col p-6">
      {/* Background Hero Image */}
      <div 
        className="absolute inset-0 z-0"
        style={{
          background: `linear-gradient(180deg, rgba(8,8,16,0.9) 0%, rgba(8,8,16,0.8) 40%, rgba(8,8,16,0.95) 100%), url('https://wallpapers.com/images/hd/muscular-man-in-gym-showcasing-physique-2nyhc9ohalra1trf.jpg') center center / cover no-repeat`
        }}
      />

      {/* Background Glows */}
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-green-primary/5 blur-[120px] pointer-events-none z-0" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-blue-accent/5 blur-[120px] pointer-events-none z-0" />

      <div className="relative z-10 flex flex-col flex-1">
        <div className="mt-12 mb-10 text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-green-primary border border-white/10 mb-6 glow-green mx-auto">
            <Dumbbell className="w-8 h-8 text-white" strokeWidth={2.5} />
          </div>
          <h2 className="font-display text-4xl font-black text-white leading-tight tracking-tight mb-3 uppercase">
            BIENVENIDO A<br/>
            <span className="text-green-primary">MUSC GIM PRO</span>
          </h2>
          <p className="text-text-secondary text-sm max-w-[280px] leading-relaxed mx-auto">
            Selecciona el gimnasio que se adapta a tu objetivo actual.
          </p>
        </div>

        <div className="flex-1 flex flex-col gap-6 max-w-sm mx-auto w-full">
          {/* ECTOGIM PRO */}
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => onSelect('ecto')}
            className="relative overflow-hidden group rounded-[32px] bg-bg2 border border-white/10 p-6 text-left transition-all hover:border-green-primary/40 shadow-xl"
          >
            <div className="absolute top-0 right-0 w-32 h-32 bg-green-primary/5 rounded-full -mr-16 -mt-16 blur-3xl group-hover:bg-green-primary/10 transition-colors" />
            
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 rounded-2xl bg-green-primary/10 border border-green-primary/30 flex items-center justify-center text-green-primary">
                  <Dumbbell size={24} />
                </div>
                <div className="px-3 py-1 rounded-full bg-green-primary/10 border border-green-primary/20 text-[8px] font-mono font-black text-green-primary tracking-widest uppercase">
                  VOLUMEN
                </div>
              </div>
              <h3 className="font-display text-3xl font-black text-white tracking-wide mb-1 uppercase">ECTO<span className="text-green-primary">GIM</span></h3>
              <p className="text-[10px] font-mono text-text-muted uppercase tracking-[0.2em] mb-4">PARA GANAR MASA MUSCULAR</p>
              
              <div className="flex items-center gap-2 text-[10px] font-bold text-green-primary tracking-widest uppercase mt-4">
                ENTRAR AL GIMNASIO <ChevronRight size={14} strokeWidth={3} />
              </div>
            </div>
          </motion.button>

          {/* MESOGIM PRO */}
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => onSelect('meso')}
            className="relative overflow-hidden group rounded-[32px] bg-bg2 border border-white/10 p-6 text-left transition-all hover:border-blue-accent/40 shadow-xl"
          >
            <div className="absolute top-0 right-0 w-32 h-32 bg-blue-accent/5 rounded-full -mr-16 -mt-16 blur-3xl group-hover:bg-blue-accent/10 transition-colors" />
            
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 rounded-2xl bg-blue-accent/10 border border-blue-accent/30 flex items-center justify-center text-blue-accent">
                  <Dumbbell size={24} />
                </div>
                <div className="px-3 py-1 rounded-full bg-blue-accent/10 border border-blue-accent/20 text-[8px] font-mono font-black text-blue-accent tracking-widest uppercase">
                  DEFINICIÓN
                </div>
              </div>
              <h3 className="font-display text-3xl font-black text-white tracking-wide mb-1 uppercase">MESO<span className="text-blue-accent">GIM</span></h3>
              <p className="text-[10px] font-mono text-text-muted uppercase tracking-[0.2em] mb-4">PARA RECOMPOSICIÓN Y FUERZA</p>
              
              <div className="flex items-center gap-2 text-[10px] font-bold text-blue-accent tracking-widest uppercase mt-4">
                ENTRAR AL GIMNASIO <ChevronRight size={14} strokeWidth={3} />
              </div>
            </div>
          </motion.button>
        </div>

        <p className="mt-8 text-[10px] font-mono text-text-muted text-center uppercase tracking-widest opacity-50">
          Esta elección configurará tu plan de entrenamiento inicial
        </p>
      </div>
    </div>
  );
}
