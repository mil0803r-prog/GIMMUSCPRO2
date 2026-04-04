import { Day, Workout, ExerciseGuide, GoalType } from './types';

export const DAY_NAMES: Record<Day, string> = {
  monday: 'Lunes',
  tuesday: 'Martes',
  wednesday: 'Miércoles',
  thursday: 'Jueves',
  friday: 'Viernes',
  saturday: 'Sábado',
  sunday: 'Domingo',
};

export const DAY_LABELS: Record<Day, string> = {
  monday: 'FUERZA',
  tuesday: 'ESPALDA + PANTORRILLA',
  wednesday: 'VOLUMEN',
  thursday: 'EXTRA / OPCIONAL',
  friday: 'INTENSIDAD',
  saturday: 'REFUERZO',
  sunday: 'EXTRA / OPCIONAL',
};

export const DAY_EMOJIS: Record<Day, string> = {
  monday: '🟢',
  tuesday: '🔵',
  wednesday: '🟡',
  thursday: '⚡',
  friday: '🔴',
  saturday: '🟣',
  sunday: '🔥',
};

export const REST_DAYS: Partial<Record<Day, boolean>> = {
  // No hay días de descanso obligatorios, ahora son opcionales
};

export const ECTO_WORKOUTS: Partial<Record<Day, Workout>> = {
  monday: {
    groups: [
      {
        name: 'TREN INFERIOR',
        exercises: [
          { id: 'ecto-monday-1', name: 'Sentadilla con mancuernas', sets: '4', reps: '8-10' },
          { id: 'ecto-monday-2', name: 'Hip thrust (reemplazo rumano)', sets: '4', reps: '10-12' },
          { id: 'ecto-monday-3', name: 'Zancadas', sets: '3', reps: '10 por pierna' },
        ],
      },
      {
        name: 'TREN SUPERIOR',
        exercises: [
          { id: 'ecto-monday-4', name: 'Flexiones', sets: '4', reps: 'Al fallo controlado' },
          { id: 'ecto-monday-5', name: 'Remo con barra (opcional dominadas)', sets: '4', reps: '8-10' },
          { id: 'ecto-monday-6', name: 'Press hombro con mancuernas', sets: '3', reps: '10' },
          { id: 'ecto-monday-7', name: 'Curl bíceps con mancuernas', sets: '3', reps: '10' },
        ],
      },
    ],
  },
  tuesday: {
    groups: [
      {
        name: 'ESPALDA',
        exercises: [
          { id: 'ecto-tuesday-1', name: 'Remo con barra (opcional dominadas)', sets: '4', reps: '8-10' },
          { id: 'ecto-tuesday-2', name: 'Remo con mancuerna', sets: '3', reps: '10' },
          { id: 'ecto-tuesday-3', name: 'Peso muerto', sets: '3', reps: '8-10' },
        ],
      },
      {
        name: 'PANTORRILLA',
        exercises: [
          { id: 'ecto-tuesday-4', name: 'Elevación de talones', sets: '4', reps: '15' },
          { id: 'ecto-tuesday-5', name: 'Elevación a una pierna (en escalón)', sets: '3', reps: '12 por pierna' },
          { id: 'ecto-tuesday-6', name: 'Elevación sentado con mancuerna', sets: '3', reps: '15' },
        ],
      },
    ],
  },
  wednesday: {
    groups: [
      {
        name: 'PIERNA',
        exercises: [
          { id: 'ecto-wednesday-1', name: 'Sentadilla lenta (3 segundos)', sets: '4', reps: '12' },
          { id: 'ecto-wednesday-2', name: 'Hip thrust (reemplazo rumano)', sets: '3', reps: '10-12' },
          { id: 'ecto-wednesday-3', name: 'Elevación de talones', sets: '4', reps: '15' },
        ],
      },
      {
        name: 'SUPERIOR',
        exercises: [
          { id: 'ecto-wednesday-4', name: 'Flexiones con pies elevados', sets: '3', reps: 'Al fallo' },
          { id: 'ecto-wednesday-5', name: 'Remo con barra (opcional dominadas)', sets: '3', reps: '10-12' },
          { id: 'ecto-wednesday-6', name: 'Remo con mancuerna', sets: '4', reps: '10' },
          { id: 'ecto-wednesday-7', name: 'Fondos entre sillas', sets: '3', reps: 'Al fallo' },
        ],
      },
    ],
  },
  thursday: {
    groups: [
      {
        name: 'EXTRA / OPCIONAL',
        exercises: [],
      },
    ],
  },
  friday: {
    groups: [
      {
        name: 'PIERNA',
        exercises: [
          { id: 'ecto-friday-1', name: 'Sentadilla búlgara', sets: '3', reps: '10 por pierna' },
          { id: 'ecto-friday-2', name: 'Hip thrust', sets: '3', reps: '12' },
          { id: 'ecto-friday-3', name: 'Saltos explosivos', sets: '3', reps: '12' },
        ],
      },
      {
        name: 'SUPERIOR',
        exercises: [
          { id: 'ecto-friday-4', name: 'Flexiones cerradas', sets: '3', reps: 'Al fallo' },
          { id: 'ecto-friday-5', name: 'Remo con barra (opcional dominadas)', sets: '4', reps: '6-8' },
          { id: 'ecto-friday-6', name: 'Press pecho con mancuernas', sets: '3', reps: '10' },
          { id: 'ecto-friday-7', name: 'Elevaciones laterales', sets: '3', reps: '12' },
        ],
      },
    ],
  },
  saturday: {
    groups: [
      {
        name: 'ESPALDA',
        exercises: [
          { id: 'ecto-saturday-1', name: 'Remo con barra (opcional dominadas)', sets: '4', reps: '8-10' },
          { id: 'ecto-saturday-2', name: 'Remo con mancuerna', sets: '3', reps: '10' },
          { id: 'ecto-saturday-3', name: 'Peso muerto', sets: '3', reps: '8-10' },
        ],
      },
      {
        name: 'PANTORRILLA',
        exercises: [
          { id: 'ecto-saturday-4', name: 'Elevación de talones', sets: '4', reps: '15' },
          { id: 'ecto-saturday-5', name: 'Elevación a una pierna', sets: '3', reps: '12' },
          { id: 'ecto-saturday-6', name: 'Elevación sentado', sets: '3', reps: '15' },
        ],
      },
    ],
  },
  sunday: {
    groups: [
      {
        name: 'EXTRA / OPCIONAL',
        exercises: [],
      },
    ],
  },
};

