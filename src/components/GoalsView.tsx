import React, { useState, useMemo } from 'react';
import { Goal, GoalType, ProgressImage, Annotation, Plan, BodyType } from '../types';
import { GOAL_TYPES_INFO } from '../constants';
import { motion, AnimatePresence } from 'motion/react';
import { Plus, Trash2, Check, Pencil, Target, Calendar, Info, Image as ImageIcon, Type, Move, X, PlusCircle, Save, ChevronUp, ChevronDown, Lock } from 'lucide-react';

interface GoalsViewProps {
  goals: Goal[];
  onAddGoal: (goal: Goal) => void;
  onUpdateGoal: (goal: Goal) => void;
  onDeleteGoal: (id: string) => void;
  progressImages: ProgressImage[];
  onAddProgressImage: (image: ProgressImage) => void;
  onDeleteProgressImage: (id: string) => void;
  onUpdateProgressImage: (image: ProgressImage) => void;
  onNotify: (icon: string, title: string, msg: string) => void;
  plan: Plan;
  bodyType: BodyType;
  onShowGate?: () => void;
  key?: string;
}

export default function GoalsView({ 
  goals, onAddGoal, onUpdateGoal, onDeleteGoal, 
  progressImages, onAddProgressImage, onDeleteProgressImage, onUpdateProgressImage,
  onNotify, plan, bodyType, onShowGate 
}: GoalsViewProps) {
  const isEcto = bodyType === 'ecto';
  const primaryColor = isEcto ? 'text-green-primary' : 'text-blue-accent';
  const primaryBg = isEcto ? 'bg-green-primary' : 'bg-blue-accent';
  const primaryBorder = isEcto ? 'border-green-primary' : 'border-blue-accent';
  const primaryGlow = isEcto ? 'glow-green' : 'glow-blue';
  const primaryShadow = isEcto ? 'shadow-green-primary/20' : 'shadow-blue-accent/20';
  const [showModal, setShowModal] = useState(false);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);

  const [showImageModal, setShowImageModal] = useState(false);
  const [newImageData, setNewImageData] = useState<{ url: string; weight: string; learning: string; date: string } | null>(null);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const limit = plan === 'premium' ? 15 : 10;
    if (progressImages.length >= limit) {
      onNotify('⚠️', 'Límite alcanzado', `Has alcanzado el límite de ${limit} imágenes para tu plan ${plan.toUpperCase()}.`);
      if (plan === 'basic' && onShowGate) onShowGate();
      return;
    }

    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const img = new Image();
        img.onload = () => {
          // Compress image using canvas
          const canvas = document.createElement('canvas');
          const MAX_WIDTH = 800;
          const MAX_HEIGHT = 800;
          let width = img.width;
          let height = img.height;

          if (width > height) {
            if (width > MAX_WIDTH) {
              height *= MAX_WIDTH / width;
              width = MAX_WIDTH;
            }
          } else {
            if (height > MAX_HEIGHT) {
              width *= MAX_HEIGHT / height;
              height = MAX_HEIGHT;
            }
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx?.drawImage(img, 0, 0, width, height);
          
          const compressedUrl = canvas.toDataURL('image/jpeg', 0.7); // 70% quality

          setNewImageData({
            url: compressedUrl,
            weight: '',
            learning: '',
            date: new Date().toISOString().split('T')[0]
          });
          setShowImageModal(true);
        };
        img.src = event.target?.result as string;
      };
      reader.readAsDataURL(file);
    }
  };

  const saveNewImage = () => {
    if (!newImageData) return;
    const newImg: ProgressImage = {
      id: Date.now().toString(),
      url: newImageData.url,
      date: newImageData.date,
      weight: newImageData.weight,
      learning: newImageData.learning,
      annotations: []
    };
    onAddProgressImage(newImg);
    onNotify('📸', 'Progreso guardado', '¡Nueva foto y datos registrados!');
    setShowImageModal(false);
    setNewImageData(null);
  };

  const stats = useMemo(() => {
    const active = goals.filter(g => !g.done).length;
    const done = goals.filter(g => g.done).length;
    const total = goals.length;
    const avgPct = total > 0 ? Math.round(goals.reduce((acc, g) => {
      const range = Math.abs(g.targetVal - g.startVal);
      if (range === 0) return acc + (g.done ? 100 : 0);
      const progress = Math.abs(g.currentVal - g.startVal);
      return acc + Math.min(100, Math.round((progress / range) * 100));
    }, 0) / total) : 0;
    return { active, done, avgPct };
  }, [goals]);

  const sortedGoals = useMemo(() => {
    return [...goals].sort((a, b) => {
      if (a.done && !b.done) return 1;
      if (!a.done && b.done) return -1;
      return b.createdAt - a.createdAt;
    });
  }, [goals]);

  const handleSaveGoal = (g: Partial<Goal>) => {
    if (editingGoal) {
      const newGoal = { ...editingGoal, ...g } as Goal;
      onUpdateGoal(newGoal);
      onNotify('🎯', 'Meta actualizada', g.name || '');
    } else {
      const newGoal: Goal = {
        id: Date.now().toString(),
        name: g.name || '',
        type: g.type || 'weight',
        startVal: g.startVal || 0,
        targetVal: g.targetVal || 0,
        currentVal: g.currentVal || g.startVal || 0,
        dateStart: g.dateStart || new Date().toISOString().split('T')[0],
        dateEnd: g.dateEnd || '',
        notes: g.notes,
        done: false,
        createdAt: Date.now(),
      };
      onAddGoal(newGoal);
      onNotify('🎯', 'Meta creada', newGoal.name);
    }
    setShowModal(false);
    setEditingGoal(null);
  };

  const handleDelete = (id: string) => {
    onDeleteGoal(id);
    onNotify('🗑️', 'Meta eliminada', 'La meta fue removida de tu lista.');
  };

  const handleToggleDone = (id: string) => {
    const goal = goals.find(g => g.id === id);
    if (goal) {
      const nextDone = !goal.done;
      if (nextDone) onNotify('🏆', '¡Meta lograda!', goal.name);
      onUpdateGoal({ 
        ...goal, 
        done: nextDone, 
        currentVal: nextDone ? goal.targetVal : goal.currentVal 
      });
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="flex flex-col min-h-full"
    >
      {/* Header */}
      <div className={`relative h-[130px] overflow-hidden bg-gradient-to-br ${isEcto ? 'from-[#0d1a10] via-[#0a120e] to-[#080d10]' : 'from-[#0d151a] via-[#0a0e12] to-[#080a0d]'} border-b ${primaryBorder}/20`}>
        <div className="absolute inset-0 opacity-20">
          <div className={`absolute bottom-0 left-0 w-full h-full bg-[radial-gradient(ellipse_at_0%_100%,_var(--color-${isEcto ? 'green-primary' : 'blue-accent'})_0%,_transparent_70%)]`} />
        </div>
        <div className="absolute -right-4 top-1/2 -translate-y-1/2 font-display text-[7rem] font-black text-white/5 tracking-tighter pointer-events-none">METAS</div>
        <div className="relative z-10 p-6 pt-7">
          <div className={`font-mono text-[10px] tracking-[0.2em] ${primaryColor}/80 mb-1`}>{isEcto ? 'ECTOMUSC' : 'MESOMUSC'} PRO · SEGUIMIENTO</div>
          <h1 className="font-display text-4xl font-black text-white leading-none tracking-tight">MIS<br/><span className={primaryColor}>METAS</span></h1>
        </div>
      </div>

      {/* Stats */}
      <div className="flex items-center bg-bg2 border-b border-white/5 p-4">
        <StatCard label="ACTIVAS" value={stats.active} />
        <div className="w-px h-8 bg-white/5" />
        <StatCard label="LOGRADAS" value={stats.done} color={primaryColor} />
        <div className="w-px h-8 bg-white/5" />
        <StatCard label="PROGRESO" value={`${stats.avgPct}%`} color="text-orange-accent" />
      </div>

      <div className="font-mono text-[10px] tracking-widest text-text-muted px-5 pt-6 pb-3">MIS METAS</div>

      {/* List */}
      <div className="px-4 space-y-3">
        {sortedGoals.length === 0 ? (
          <div className="py-12 text-center text-text-dark flex flex-col items-center gap-3">
            <Target size={48} strokeWidth={1} className="opacity-20" />
            <p className="text-xs font-mono tracking-widest uppercase">No tienes metas todavía</p>
          </div>
        ) : (
          sortedGoals.map(goal => (
            <GoalCard 
              key={goal.id} 
              goal={goal} 
              onDelete={() => handleDelete(goal.id)} 
              onEdit={() => { setEditingGoal(goal); setShowModal(true); }}
              onToggle={() => handleToggleDone(goal.id)}
              bodyType={bodyType}
            />
          ))
        )}
      </div>

      {/* Add Button */}
      <button 
        onClick={() => { setEditingGoal(null); setShowModal(true); }}
        className={`mx-4 mt-6 mb-4 p-4 rounded-2xl border-2 border-dashed ${primaryBorder}/20 ${primaryBg}/5 ${primaryColor} font-display text-lg font-bold flex items-center justify-center gap-3 hover:${primaryBg}/10 transition-all active:scale-95`}
      >
        <Plus size={20} /> Nueva meta
      </button>

      {/* Progress Images Section */}
      <div className="font-mono text-[10px] tracking-widest text-text-muted px-5 pt-6 pb-3 uppercase flex justify-between items-center">
        <span>Registro de Progreso</span>
        <span className={progressImages.length >= (plan === 'premium' ? 15 : 10) ? 'text-red-400' : primaryColor}>
          {progressImages.length}/{plan === 'premium' ? 15 : 10}
        </span>
      </div>
      
      <div className="px-4 pb-20">
        <div className="grid grid-cols-2 gap-3">
          <label className="relative cursor-pointer group col-span-2">
            <input 
              type="file" 
              accept="image/*" 
              className="hidden" 
              onChange={handleImageUpload}
            />
            <div className={`p-3 rounded-xl border-2 border-dashed font-display text-sm font-bold flex items-center justify-center gap-2 transition-all active:scale-95 ${
              progressImages.length >= (plan === 'premium' ? 15 : 10) 
                ? 'border-red-500/20 bg-red-500/5 text-red-400/50 cursor-not-allowed' 
                : 'border-white/10 bg-white/5 text-text-muted group-hover:bg-white/10'
            }`}>
              {progressImages.length >= (plan === 'premium' ? 15 : 10) ? (
                <>
                  <Lock size={16} /> Límite alcanzado
                </>
              ) : (
                <>
                  <ImageIcon size={16} /> Agregar registro pro
                </>
              )}
            </div>
          </label>

          {progressImages.map((img, idx) => (
            <ProgressImageCard 
              key={img.id} 
              image={img} 
              index={progressImages.length - idx}
              bodyType={bodyType}
              onDelete={() => {
                onDeleteProgressImage(img.id);
                onNotify('🗑️', 'Registro eliminado', 'Se ha borrado el registro de progreso.');
              }}
              onUpdate={(updated) => {
                onUpdateProgressImage(updated);
              }}
            />
          ))}
        </div>
      </div>

      {/* Image Info Modal */}
      <AnimatePresence>
        {showImageModal && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowImageModal(false)} className="absolute inset-0 bg-black/90 backdrop-blur-xl" />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
              className="relative w-full max-w-md bg-bg1 border border-white/10 rounded-[32px] p-6 shadow-2xl overflow-hidden"
            >
              <div className={`absolute top-0 left-0 w-full h-1 ${primaryBg}`} />
              <h2 className="font-display text-2xl font-black tracking-tight text-white mb-6">DETALLES DEL PROGRESO</h2>
              
              <div className="space-y-5">
                <div className="aspect-video rounded-2xl overflow-hidden border border-white/5">
                  <img src={newImageData?.url} className="w-full h-full object-cover" alt="Preview" />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block font-mono text-[10px] tracking-widest text-text-muted mb-2 uppercase">Peso Actual</label>
                    <div className="relative">
                      <input 
                        type="text" value={newImageData?.weight} 
                        onChange={e => setNewImageData(prev => prev ? { ...prev, weight: e.target.value } : null)}
                        className={`w-full bg-bg3 border border-white/5 rounded-xl p-3.5 text-sm text-white outline-none focus:${primaryBorder}/30 transition-all`}
                        placeholder="70 kg"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block font-mono text-[10px] tracking-widest text-text-muted mb-2 uppercase">Fecha</label>
                    <input 
                      type="date" 
                      value={newImageData?.date} 
                      onChange={e => setNewImageData(prev => prev ? { ...prev, date: e.target.value } : null)}
                      className={`w-full bg-bg3 border border-white/5 rounded-xl p-3.5 text-sm text-white outline-none focus:${primaryBorder}/30 transition-all font-mono`}
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-mono text-[10px] tracking-widest text-text-muted mb-2 uppercase">Aprendizaje / Nota</label>
                  <textarea 
                    value={newImageData?.learning} 
                    onChange={e => setNewImageData(prev => prev ? { ...prev, learning: e.target.value } : null)}
                    className={`w-full bg-bg3 border border-white/5 rounded-xl p-3.5 text-sm text-white outline-none focus:${primaryBorder}/30 transition-all h-24 resize-none`}
                    placeholder="¿Qué aprendiste hoy? Ej: Mejor técnica en sentadilla..."
                  />
                </div>

                <button 
                  onClick={saveNewImage}
                  className={`w-full py-4 rounded-2xl ${primaryBg} text-black font-display text-xl font-black tracking-wide shadow-xl ${primaryShadow} active:scale-95 transition-all`}
                >
                  GUARDAR REGISTRO
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Modal */}
      <GoalModal 
        show={showModal} 
        goal={editingGoal} 
        bodyType={bodyType}
        latestWeight={progressImages.length > 0 ? parseFloat(progressImages[0].weight) || 0 : 0}
        onClose={() => setShowModal(false)} 
        onSave={handleSaveGoal} 
      />
    </motion.div>
  );
}

