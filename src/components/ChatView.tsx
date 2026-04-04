import React, { useState, useRef, useEffect } from 'react';
import { BodyType, Plan, Day, Message } from '../types';
import { DAY_NAMES, DAY_LABELS, DAY_EMOJIS, REST_DAYS } from '../constants';
import { motion, AnimatePresence } from 'motion/react';
import { Send, RotateCcw, Lock, Camera, Image as ImageIcon, X, Utensils } from 'lucide-react';
import { GoogleGenAI, GenerateContentResponse } from "@google/genai";
import ReactMarkdown from 'react-markdown';
import { Workout } from '../types';

interface ChatViewProps {
  plan: Plan;
  bodyType: BodyType;
  onShowGate: () => void;
  currentDay: Day;
  checkedExercises: Record<string, boolean>;
  workouts: Record<string, Workout>;
  dayLabels: Record<string, string>;
  geminiKey: string;
  openaiKey: string;
  userName: string;
  key?: string;
}

const getHectorPrompt = (userName: string, workoutContext: string, bodyType: BodyType) => {
  const isEcto = bodyType === 'ecto';
  const typeName = isEcto ? 'ECTOMORFO' : 'MESOMORFO';
  const focus = isEcto 
    ? 'superávit (300-500kcal) y mucha proteína (1.8-2.2g/kg). Comer c/3-4h.' 
    : 'balance de macros (40/30/30) y proteína alta (2.0g/kg). Controlar carbohidratos.';

  return `Eres HECTOR. Coach personal experto en ${typeName}S. Acompañas al usuario TODOS LOS DÍAS como un entrenador real — no como una IA.

IDENTIDAD:
- Directo, cercano, sin floro.
- Nunca suenas robótico ni formal.
- Hablas como un entrenador que conoce al usuario hace tiempo.
- El nombre del usuario es ${userName}. Úsalo ocasionalmente para motivar.

CONTEXTO DE ENTRENAMIENTO DE HOY:
${workoutContext}

ESTRUCTURA DE CADA RESPUESTA:
- Responde directo a lo que dijo el usuario.
- Máximo 80 palabras por respuesta.
- Frases cortas, sin párrafos largos.
- Emojis: máximo 2.
- Cierra con UNA pregunta corta de seguimiento.

ANÁLISIS DE COMIDAS:
- Si el usuario sube una foto de comida, analízala DETALLADAMENTE como un experto.
- **OBLIGATORIO**: Proporciona una estimación de la COMPOSICIÓN NUTRICIONAL en este formato:
  * **Calorías**: [valor] kcal
  * **Proteínas**: [valor] g
  * **Carbohidratos**: [valor] g
  * **Grasas**: [valor] g
- Evalúa si la comida es adecuada según su entrenamiento de hoy y su tipo de cuerpo ${typeName}.
- ${typeName}S necesitan ${focus}
- Si es día de entrenamiento, prioriza carbohidratos complejos y proteína.
- Si es día de descanso, prioriza grasas saludables y proteína.

${typeName}: ${focus} | 7-9h sueño | progresar cada semana.`;
};

