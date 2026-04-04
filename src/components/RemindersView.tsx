import React, { useState } from 'react';
import { Reminder, BodyType } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { Bell, Plus, X, Calendar, Clock, Trash2, ShieldCheck } from 'lucide-react';

interface RemindersViewProps {
  reminders: Reminder[];
  setReminders: React.Dispatch<React.SetStateAction<Reminder[]>>;
  onNotify: (icon: string, title: string, msg: string) => void;
  bodyType: BodyType;
  onRequestPermission: () => void;
}

export default function RemindersView({ reminders, setReminders, onNotify, bodyType, onRequestPermission }: RemindersViewProps) {
  const isEcto = bodyType === 'ecto';
  const primaryColor = isEcto ? 'text-green-primary' : 'text-blue-accent';
  const primaryBg = isEcto ? 'bg-green-primary' : 'bg-blue-accent';
  const primaryBorder = isEcto ? 'border-green-primary/30' : 'border-blue-accent/30';

  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState('');
  const [newTime, setNewTime] = useState('08:00');
  const [newDate, setNewDate] = useState('');
  const [newMsg, setNewMsg] = useState('');
  const [newIcon, setNewIcon] = useState('🔔');
  const [newRepeat, setNewRepeat] = useState<'once' | 'daily'>('daily');

  const handleToggle = (id: string) => {
    setReminders(prev => prev.map(r => {
      if (r.id === id) {
        const nextOn = !r.on;
        onNotify(r.icon, r.name + (nextOn ? ' activado' : ' desactivado'), nextOn ? `El recordatorio de ${r.name.toLowerCase()} está activo.` : `El recordatorio de ${r.name.toLowerCase()} fue desactivado.`);
        return { ...r, on: nextOn };
      }
      return r;
    }));
  };

  const handleDelete = (id: string) => {
    setReminders(prev => prev.filter(r => r.id !== id));
    onNotify('🗑️', 'Eliminado', 'Recordatorio eliminado correctamente.');
  };

  const handleAdd = () => {
    if (!newName || !newTime) return;
    const newRem: Reminder = {
      id: Date.now().toString(),
      on: true,
      name: newName,
      time: newTime,
      date: newDate || undefined,
      repeat: newRepeat,
      msg: newMsg || 'Recordatorio de Musc Gim Pro',
      icon: newIcon,
      notified: false
    };
    setReminders(prev => [...prev, newRem]);
    setShowAdd(false);
    setNewName('');
    setNewMsg('');
    onNotify(newIcon, 'Agregado', `Recordatorio "${newName}" programado.`);
  };

  const activeCount = reminders.filter(r => r.on).length;
  const permissionGranted = "Notification" in window && Notification.permission === "granted";

  return (
    <motion.div 
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="p-5"
    >
      <div className="flex items-start justify-between mb-2">
        <div className="font-display text-4xl font-black tracking-tight leading-none">
          ALARMAS &<br/><span className={primaryColor}>RECORDATORIOS</span>
        </div>
        <motion.button
          whileTap={{ scale: 0.9 }}
          onClick={() => setShowAdd(true)}
          className={`w-12 h-12 rounded-2xl ${primaryBg} flex items-center justify-center shadow-lg shadow-black/20`}
        >
          <Plus size={24} className="text-black" strokeWidth={3} />
        </motion.button>
      </div>
      
      <p className="text-sm text-text-secondary mb-6">Configura alertas reales con fecha y hora para tu dispositivo.</p>

      {/* Permission Banner */}
      {!permissionGranted && (
        <motion.button
          initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
          onClick={onRequestPermission}
          className="w-full mb-6 bg-white/5 border border-white/10 rounded-2xl p-4 flex items-center gap-4 text-left group hover:bg-white/10 transition-colors"
        >
          <div className="w-10 h-10 rounded-xl bg-yellow-500/10 flex items-center justify-center text-yellow-500">
            <ShieldCheck size={20} />
          </div>
          <div className="flex-1">
            <div className="text-xs font-bold text-white mb-0.5">Activar Notificaciones Móviles</div>
            <div className="text-[10px] text-text-muted leading-tight">Permite que las alertas aparezcan fuera de la aplicación.</div>
          </div>
          <div className={`text-[10px] font-bold ${primaryColor} group-hover:translate-x-1 transition-transform`}>ACTIVAR</div>
        </motion.button>
      )}

      {/* PWA Tip */}
      <div className="mb-6 bg-blue-accent/5 border border-blue-accent/20 rounded-2xl p-4 flex items-center gap-3">
        <div className="text-xl">📱</div>
        <div className="text-[10px] text-text-secondary leading-tight">
          <span className="font-bold text-white">TIP PRO:</span> Para recibir alertas en el móvil incluso con la app cerrada, usa <span className="text-blue-accent">"Añadir a pantalla de inicio"</span> en tu navegador.
        </div>
      </div>

      <div className="space-y-3">
        {reminders.length === 0 && (
          <div className="py-12 text-center">
            <div className="text-4xl mb-4 opacity-20">🔕</div>
            <p className="text-sm text-text-muted font-mono uppercase tracking-widest">No hay recordatorios</p>
          </div>
        )}
        {reminders.map(rem => (
          <div key={rem.id} className={`bg-bg2 border border-white/5 rounded-2xl p-5 flex items-center gap-4 transition-all ${rem.on ? '' : 'opacity-50'}`}>
            <span className="text-2xl shrink-0">{rem.icon}</span>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-0.5">
                <div className="text-sm font-bold text-white truncate">{rem.name}</div>
                {rem.date && (
                  <div className="flex items-center gap-1 text-[9px] font-mono text-text-muted bg-white/5 px-1.5 py-0.5 rounded">
                    <Calendar size={8} /> {rem.date}
                  </div>
                )}
              </div>
              <div className="flex items-center gap-1.5 text-[10px] font-mono text-text-muted uppercase tracking-wider">
                <Clock size={10} className={primaryColor} /> {rem.time}
                <span className="mx-1 opacity-30">|</span>
                <span>{rem.repeat === 'daily' ? 'Todos los días' : 'Solo una vez'}</span>
              </div>
              <div className="text-[11px] text-text-secondary mt-1 leading-tight line-clamp-1">{rem.msg}</div>
            </div>
            <div className="flex items-center gap-3">
              <button 
                onClick={() => {
                  if (window.confirm('¿Estás seguro de eliminar este recordatorio?')) {
                    handleDelete(rem.id);
                  }
                }}
                className="p-2 text-text-muted hover:text-red-500 transition-colors"
              >
                <Trash2 size={16} />
              </button>
              <button 
                onClick={() => handleToggle(rem.id)}
                className={`toggle ${rem.on ? 'on' : ''} ${!isEcto && rem.on ? 'meso' : ''}`}
              />
            </div>
          </div>
        ))}
      </div>

      <div className="mt-8 bg-bg2 border border-white/5 rounded-xl p-4 flex items-center gap-3">
        <Bell size={16} className="text-text-muted" />
        <span className="text-[11px] font-mono text-text-muted tracking-wide uppercase">
          {activeCount === 0 ? 'Sin recordatorios activos' : `${activeCount} recordatorios activos`}
        </span>
      </div>

      {/* Add Modal */}
      <AnimatePresence>
        {showAdd && (
          <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4">
            <motion.div 
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setShowAdd(false)}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }}
              className="relative w-full max-w-md bg-bg2 border-t sm:border border-white/10 rounded-t-[32px] sm:rounded-[32px] p-8 shadow-2xl overflow-hidden"
            >
              <div className={`absolute top-0 left-0 w-full h-1 ${primaryBg}`} />
              
              <div className="flex items-center justify-between mb-8">
                <h3 className="font-display text-2xl font-black text-white uppercase tracking-tight">NUEVA ALARMA</h3>
                <button onClick={() => setShowAdd(false)} className="p-2 text-text-muted hover:text-white transition-colors">
                  <X size={24} />
                </button>
              </div>

              <div className="space-y-6">
                <div>
                  <label className="block text-[10px] font-mono text-text-muted uppercase tracking-widest mb-2 ml-1">Nombre del Recordatorio</label>
                  <input 
                    type="text" 
                    value={newName} 
                    onChange={e => setNewName(e.target.value)}
                    placeholder="Ej: Comida Pre-Entreno"
                    className="w-full bg-bg border border-white/10 rounded-2xl px-5 py-4 text-white text-sm focus:outline-none focus:border-green-primary/50 transition-colors"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-mono text-text-muted uppercase tracking-widest mb-2 ml-1">Hora</label>
                    <div className="relative">
                      <Clock className="absolute left-4 top-1/2 -translate-y-1/2 text-text-muted" size={16} />
                      <input 
                        type="time" 
                        value={newTime} 
                        onChange={e => setNewTime(e.target.value)}
                        className="w-full bg-bg border border-white/10 rounded-2xl pl-12 pr-5 py-4 text-white text-sm focus:outline-none focus:border-green-primary/50 transition-colors"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[10px] font-mono text-text-muted uppercase tracking-widest mb-2 ml-1">Fecha (Opcional)</label>
                    <div className="relative">
                      <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 text-text-muted" size={16} />
                      <input 
                        type="date" 
                        value={newDate} 
                        onChange={e => setNewDate(e.target.value)}
                        className="w-full bg-bg border border-white/10 rounded-2xl pl-12 pr-5 py-4 text-white text-sm focus:outline-none focus:border-green-primary/50 transition-colors"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-mono text-text-muted uppercase tracking-widest mb-2 ml-1">Mensaje de Alerta</label>
                  <textarea 
                    value={newMsg} 
                    onChange={e => setNewMsg(e.target.value)}
                    placeholder="Escribe lo que verás en la notificación..."
                    rows={2}
                    className="w-full bg-bg border border-white/10 rounded-2xl px-5 py-4 text-white text-sm focus:outline-none focus:border-green-primary/50 transition-colors resize-none"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-mono text-text-muted uppercase tracking-widest mb-2 ml-1">Frecuencia</label>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      onClick={() => setNewRepeat('daily')}
                      className={`py-3 rounded-xl text-xs font-bold transition-all border ${newRepeat === 'daily' ? primaryBg + ' text-black border-transparent' : 'bg-white/5 text-text-secondary border-white/10'}`}
                    >
                      TODOS LOS DÍAS
                    </button>
                    <button
                      onClick={() => setNewRepeat('once')}
                      className={`py-3 rounded-xl text-xs font-bold transition-all border ${newRepeat === 'once' ? primaryBg + ' text-black border-transparent' : 'bg-white/5 text-text-secondary border-white/10'}`}
                    >
                      SOLO UNA VEZ
                    </button>
                  </div>
                </div>

                <div className="flex gap-3 overflow-x-auto no-scrollbar pb-2">
                  {['🏋️', '🍗', '💧', '😴', '💊', '🔥', '📈', '🔔'].map(emoji => (
                    <button
                      key={emoji}
                      onClick={() => setNewIcon(emoji)}
                      className={`shrink-0 w-12 h-12 rounded-xl flex items-center justify-center text-xl transition-all ${newIcon === emoji ? primaryBg + ' shadow-lg' : 'bg-white/5 border border-white/5'}`}
                    >
                      {emoji}
                    </button>
                  ))}
                </div>

                <button 
                  onClick={handleAdd}
                  disabled={!newName || !newTime}
                  className={`w-full py-4 rounded-2xl ${primaryBg} text-black font-display text-lg font-black tracking-wide shadow-xl disabled:opacity-50 disabled:grayscale`}
                >
                  PROGRAMAR ALARMA
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
