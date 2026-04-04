import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { BodyType } from '../types';
import { Calculator, Apple, Flame, Scale, ChevronRight, Info, Utensils, CheckCircle2, Brain, Loader2, AlertCircle, PieChart as PieIcon, TrendingUp, Clock, Lightbulb } from 'lucide-react';
import { GoogleGenAI, Type } from "@google/genai";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';

interface NutritionViewProps {
  bodyType: BodyType;
  geminiKey?: string;
  hydration: number;
  onUpdateHydration: (amount: number) => void;
}

type Goal = 'gain' | 'lose' | 'recomp';
type Activity = 'sedentary' | 'light' | 'moderate' | 'active' | 'extra';

interface ExpertData {
  analysis: string;
  efficiencyScore: number;
  macroDistribution: { name: string; value: number }[];
  mealPlan: { time: string; meal: string; calories: number; protein: number }[];
  expertTips: { title: string; detail: string }[];
}

export default function NutritionView({ bodyType, geminiKey, hydration, onUpdateHydration }: NutritionViewProps) {
  const isEcto = bodyType === 'ecto';
  const accentColor = isEcto ? "text-green-primary" : "text-blue-accent";
  const bgAccent = isEcto ? "bg-green-primary" : "bg-blue-accent";
  const borderAccent = isEcto ? "border-green-primary/30" : "border-blue-accent/30";
  const primaryBg = isEcto ? 'bg-green-primary' : 'bg-blue-accent';

  const hydrationGoal = 3000; // 3 Liters in ml
  const hydrationPercentage = Math.min((hydration / hydrationGoal) * 100, 100);

  // Calculator State
  const [weight, setWeight] = useState<string>('70');
  const [height, setHeight] = useState<string>('175');
  const [age, setAge] = useState<string>('25');
  const [gender, setGender] = useState<'male' | 'female'>('male');
  const [activity, setActivity] = useState<Activity>('moderate');
  const [goal, setGoal] = useState<Goal>(isEcto ? 'gain' : 'recomp');
  const [showResults, setShowResults] = useState(false);

  // AI State
  const [expertData, setExpertData] = useState<ExpertData | null>(null);
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  // Reset results when inputs change
  const handleInputChange = (setter: (val: any) => void, val: any) => {
    setter(val);
    setShowResults(false);
    setExpertData(null);
  };

  const results = useMemo(() => {
    const w = parseFloat(weight);
    const h = parseFloat(height);
    const a = parseFloat(age);

    if (isNaN(w) || isNaN(h) || isNaN(a)) return null;

    // BMR (Mifflin-St Jeor)
    let bmr = (10 * w) + (6.25 * h) - (5 * a);
    bmr = gender === 'male' ? bmr + 5 : bmr - 161;

    // TDEE
    const activityMultipliers: Record<Activity, number> = {
      sedentary: 1.2,
      light: 1.375,
      moderate: 1.55,
      active: 1.725,
      extra: 1.9
    };
    const tdee = bmr * activityMultipliers[activity];

    // Target Calories
    let targetCals = tdee;
    if (goal === 'gain') targetCals += isEcto ? 500 : 300;
    if (goal === 'lose') targetCals -= 500;

    // Macros
    const proteinGrams = w * 2.2;
    const fatGrams = w * 0.9;
    const proteinCals = proteinGrams * 4;
    const fatCals = fatGrams * 9;
    const carbCals = targetCals - proteinCals - fatCals;
    const carbGrams = carbCals / 4;

    return {
      bmr: Math.round(bmr),
      tdee: Math.round(tdee),
      target: Math.round(targetCals),
      macros: {
        protein: Math.round(proteinGrams),
        carbs: Math.round(carbGrams),
        fats: Math.round(fatGrams)
      }
    };
  }, [weight, height, age, gender, activity, goal, isEcto]);

  const generateExpertPlan = async () => {
    if (!geminiKey) {
      setAiError("Por favor, configura tu API Key en Ajustes para usar el Analizador Experto.");
      return;
    }

    setIsAiLoading(true);
    setAiError(null);

    try {
      const ai = new GoogleGenAI({ apiKey: geminiKey });
      const model = "gemini-3-flash-preview";
      
      const prompt = `Actúa como un experto nutricionista deportivo de élite para MUSC GIM PRO. 
      Analiza el siguiente perfil:
      - Tipo: ${isEcto ? 'Ectomorfo' : 'Mesomorfo'}
      - Peso: ${weight}kg, Altura: ${height}cm, Edad: ${age}, Objetivo: ${goal}
      - Calorías Calculadas: ${results?.target} kcal
      - Macros: P:${results?.macros.protein}g, C:${results?.macros.carbs}g, F:${results?.macros.fats}g
      
      Genera un análisis experto visual y resumido.`;

      const response = await ai.models.generateContent({
        model: model,
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              analysis: { type: Type.STRING, description: "Resumen ejecutivo del análisis (máx 150 caracteres)" },
              efficiencyScore: { type: Type.NUMBER, description: "Puntuación de eficiencia metabólica estimada (0-100)" },
              macroDistribution: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    value: { type: Type.NUMBER, description: "Porcentaje del total calórico" }
                  }
                }
              },
              mealPlan: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    time: { type: Type.STRING, description: "Ej: 08:00 AM" },
                    meal: { type: Type.STRING, description: "Nombre de la comida" },
                    calories: { type: Type.NUMBER },
                    protein: { type: Type.NUMBER }
                  }
                }
              },
              expertTips: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    detail: { type: Type.STRING }
                  }
                },
                description: "3 consejos clave"
              }
            },
            required: ["analysis", "efficiencyScore", "macroDistribution", "mealPlan", "expertTips"]
          }
        }
      });

      const data = JSON.parse(response.text || "{}") as ExpertData;
      setExpertData(data);
    } catch (error: any) {
      console.error("Gemini Error:", error);
      setAiError("Error al conectar con el experto AI. Verifica tu API Key.");
    } finally {
      setIsAiLoading(false);
    }
  };

  const COLORS = [isEcto ? '#22c55e' : '#3b82f6', '#f59e0b', '#ef4444'];

  return (
    <motion.div 
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="p-5 pb-24"
    >
      <div className="flex items-center gap-3 mb-2">
        <div className={`w-10 h-10 ${bgAccent} rounded-xl flex items-center justify-center shadow-lg`}>
          <Calculator size={22} className="text-white" />
        </div>
        <div className="font-display text-4xl font-black tracking-tight leading-none uppercase">
          ANALIZADOR<br/><span className={accentColor}>NUTRICIONAL</span>
        </div>
      </div>
      <p className="text-sm text-text-secondary mb-8">Calcula tus macros y calorías exactas según tu perfil <span className="font-bold text-white">PRO</span>.</p>

      {/* Input Form */}
      <div className="glass-card p-6 rounded-3xl border border-white/10 mb-8">
        <div className="grid grid-cols-2 gap-4 mb-6">
          <div className="space-y-2">
            <label className="text-[10px] font-mono font-bold text-text-secondary tracking-widest uppercase ml-1">Peso (kg)</label>
            <input 
              type="number" value={weight} onChange={(e) => handleInputChange(setWeight, e.target.value)}
              className="w-full bg-black border border-white/10 rounded-xl py-3 px-4 text-white focus:outline-none focus:border-white/30"
            />
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-mono font-bold text-text-secondary tracking-widest uppercase ml-1">Altura (cm)</label>
            <input 
              type="number" value={height} onChange={(e) => handleInputChange(setHeight, e.target.value)}
              className="w-full bg-black border border-white/10 rounded-xl py-3 px-4 text-white focus:outline-none focus:border-white/30"
            />
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-mono font-bold text-text-secondary tracking-widest uppercase ml-1">Edad</label>
            <input 
              type="number" value={age} onChange={(e) => handleInputChange(setAge, e.target.value)}
              className="w-full bg-black border border-white/10 rounded-xl py-3 px-4 text-white focus:outline-none focus:border-white/30"
            />
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-mono font-bold text-text-secondary tracking-widest uppercase ml-1">Género</label>
            <div className="flex bg-black rounded-xl p-1 border border-white/10">
              <button 
                onClick={() => handleInputChange(setGender, 'male')}
                className={`flex-1 py-2 rounded-lg text-[10px] font-bold tracking-widest uppercase transition-all ${gender === 'male' ? bgAccent + ' text-bg' : 'text-text-secondary'}`}
              >
                HOMBRE
              </button>
              <button 
                onClick={() => handleInputChange(setGender, 'female')}
                className={`flex-1 py-2 rounded-lg text-[10px] font-bold tracking-widest uppercase transition-all ${gender === 'female' ? bgAccent + ' text-bg' : 'text-text-secondary'}`}
              >
                MUJER
              </button>
            </div>
          </div>
        </div>

        <div className="space-y-4 mb-6">
          <div className="space-y-2">
            <label className="text-[10px] font-mono font-bold text-text-secondary tracking-widest uppercase ml-1">Nivel de Actividad</label>
            <select 
              value={activity} onChange={(e) => handleInputChange(setActivity, e.target.value as Activity)}
              className="w-full bg-black border border-white/10 rounded-xl py-3 px-4 text-white focus:outline-none focus:border-white/30 appearance-none"
            >
              <option value="sedentary" className="bg-black">Sedentario (Oficina)</option>
              <option value="light" className="bg-black">Ligero (1-2 días/sem)</option>
              <option value="moderate" className="bg-black">Moderado (3-5 días/sem)</option>
              <option value="active" className="bg-black">Activo (6-7 días/sem)</option>
              <option value="extra" className="bg-black">Atleta (2 entrenos/día)</option>
            </select>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-mono font-bold text-text-secondary tracking-widest uppercase ml-1">Objetivo Principal</label>
            <div className="grid grid-cols-3 gap-2">
              <GoalBtn active={goal === 'lose'} onClick={() => handleInputChange(setGoal, 'lose')} label="PERDER" color="red" />
              <GoalBtn active={goal === 'recomp'} onClick={() => handleInputChange(setGoal, 'recomp')} label="MANTENER" color="blue" />
              <GoalBtn active={goal === 'gain'} onClick={() => handleInputChange(setGoal, 'gain')} label="GANAR" color="green" />
            </div>
          </div>
        </div>

        <button 
          onClick={() => setShowResults(true)}
          className={`w-full py-4 rounded-2xl ${bgAccent} text-bg font-display font-black tracking-[0.2em] shadow-xl active:scale-[0.98] transition-all flex items-center justify-center gap-2`}
        >
          ANALIZAR PERFIL <ChevronRight size={20} strokeWidth={3} />
        </button>
      </div>

      {/* Results Section */}
      <AnimatePresence>
        {showResults && results && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            {/* Calories Card */}
            <div className="bg-bg2 border border-white/10 rounded-3xl p-6 relative overflow-hidden shadow-2xl">
              <div className={`absolute top-0 right-0 w-32 h-32 ${bgAccent}/5 rounded-full -mr-16 -mt-16 blur-3xl`} />
              
              <div className="flex items-center gap-2 mb-6">
                <Flame size={18} className={accentColor} />
                <span className="text-[10px] font-mono font-bold text-text-secondary tracking-widest uppercase">REQUERIMIENTO DIARIO</span>
              </div>

              <div className="flex items-baseline gap-2 mb-2">
                <span className="text-6xl font-display font-black text-white">{results.target}</span>
                <span className="text-xl font-display font-black text-text-secondary">KCAL</span>
              </div>
              <p className="text-xs text-text-secondary mb-6">Calorías recomendadas para tu objetivo de <span className="text-white font-bold">{goal === 'gain' ? 'GANAR MASA' : goal === 'lose' ? 'PERDER GRASA' : 'RECOMPOSICIÓN'}</span>.</p>

              <div className="grid grid-cols-3 gap-4">
                <div className="bg-white/5 rounded-2xl p-4 border border-white/5">
                  <div className="text-[9px] font-mono text-text-muted uppercase mb-1">BMR</div>
                  <div className="text-lg font-display font-black text-white">{results.bmr}</div>
                </div>
                <div className="bg-white/5 rounded-2xl p-4 border border-white/5">
                  <div className="text-[9px] font-mono text-text-muted uppercase mb-1">TDEE</div>
                  <div className="text-lg font-display font-black text-white">{results.tdee}</div>
                </div>
                <div className="bg-white/5 rounded-2xl p-4 border border-white/5">
                  <div className="text-[9px] font-mono text-text-muted uppercase mb-1">DÉFICIT/SURP</div>
                  <div className={`text-lg font-display font-black ${goal === 'gain' ? accentColor : goal === 'lose' ? 'text-red-400' : 'text-blue-accent'}`}>
                    {goal === 'gain' ? `+${isEcto ? 500 : 300}` : goal === 'lose' ? '-500' : '0'}
                  </div>
                </div>
              </div>
            </div>

            {/* AI Expert Section */}
            <div className="space-y-4">
              {!expertData && !isAiLoading && (
                <button 
                  onClick={generateExpertPlan}
                  className="w-full py-4 rounded-2xl bg-white/5 border border-white/10 text-white font-bold tracking-widest uppercase flex items-center justify-center gap-3 hover:bg-white/10 transition-all shadow-lg"
                >
                  <Brain size={20} className={accentColor} />
                  GENERAR GRÁFICAS EXPERTAS
                </button>
              )}

              {isAiLoading && (
                <div className="w-full py-12 rounded-[32px] bg-bg2 border border-white/10 flex flex-col items-center justify-center gap-4 shadow-2xl">
                  <div className="relative">
                    <Loader2 size={48} className={`${accentColor} animate-spin`} />
                    <Brain size={24} className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 ${accentColor} opacity-50`} />
                  </div>
                  <div className="text-center">
                    <span className="text-[10px] font-mono font-bold text-text-secondary tracking-[0.3em] uppercase block mb-1">PROCESANDO DATOS</span>
                    <span className="text-xs text-text-muted">El experto está calculando tu eficiencia...</span>
                  </div>
                </div>
              )}

              {aiError && (
                <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-start gap-3">
                  <AlertCircle size={18} className="text-red-400 shrink-0 mt-0.5" />
                  <p className="text-xs text-red-400">{aiError}</p>
                </div>
              )}

              {expertData && (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
                  className="space-y-6"
                >
                  {/* Efficiency and Summary */}
                  <div className="bg-bg2 border border-white/10 rounded-[32px] p-6 shadow-2xl">
                    <div className="flex items-center justify-between mb-8">
                      <div className="flex items-center gap-2">
                        <TrendingUp size={18} className={accentColor} />
                        <span className="text-[10px] font-mono font-bold text-text-secondary tracking-widest uppercase">EFICIENCIA METABÓLICA</span>
                      </div>
                      <button onClick={() => setExpertData(null)} className="text-[9px] font-mono text-text-muted uppercase hover:text-white">REINICIAR</button>
                    </div>

                    <div className="flex items-center gap-8 mb-8">
                      <div className="relative w-24 h-24 shrink-0">
                        <svg className="w-full h-full transform -rotate-90">
                          <circle cx="48" cy="48" r="40" stroke="currentColor" strokeWidth="8" fill="transparent" className="text-white/5" />
                          <motion.circle 
                            cx="48" cy="48" r="40" stroke="currentColor" strokeWidth="8" fill="transparent" 
                            strokeDasharray={251.2} strokeDashoffset={251.2 - (251.2 * expertData.efficiencyScore) / 100}
                            className={accentColor} strokeLinecap="round"
                            initial={{ strokeDashoffset: 251.2 }} animate={{ strokeDashoffset: 251.2 - (251.2 * expertData.efficiencyScore) / 100 }}
                          />
                        </svg>
                        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-center">
                          <span className="text-2xl font-display font-black text-white">{expertData.efficiencyScore}</span>
                          <span className="text-[8px] font-mono text-text-muted block uppercase">SCORE</span>
                        </div>
                      </div>
                      <div>
                        <h4 className="text-white font-bold text-sm mb-2 uppercase tracking-wide">ANÁLISIS DEL EXPERTO</h4>
                        <p className="text-xs text-text-secondary leading-relaxed italic">"{expertData.analysis}"</p>
                      </div>
                    </div>

                    {/* Macro Pie Chart */}
                    <div className="h-48 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={expertData.macroDistribution}
                            cx="50%" cy="50%"
                            innerRadius={40}
                            outerRadius={60}
                            paddingAngle={5}
                            dataKey="value"
                          >
                            {expertData.macroDistribution.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                            ))}
                          </Pie>
                          <RechartsTooltip 
                            contentStyle={{ backgroundColor: '#1a1a1a', border: 'none', borderRadius: '8px', fontSize: '10px' }}
                            itemStyle={{ color: '#fff' }}
                          />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                    <div className="flex justify-center gap-6 mt-2">
                      {expertData.macroDistribution.map((m, i) => (
                        <div key={i} className="flex items-center gap-2">
                          <div className="w-2 h-2 rounded-full" style={{ backgroundColor: COLORS[i] }} />
                          <span className="text-[9px] font-mono text-text-muted uppercase">{m.name} {m.value}%</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Visual Meal Plan */}
                  <div className="bg-bg2 border border-white/10 rounded-[32px] p-6 shadow-2xl">
                    <div className="flex items-center gap-2 mb-6">
                      <Clock size={18} className={accentColor} />
                      <span className="text-[10px] font-mono font-bold text-text-secondary tracking-widest uppercase">CRONOGRAMA NUTRICIONAL</span>
                    </div>
                    <div className="space-y-4">
                      {expertData.mealPlan.map((meal, i) => (
                        <div key={i} className="relative pl-8 pb-4 border-l border-white/5 last:border-0">
                          <div className={`absolute left-[-5px] top-0 w-2.5 h-2.5 rounded-full ${bgAccent} shadow-lg ${isEcto ? 'shadow-green-primary/20' : 'shadow-blue-accent/20'}`} />
                          <div className="flex justify-between items-start">
                            <div>
                              <span className="text-[9px] font-mono text-text-muted uppercase mb-1 block">{meal.time}</span>
                              <h5 className="text-xs font-bold text-white uppercase tracking-wide">{meal.meal}</h5>
                            </div>
                            <div className="text-right">
                              <span className="text-[10px] font-display font-black text-white block">{meal.calories} KCAL</span>
                              <span className="text-[8px] font-mono text-text-muted uppercase">{meal.protein}G PROT</span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Expert Visual Tips */}
                  <div className="grid grid-cols-1 gap-3">
                    <div className="flex items-center gap-2 mb-1 ml-1">
                      <Lightbulb size={16} className={accentColor} />
                      <span className="text-[10px] font-mono font-bold text-text-secondary tracking-widest uppercase">CONSEJOS DE ORO</span>
                    </div>
                    {expertData.expertTips.map((tip, i) => (
                      <div key={i} className="bg-bg2 border border-white/5 rounded-2xl p-4 flex gap-4 items-center">
                        <div className={`w-10 h-10 rounded-xl ${bgAccent}/10 border ${borderAccent} flex items-center justify-center text-lg shrink-0`}>
                          {i === 0 ? "🔥" : i === 1 ? "⚡" : "💎"}
                        </div>
                        <div>
                          <h3 className="text-[10px] font-black text-white uppercase tracking-wider mb-0.5">{tip.title}</h3>
                          <p className="text-[10px] text-text-secondary leading-tight">{tip.detail}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}
            </div>

            {/* Food Recommendations (Static fallback or extra) */}
            {!expertData && (
              <div>
                <div className="text-[10px] font-mono tracking-[0.2em] text-text-muted mb-4 uppercase">ALIMENTOS RECOMENDADOS ({isEcto ? 'ECTO' : 'MESO'})</div>
                <div className="grid grid-cols-1 gap-3">
                  {isEcto ? (
                    <>
                      <FoodCard icon="🥩" title="Proteína Densa" body="Carne roja, salmón, huevos enteros. Necesitas calorías y grasas saludables." />
                      <FoodCard icon="🍚" title="Carbos Complejos" body="Arroz blanco, pasta, avena, camote. Son tu combustible principal." />
                      <FoodCard icon="🥜" title="Grasas Saludables" body="Mantequilla de maní, aguacate, frutos secos. Densidad calórica máxima." />
                    </>
                  ) : (
                    <>
                      <FoodCard icon="🍗" title="Proteína Magra" body="Pechuga de pollo, pavo, claras de huevo, pescado blanco." />
                      <FoodCard icon="🥦" title="Vegetales Fibrosos" body="Brócoli, espinacas, espárragos. Controlan el hambre y aportan micronutrientes." />
                      <FoodCard icon="🫐" title="Frutas Antioxidantes" body="Arándanos, fresas, manzanas. Energía rápida y recuperación celular." />
                    </>
                  )}
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {!showResults && (
        <div className="space-y-4">
          {/* Hydration Tracker */}
          <div className="bg-bg2 border border-white/10 rounded-3xl p-6 shadow-xl overflow-hidden relative">
            <div className={`absolute top-0 right-0 w-32 h-32 ${bgAccent}/5 rounded-full -mr-16 -mt-16 blur-3xl`} />
            
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-2">
                <div className={`w-8 h-8 rounded-lg ${bgAccent}/20 flex items-center justify-center`}>
                  <TrendingUp size={16} className={accentColor} />
                </div>
                <span className="text-[10px] font-mono font-bold text-text-secondary tracking-widest uppercase">HIDRATACIÓN DIARIA</span>
              </div>
              <div className="text-right">
                <span className="text-xl font-display font-black text-white">{(hydration / 1000).toFixed(1)}L</span>
                <span className="text-[9px] font-mono text-text-muted block uppercase">DE 3.0L</span>
              </div>
            </div>

            <div className="h-3 bg-white/5 rounded-full overflow-hidden mb-6">
              <motion.div 
                initial={{ width: 0 }}
                animate={{ width: `${hydrationPercentage}%` }}
                className={`h-full ${primaryBg} shadow-[0_0_15px_rgba(34,197,94,0.3)]`}
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <button 
                onClick={() => onUpdateHydration(250)}
                className="bg-white/5 hover:bg-white/10 border border-white/10 rounded-2xl p-3 transition-all flex flex-col items-center gap-1"
              >
                <span className="text-lg">🥛</span>
                <span className="text-[9px] font-mono font-bold text-white uppercase">+250ml</span>
              </button>
              <button 
                onClick={() => onUpdateHydration(500)}
                className="bg-white/5 hover:bg-white/10 border border-white/10 rounded-2xl p-3 transition-all flex flex-col items-center gap-1"
              >
                <span className="text-lg">🥤</span>
                <span className="text-[9px] font-mono font-bold text-white uppercase">+500ml</span>
              </button>
              <button 
                onClick={() => onUpdateHydration(1000)}
                className="bg-white/5 hover:bg-white/10 border border-white/10 rounded-2xl p-3 transition-all flex flex-col items-center gap-1"
              >
                <span className="text-lg">🍼</span>
                <span className="text-[9px] font-mono font-bold text-white uppercase">+1L</span>
              </button>
            </div>
          </div>

          <TipCard 
            icon="😴" 
            title="El sueño construye músculo" 
            body="7–9 horas obligatorias. La hormona de crecimiento se libera en el sueño profundo." 
          />
        </div>
      )}
    </motion.div>
  );
}

function GoalBtn({ active, onClick, label, color }: { active: boolean; onClick: () => void; label: string; color: string }) {
  const colors: Record<string, string> = {
    red: 'border-red-500/30 text-red-400 bg-red-500/5',
    blue: 'border-blue-accent/30 text-blue-accent bg-blue-accent/5',
    green: 'border-green-primary/30 text-green-primary bg-green-primary/5',
  };
  const activeColors: Record<string, string> = {
    red: 'bg-red-500 text-white border-red-500',
    blue: 'bg-blue-accent text-bg border-blue-accent',
    green: 'bg-green-primary text-bg border-green-primary',
  };

  return (
    <button 
      onClick={onClick}
      className={`py-3 rounded-xl border text-[9px] font-black tracking-widest transition-all ${active ? activeColors[color] : colors[color]}`}
    >
      {label}
    </button>
  );
}

function MacroBar({ label, grams, color, percentage }: { label: string; grams: number; color: string; percentage: number }) {
  return (
    <div className="space-y-2">
      <div className="flex justify-between items-end">
        <span className="text-[10px] font-mono font-bold text-text-secondary tracking-widest">{label}</span>
        <div className="flex items-baseline gap-1">
          <span className="text-xl font-display font-black text-white">{grams}</span>
          <span className="text-[10px] font-mono text-text-muted">G</span>
        </div>
      </div>
      <div className="h-2 bg-white/5 rounded-full overflow-hidden">
        <motion.div 
          initial={{ width: 0 }} animate={{ width: `${percentage}%` }}
          className={`h-full ${color}`} 
        />
      </div>
    </div>
  );
}

function FoodCard({ icon, title, body }: { icon: string; title: string; body: string }) {
  return (
    <div className="bg-bg2 border border-white/5 rounded-2xl p-4 flex gap-4 items-center">
      <div className="w-12 h-12 bg-white/5 rounded-xl flex items-center justify-center text-2xl shrink-0">
        {icon}
      </div>
      <div>
        <h3 className="text-xs font-bold text-white mb-0.5">{title}</h3>
        <p className="text-[10px] text-text-secondary leading-tight">{body}</p>
      </div>
    </div>
  );
}

function TipCard({ icon, title, body }: { icon: string; title: string; body: string }) {
  return (
    <div className="bg-bg2 border border-white/5 rounded-2xl p-5 flex gap-4 items-start">
      <span className="text-2xl shrink-0 mt-1">{icon}</span>
      <div>
        <h3 className="text-sm font-bold text-white mb-1">{title}</h3>
        <p className="text-xs text-text-secondary leading-relaxed">{body}</p>
      </div>
    </div>
  );
}
