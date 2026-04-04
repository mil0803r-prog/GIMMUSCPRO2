import React from 'react';
import { motion, AnimatePresence } from 'motion/react';

interface NotificationProps {
  data: { icon: string; title: string; msg: string } | null;
  onClose: () => void;
}

export default function Notification({ data, onClose }: NotificationProps) {
  return (
    <AnimatePresence>
      {data && (
        <motion.div 
          initial={{ opacity: 0, y: -100, x: '-50%' }}
          animate={{ opacity: 1, y: 0, x: '-50%' }}
          exit={{ opacity: 0, y: -100, x: '-50%' }}
          className="fixed top-4 left-1/2 z-[9999] w-[calc(100%-2.5rem)] max-w-[390px] bg-bg2 border border-white/10 rounded-2xl p-4 flex items-center gap-4 shadow-2xl shadow-black/50"
        >
          <div className="text-2xl shrink-0">{data.icon}</div>
          <div className="flex-1 min-w-0">
            <div className="text-xs font-bold text-white">{data.title}</div>
            <div className="text-[11px] text-text-secondary mt-0.5 truncate">{data.msg}</div>
          </div>
          <button onClick={onClose} className="text-text-muted hover:text-white transition-colors">✕</button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