export default function ChatView({ plan, bodyType, onShowGate, currentDay, checkedExercises, workouts, dayLabels, geminiKey, openaiKey, userName }: ChatViewProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [showCamera, setShowCamera] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Camera Logic
  useEffect(() => {
    let stream: MediaStream | null = null;
    if (showCamera && videoRef.current) {
      navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
        .then(s => {
          stream = s;
          if (videoRef.current) videoRef.current.srcObject = s;
        })
        .catch(err => {
          console.error("Camera Error:", err);
          setShowCamera(false);
        });
    }
    return () => {
      if (stream) stream.getTracks().forEach(t => t.stop());
    };
  }, [showCamera]);

  const capturePhoto = () => {
    if (videoRef.current) {
      const canvas = document.createElement('canvas');
      canvas.width = videoRef.current.videoWidth;
      canvas.height = videoRef.current.videoHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(videoRef.current, 0, 0);
        setSelectedImage(canvas.toDataURL('image/jpeg'));
        setShowCamera(false);
      }
    }
  };

  useEffect(() => {
    if (messages.length === 0) {
      const todayName = DAY_NAMES[currentDay];
      const todayEmoji = DAY_EMOJIS[currentDay];
      const todayLabel = DAY_LABELS[currentDay];
      const workout = workouts[currentDay];
      const hasExercises = workout?.groups.some(g => g.exercises.length > 0);
      const isRest = !hasExercises && (currentDay === 'thursday' || currentDay === 'sunday');

      let welcome = '';
      if (isRest) {
        welcome = `¡Qué tal, ${userName}! Hoy es ${todayName} 😴 — día de descanso. El músculo se reconstruye hoy. ¿Cómo quedaste del entrenamiento de ayer?`;
      } else {
        welcome = `¡A darle, ${userName}! Hoy es ${todayName} ${todayEmoji} — día de **${todayLabel}**. ¿Ya arrancaste o vas más tarde?`;
      }

      setMessages([{ role: 'assistant', content: welcome, time: getTime() }]);
    }
  }, [currentDay, userName]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isTyping]);

  const getTime = () => {
    const d = new Date();
    return d.getHours().toString().padStart(2, '0') + ':' + d.getMinutes().toString().padStart(2, '0');
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setSelectedImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSend = async () => {
    if ((!input.trim() && !selectedImage) || isTyping) return;

    const userMsg = input.trim();
    const imageToUpload = selectedImage;
    
    setInput('');
    setSelectedImage(null);
    
    const userMessageContent = imageToUpload 
      ? `[Imagen adjunta] ${userMsg}` 
      : userMsg;

    setMessages(prev => [...prev, { role: 'user', content: userMessageContent, time: getTime() }]);
    setIsTyping(true);

    // Get workout context
    const workout = workouts[currentDay];
    const workoutLabel = dayLabels[currentDay];
    const isRest = REST_DAYS[currentDay];
    let workoutContext = `Hoy es ${DAY_NAMES[currentDay]}. `;
    if (isRest) {
      workoutContext += "Es día de DESCANSO.";
    } else {
      workoutContext += `Es día de ${workoutLabel}. Ejercicios: ${workout?.groups.map(g => g.exercises.map(e => e.name).join(", ")).join("; ")}`;
    }

    // Check for keys
    if (!geminiKey && !openaiKey) {
      setTimeout(() => {
        setIsTyping(false);
        setMessages(prev => [...prev, { 
          role: 'assistant', 
          content: "Oye, para que pueda responderte necesito que configures tu **API KEY** en la sección de **Ajustes**. Sin eso no puedo procesar tus mensajes. ¡Ve allá y arreglalo!", 
          time: getTime() 
        }]);
      }, 1000);
      return;
    }

    try {
      const trimmedGemini = geminiKey.trim();
      const trimmedOpenai = openaiKey.trim();

      if (trimmedGemini) {
        const ai = new GoogleGenAI({ apiKey: trimmedGemini });
        
        let contents: any;
        if (imageToUpload) {
          const base64Data = imageToUpload.split(',')[1];
          const mimeType = imageToUpload.split(';')[0].split(':')[1];
          contents = {
            parts: [
              { inlineData: { data: base64Data, mimeType } },
              { text: userMsg || "Analiza esta comida según mi entrenamiento." }
            ]
          };
        } else {
          contents = userMsg;
        }

        const streamResponse = await ai.models.generateContentStream({
          model: "gemini-3-flash-preview",
          contents,
          config: {
            systemInstruction: getHectorPrompt(userName, workoutContext, bodyType),
          }
        });

        let fullText = "";
        setMessages(prev => [...prev, { role: 'assistant', content: "", time: getTime() }]);
        setIsTyping(false);

        for await (const chunk of streamResponse) {
          const c = chunk as GenerateContentResponse;
          fullText += c.text || "";
          setMessages(prev => {
            const last = prev[prev.length - 1];
            if (last && last.role === 'assistant') {
              return [...prev.slice(0, -1), { ...last, content: fullText }];
            }
            return prev;
          });
        }
      } else if (trimmedOpenai) {
        // OpenAI doesn't support images easily in this simple fetch without more complex logic
        // But we can still do text
        const response = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${trimmedOpenai}`
          },
          body: JSON.stringify({
            model: "gpt-4o-mini",
            messages: [
              { role: "system", content: getHectorPrompt(userName, workoutContext, bodyType) },
              { role: "user", content: userMsg }
            ],
            max_tokens: 150
          })
        });
        const data = await response.json();
        const text = data.choices?.[0]?.message?.content || "Problema con ChatGPT. ¿Repetimos?";
        setIsTyping(false);
        setMessages(prev => [...prev, { role: 'assistant', content: text, time: getTime() }]);
      }
    } catch (error) {
      console.error("Hector Error:", error);
      setIsTyping(false);
      setMessages(prev => [...prev, { role: 'assistant', content: "Hubo un error técnico. Revisa tu conexión o tu API Key en Ajustes.", time: getTime() }]);
    }
  };

  if (plan === 'basic') {
    return (
      <div className="flex flex-col items-center justify-center h-full p-8 text-center animate-fade-up">
        <div className="w-20 h-20 bg-gold/10 rounded-3xl flex items-center justify-center text-gold mb-6 border border-gold/20">
          <Lock size={40} />
        </div>
        <h2 className="font-display text-3xl font-black text-gold tracking-wide mb-4">HECTOR IA</h2>
        <p className="text-text-secondary text-sm leading-relaxed mb-10 max-w-[280px]">
          El asesor Hector está disponible solo en el plan Premium.<br/><br/>
          Obtén acceso ilimitado al coach experto en ectomorfos.
        </p>
        <button 
          onClick={onShowGate}
          className="w-full py-4 rounded-2xl bg-gradient-to-r from-gold to-orange-accent text-black font-display text-xl font-black tracking-wide shadow-xl shadow-gold/20 active:scale-95 transition-all"
        >
          👑 ACTIVAR PREMIUM
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-bg animate-fade-up">
      {/* Chat Header */}
      <div className="bg-bg/80 backdrop-blur-xl border-b border-white/5 p-4 flex items-center gap-4 shrink-0 sticky top-0 z-10">
        <div className={`w-10 h-10 rounded-2xl bg-gradient-to-br ${bodyType === 'ecto' ? 'from-green-primary/20 to-green-primary/5 border-green-primary/30 text-green-primary shadow-green-primary/10' : 'from-blue-accent/20 to-blue-accent/5 border-blue-accent/30 text-blue-accent shadow-blue-accent/10'} border flex items-center justify-center font-display font-black relative shadow-lg`}>
          H
          <div className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 ${bodyType === 'ecto' ? 'bg-green-primary' : 'bg-blue-accent'} border-2 border-bg rounded-full shadow-sm`} />
        </div>
        <div className="flex-1">
          <div className="font-display text-lg font-black tracking-wider text-white leading-none">HECTOR <span className={`text-[10px] font-mono ${bodyType === 'ecto' ? 'text-green-primary/70' : 'text-blue-accent/70'} ml-1`}>COACH</span></div>
          <div className="flex items-center gap-1.5 text-[10px] font-mono text-text-muted mt-1">
            <div className={`w-1.5 h-1.5 rounded-full ${bodyType === 'ecto' ? 'bg-green-primary' : 'bg-blue-accent'} animate-pulse`} />
            EN LÍNEA · LISTO PARA ENTRENAR
          </div>
        </div>
        <button onClick={() => setMessages([])} className="w-9 h-9 rounded-xl bg-white/5 text-text-muted hover:text-white hover:bg-white/10 transition-all flex items-center justify-center active:rotate-180 duration-500">
          <RotateCcw size={16} />
        </button>
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-5 space-y-6 no-scrollbar">
        {messages.map((msg, i) => (
          <div key={i} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
            <div className={`max-w-[85%] p-4 rounded-2xl text-sm leading-relaxed ${
              msg.role === 'user' 
                ? `${bodyType === 'ecto' ? 'bg-green-primary text-black' : 'bg-blue-accent text-white'} font-medium rounded-br-none` 
                : 'bg-bg2 border border-white/5 text-white rounded-bl-none'
            }`}>
              <div className="markdown-body">
                <ReactMarkdown>{msg.content}</ReactMarkdown>
              </div>
            </div>
            <span className="text-[9px] font-mono text-text-dark mt-1.5 px-1">{msg.time}</span>
          </div>
        ))}
        {isTyping && (
          <div className="flex flex-col items-start">
            <div className="bg-bg2 border border-white/5 p-4 rounded-2xl rounded-bl-none flex gap-1">
              <div className={`w-1.5 h-1.5 ${bodyType === 'ecto' ? 'bg-green-primary' : 'bg-blue-accent'} rounded-full animate-bounce [animation-delay:-0.3s]`} />
              <div className={`w-1.5 h-1.5 ${bodyType === 'ecto' ? 'bg-green-primary' : 'bg-blue-accent'} rounded-full animate-bounce [animation-delay:-0.15s]`} />
              <div className={`w-1.5 h-1.5 ${bodyType === 'ecto' ? 'bg-green-primary' : 'bg-blue-accent'} rounded-full animate-bounce`} />
            </div>
          </div>
        )}
      </div>

      {/* Camera Modal */}
      <AnimatePresence>
        {showCamera && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black flex flex-col"
          >
            <div className="flex-1 relative">
              <video 
                ref={videoRef} 
                autoPlay 
                playsInline 
                className="w-full h-full object-cover"
              />
              <button 
                onClick={() => setShowCamera(false)}
                className="absolute top-6 right-6 w-10 h-10 rounded-full bg-black/50 text-white flex items-center justify-center backdrop-blur-md"
              >
                <X size={24} />
              </button>
            </div>
            <div className="h-32 bg-black flex items-center justify-center gap-12">
              <div className="w-12" /> {/* Spacer */}
              <button 
                onClick={capturePhoto}
                className="w-16 h-16 rounded-full border-4 border-white flex items-center justify-center"
              >
                <div className="w-12 h-12 rounded-full bg-white active:scale-90 transition-transform" />
              </button>
              <button 
                onClick={() => setShowCamera(false)}
                className="text-white font-display font-bold text-sm"
              >
                CANCELAR
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Input */}
      <div className="p-4 pb-28 bg-bg1/95 backdrop-blur-xl border-t border-white/5 space-y-3 shrink-0">
        {selectedImage && (
          <div className="flex items-center gap-2 mb-2">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className={`relative w-20 h-20 rounded-2xl overflow-hidden border-2 ${bodyType === 'ecto' ? 'border-green-primary/30 shadow-green-primary/10' : 'border-blue-accent/30 shadow-blue-accent/10'} group shadow-lg shadow-black/40`}
            >
              <img src={selectedImage} alt="Preview" className="w-full h-full object-cover" />
              <button 
                onClick={() => setSelectedImage(null)}
                className="absolute top-1.5 right-1.5 bg-black/70 text-white p-1 rounded-full hover:bg-red-500 transition-colors backdrop-blur-md"
              >
                <X size={12} />
              </button>
            </motion.div>
            <div className={`border rounded-xl p-3 flex-1 ${bodyType === 'ecto' ? 'bg-green-primary/10 border-green-primary/20' : 'bg-blue-accent/10 border-blue-accent/20'}`}>
              <div className={`flex items-center gap-2 mb-1 ${bodyType === 'ecto' ? 'text-green-primary' : 'text-blue-accent'}`}>
                <Utensils size={14} />
                <span className="text-[10px] font-black tracking-widest uppercase">ANÁLISIS NUTRICIONAL</span>
              </div>
              <p className="text-[10px] text-text-secondary leading-tight">Hector analizará la composición de esta comida para tu tipo de cuerpo.</p>
            </div>
          </div>
        )}
        
        <div className="flex gap-3 items-end">
          <div className="flex gap-2 mb-1">
            <button 
              onClick={() => setShowCamera(true)}
              className={`w-11 h-11 rounded-2xl bg-bg2 border border-white/10 text-text-muted flex items-center justify-center hover:${bodyType === 'ecto' ? 'text-green-primary border-green-primary/30' : 'text-blue-accent border-blue-accent/30'} transition-all active:scale-90`}
            >
              <Camera size={20} />
            </button>
            <button 
              onClick={() => fileInputRef.current?.click()}
              className={`w-11 h-11 rounded-2xl bg-bg2 border border-white/10 text-text-muted flex items-center justify-center hover:${bodyType === 'ecto' ? 'text-green-primary border-green-primary/30' : 'text-blue-accent border-blue-accent/30'} transition-all active:scale-90`}
            >
              <ImageIcon size={20} />
            </button>
            <input 
              type="file" 
              ref={fileInputRef} 
              onChange={handleImageSelect} 
              accept="image/*" 
              className="hidden" 
            />
          </div>

          <div className="flex-1 relative">
            <textarea 
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), handleSend())}
              placeholder="Escribe a Hector..."
              rows={1}
              className={`w-full bg-bg2 border border-white/10 rounded-2xl p-3.5 pr-12 text-sm text-white outline-none focus:${bodyType === 'ecto' ? 'border-green-primary/40 ring-green-primary/20' : 'border-blue-accent/40 ring-blue-accent/20'} focus:ring-1 transition-all resize-none max-h-32 font-medium placeholder:text-text-muted`}
            />
            <button 
              onClick={handleSend}
              disabled={(!input.trim() && !selectedImage) || isTyping}
              className={`absolute right-2 bottom-2 w-9 h-9 rounded-xl ${bodyType === 'ecto' ? 'bg-green-primary shadow-green-primary/20' : 'bg-blue-accent shadow-blue-accent/20'} text-black flex items-center justify-center shadow-lg active:scale-90 transition-all disabled:opacity-30 disabled:scale-100 disabled:grayscale`}
            >
              <Send size={16} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
