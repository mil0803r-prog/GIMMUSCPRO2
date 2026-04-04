export type Plan = 'basic' | 'premium';
export type BodyType = 'ecto' | 'meso';

export type Day = 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday';

export interface Exercise {
  id: string;
  name: string;
  sets: string;
  reps?: string;
  muscle?: string;
  pr?: number; // Personal Record (weight)
  restTime?: number; // Rest time in seconds
}

export interface WorkoutGroup {
  name: string;
  exercises: Exercise[];
}

export interface Workout {
  groups: WorkoutGroup[];
}

export type GoalType = 'weight' | 'muscle' | 'fat' | 'days' | 'custom';

export interface Goal {
  id: string;
  name: string;
  type: GoalType;
  startVal: number;
  targetVal: number;
  currentVal: number;
  dateStart: string;
  dateEnd: string;
  notes?: string;
  done: boolean;
  createdAt: number;
}

export interface Reminder {
  id: string;
  on: boolean;
  name: string;
  time: string; // HH:mm
  date?: string; // YYYY-MM-DD
  repeat: 'once' | 'daily';
  msg: string;
  icon: string;
  notified?: boolean;
}

export interface Message {
  role: 'user' | 'assistant';
  content: string;
  time: string;
}

export interface Annotation {
  id: string;
  text: string;
  x: number; // percentage 0-100
  y: number; // percentage 0-100
  fontSize: number;
}

export interface ProgressImage {
  id: string;
  url: string;
  date: string;
  weight?: string;
  learning?: string;
  annotations: Annotation[];
}

export interface ExerciseGuide {
  muscles: string[];
  cues: {
    inicio: string[];
    ejecucion: string[];
    error: string[];
  };
}

export interface Hydration {
  uid: string;
  date: string;
  count: number;
  target: number;
}

export interface Streak {
  uid: string;
  current: number;
  lastUpdate: string;
}

export interface PersonalRecord {
  uid: string;
  exerciseId: string;
  exerciseName: string;
  weight: number;
  date: string;
}