export const MESO_WORKOUTS: Partial<Record<Day, Workout>> = {
  monday: {
    groups: [
      {
        name: 'EMPUJE (PECHO/HOMBRO/TRÍCEPS)',
        exercises: [
          { id: 'meso-monday-1', name: 'Press de banca con mancuernas', sets: '4', reps: '10-12' },
          { id: 'meso-monday-2', name: 'Press militar de pie', sets: '4', reps: '8-10' },
          { id: 'meso-monday-3', name: 'Aperturas con mancuernas', sets: '3', reps: '12-15' },
          { id: 'meso-monday-4', name: 'Extensiones de tríceps', sets: '3', reps: '12' },
        ],
      },
    ],
  },
  tuesday: {
    groups: [
      {
        name: 'TRACCIÓN (ESPALDA/BÍCEPS)',
        exercises: [
          { id: 'meso-tuesday-1', name: 'Dominadas (o remo con barra)', sets: '4', reps: 'Al fallo controlado' },
          { id: 'meso-tuesday-2', name: 'Remo en polea baja', sets: '4', reps: '10-12' },
          { id: 'meso-tuesday-3', name: 'Face pulls', sets: '3', reps: '15' },
          { id: 'meso-tuesday-4', name: 'Curl de bíceps martillo', sets: '3', reps: '12' },
        ],
      },
    ],
  },
  wednesday: {
    groups: [
      {
        name: 'PIERNAS (POTENCIA)',
        exercises: [
          { id: 'meso-wednesday-1', name: 'Sentadilla libre', sets: '4', reps: '8-10' },
          { id: 'meso-wednesday-2', name: 'Prensa de piernas', sets: '4', reps: '12-15' },
          { id: 'meso-wednesday-3', name: 'Curl femoral', sets: '3', reps: '12' },
          { id: 'meso-wednesday-4', name: 'Elevación de talones', sets: '4', reps: '15' },
        ],
      },
    ],
  },
  thursday: {
    groups: [
      {
        name: 'EXTRA / OPCIONAL',
        exercises: [],
      },
    ],
  },
  friday: {
    groups: [
      {
        name: 'TORSO (HIPERTROFIA)',
        exercises: [
          { id: 'meso-friday-1', name: 'Press inclinado mancuernas', sets: '4', reps: '10-12' },
          { id: 'meso-friday-2', name: 'Remo con mancuerna a una mano', sets: '4', reps: '10-12' },
          { id: 'meso-friday-3', name: 'Elevaciones laterales', sets: '4', reps: '15' },
          { id: 'meso-friday-4', name: 'Dips (fondos)', sets: '3', reps: 'Al fallo' },
        ],
      },
    ],
  },
  saturday: {
    groups: [
      {
        name: 'PIERNA & CORE',
        exercises: [
          { id: 'meso-saturday-1', name: 'Peso muerto rumano', sets: '4', reps: '10-12' },
          { id: 'meso-saturday-2', name: 'Zancadas caminando', sets: '3', reps: '20 pasos' },
          { id: 'meso-saturday-3', name: 'Plancha abdominal', sets: '3', reps: '60 seg' },
          { id: 'meso-saturday-4', name: 'Rueda abdominal', sets: '3', reps: '12' },
        ],
      },
    ],
  },
  sunday: {
    groups: [
      {
        name: 'EXTRA / OPCIONAL',
        exercises: [],
      },
    ],
  },
};