function ProgressImageCard({ image, index, bodyType, onDelete, onUpdate }: { image: ProgressImage; index: number; bodyType: BodyType; onDelete: () => void; onUpdate: (img: ProgressImage) => void }) {
  const isEcto = bodyType === 'ecto';
  const primaryBg = isEcto ? 'bg-green-primary' : 'bg-blue-accent';
  const primaryBorder = isEcto ? 'border-green-primary' : 'border-blue-accent';
  const primaryColor = isEcto ? 'text-green-primary' : 'text-blue-accent';

  const [isEditing, setIsEditing] = useState(false);
  const [isZoomed, setIsZoomed] = useState(false);
  const [activeAnnotationId, setActiveAnnotationId] = useState<string | null>(null);
  const containerRef = React.useRef<HTMLDivElement>(null);

  const addAnnotation = () => {
    const newAnnotation: Annotation = {
      id: Date.now().toString(),
      text: 'Texto',
      x: 50,
      y: 50,
      fontSize: 14
    };
    onUpdate({ ...image, annotations: [...image.annotations, newAnnotation] });
    setActiveAnnotationId(newAnnotation.id);
  };

  const updateAnnotation = (id: string, updates: Partial<Annotation>) => {
    onUpdate({
      ...image,
      annotations: image.annotations.map(a => a.id === id ? { ...a, ...updates } : a)
    });
  };

  const deleteAnnotation = (id: string) => {
    onUpdate({
      ...image,
      annotations: image.annotations.filter(a => a.id !== id)
    });
    if (activeAnnotationId === id) setActiveAnnotationId(null);
  };

  const handleDrag = (id: string, e: React.MouseEvent | React.TouchEvent) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    
    const moveHandler = (moveEvent: MouseEvent | TouchEvent) => {
      const clientX = 'touches' in moveEvent ? moveEvent.touches[0].clientX : moveEvent.clientX;
      const clientY = 'touches' in moveEvent ? moveEvent.touches[0].clientY : moveEvent.clientY;
      
      let x = ((clientX - rect.left) / rect.width) * 100;
      let y = ((clientY - rect.top) / rect.height) * 100;
      
      x = Math.max(0, Math.min(100, x));
      y = Math.max(0, Math.min(100, y));
      
      updateAnnotation(id, { x, y });
    };

    const upHandler = () => {
      window.removeEventListener('mousemove', moveHandler);
      window.removeEventListener('mouseup', upHandler);
      window.removeEventListener('touchmove', moveHandler);
      window.removeEventListener('touchend', upHandler);
    };

    window.addEventListener('mousemove', moveHandler);
    window.addEventListener('mouseup', upHandler);
    window.addEventListener('touchmove', moveHandler, { passive: false });
    window.addEventListener('touchend', upHandler);
  };

  return (
    <>
      <div className={`card-base p-0 overflow-hidden group relative flex flex-col border border-white/10 hover:${primaryBorder}/40 transition-all duration-300`}>
        <div className="relative aspect-square bg-bg3 overflow-hidden" ref={containerRef}>
          <img 
            src={image.url} 
            alt="Progreso" 
            className="w-full h-full object-cover cursor-zoom-in" 
            referrerPolicy="no-referrer" 
            onClick={() => setIsZoomed(true)}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent pointer-events-none" />
          
          {/* Numbering Badge */}
          <div className={`absolute top-2 left-2 w-6 h-6 rounded-lg ${primaryBg} text-black flex items-center justify-center font-display text-xs font-black shadow-lg z-10`}>
            {index}
          </div>

          {/* Annotations Overlay */}
          {image.annotations.map(a => (
            <div 
              key={a.id}
              style={{ left: `${a.x}%`, top: `${a.y}%`, fontSize: `${a.fontSize}px` }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 cursor-move select-none transition-shadow ${activeAnnotationId === a.id ? 'z-50' : 'z-40'}`}
              onMouseDown={(e) => { setActiveAnnotationId(a.id); handleDrag(a.id, e); }}
              onTouchStart={(e) => { setActiveAnnotationId(a.id); handleDrag(a.id, e); }}
            >
              <div className={`relative group/text px-1.5 py-0.5 rounded border border-transparent ${activeAnnotationId === a.id ? `${primaryBorder}/50 bg-black/40 backdrop-blur-sm` : ''}`}>
                <span className="text-white font-bold drop-shadow-[0_1px_1px_rgba(0,0,0,0.8)] whitespace-nowrap">
                  {a.text}
                </span>
                
                {activeAnnotationId === a.id && isEditing && (
                  <div className="absolute -top-10 left-1/2 -translate-x-1/2 flex items-center gap-1 bg-bg1 border border-white/10 p-1 rounded-lg shadow-2xl">
                    <button onClick={() => updateAnnotation(a.id, { fontSize: Math.max(8, a.fontSize - 2) })} className="p-1 hover:bg-white/5 rounded text-text-muted"><ChevronDown size={12} /></button>
                    <button onClick={() => updateAnnotation(a.id, { fontSize: Math.min(30, a.fontSize + 2) })} className="p-1 hover:bg-white/5 rounded text-text-muted"><ChevronUp size={12} /></button>
                    <button onClick={() => deleteAnnotation(a.id)} className="p-1 hover:bg-red-500/20 text-red-400 rounded"><Trash2 size={12} /></button>
                  </div>
                )}
              </div>
            </div>
          ))}

          {/* Quick Actions */}
          <div className="absolute top-2 right-2 flex gap-1.5 md:opacity-0 md:group-hover:opacity-100 transition-opacity z-20">
            <button 
              onClick={() => setIsEditing(!isEditing)}
              className={`w-7 h-7 rounded-lg flex items-center justify-center backdrop-blur-md border transition-all ${isEditing ? `${primaryBg} ${primaryBorder} text-black` : 'bg-black/40 border-white/10 text-white'}`}
            >
              <Pencil size={12} />
            </button>
            <button 
              onClick={(e) => { 
                e.stopPropagation(); 
                if (window.confirm('¿Estás seguro de eliminar este registro de progreso?')) {
                  onDelete();
                }
              }}
              className="w-7 h-7 rounded-lg flex items-center justify-center backdrop-blur-md bg-red-500/20 border border-red-500/30 text-red-400 hover:bg-red-500/40 transition-all"
            >
              <Trash2 size={12} />
            </button>
          </div>
        </div>

        {/* Info Bar - Single Row */}
        <div className="p-2.5 bg-bg2 flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1">
              <span className="font-display text-[16px] font-black text-white leading-none">{image.weight || '--'}</span>
              <span className={`text-[10px] ${primaryColor} font-bold uppercase`}>KG</span>
            </div>
            <div className="flex items-center gap-1 text-text-muted">
              <Calendar size={12} />
              <span className="font-mono text-[15px] uppercase tracking-tighter leading-none">{image.date}</span>
            </div>
          </div>

          {image.learning && (
            <div className="pt-1 border-t border-white/5">
              <p className="text-[8px] text-text-muted leading-tight line-clamp-2 italic">
                {image.learning.length > 100 ? image.learning.slice(0, 100) + '...' : image.learning}
              </p>
            </div>
          )}
        </div>

        {/* Edit Controls */}
        <AnimatePresence>
          {isEditing && (
            <motion.div 
              initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }}
              className="overflow-hidden bg-bg3 border-t border-white/5"
            >
              <div className="p-3 space-y-3">
                <button 
                  onClick={addAnnotation}
                  className={`w-full flex items-center justify-center gap-2 py-2 rounded-lg ${primaryBg}/10 border ${primaryBorder}/20 ${primaryColor} text-[9px] font-bold uppercase tracking-widest`}
                >
                  <PlusCircle size={12} /> Texto
                </button>

                {activeAnnotationId && (
                  <div className="flex gap-1.5">
                    <input 
                      autoFocus
                      value={image.annotations.find(a => a.id === activeAnnotationId)?.text || ''}
                      onChange={(e) => updateAnnotation(activeAnnotationId, { text: e.target.value })}
                      className="flex-1 bg-bg1 border border-white/5 rounded-lg p-2 text-[10px] text-white outline-none"
                      placeholder="..."
                    />
                    <button onClick={() => setActiveAnnotationId(null)} className={`p-2 rounded-lg bg-bg1 border border-white/5 ${primaryColor}`}>
                      <Check size={14} />
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Zoom Modal */}
      <AnimatePresence>
        {isZoomed && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-black/95 backdrop-blur-xl flex items-center justify-center p-4"
            onClick={() => setIsZoomed(false)}
          >
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative max-w-full max-h-full"
              onClick={(e) => e.stopPropagation()}
            >
              <img 
                src={image.url} 
                alt="Zoom" 
                className="max-w-full max-h-[85vh] rounded-2xl shadow-2xl border border-white/10 object-contain"
                referrerPolicy="no-referrer"
              />
              <div className="absolute top-4 right-4 flex gap-2">
                <button 
                  onClick={() => setIsZoomed(false)}
                  className="w-10 h-10 rounded-full bg-black/60 backdrop-blur-md border border-white/10 flex items-center justify-center text-white hover:bg-white/10 transition-all"
                >
                  <X size={20} />
                </button>
              </div>
              <div className="mt-4 text-center">
                <div className="font-display text-xl font-black text-white">{image.weight} KG</div>
                <div className="font-mono text-[16px] text-text-muted uppercase tracking-widest mt-1">{image.date}</div>
                {image.learning && (
                  <p className="mt-3 text-sm text-text-muted italic max-w-md mx-auto px-4">
                    "{image.learning}"
                  </p>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
function StatCard({ label, value, color = "text-white" }: { label: string; value: string | number; color?: string }) {
  return (
    <div className="flex-1 text-center">
      <div className={`font-display text-2xl font-black leading-none ${color}`}>{value}</div>
      <div className="font-mono text-[9px] text-text-dark mt-1 tracking-widest uppercase">{label}</div>
    </div>
  );
}

function GoalCard({ goal, onDelete, onEdit, onToggle, bodyType }: { goal: Goal; onDelete: () => void; onEdit: () => void; onToggle: () => void; bodyType: BodyType; key?: string }) {
  const isEcto = bodyType === 'ecto';
  const primaryBg = isEcto ? 'bg-green-primary' : 'bg-blue-accent';
  const primaryColor = isEcto ? 'text-green-primary' : 'text-blue-accent';
  
  const info = GOAL_TYPES_INFO[goal.type];
  
  const pct = useMemo(() => {
    if (goal.done) return 100;
    const range = Math.abs(goal.targetVal - goal.startVal);
    if (range === 0) return 0;
    const progress = Math.abs(goal.currentVal - goal.startVal);
    return Math.min(100, Math.round((progress / range) * 100));
  }, [goal]);

  return (
    <div className={`card-base p-4 relative overflow-hidden ${goal.done ? 'opacity-60' : ''}`}>
      <div className={`absolute left-0 top-0 bottom-0 w-1 ${info.color}`} />
      
      <div className="flex items-start gap-3 mb-4">
        <span className="text-2xl shrink-0">{info.icon}</span>
        <div className="flex-1 min-w-0">
          <h3 className="text-sm font-bold text-white truncate">{goal.name}</h3>
          <div className="flex items-center gap-1.5 text-[10px] font-mono text-text-dark mt-0.5">
            <Calendar size={10} /> {goal.dateStart} → {goal.dateEnd}
          </div>
        </div>
        <div className="flex gap-1.5">
          <button onClick={onToggle} className={`w-7 h-7 rounded-lg flex items-center justify-center transition-all ${goal.done ? `${primaryBg} text-black` : 'bg-bg3 border border-white/5 text-text-muted hover:text-white'}`}>
            {goal.done ? <Check size={14} strokeWidth={3} /> : '🏆'}
          </button>
          <button onClick={onEdit} className="w-7 h-7 rounded-lg bg-bg3 border border-white/5 text-text-muted flex items-center justify-center hover:text-white">
            <Pencil size={12} />
          </button>
          <button 
            onClick={() => {
              if (window.confirm('¿Estás seguro de eliminar esta meta?')) {
                onDelete();
              }
            }} 
            className="w-7 h-7 rounded-lg bg-bg3 border border-white/5 text-text-muted flex items-center justify-center hover:text-red-accent"
          >
            <Trash2 size={12} />
          </button>
        </div>
      </div>

      <div className="flex justify-between items-center font-mono text-[10px] text-text-muted mb-1.5">
        <span>{info.label}</span>
        <span className={`font-bold ${primaryColor}`}>{pct}%</span>
      </div>
      <div className="h-1.5 bg-bg3 rounded-full overflow-hidden mb-4">
        <div className={`h-full transition-all duration-700 ${info.color}`} style={{ width: `${pct}%` }} />
      </div>

      <div className="flex items-end justify-between">
        <div className="flex gap-4">
          <div>
            <div className="text-xs font-bold text-white">{goal.startVal}{info.unit}</div>
            <div className="text-[9px] font-mono text-text-dark uppercase">Inicio</div>
          </div>
          <div className="text-text-dark self-center">→</div>
          <div>
            <div className={`text-xs font-bold ${primaryColor}`}>{goal.currentVal}{info.unit}</div>
            <div className="text-[9px] font-mono text-text-dark uppercase">Actual</div>
          </div>
          <div className="text-text-dark self-center">→</div>
          <div>
            <div className="text-xs font-bold text-white">{goal.targetVal}{info.unit}</div>
            <div className="text-[9px] font-mono text-text-dark uppercase">Meta</div>
          </div>
        </div>
      </div>
    </div>
  );
}

function GoalModal({ show, goal, bodyType, latestWeight, onClose, onSave }: { show: boolean; goal: Goal | null; bodyType: BodyType; latestWeight: number; onClose: () => void; onSave: (g: Partial<Goal>) => void }) {
  const isEcto = bodyType === 'ecto';
  const primaryBg = isEcto ? 'bg-green-primary' : 'bg-blue-accent';
  const primaryBorder = isEcto ? 'border-green-primary' : 'border-blue-accent';
  const primaryColor = isEcto ? 'text-green-primary' : 'text-blue-accent';
  const primaryShadow = isEcto ? 'shadow-green-primary/20' : 'shadow-blue-accent/20';

  const [formData, setFormData] = useState<Partial<Goal>>({
    name: '', type: 'weight', startVal: 0, targetVal: 0, currentVal: 0, dateStart: '', dateEnd: '', notes: ''
  });
  
  const [inputValues, setInputValues] = useState({
    start: '',
    current: '',
    target: ''
  });

  React.useEffect(() => {
    if (goal) {
      setFormData(goal);
      setInputValues({
        start: goal.startVal ? goal.startVal.toString() : '',
        current: goal.currentVal ? goal.currentVal.toString() : '',
        target: goal.targetVal ? goal.targetVal.toString() : ''
      });
    } else {
      const initialWeight = latestWeight > 0 ? latestWeight.toString() : '';
      setFormData({ 
        name: '', 
        type: 'weight', 
        startVal: latestWeight, 
        currentVal: latestWeight, 
        targetVal: 0, 
        dateStart: new Date().toISOString().split('T')[0], 
        dateEnd: '', 
        notes: '' 
      });
      setInputValues({
        start: initialWeight,
        current: initialWeight,
        target: ''
      });
    }
  }, [goal, show, latestWeight]);

  if (!show) return null;

  const handleSave = () => {
    onSave({
      ...formData,
      startVal: parseFloat(inputValues.start.replace(',', '.')) || 0,
      currentVal: parseFloat(inputValues.current.replace(',', '.')) || 0,
      targetVal: parseFloat(inputValues.target.replace(',', '.')) || 0
    });
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} className="absolute inset-0 bg-black/80 backdrop-blur-md" />
      <motion.div 
        initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ type: 'spring', damping: 25, stiffness: 200 }}
        className="relative w-full max-w-[430px] bg-bg1 border-t border-white/10 rounded-t-[32px] p-6 pb-10 max-h-[90vh] overflow-y-auto no-scrollbar"
      >
        <div className="w-10 h-1 bg-white/10 rounded-full mx-auto mb-6" />
        <div className="flex items-center justify-between mb-6">
          <h2 className="font-display text-2xl font-black tracking-wide text-white">{goal ? 'EDITAR META' : 'NUEVA META'}</h2>
          <button onClick={onClose} className="w-8 h-8 rounded-full bg-bg3 flex items-center justify-center text-text-muted">✕</button>
        </div>

        <div className="space-y-5">
          <div>
            <label className="block font-mono text-[10px] tracking-widest text-text-muted mb-2 uppercase">Tipo de meta</label>
            <div className="grid grid-cols-5 gap-2">
              {(Object.keys(GOAL_TYPES_INFO) as GoalType[]).map(type => (
                <button 
                  key={type}
                  onClick={() => setFormData({ ...formData, type })}
                  className={`flex flex-col items-center gap-1.5 p-2 rounded-xl border transition-all ${formData.type === type ? `${primaryBorder} ${primaryBg}/5` : 'border-white/5 bg-bg3'}`}
                >
                  <span className="text-xl">{GOAL_TYPES_INFO[type].icon}</span>
                  <span className={`text-[8px] font-mono uppercase text-center leading-tight ${formData.type === type ? primaryColor : 'text-text-muted'}`}>
                    {GOAL_TYPES_INFO[type].label.split(' ')[0]}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block font-mono text-[10px] tracking-widest text-text-muted mb-2 uppercase">Nombre de la meta</label>
            <input 
              value={formData.name || ''} onChange={e => setFormData({ ...formData, name: e.target.value })}
              className={`w-full bg-bg3 border border-white/5 rounded-xl p-3.5 text-sm text-white outline-none focus:${primaryBorder}/30 transition-all`}
              placeholder="Ej: Llegar a 75 kg"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block font-mono text-[10px] tracking-widest text-text-muted mb-2 uppercase">Valor inicial</label>
              <div className="relative">
                <input 
                  type="text" 
                  inputMode="decimal"
                  value={inputValues.start} 
                  onChange={e => setInputValues({ ...inputValues, start: e.target.value })}
                  className={`w-full bg-bg3 border border-white/5 rounded-xl p-3 text-sm text-white outline-none focus:${primaryBorder}/30 transition-all`}
                  placeholder="0"
                />
                <span className={`absolute right-2 top-1/2 -translate-y-1/2 text-[8px] font-mono ${primaryColor}`}>{GOAL_TYPES_INFO[formData.type || 'weight'].unit}</span>
              </div>
            </div>
            <div>
              <label className="block font-mono text-[10px] tracking-widest text-text-muted mb-2 uppercase">Valor actual</label>
              <div className="relative">
                <input 
                  type="text" 
                  inputMode="decimal"
                  value={inputValues.current} 
                  onChange={e => setInputValues({ ...inputValues, current: e.target.value })}
                  className={`w-full bg-bg3 border border-white/5 rounded-xl p-3 text-sm text-white outline-none focus:${primaryBorder}/30 transition-all`}
                  placeholder="0"
                />
                <span className={`absolute right-2 top-1/2 -translate-y-1/2 text-[8px] font-mono ${primaryColor}`}>{GOAL_TYPES_INFO[formData.type || 'weight'].unit}</span>
              </div>
            </div>
            <div>
              <label className="block font-mono text-[10px] tracking-widest text-text-muted mb-2 uppercase">Meta objetivo</label>
              <div className="relative">
                <input 
                  type="text" 
                  inputMode="decimal"
                  value={inputValues.target} 
                  onChange={e => setInputValues({ ...inputValues, target: e.target.value })}
                  className={`w-full bg-bg3 border border-white/5 rounded-xl p-3 text-sm text-white outline-none focus:${primaryBorder}/30 transition-all`}
                  placeholder="0"
                />
                <span className={`absolute right-2 top-1/2 -translate-y-1/2 text-[8px] font-mono ${primaryColor}`}>{GOAL_TYPES_INFO[formData.type || 'weight'].unit}</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block font-mono text-[10px] tracking-widest text-text-muted mb-2 uppercase">Fecha inicio</label>
              <input 
                type="date" value={formData.dateStart || ''} onChange={e => setFormData({ ...formData, dateStart: e.target.value })}
                className="w-full bg-bg3 border border-white/5 rounded-xl p-3.5 text-sm text-white outline-none [color-scheme:dark]"
              />
            </div>
            <div>
              <label className="block font-mono text-[10px] tracking-widest text-text-muted mb-2 uppercase">Fecha fin</label>
              <input 
                type="date" value={formData.dateEnd || ''} onChange={e => setFormData({ ...formData, dateEnd: e.target.value })}
                className="w-full bg-bg3 border border-white/5 rounded-xl p-3.5 text-sm text-white outline-none [color-scheme:dark]"
              />
            </div>
          </div>

          <button 
            onClick={handleSave}
            className={`w-full py-4 rounded-2xl ${primaryBg} text-black font-display text-xl font-black tracking-wide mt-4 shadow-xl ${primaryShadow} active:scale-95 transition-all`}
          >
            GUARDAR META
          </button>
        </div>
      </motion.div>
    </div>
  );
}
