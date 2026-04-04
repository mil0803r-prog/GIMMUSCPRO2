import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Lock, Check } from 'lucide-react';

interface PlanGateProps {
  show: boolean;
  onClose: () => void;
  onUpgrade: () => void;
}

export default function PlanGate({ show, onClose, onUpgrade }: PlanGateProps) {
  return (
    <AnimatePresence>
      {show && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-6">
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={onClose} 
            className="absolute inset-0 bg-black/90 backdrop-blur-xl" 
          />
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
            className="relative w-full max-w-[340px] bg-gradient-to-br from-[#1a1225] to-[#17151f] border border-gold/30 rounded-[32px] p-8 text-center shadow-2xl shadow-gold/10"
          >
            <div className="text-5xl mb-4">👑</div>
            <h2 className="font-display text-3xl font-black text-gold tracking-wide mb-2">PLAN PREMIUM</h2>
            <p className="text-sm text-text-secondary leading-relaxed mb-8">Desbloquea acceso completo al coach IA Hector y hasta 10 ejercicios extra.</p>
            
            <div className="space-y-3 text-left mb-8">
              <GateFeat text="Coach IA Hector — ilimitado" />
              <GateFeat text="Hasta 10 ejercicios extra" />
              <GateFeat text="Rutina completa personalizable" />
              <GateFeat text="Asesoramiento en tiempo real" />
            </div>

            <button 
              onClick={onUpgrade}
              className="w-full py-4 rounded-2xl bg-gradient-to-r from-gold to-orange-accent text-black font-display text-xl font-black tracking-wide shadow-xl shadow-gold/20 active:scale-95 transition-all"
            >
              ACTIVAR PREMIUM
            </button>
            
            <button 
              onClick={onClose}
              className="mt-4 text-xs font-medium text-text-muted hover:text-text-secondary transition-colors"
            >
              Continuar con Basic
            </button>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

function GateFeat({ text }: { text: string }) {
  return (
    <div className="flex items-center gap-3 text-xs text-text-primary">
      <div className="w-4 h-4 rounded-full bg-gold/10 flex items-center justify-center text-gold">
        <Check size={10} strokeWidth={4} />
      </div>
      {text}
    </div>
  );
}