export const EX_DATA: Record<string, ExerciseGuide> = {
  'Sentadilla con mancuernas': {
    muscles: ['Cuádriceps', 'Glúteos', 'Core', 'Isquiotibiales'],
    cues: {
      inicio: ['Pies al ancho de hombros, puntas ligeramente afuera', 'Mancuernas a los lados o frente al pecho', 'Espalda recta, pecho arriba, core firme'],
      ejecucion: ['Baja controlado empujando rodillas hacia afuera', 'Muslos paralelos o más abajo al suelo', 'Sube explosivo empujando con los talones'],
      error: ['Rodillas colapsando hacia adentro ✗', 'Espalda redondeada ✗', 'Bajada parcial sin llegar a paralelo ✗'],
    },
  },
  'Peso muerto rumano': {
    muscles: ['Isquiotibiales', 'Glúteos', 'Espalda baja', 'Core'],
    cues: {
      inicio: ['Pies al ancho de cadera, rodillas levemente flexionadas', 'Barra/mancuernas frente al cuerpo, agarre firme', 'Pecho arriba, hombros atrás, espalda neutral'],
      ejecucion: ['Empuja caderas atrás mientras bajas el peso', 'Mantén el peso cerca del cuerpo en todo momento', 'Siente el estiramiento en isquiotibiales al bajar'],
      error: ['Espalda redondeada ✗ — lesión lumbar', 'Rodillas bloqueadas completamente ✗', 'Bajar más allá del rango de tu espalda ✗'],
    },
  },
  'Flexiones': {
    muscles: ['Pecho', 'Tríceps', 'Hombro anterior', 'Core'],
    cues: {
      inicio: ['Manos al ancho de hombros, cuerpo en tabla', 'Core apretado, glúteos firmes, vista al suelo', 'Codos a ~45° del torso'],
      ejecucion: ['Baja el pecho controlado hasta casi tocar el suelo', 'Sube explosivo extendiendo bien los codos', 'Mantén el cuerpo recto en todo momento'],
      error: ['Cadera cayendo al bajar ✗', 'Rango parcial ✗', 'Codos completamente abiertos ✗'],
    },
  },
  'Remo con barra / Dominadas': {
    muscles: ['Dorsal ancho', 'Romboides', 'Bíceps', 'Trapecio medio'],
    cues: {
      inicio: ['Inclinado ~45°, espalda neutral, mirada al suelo', 'Agarre al ancho de hombros, core firme', 'Escápulas ligeramente retraídas'],
      ejecucion: ['Jala hacia el abdomen bajo, codos hacia atrás', 'Exprime la espalda al final del movimiento', 'Baja controlado resistiendo el peso'],
      error: ['Usar impulso de cadera ✗', 'Espalda redondeada ✗', 'Hombros subiendo a las orejas ✗'],
    },
  },
  'Remo con barra': {
    muscles: ['Dorsal ancho', 'Romboides', 'Bíceps', 'Core'],
    cues: {
      inicio: ['Inclinado ~45°, barra colgando, agarre firme', 'Espalda neutral, rodillas levemente flexionadas', 'Mirada al suelo, hombros hacia atrás'],
      ejecucion: ['Jala la barra hacia el abdomen, codos hacia atrás', 'Contrae la espalda al final del movimiento', 'Baja controlado hasta extensión completa'],
      error: ['Usar rebote con las piernas ✗', 'Espalda doblada ✗', 'Solo usar los brazos ✗'],
    },
  },
  'Remo con mancuerna': {
    muscles: ['Dorsal ancho', 'Romboides', 'Bíceps', 'Core'],
    cues: {
      inicio: ['Apoyo de rodilla y mano en banco', 'Espalda paralela al suelo, neutral', 'Mancuerna colgando, brazo extendido'],
      ejecucion: ['Jala el codo hacia el techo, mancuerna al abdomen', 'Exprime la espalda al final', 'Baja lento hasta extensión completa'],
      error: ['Rotar el torso para ganar impulso ✗', 'Hombro subiendo demasiado ✗', 'Solo usar el brazo ✗'],
    },
  },
  'Curl bíceps con mancuernas': {
    muscles: ['Bíceps', 'Braquial', 'Braquiorradial'],
    cues: {
      inicio: ['De pie, brazos extendidos, palmas al frente', 'Codos pegados a los costados', 'Espalda recta, core activo'],
      ejecucion: ['Sube contrayendo el bíceps, gira la palma afuera', 'Aprieta en la cima 1 segundo', 'Baja controlado en 2 segundos'],
      error: ['Balancear el torso para subir ✗', 'Codos moviéndose hacia adelante ✗', 'Bajar muy rápido sin tensión ✗'],
    },
  },
  'Elevación de talones de pie': {
    muscles: ['Gastrocnemio', 'Sóleo'],
    cues: {
      inicio: ['Punta del pie en borde de escalón, talón colgando', 'Postura erguida, manos para equilibrio', 'Peso bien centrado'],
      ejecucion: ['Sube en punta de pie lo más alto posible', 'Pausa 1 segundo arriba, aprieta la pantorrilla', 'Baja lento por debajo del escalón'],
      error: ['Movimiento muy rápido sin rango ✗', 'Doblar las rodillas al subir ✗', 'Apoyo excesivo en las manos ✗'],
    },
  },
  'Sentadilla búlgara': {
    muscles: ['Cuádriceps', 'Glúteos', 'Core', 'Equilibrio'],
    cues: {
      inicio: ['Pie trasero en banco/silla, pie delantero adelante', 'Torso erecto, core activo, vista al frente', 'Rodilla trasera alineada hacia abajo'],
      ejecucion: ['Baja la rodilla trasera hacia el suelo', 'Rodilla delantera alineada con el pie', 'Sube empujando con el talón delantero'],
      error: ['Rodilla delantera sobrepasando los dedos del pie ✗', 'Inclinarse excesivamente hacia adelante ✗', 'Pie trasero demasiado cerca ✗'],
    },
  },
};

