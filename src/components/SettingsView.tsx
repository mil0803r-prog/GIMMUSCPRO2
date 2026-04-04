import React from 'react';
import { motion } from 'motion/react';
import { User, Target, Key, Scale, Shield, LogOut, ChevronRight, Crown, Star, Bot, Sparkles, RotateCcw, Zap, Dumbbell } from 'lucide-react';
import { BodyType, Plan } from '../types';

interface SettingsViewProps {
  userName: string;
  setUserName: (name: string) => void;
  userGoal: string;
  setUserGoal: (goal: string) => void;
  bodyType: BodyType;
  geminiKey: string;
  setGeminiKey: (key: string) => void;
  openaiKey: string;
  setOpenaiKey: (key: string) => void;
  units: 'kg' | 'lb';
  setUnits: (units: 'kg' | 'lb') => void;
  plan: Plan;
  onShowGate: () => void;
  onLogout: () => void;
  onReset: () => void;
  onNotify: (icon: string, title: string, msg: string) => void;
  installAvailable: boolean;
  onInstall: () => void;
}

export default function SettingsView({
  userName, setUserName,
  userGoal, setUserGoal,
  bodyType,
  geminiKey, setGeminiKey,
  openaiKey, setOpenaiKey,
  units, setUnits,
  plan, onShowGate,
  onLogout, onReset,
  onNotify,
  installAvailable,
  onInstall
}: SettingsViewProps) {
  const [showResetConfirm, setShowResetConfirm] = React.useState(false);
  const [tempGeminiKey, setTempGeminiKey] = React.useState(geminiKey);
  const [tempOpenaiKey, setTempOpenaiKey] = React.useState(openaiKey);
  const [isTesting, setIsTesting] = React.useState(false);

  const handleSaveAndTest = async () => {
    setIsTesting(true);
    const trimmedGemini = tempGeminiKey.trim();
    const trimmedOpenai = tempOpenaiKey.trim();
    
    try {
      // 1. Save keys to parent state (which should sync to Firestore)
      setGeminiKey(trimmedGemini);
      setOpenaiKey(trimmedOpenai);
      setTempGeminiKey(trimmedGemini);
      setTempOpenaiKey(trimmedOpenai);

      // 2. Test Gemini Key if provided
      if (trimmedGemini) {
        const { GoogleGenAI } = await import('@google/genai');
        const ai = new GoogleGenAI({ apiKey: trimmedGemini });
        
        // Simple test call
        const result = await ai.models.generateContent({
          model: 'gemini-3-flash-preview',
          contents: [{ role: 'user', parts: [{ text: 'Hola, responde con la palabra "OK" si recibes esto.' }] }]
        });
        
        if (result.text?.includes('OK')) {
          onNotify('✅', 'IA CONECTADA', 'La llave de Gemini funciona correctamente.');
        } else {
          onNotify('⚠️', 'IA RESPONDIÓ', 'La llave es válida pero la respuesta no fue la esperada.');
        }
      } else {
        onNotify('💾', 'AJUSTES GUARDADOS', 'Las llaves se han guardado localmente.');
      }
    } catch (error: any) {
      console.error('Error testing AI key:', error);
      onNotify('❌', 'ERROR DE CONEXIÓN', 'La llave de Gemini parece ser inválida o hay un problema de red.');
    } finally {
      setIsTesting(false);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="p-5 pb-24 space-y-8"
    >
      {/* Header */}
      <div className="pt-4">
        <h1 className="font-display text-4xl font-black text-white tracking-wider uppercase leading-none">AJUSTES</h1>
        <p className="text-text-secondary text-xs font-mono mt-2 tracking-widest uppercase">Configuración de tu cuenta</p>
      </div>

      {/* Profile Section */}
      <section className="space-y-4">
        <div className="flex items-center gap-2 px-1">
          <User size={14} className={bodyType === 'ecto' ? 'text-green-primary' : 'text-blue-accent'} />
          <span className="font-mono text-[10px] tracking-[0.2em] text-text-muted uppercase">PERFIL</span>
        </div>
        <div className="card-base p-5 space-y-5">
          <div className="space-y-2">
            <label className="block font-mono text-[9px] tracking-widest text-text-dark uppercase">Tu Nombre</label>
            <input 
              type="text" 
              value={userName} 
              onChange={(e) => setUserName(e.target.value.toUpperCase())}
              className={`w-full bg-bg3 border border-white/5 rounded-xl p-3 text-sm text-white outline-none focus:${bodyType === 'ecto' ? 'border-green-primary' : 'border-blue-accent'}/30 transition-all font-bold`}
              placeholder="EJ: GUERRERO"
            />
          </div>
          <div className="space-y-2">
            <label className="block font-mono text-[9px] tracking-widest text-text-dark uppercase">Tu Meta Principal</label>
            <input 
              type="text" 
              value={userGoal} 
              onChange={(e) => setUserGoal(e.target.value.toUpperCase())}
              className={`w-full bg-bg3 border border-white/5 rounded-xl p-3 text-sm text-white outline-none focus:${bodyType === 'ecto' ? 'border-green-primary' : 'border-blue-accent'}/30 transition-all font-bold`}
              placeholder="EJ: GANAR MASA MUSCULAR"
            />
          </div>
        </div>
      </section>

      {/* Plan Section */}
      <section className="space-y-4">
        <div className="flex items-center gap-2 px-1">
          <Shield size={14} className="text-gold" />
          <span className="font-mono text-[10px] tracking-[0.2em] text-text-muted uppercase">SUSCRIPCIÓN</span>
        </div>
        <div 
          onClick={() => plan === 'basic' && onShowGate()}
          className={`card-base p-5 flex items-center justify-between cursor-pointer group transition-all ${plan === 'premium' ? 'border-gold/30 bg-gold/5' : 'hover:border-white/20'}`}
        >
          <div className="flex items-center gap-4">
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${plan === 'premium' ? 'bg-gold text-black' : 'bg-white/5 text-text-muted'}`}>
              {plan === 'premium' ? <Crown size={24} /> : <Star size={24} />}
            </div>
            <div>
              <div className={`font-display text-xl font-black tracking-wider ${plan === 'premium' ? 'text-gold' : 'text-white'}`}>
                PLAN {plan.toUpperCase()}
              </div>
              <div className="text-[10px] font-mono text-text-secondary uppercase tracking-widest">
                {plan === 'premium' ? 'Acceso Total Activado' : 'Mejorar para Hector IA'}
              </div>
            </div>
          </div>
          {plan === 'basic' && <ChevronRight size={20} className="text-text-muted group-hover:text-white transition-colors" />}
        </div>
      </section>

      {/* AI Keys Section */}
      <section className="space-y-4">
        <div className="flex items-center gap-2 px-1">
          <Key size={14} className="text-blue-accent" />
          <span className="font-mono text-[10px] tracking-[0.2em] text-text-muted uppercase">CONFIGURACIÓN IA (HECTOR)</span>
        </div>
        <div className="card-base p-5 space-y-6">
          <div className="flex items-center gap-3 p-3 rounded-xl bg-blue-accent/5 border border-blue-accent/10 mb-2">
            <Bot size={20} className="text-blue-accent" />
            <p className="text-[10px] text-text-secondary leading-tight">
              Ingresa tus llaves API para que Hector pueda responderte. Las llaves se guardan localmente en tu dispositivo.
            </p>
          </div>
          
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="block font-mono text-[9px] tracking-widest text-text-dark uppercase">GEMINI API KEY</label>
              <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noreferrer" className="text-[8px] font-mono text-blue-accent hover:underline">OBTENER LLAVE</a>
            </div>
            <div className="relative">
              <input 
                type="password" 
                value={tempGeminiKey} 
                onChange={(e) => setTempGeminiKey(e.target.value)}
                className="w-full bg-bg3 border border-white/5 rounded-xl p-3 pl-10 text-xs text-white outline-none focus:border-blue-accent/30 transition-all font-mono"
                placeholder="AIzaSy..."
              />
              <Sparkles size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-blue-accent/50" />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="block font-mono text-[9px] tracking-widest text-text-dark uppercase">CHATGPT (OPENAI) API KEY</label>
              <a href="https://platform.openai.com/api-keys" target="_blank" rel="noreferrer" className="text-[8px] font-mono text-blue-accent hover:underline">OBTENER LLAVE</a>
            </div>
            <div className="relative">
              <input 
                type="password" 
                value={tempOpenaiKey} 
                onChange={(e) => setTempOpenaiKey(e.target.value)}
                className="w-full bg-bg3 border border-white/5 rounded-xl p-3 pl-10 text-xs text-white outline-none focus:border-blue-accent/30 transition-all font-mono"
                placeholder="sk-..."
              />
              <Bot size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-blue-accent/50" />
            </div>
          </div>

          <button 
            onClick={handleSaveAndTest}
            disabled={isTesting}
            className={`w-full py-3 rounded-xl flex items-center justify-center gap-2 font-display text-[10px] font-black tracking-[0.2em] uppercase transition-all ${
              isTesting 
                ? 'bg-white/5 text-text-muted cursor-not-allowed' 
                : (bodyType === 'ecto' ? 'bg-green-primary text-black shadow-lg shadow-green-primary/20' : 'bg-blue-accent text-white shadow-lg shadow-blue-accent/20')
            }`}
          >
            {isTesting ? (
              <>
                <RotateCcw size={14} className="animate-spin" /> PROBANDO CONEXIÓN...
              </>
            ) : (
              <>
                <Zap size={14} /> GUARDAR Y PROBAR IA
              </>
            )}
          </button>
        </div>
      </section>

      {/* Preferences Section */}
      <section className="space-y-4">
        <div className="flex items-center gap-2 px-1">
          <Scale size={14} className="text-purple-accent" />
          <span className="font-mono text-[10px] tracking-[0.2em] text-text-muted uppercase">PREFERENCIAS</span>
        </div>
        <div className="card-base p-5 flex items-center justify-between">
          <div>
            <div className="text-sm font-bold text-white">Unidades de Peso</div>
            <div className="text-[10px] font-mono text-text-secondary uppercase tracking-widest">Sistema métrico o imperial</div>
          </div>
          <div className="flex bg-bg3 p-1 rounded-xl border border-white/5">
            <button 
              onClick={() => setUnits('kg')}
              className={`px-4 py-1.5 rounded-lg text-[10px] font-black transition-all ${units === 'kg' ? (bodyType === 'ecto' ? 'bg-green-primary text-black shadow-lg shadow-green-primary/20' : 'bg-blue-accent text-white shadow-lg shadow-blue-accent/20') : 'text-text-muted'}`}
            >
              KG
            </button>
            <button 
              onClick={() => setUnits('lb')}
              className={`px-4 py-1.5 rounded-lg text-[10px] font-black transition-all ${units === 'lb' ? (bodyType === 'ecto' ? 'bg-green-primary text-black shadow-lg shadow-green-primary/20' : 'bg-blue-accent text-white shadow-lg shadow-blue-accent/20') : 'text-text-muted'}`}
            >
              LB
            </button>
          </div>
        </div>
      </section>

      {/* App Installation Section */}
      <section className="space-y-4">
        <div className="flex items-center gap-2 px-1">
          <Zap size={14} className="text-green-primary" />
          <span className="font-mono text-[10px] tracking-[0.2em] text-text-muted uppercase">APLICACIÓN</span>
        </div>
        <div className="card-base p-5 space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm font-bold text-white">Instalar en Pantalla de Inicio</div>
              <div className="text-[10px] font-mono text-text-secondary uppercase tracking-widest">Acceso rápido sin navegador</div>
            </div>
            {installAvailable ? (
              <button 
                onClick={onInstall}
                className={`px-4 py-2 rounded-xl text-[10px] font-black transition-all ${bodyType === 'ecto' ? 'bg-green-primary text-black shadow-lg shadow-green-primary/20' : 'bg-blue-accent text-white shadow-lg shadow-blue-accent/20'}`}
              >
                INSTALAR
              </button>
            ) : (
              <div className="text-[9px] font-mono text-text-muted border border-white/5 px-3 py-1.5 rounded-lg bg-white/5">
                YA INSTALADA
              </div>
            )}
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-white/5">
            <div>
              <div className="text-sm font-bold text-white">Buscar Actualizaciones</div>
              <div className="text-[10px] font-mono text-text-secondary uppercase tracking-widest">Verificar nuevas versiones</div>
            </div>
            <button 
              onClick={() => {
                onNotify('🔄', 'BUSCANDO...', 'Verificando si hay una nueva versión disponible.');
                setTimeout(() => {
                  window.location.reload();
                }, 1500);
              }}
              className={`px-4 py-2 rounded-xl text-[10px] font-black transition-all border ${bodyType === 'ecto' ? 'border-green-primary/30 text-green-primary hover:bg-green-primary/10' : 'border-blue-accent/30 text-blue-accent hover:bg-blue-accent/10'}`}
            >
              ACTUALIZAR
            </button>
          </div>
          
          <div className="p-3 rounded-xl bg-white/5 border border-white/5 space-y-2">
            <p className="text-[9px] text-text-secondary leading-relaxed">
              <span className="text-white font-bold">iOS (iPhone):</span> Toca el botón <span className="text-blue-accent">Compartir</span> y luego <span className="text-blue-accent">"Añadir a pantalla de inicio"</span>.
            </p>
            <p className="text-[9px] text-text-secondary leading-relaxed">
              <span className="text-white font-bold">Android:</span> Toca los <span className="text-blue-accent">tres puntos</span> y selecciona <span className="text-blue-accent">"Instalar aplicación"</span>.
            </p>
          </div>
        </div>
      </section>

      {/* Account Actions */}
      <section className="pt-4 space-y-3">
        <button 
          onClick={onLogout}
          className="w-full py-4 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center gap-3 text-white font-display text-sm font-black tracking-widest uppercase hover:bg-white/10 transition-all"
        >
          <LogOut size={18} /> CERRAR SESIÓN
        </button>
        
        {!showResetConfirm ? (
          <button 
            onClick={() => setShowResetConfirm(true)}
            className="w-full py-4 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center justify-center gap-3 text-red-500 font-display text-sm font-black tracking-widest uppercase hover:bg-red-500/20 transition-all"
          >
            <RotateCcw size={18} /> REINICIAR TODO
          </button>
        ) : (
          <div className="card-base p-5 border-red-500/30 bg-red-500/5 space-y-4 animate-in fade-in zoom-in duration-300">
            <div className="text-center space-y-1">
              <div className="text-red-500 font-bold text-sm uppercase tracking-tighter">¿ESTÁS SEGURO?</div>
              <div className="text-[10px] text-text-secondary uppercase tracking-widest">Se borrarán todos tus datos y progresos.</div>
            </div>
            <div className="flex gap-2">
              <button 
                onClick={() => setShowResetConfirm(false)}
                className="flex-1 py-3 rounded-xl bg-white/5 text-white font-mono text-[10px] font-black tracking-widest uppercase"
              >
                CANCELAR
              </button>
              <button 
                onClick={onReset}
                className="flex-1 py-3 rounded-xl bg-red-500 text-white font-mono text-[10px] font-black tracking-widest uppercase shadow-lg shadow-red-500/20"
              >
                SÍ, REINICIAR
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Version Info */}
      <div className="text-center pt-4 opacity-30">
        <div className="font-display text-xs font-black tracking-[0.3em] text-white">MUSC GIM PRO v1.0.4</div>
        <div className="font-mono text-[8px] mt-1 text-text-muted">HECHO PARA GUERREROS</div>
      </div>
    </motion.div>
  );
}