export const GOAL_TYPES_INFO: Record<GoalType, { icon: string; unit: string; label: string; color: string }> = {
  weight: { icon: '⚖️', unit: 'kg', label: 'Peso corporal', color: 'bg-blue-500' },
  muscle: { icon: '💪', unit: 'kg', label: 'Masa muscular', color: 'bg-green-500' },
  fat: { icon: '🔥', unit: '%', label: 'Grasa corporal', color: 'bg-red-500' },
  days: { icon: '📅', unit: 'días', label: 'Días entreno', color: 'bg-orange-500' },
  custom: { icon: '✏️', unit: '', label: 'Meta libre', color: 'bg-purple-500' },
};

export const DAY_COLORS: Record<Day, string> = {
  monday: 'green',
  tuesday: 'blue',
  wednesday: 'yellow',
  thursday: 'orange',
  friday: 'red',
  saturday: 'purple',
  sunday: 'sun',
};

export const DAY_ACCENT: Record<Day, string> = {
  monday: '#00e676',
  tuesday: '#00d2ff',
  wednesday: '#ffd740',
  thursday: '#ffab40',
  friday: '#ff5252',
  saturday: '#ce93d8',
  sunday: '#9e9e9e',
};

export const ECTO_MOTIVATIONS = [
  'DISCIPLINA > MOTIVACIÓN',
  'UNA REP MÁS MARCA LA DIFERENCIA',
  'NO TE SALTES DÍAS',
  'EL DOLOR DE HOY ES LA FUERZA DE MAÑANA',
  'SUBE EL PESO. SIEMPRE.',
  'COME. ENTRENA. DESCANSA. REPITE.',
  'LOS ECTOMORFOS CONSTANTES GANAN MASA',
  'SIN SUPERÁVIT NO HAY MASA',
];

export const MESO_MOTIVATIONS = [
  'POTENCIA Y CONTROL',
  'RECOMPOSICIÓN EN PROGRESO',
  'LA GENÉTICA ES SOLO EL INICIO',
  'MÁXIMA INTENSIDAD EN CADA SERIE',
  'CALIDAD > CANTIDAD',
  'MESOMUSC: FUERZA NATURAL',
  'DOMINA TU METABOLISMO',
  'EL CUERPO SE CONSTRUYE EN LA COCINA',
];
