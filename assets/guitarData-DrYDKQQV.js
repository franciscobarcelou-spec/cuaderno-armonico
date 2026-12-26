var e=`import {
  ChordBarre,
  ChordCategory,
  ChordDefinition,
  ChordQualityId,
  ChordVoicing,
  IntervalSpec,
  NoteIndex,
  ScaleSheet,
  StrumPatternCode,
  TuningId,
} from '../types/music';
import {
  GUITAR_TUNINGS,
  NOTE_DISPLAY_DUAL_EN,
  NOTE_DISPLAY_DUAL_ES,
  NOTE_NAMES_FLAT_EN,
  NOTE_NAMES_FLAT_ES,
  NOTE_NAMES_SHARP_EN,
  NOTE_NAMES_SHARP_ES,
  getTuningById,
  spellChordTheoreticalNotes,
} from '../lib/musicTheory';
import {
  assignFingersAndBarre,
  calcBaseFret,
  generateCuratedVoicings,
  solveVoicings,
} from '../lib/voicingEngine';

// Backward-compatible re-exports used across existing components
export const NOTE_NAMES_SHARP = NOTE_NAMES_SHARP_ES;
export const NOTE_NAMES_FLAT = NOTE_NAMES_FLAT_ES;
export const NOTE_DISPLAY_DUAL = NOTE_DISPLAY_DUAL_ES;

export const STRING_LABELS = ['E', 'A', 'D', 'G', 'B', 'e'] as const;

export const STRUM_PATTERNS: Record<
  StrumPatternCode,
  { code: StrumPatternCode; name: string; bpmRange: string; defaultBpm: number; arrows: string; description: string }
> = {
  N: {
    code: 'N',
    name: 'Negras',
    bpmRange: '60-70 BPM',
    defaultBpm: 66,
    arrows: '↓   ↓   ↓   ↓',
    description: 'Cuatro rasgueos firmes hacia abajo, uno por tiempo. Ideal para empezar y fijar cambios.',
  },
  P: {
    code: 'P',
    name: 'Pop',
    bpmRange: '70-80 BPM',
    defaultBpm: 76,
    arrows: '↓  ·  ↓ ↑  · ↑ ↓ ↑',
    description: 'Patrón pop acústico con síncopa en el tiempo 3. Muy usado en baladas y rock suave.',
  },
  C: {
    code: 'C',
    name: 'Corcheas',
    bpmRange: '70-90 BPM',
    defaultBpm: 82,
    arrows: '↓ ↑ ↓ ↑ ↓ ↑ ↓ ↑',
    description: 'Movimiento continuo abajo-arriba en corcheas. Da empuje folk, rock y pop clásico.',
  },
  M: {
    code: 'M',
    name: 'Palma',
    bpmRange: '70-80 BPM',
    defaultBpm: 78,
    arrows: '↓ ↓ ↓ ↓ ↓ ↓ ↓ ↓',
    description: 'Corcheas hacia abajo con palma apoyada en el puente (palm mute). Ideal para quintas.',
  },
  S: {
    code: 'S',
    name: 'Swing',
    bpmRange: '90 BPM',
    defaultBpm: 90,
    arrows: '↓ · ↑ ↓ · ↑ ↓ · ↑ ↓ · ↑',
    description: 'Rasgueo atresillado con rebote largo-corto para blues de 12 compases y shuffle.',
  },
};

export interface QualityMeta {
  id: ChordQualityId;
  category: ChordCategory;
  nameSuffix: string;
  americanNameSuffix: string;
  shortSuffix: string;
  americanShortSuffix: string;
  subtitle: string;
  formula: string;
  intervals: number[]; // All allowed semitones from root
  requiredIntervals: number[]; // Essential semitones that MUST sound
  intervalSpecs: IntervalSpec[]; // Exact diatonic spelling specs
  bassInterval?: number; // Required bass semitone offset (default 0)
  preferFlat?: boolean;
}

const I = {
  R: { degreeOffset: 0, semitones: 0, label: '1' },
  b2: { degreeOffset: 1, semitones: 1, label: 'b9' },
  M2: { degreeOffset: 1, semitones: 2, label: '2' },
  M9: { degreeOffset: 1, semitones: 2, label: '9' },
  s9: { degreeOffset: 1, semitones: 3, label: '#9' },
  m3: { degreeOffset: 2, semitones: 3, label: 'b3' },
  M3: { degreeOffset: 2, semitones: 4, label: '3' },
  P4: { degreeOffset: 3, semitones: 5, label: '4' },
  P11: { degreeOffset: 3, semitones: 5, label: '11' },
  s11: { degreeOffset: 3, semitones: 6, label: '#11' },
  b5: { degreeOffset: 4, semitones: 6, label: 'b5' },
  P5: { degreeOffset: 4, semitones: 7, label: '5' },
  s5: { degreeOffset: 4, semitones: 8, label: '#5' },
  b13: { degreeOffset: 5, semitones: 8, label: 'b13' },
  M6: { degreeOffset: 5, semitones: 9, label: '6' },
  M13: { degreeOffset: 5, semitones: 9, label: '13' },
  bb7: { degreeOffset: 6, semitones: 9, label: 'bb7' },
  m7: { degreeOffset: 6, semitones: 10, label: 'b7' },
  M7: { degreeOffset: 6, semitones: 11, label: '7' },
  oct: { degreeOffset: 0, semitones: 0, label: '8' },
} as const;

export const CHORD_QUALITIES: QualityMeta[] = [
  // === 1. TRÍADAS Y DÍADAS (8) ===
  {
    id: 'mayor', category: 'triadas',
    nameSuffix: 'mayor', americanNameSuffix: 'major', shortSuffix: '', americanShortSuffix: '',
    subtitle: 'acorde mayor', formula: '1 - 3 - 5',
    intervals: [0, 4, 7], requiredIntervals: [0, 4, 7], intervalSpecs: [I.R, I.M3, I.P5],
  },
  {
    id: 'menor', category: 'triadas',
    nameSuffix: 'menor', americanNameSuffix: 'minor', shortSuffix: 'm', americanShortSuffix: 'm',
    subtitle: 'acorde menor', formula: '1 - b3 - 5',
    intervals: [0, 3, 7], requiredIntervals: [0, 3, 7], intervalSpecs: [I.R, I.m3, I.P5], preferFlat: true,
  },
  {
    id: 'dim', category: 'triadas',
    nameSuffix: 'dim', americanNameSuffix: 'dim', shortSuffix: '°', americanShortSuffix: 'dim',
    subtitle: 'disminuido (tríada)', formula: '1 - b3 - b5',
    intervals: [0, 3, 6], requiredIntervals: [0, 3, 6], intervalSpecs: [I.R, I.m3, I.b5], preferFlat: true,
  },
  {
    id: 'aug', category: 'triadas',
    nameSuffix: 'aug', americanNameSuffix: 'aug', shortSuffix: '+', americanShortSuffix: 'aug',
    subtitle: 'aumentado (simétrico)', formula: '1 - 3 - #5',
    intervals: [0, 4, 8], requiredIntervals: [0, 4, 8], intervalSpecs: [I.R, I.M3, I.s5],
  },
  {
    id: 'b5', category: 'triadas',
    nameSuffix: 'b5 (trítono)', americanNameSuffix: '(b5) dyad', shortSuffix: '(b5)', americanShortSuffix: '(b5)',
    subtitle: 'power chord disminuido / trítono', formula: '1 - b5',
    intervals: [0, 6], requiredIntervals: [0, 6], intervalSpecs: [I.R, I.b5], preferFlat: true,
  },
  {
    id: 'dyad_3', category: 'triadas',
    nameSuffix: 'díada 3.ªM', americanNameSuffix: '3rd dyad', shortSuffix: '(3)', americanShortSuffix: '(3)',
    subtitle: 'díada de tercera mayor', formula: '1 - 3',
    intervals: [0, 4], requiredIntervals: [0, 4], intervalSpecs: [I.R, I.M3],
  },
  {
    id: 'dyad_m3', category: 'triadas',
    nameSuffix: 'díada 3.ªm', americanNameSuffix: 'm3 dyad', shortSuffix: '(b3)', americanShortSuffix: '(b3)',
    subtitle: 'díada de tercera menor', formula: '1 - b3',
    intervals: [0, 3], requiredIntervals: [0, 3], intervalSpecs: [I.R, I.m3], preferFlat: true,
  },
  {
    id: 'dyad_8', category: 'triadas',
    nameSuffix: 'octava', americanNameSuffix: 'octave', shortSuffix: '(8)', americanShortSuffix: '(8)',
    subtitle: 'octava pura (1-8)', formula: '1 - 8',
    intervals: [0], requiredIntervals: [0], intervalSpecs: [I.R, I.oct],
  },

  // === 2. SUSPENDIDOS, ADD, QUINTAS Y ARMONÍA MODERNA (20) ===
  {
    id: 'sus2', category: 'suspendidos',
    nameSuffix: 'sus2', americanNameSuffix: 'sus2', shortSuffix: ' sus2', americanShortSuffix: 'sus2',
    subtitle: 'sin tercera (2.ª)', formula: '1 - 2 - 5',
    intervals: [0, 2, 7], requiredIntervals: [0, 2, 7], intervalSpecs: [I.R, I.M2, I.P5],
  },
  {
    id: 'sus4', category: 'suspendidos',
    nameSuffix: 'sus4', americanNameSuffix: 'sus4', shortSuffix: ' sus4', americanShortSuffix: 'sus4',
    subtitle: 'sin tercera (4.ª)', formula: '1 - 4 - 5',
    intervals: [0, 5, 7], requiredIntervals: [0, 5, 7], intervalSpecs: [I.R, I.P4, I.P5],
  },
  {
    id: 'sus2sus4', category: 'suspendidos',
    nameSuffix: 'sus2sus4', americanNameSuffix: 'sus2sus4', shortSuffix: ' sus2/4', americanShortSuffix: 'sus2sus4',
    subtitle: 'suspendido doble (2.ª y 4.ª)', formula: '1 - 2 - 4 - 5',
    intervals: [0, 2, 5, 7], requiredIntervals: [0, 2, 5, 7], intervalSpecs: [I.R, I.M2, I.P4, I.P5],
  },
  {
    id: 'add9', category: 'suspendidos',
    nameSuffix: 'add9', americanNameSuffix: 'add9', shortSuffix: ' add9', americanShortSuffix: 'add9',
    subtitle: 'mayor + novena (sin 7.ª)', formula: '1 - 3 - 5 - 9',
    intervals: [0, 4, 7, 2], requiredIntervals: [0, 4, 2], intervalSpecs: [I.R, I.M3, I.P5, I.M9],
  },
  {
    id: 'add4', category: 'suspendidos',
    nameSuffix: 'add4', americanNameSuffix: 'add4', shortSuffix: ' add4', americanShortSuffix: 'add4',
    subtitle: 'mayor + cuarta (sin 7.ª)', formula: '1 - 3 - 5 - 4',
    intervals: [0, 4, 7, 5], requiredIntervals: [0, 4, 5], intervalSpecs: [I.R, I.M3, I.P5, I.P4],
  },
  {
    id: 'madd9', category: 'suspendidos',
    nameSuffix: 'm(add9)', americanNameSuffix: 'm(add9)', shortSuffix: 'm add9', americanShortSuffix: 'madd9',
    subtitle: 'menor + novena (sin 7.ª)', formula: '1 - b3 - 5 - 9',
    intervals: [0, 3, 7, 2], requiredIntervals: [0, 3, 2], intervalSpecs: [I.R, I.m3, I.P5, I.M9], preferFlat: true,
  },
  {
    id: 'madd4', category: 'suspendidos',
    nameSuffix: 'm(add11)', americanNameSuffix: 'm(add11)', shortSuffix: 'm add11', americanShortSuffix: 'madd11',
    subtitle: 'menor + cuarta/oncena (sin 7.ª)', formula: '1 - b3 - 5 - 11',
    intervals: [0, 3, 7, 5], requiredIntervals: [0, 3, 5], intervalSpecs: [I.R, I.m3, I.P5, I.P11], preferFlat: true,
  },
  {
    id: 'add_sharp11', category: 'suspendidos',
    nameSuffix: 'add#11', americanNameSuffix: 'add#11', shortSuffix: ' add#11', americanShortSuffix: 'add#11',
    subtitle: 'mayor lidio sin 7.ª', formula: '1 - 3 - 5 - #11',
    intervals: [0, 4, 7, 6], requiredIntervals: [0, 4, 6], intervalSpecs: [I.R, I.M3, I.P5, I.s11],
  },
  {
    id: 'add_b9', category: 'suspendidos',
    nameSuffix: 'addb9', americanNameSuffix: 'addb9', shortSuffix: ' addb9', americanShortSuffix: 'addb9',
    subtitle: 'mayor frigio sin 7.ª', formula: '1 - 3 - 5 - b9',
    intervals: [0, 4, 7, 1], requiredIntervals: [0, 4, 1], intervalSpecs: [I.R, I.M3, I.P5, I.b2], preferFlat: true,
  },
  {
    id: '5', category: 'suspendidos',
    nameSuffix: '5', americanNameSuffix: '5 (Power)', shortSuffix: '5', americanShortSuffix: '5',
    subtitle: 'quinta (1-5-1)', formula: '1 - 5',
    intervals: [0, 7], requiredIntervals: [0, 7], intervalSpecs: [I.R, I.P5],
  },
  {
    id: 'cuartal', category: 'suspendidos',
    nameSuffix: 'cuartal', americanNameSuffix: 'quartal (3v)', shortSuffix: ' cuartal', americanShortSuffix: 'quartal',
    subtitle: 'por cuartas (3 voces: 1-4-b7)', formula: '1 - 4 - b7',
    intervals: [0, 5, 10], requiredIntervals: [0, 5, 10], intervalSpecs: [I.R, I.P4, I.m7], preferFlat: true,
  },
  {
    id: 'cuartal4', category: 'suspendidos',
    nameSuffix: 'cuartal 4v', americanNameSuffix: 'quartal (4v)', shortSuffix: ' cuartal4', americanShortSuffix: 'quartal4',
    subtitle: 'por cuartas (4 voces: 1-4-b7-b3)', formula: '1 - 4 - b7 - b3',
    intervals: [0, 5, 10, 3], requiredIntervals: [0, 5, 10, 3], intervalSpecs: [I.R, I.P4, I.m7, I.m3], preferFlat: true,
  },
  {
    id: 'quintal', category: 'suspendidos',
    nameSuffix: 'quintal', americanNameSuffix: 'quintal', shortSuffix: ' quintal', americanShortSuffix: 'quintal',
    subtitle: 'por quintas (1-5-9)', formula: '1 - 5 - 9',
    intervals: [0, 7, 2], requiredIntervals: [0, 7, 2], intervalSpecs: [I.R, I.P5, I.M9],
  },
  {
    id: '6sus2', category: 'suspendidos',
    nameSuffix: '6sus2', americanNameSuffix: '6sus2', shortSuffix: ' 6sus2', americanShortSuffix: '6sus2',
    subtitle: 'sexta suspendida 2.ª', formula: '1 - 2 - 5 - 6',
    intervals: [0, 2, 7, 9], requiredIntervals: [0, 2, 9], intervalSpecs: [I.R, I.M2, I.P5, I.M6],
  },
  {
    id: '6sus4', category: 'suspendidos',
    nameSuffix: '6sus4', americanNameSuffix: '6sus4', shortSuffix: ' 6sus4', americanShortSuffix: '6sus4',
    subtitle: 'sexta suspendida 4.ª', formula: '1 - 4 - 5 - 6',
    intervals: [0, 5, 7, 9], requiredIntervals: [0, 5, 9], intervalSpecs: [I.R, I.P4, I.P5, I.M6],
  },
  {
    id: '7sus2', category: 'suspendidos',
    nameSuffix: '7sus2', americanNameSuffix: '7sus2', shortSuffix: ' 7sus2', americanShortSuffix: '7sus2',
    subtitle: 'dominante sin 3.ª (2.ª)', formula: '1 - 2 - 5 - b7',
    intervals: [0, 2, 7, 10], requiredIntervals: [0, 2, 10], intervalSpecs: [I.R, I.M2, I.P5, I.m7], preferFlat: true,
  },
  {
    id: 'maj7sus2', category: 'suspendidos',
    nameSuffix: 'maj7sus2', americanNameSuffix: 'maj7sus2', shortSuffix: ' maj7sus2', americanShortSuffix: 'maj7sus2',
    subtitle: '7.ª mayor suspendido 2.ª', formula: '1 - 2 - 5 - 7',
    intervals: [0, 2, 7, 11], requiredIntervals: [0, 2, 11], intervalSpecs: [I.R, I.M2, I.P5, I.M7],
  },
  {
    id: 'maj7sus4', category: 'suspendidos',
    nameSuffix: 'maj7sus4', americanNameSuffix: 'maj7sus4', shortSuffix: ' maj7sus4', americanShortSuffix: 'maj7sus4',
    subtitle: '7.ª mayor suspendido 4.ª', formula: '1 - 4 - 5 - 7',
    intervals: [0, 5, 7, 11], requiredIntervals: [0, 5, 11], intervalSpecs: [I.R, I.P4, I.P5, I.M7],
  },
  {
    id: '9sus4', category: 'suspendidos',
    nameSuffix: '9sus4', americanNameSuffix: '9sus4', shortSuffix: ' 9sus4', americanShortSuffix: '9sus4',
    subtitle: 'dominante 9 suspendido (soul/jazz)', formula: '1 - 4 - 5 - b7 - 9',
    intervals: [0, 5, 7, 10, 2], requiredIntervals: [0, 5, 10, 2], intervalSpecs: [I.R, I.P4, I.P5, I.m7, I.M9], preferFlat: true,
  },
  {
    id: '13sus4', category: 'suspendidos',
    nameSuffix: '13sus4', americanNameSuffix: '13sus4', shortSuffix: ' 13sus4', americanShortSuffix: '13sus4',
    subtitle: 'dominante 13 suspendido', formula: '1 - 4 - 5 - b7 - 9 - 13',
    intervals: [0, 5, 7, 10, 2, 9], requiredIntervals: [0, 5, 10, 9], intervalSpecs: [I.R, I.P4, I.P5, I.m7, I.M9, I.M13], preferFlat: true,
  },

  // === 3. SEXTAS Y SÉPTIMAS (16) ===
  {
    id: '6', category: 'sextas_septimas',
    nameSuffix: '6', americanNameSuffix: '6', shortSuffix: '6', americanShortSuffix: '6',
    subtitle: 'mayor + 6.ª', formula: '1 - 3 - 5 - 6',
    intervals: [0, 4, 7, 9], requiredIntervals: [0, 4, 9], intervalSpecs: [I.R, I.M3, I.P5, I.M6],
  },
  {
    id: 'm6', category: 'sextas_septimas',
    nameSuffix: 'm6', americanNameSuffix: 'm6', shortSuffix: 'm6', americanShortSuffix: 'm6',
    subtitle: 'menor + 6.ª', formula: '1 - b3 - 5 - 6',
    intervals: [0, 3, 7, 9], requiredIntervals: [0, 3, 9], intervalSpecs: [I.R, I.m3, I.P5, I.M6], preferFlat: true,
  },
  {
    id: '6/9', category: 'sextas_septimas',
    nameSuffix: '6/9', americanNameSuffix: '6/9', shortSuffix: ' 6/9', americanShortSuffix: '6/9',
    subtitle: 'mayor + 6.ª + 9.ª', formula: '1 - 3 - 5 - 6 - 9',
    intervals: [0, 4, 7, 9, 2], requiredIntervals: [0, 4, 9, 2], intervalSpecs: [I.R, I.M3, I.P5, I.M6, I.M9],
  },
  {
    id: 'm6/9', category: 'sextas_septimas',
    nameSuffix: 'm6/9', americanNameSuffix: 'm6/9', shortSuffix: 'm6/9', americanShortSuffix: 'm6/9',
    subtitle: 'menor + 6.ª + 9.ª (dórico/jazz)', formula: '1 - b3 - 5 - 6 - 9',
    intervals: [0, 3, 7, 9, 2], requiredIntervals: [0, 3, 9, 2], intervalSpecs: [I.R, I.m3, I.P5, I.M6, I.M9], preferFlat: true,
  },
  {
    id: 'maj7', category: 'sextas_septimas',
    nameSuffix: 'maj7', americanNameSuffix: 'maj7', shortSuffix: ' maj7', americanShortSuffix: 'maj7',
    subtitle: 'mayor con 7.ª mayor', formula: '1 - 3 - 5 - 7',
    intervals: [0, 4, 7, 11], requiredIntervals: [0, 4, 11], intervalSpecs: [I.R, I.M3, I.P5, I.M7],
  },
  {
    id: 'm7', category: 'sextas_septimas',
    nameSuffix: 'm7', americanNameSuffix: 'm7', shortSuffix: 'm7', americanShortSuffix: 'm7',
    subtitle: 'menor con 7.ª', formula: '1 - b3 - 5 - b7',
    intervals: [0, 3, 7, 10], requiredIntervals: [0, 3, 10], intervalSpecs: [I.R, I.m3, I.P5, I.m7], preferFlat: true,
  },
  {
    id: '7', category: 'sextas_septimas',
    nameSuffix: '7', americanNameSuffix: '7', shortSuffix: '7', americanShortSuffix: '7',
    subtitle: 'dominante (7.ª menor)', formula: '1 - 3 - 5 - b7',
    intervals: [0, 4, 7, 10], requiredIntervals: [0, 4, 10], intervalSpecs: [I.R, I.M3, I.P5, I.m7], preferFlat: true,
  },
  {
    id: 'm7b5', category: 'sextas_septimas',
    nameSuffix: 'm7b5', americanNameSuffix: 'm7b5', shortSuffix: 'm7b5', americanShortSuffix: 'm7b5',
    subtitle: 'semidisminuido (ø)', formula: '1 - b3 - b5 - b7',
    intervals: [0, 3, 6, 10], requiredIntervals: [0, 3, 6, 10], intervalSpecs: [I.R, I.m3, I.b5, I.m7], preferFlat: true,
  },
  {
    id: 'dim7', category: 'sextas_septimas',
    nameSuffix: 'dim7', americanNameSuffix: 'dim7', shortSuffix: ' dim7', americanShortSuffix: 'dim7',
    subtitle: 'disminuido de 7.ª (simétrico)', formula: '1 - b3 - b5 - bb7',
    intervals: [0, 3, 6, 9], requiredIntervals: [0, 3, 6, 9], intervalSpecs: [I.R, I.m3, I.b5, I.bb7], preferFlat: true,
  },
  {
    id: '7sus4', category: 'sextas_septimas',
    nameSuffix: '7sus4', americanNameSuffix: '7sus4', shortSuffix: ' 7sus4', americanShortSuffix: '7sus4',
    subtitle: 'dominante sin 3.ª (4.ª)', formula: '1 - 4 - 5 - b7',
    intervals: [0, 5, 7, 10], requiredIntervals: [0, 5, 10], intervalSpecs: [I.R, I.P4, I.P5, I.m7], preferFlat: true,
  },
  {
    id: 'mMaj7', category: 'sextas_septimas',
    nameSuffix: 'm(maj7)', americanNameSuffix: 'm(maj7)', shortSuffix: 'm(maj7)', americanShortSuffix: 'mMaj7',
    subtitle: 'menor con 7.ª mayor (menor melódica)', formula: '1 - b3 - 5 - 7',
    intervals: [0, 3, 7, 11], requiredIntervals: [0, 3, 11], intervalSpecs: [I.R, I.m3, I.P5, I.M7], preferFlat: true,
  },
  {
    id: 'maj7#5', category: 'sextas_septimas',
    nameSuffix: 'maj7#5', americanNameSuffix: 'maj7#5', shortSuffix: ' maj7#5', americanShortSuffix: 'maj7#5',
    subtitle: 'aumentado con 7.ª mayor (lidio #5)', formula: '1 - 3 - #5 - 7',
    intervals: [0, 4, 8, 11], requiredIntervals: [0, 4, 8, 11], intervalSpecs: [I.R, I.M3, I.s5, I.M7],
  },
  {
    id: '7#5', category: 'sextas_septimas',
    nameSuffix: '7#5', americanNameSuffix: '7#5 (aug7)', shortSuffix: ' 7#5', americanShortSuffix: '7#5',
    subtitle: 'dominante aumentado', formula: '1 - 3 - #5 - b7',
    intervals: [0, 4, 8, 10], requiredIntervals: [0, 4, 8, 10], intervalSpecs: [I.R, I.M3, I.s5, I.m7],
  },
  {
    id: '7b5', category: 'sextas_septimas',
    nameSuffix: '7b5', americanNameSuffix: '7b5', shortSuffix: ' 7b5', americanShortSuffix: '7b5',
    subtitle: 'dominante con 5.ª bemol', formula: '1 - 3 - b5 - b7',
    intervals: [0, 4, 6, 10], requiredIntervals: [0, 4, 6, 10], intervalSpecs: [I.R, I.M3, I.b5, I.m7], preferFlat: true,
  },
  {
    id: 'maj7b5', category: 'sextas_septimas',
    nameSuffix: 'maj7b5', americanNameSuffix: 'maj7b5', shortSuffix: ' maj7b5', americanShortSuffix: 'maj7b5',
    subtitle: '7.ª mayor con 5.ª bemol', formula: '1 - 3 - b5 - 7',
    intervals: [0, 4, 6, 11], requiredIntervals: [0, 4, 6, 11], intervalSpecs: [I.R, I.M3, I.b5, I.M7], preferFlat: true,
  },
  {
    id: 'dimMaj7', category: 'sextas_septimas',
    nameSuffix: 'dim(maj7)', americanNameSuffix: 'dim(maj7)', shortSuffix: '°(maj7)', americanShortSuffix: 'dimMaj7',
    subtitle: 'disminuido con 7.ª mayor', formula: '1 - b3 - b5 - 7',
    intervals: [0, 3, 6, 11], requiredIntervals: [0, 3, 6, 11], intervalSpecs: [I.R, I.m3, I.b5, I.M7], preferFlat: true,
  },

  // === 4. EXTENSIONES MAYORES Y MENORES (16) ===
  {
    id: '9', category: 'tensiones',
    nameSuffix: '9', americanNameSuffix: '9', shortSuffix: '9', americanShortSuffix: '9',
    subtitle: 'dominante con 9.ª', formula: '1 - 3 - 5 - b7 - 9',
    intervals: [0, 4, 7, 10, 2], requiredIntervals: [0, 4, 10, 2], intervalSpecs: [I.R, I.M3, I.P5, I.m7, I.M9], preferFlat: true,
  },
  {
    id: 'maj9', category: 'tensiones',
    nameSuffix: 'maj9', americanNameSuffix: 'maj9', shortSuffix: ' maj9', americanShortSuffix: 'maj9',
    subtitle: '7.ª mayor + 9.ª', formula: '1 - 3 - 5 - 7 - 9',
    intervals: [0, 4, 7, 11, 2], requiredIntervals: [0, 4, 11, 2], intervalSpecs: [I.R, I.M3, I.P5, I.M7, I.M9],
  },
  {
    id: 'm9', category: 'tensiones',
    nameSuffix: 'm9', americanNameSuffix: 'm9', shortSuffix: 'm9', americanShortSuffix: 'm9',
    subtitle: 'menor con 7.ª + 9.ª', formula: '1 - b3 - 5 - b7 - 9',
    intervals: [0, 3, 7, 10, 2], requiredIntervals: [0, 3, 10, 2], intervalSpecs: [I.R, I.m3, I.P5, I.m7, I.M9], preferFlat: true,
  },
  {
    id: '11', category: 'tensiones',
    nameSuffix: '11', americanNameSuffix: '11', shortSuffix: ' 11', americanShortSuffix: '11',
    subtitle: 'dominante sin 3.ª: 9.ª y 11.ª', formula: '1 - 5 - b7 - 9 - 11',
    intervals: [0, 7, 10, 2, 5], requiredIntervals: [0, 10, 2, 5], intervalSpecs: [I.R, I.P5, I.m7, I.M9, I.P11], preferFlat: true,
  },
  {
    id: '13', category: 'tensiones',
    nameSuffix: '13', americanNameSuffix: '13', shortSuffix: ' 13', americanShortSuffix: '13',
    subtitle: 'dominante con 13.ª', formula: '1 - 3 - 5 - b7 - 9 - 13',
    intervals: [0, 4, 7, 10, 2, 9], requiredIntervals: [0, 4, 10, 9], intervalSpecs: [I.R, I.M3, I.P5, I.m7, I.M9, I.M13], preferFlat: true,
  },
  {
    id: 'm11', category: 'tensiones',
    nameSuffix: 'm11', americanNameSuffix: 'm11', shortSuffix: 'm11', americanShortSuffix: 'm11',
    subtitle: 'menor con 7.ª y 11.ª (neo-soul/jazz)', formula: '1 - b3 - 5 - b7 - 9 - 11',
    intervals: [0, 3, 7, 10, 2, 5], requiredIntervals: [0, 3, 10, 5], intervalSpecs: [I.R, I.m3, I.P5, I.m7, I.M9, I.P11], preferFlat: true,
  },
  {
    id: 'm13', category: 'tensiones',
    nameSuffix: 'm13', americanNameSuffix: 'm13', shortSuffix: 'm13', americanShortSuffix: 'm13',
    subtitle: 'menor con 7.ª y 13.ª (color dórico)', formula: '1 - b3 - 5 - b7 - 9 - 13',
    intervals: [0, 3, 7, 10, 2, 9], requiredIntervals: [0, 3, 10, 9], intervalSpecs: [I.R, I.m3, I.P5, I.m7, I.M9, I.M13], preferFlat: true,
  },
  {
    id: 'mMaj9', category: 'tensiones',
    nameSuffix: 'm(maj9)', americanNameSuffix: 'm(maj9)', shortSuffix: 'm(maj9)', americanShortSuffix: 'mMaj9',
    subtitle: 'menor 7.ª mayor + 9.ª (cinematográfico)', formula: '1 - b3 - 5 - 7 - 9',
    intervals: [0, 3, 7, 11, 2], requiredIntervals: [0, 3, 11, 2], intervalSpecs: [I.R, I.m3, I.P5, I.M7, I.M9], preferFlat: true,
  },
  {
    id: 'mMaj11', category: 'tensiones',
    nameSuffix: 'm(maj11)', americanNameSuffix: 'm(maj11)', shortSuffix: 'm(maj11)', americanShortSuffix: 'mMaj11',
    subtitle: 'menor 7.ª mayor + 11.ª', formula: '1 - b3 - 5 - 7 - 9 - 11',
    intervals: [0, 3, 7, 11, 2, 5], requiredIntervals: [0, 3, 11, 5], intervalSpecs: [I.R, I.m3, I.P5, I.M7, I.M9, I.P11], preferFlat: true,
  },
  {
    id: 'mMaj13', category: 'tensiones',
    nameSuffix: 'm(maj13)', americanNameSuffix: 'm(maj13)', shortSuffix: 'm(maj13)', americanShortSuffix: 'mMaj13',
    subtitle: 'menor 7.ª mayor + 13.ª', formula: '1 - b3 - 5 - 7 - 9 - 13',
    intervals: [0, 3, 7, 11, 2, 9], requiredIntervals: [0, 3, 11, 9], intervalSpecs: [I.R, I.m3, I.P5, I.M7, I.M9, I.M13], preferFlat: true,
  },
  {
    id: 'm9b5', category: 'tensiones',
    nameSuffix: 'm9b5', americanNameSuffix: 'm9b5', shortSuffix: 'm9b5', americanShortSuffix: 'm9b5',
    subtitle: 'semidisminuido con 9.ª natural', formula: '1 - b3 - b5 - b7 - 9',
    intervals: [0, 3, 6, 10, 2], requiredIntervals: [0, 3, 6, 10, 2], intervalSpecs: [I.R, I.m3, I.b5, I.m7, I.M9], preferFlat: true,
  },
  {
    id: 'm11b5', category: 'tensiones',
    nameSuffix: 'm11b5', americanNameSuffix: 'm11b5', shortSuffix: 'm11b5', americanShortSuffix: 'm11b5',
    subtitle: 'semidisminuido con 11.ª', formula: '1 - b3 - b5 - b7 - 11',
    intervals: [0, 3, 6, 10, 5], requiredIntervals: [0, 3, 6, 10, 5], intervalSpecs: [I.R, I.m3, I.b5, I.m7, I.P11], preferFlat: true,
  },
  {
    id: 'maj7#11', category: 'tensiones',
    nameSuffix: 'maj7#11', americanNameSuffix: 'maj7#11', shortSuffix: ' maj7#11', americanShortSuffix: 'maj7#11',
    subtitle: 'acorde lidio (7.ª mayor + #11)', formula: '1 - 3 - 5 - 7 - #11',
    intervals: [0, 4, 7, 11, 6], requiredIntervals: [0, 4, 11, 6], intervalSpecs: [I.R, I.M3, I.P5, I.M7, I.s11],
  },
  {
    id: 'maj9#11', category: 'tensiones',
    nameSuffix: 'maj9#11', americanNameSuffix: 'maj9#11', shortSuffix: ' maj9#11', americanShortSuffix: 'maj9#11',
    subtitle: 'lidio extendido (9.ª + #11)', formula: '1 - 3 - 5 - 7 - 9 - #11',
    intervals: [0, 4, 7, 11, 2, 6], requiredIntervals: [0, 4, 11, 2, 6], intervalSpecs: [I.R, I.M3, I.P5, I.M7, I.M9, I.s11],
  },
  {
    id: 'maj13', category: 'tensiones',
    nameSuffix: 'maj13', americanNameSuffix: 'maj13', shortSuffix: ' maj13', americanShortSuffix: 'maj13',
    subtitle: 'mayor 7.ª + 13.ª (jazz/bossa)', formula: '1 - 3 - 5 - 7 - 9 - 13',
    intervals: [0, 4, 7, 11, 2, 9], requiredIntervals: [0, 4, 11, 9], intervalSpecs: [I.R, I.M3, I.P5, I.M7, I.M9, I.M13],
  },
  {
    id: 'maj13#11', category: 'tensiones',
    nameSuffix: 'maj13#11', americanNameSuffix: 'maj13#11', shortSuffix: ' maj13#11', americanShortSuffix: 'maj13#11',
    subtitle: 'lidio completo con 13.ª y #11', formula: '1 - 3 - 5 - 7 - 9 - #11 - 13',
    intervals: [0, 4, 7, 11, 2, 6, 9], requiredIntervals: [0, 4, 11, 6, 9], intervalSpecs: [I.R, I.M3, I.P5, I.M7, I.M9, I.s11, I.M13],
  },

  // === 5. DOMINANTES ALTERADOS (15) ===
  {
    id: '7b9', category: 'alterados',
    nameSuffix: '7b9', americanNameSuffix: '7b9', shortSuffix: ' 7b9', americanShortSuffix: '7b9',
    subtitle: 'dominante con novena menor', formula: '1 - 3 - 5 - b7 - b9',
    intervals: [0, 4, 7, 10, 1], requiredIntervals: [0, 4, 10, 1], intervalSpecs: [I.R, I.M3, I.P5, I.m7, I.b2], preferFlat: true,
  },
  {
    id: '7#9', category: 'alterados',
    nameSuffix: '7#9', americanNameSuffix: '7#9 (Hendrix)', shortSuffix: ' 7#9', americanShortSuffix: '7#9',
    subtitle: 'dominante #9 ("acorde Hendrix")', formula: '1 - 3 - 5 - b7 - #9',
    intervals: [0, 4, 7, 10, 3], requiredIntervals: [0, 4, 10, 3], intervalSpecs: [I.R, I.M3, I.P5, I.m7, I.s9],
  },
  {
    id: '7#11', category: 'alterados',
    nameSuffix: '7#11', americanNameSuffix: '7#11', shortSuffix: ' 7#11', americanShortSuffix: '7#11',
    subtitle: 'dominante lidio (b7 + #11)', formula: '1 - 3 - 5 - b7 - #11',
    intervals: [0, 4, 7, 10, 6], requiredIntervals: [0, 4, 10, 6], intervalSpecs: [I.R, I.M3, I.P5, I.m7, I.s11],
  },
  {
    id: '7b13', category: 'alterados',
    nameSuffix: '7b13', americanNameSuffix: '7b13', shortSuffix: ' 7b13', americanShortSuffix: '7b13',
    subtitle: 'dominante con treceava bemol', formula: '1 - 3 - 5 - b7 - b13',
    intervals: [0, 4, 7, 10, 8], requiredIntervals: [0, 4, 10, 8], intervalSpecs: [I.R, I.M3, I.P5, I.m7, I.b13], preferFlat: true,
  },
  {
    id: '7alt', category: 'alterados',
    nameSuffix: '7alt', americanNameSuffix: '7alt', shortSuffix: ' 7alt', americanShortSuffix: '7alt',
    subtitle: 'dominante alterado (#9 + b13)', formula: '1 - 3 - b7 - #9 - b13',
    intervals: [0, 4, 10, 3, 8], requiredIntervals: [0, 4, 10, 3, 8], intervalSpecs: [I.R, I.M3, I.m7, I.s9, I.b13], preferFlat: true,
  },
  {
    id: '7b9b5', category: 'alterados',
    nameSuffix: '7b9b5', americanNameSuffix: '7b9b5', shortSuffix: ' 7b9b5', americanShortSuffix: '7b9b5',
    subtitle: 'dominante alterado b9 y b5', formula: '1 - 3 - b5 - b7 - b9',
    intervals: [0, 4, 6, 10, 1], requiredIntervals: [0, 4, 6, 10, 1], intervalSpecs: [I.R, I.M3, I.b5, I.m7, I.b2], preferFlat: true,
  },
  {
    id: '7#9b5', category: 'alterados',
    nameSuffix: '7#9b5', americanNameSuffix: '7#9b5', shortSuffix: ' 7#9b5', americanShortSuffix: '7#9b5',
    subtitle: 'dominante alterado #9 y b5', formula: '1 - 3 - b5 - b7 - #9',
    intervals: [0, 4, 6, 10, 3], requiredIntervals: [0, 4, 6, 10, 3], intervalSpecs: [I.R, I.M3, I.b5, I.m7, I.s9], preferFlat: true,
  },
  {
    id: '7b9#5', category: 'alterados',
    nameSuffix: '7b9#5', americanNameSuffix: '7b9#5', shortSuffix: ' 7b9#5', americanShortSuffix: '7b9#5',
    subtitle: 'dominante alterado b9 y #5', formula: '1 - 3 - #5 - b7 - b9',
    intervals: [0, 4, 8, 10, 1], requiredIntervals: [0, 4, 8, 10, 1], intervalSpecs: [I.R, I.M3, I.s5, I.m7, I.b2], preferFlat: true,
  },
  {
    id: '7#9#5', category: 'alterados',
    nameSuffix: '7#9#5', americanNameSuffix: '7#9#5', shortSuffix: ' 7#9#5', americanShortSuffix: '7#9#5',
    subtitle: 'dominante alterado #9 y #5', formula: '1 - 3 - #5 - b7 - #9',
    intervals: [0, 4, 8, 10, 3], requiredIntervals: [0, 4, 8, 10, 3], intervalSpecs: [I.R, I.M3, I.s5, I.m7, I.s9],
  },
  {
    id: '9b5', category: 'alterados',
    nameSuffix: '9b5', americanNameSuffix: '9b5', shortSuffix: ' 9b5', americanShortSuffix: '9b5',
    subtitle: 'dominante 9 con 5.ª bemol', formula: '1 - 3 - b5 - b7 - 9',
    intervals: [0, 4, 6, 10, 2], requiredIntervals: [0, 4, 6, 10, 2], intervalSpecs: [I.R, I.M3, I.b5, I.m7, I.M9], preferFlat: true,
  },
  {
    id: '9#5', category: 'alterados',
    nameSuffix: '9#5', americanNameSuffix: '9#5', shortSuffix: ' 9#5', americanShortSuffix: '9#5',
    subtitle: 'dominante 9 aumentado', formula: '1 - 3 - #5 - b7 - 9',
    intervals: [0, 4, 8, 10, 2], requiredIntervals: [0, 4, 8, 10, 2], intervalSpecs: [I.R, I.M3, I.s5, I.m7, I.M9],
  },
  {
    id: '9#11', category: 'alterados',
    nameSuffix: '9#11', americanNameSuffix: '9#11', shortSuffix: ' 9#11', americanShortSuffix: '9#11',
    subtitle: 'dominante lidio con 9.ª y #11', formula: '1 - 3 - 5 - b7 - 9 - #11',
    intervals: [0, 4, 7, 10, 2, 6], requiredIntervals: [0, 4, 10, 2, 6], intervalSpecs: [I.R, I.M3, I.P5, I.m7, I.M9, I.s11],
  },
  {
    id: '13b9', category: 'alterados',
    nameSuffix: '13b9', americanNameSuffix: '13b9', shortSuffix: ' 13b9', americanShortSuffix: '13b9',
    subtitle: 'dominante 13 con novena menor', formula: '1 - 3 - 5 - b7 - b9 - 13',
    intervals: [0, 4, 7, 10, 1, 9], requiredIntervals: [0, 4, 10, 1, 9], intervalSpecs: [I.R, I.M3, I.P5, I.m7, I.b2, I.M13], preferFlat: true,
  },
  {
    id: '13#9', category: 'alterados',
    nameSuffix: '13#9', americanNameSuffix: '13#9', shortSuffix: ' 13#9', americanShortSuffix: '13#9',
    subtitle: 'dominante 13 con #9 (jazz/funk)', formula: '1 - 3 - 5 - b7 - #9 - 13',
    intervals: [0, 4, 7, 10, 3, 9], requiredIntervals: [0, 4, 10, 3, 9], intervalSpecs: [I.R, I.M3, I.P5, I.m7, I.s9, I.M13],
  },
  {
    id: '13#11', category: 'alterados',
    nameSuffix: '13#11', americanNameSuffix: '13#11', shortSuffix: ' 13#11', americanShortSuffix: '13#11',
    subtitle: 'dominante lidio 13', formula: '1 - 3 - 5 - b7 - #11 - 13',
    intervals: [0, 4, 7, 10, 6, 9], requiredIntervals: [0, 4, 10, 6, 9], intervalSpecs: [I.R, I.M3, I.P5, I.m7, I.s11, I.M13],
  },

  // === 6. INVERSIONES (16) ===
  {
    id: 'inv1_mayor', category: 'inversiones',
    nameSuffix: '1.ª inv.', americanNameSuffix: '1st inv.', shortSuffix: '/3', americanShortSuffix: '/3',
    subtitle: '1.ª inversión mayor (3.ª en el bajo)', formula: '3 - 5 - 1',
    intervals: [0, 4, 7], requiredIntervals: [0, 4, 7], intervalSpecs: [I.M3, I.P5, I.R], bassInterval: 4,
  },
  {
    id: 'inv2_mayor', category: 'inversiones',
    nameSuffix: '2.ª inv.', americanNameSuffix: '2nd inv.', shortSuffix: '/5', americanShortSuffix: '/5',
    subtitle: '2.ª inversión mayor (5.ª en el bajo)', formula: '5 - 1 - 3',
    intervals: [0, 4, 7], requiredIntervals: [0, 4, 7], intervalSpecs: [I.P5, I.R, I.M3], bassInterval: 7,
  },
  {
    id: 'inv1_menor', category: 'inversiones',
    nameSuffix: 'm 1.ª inv.', americanNameSuffix: 'm 1st inv.', shortSuffix: 'm/b3', americanShortSuffix: 'm/b3',
    subtitle: '1.ª inversión menor (b3 en el bajo)', formula: 'b3 - 5 - 1',
    intervals: [0, 3, 7], requiredIntervals: [0, 3, 7], intervalSpecs: [I.m3, I.P5, I.R], bassInterval: 3, preferFlat: true,
  },
  {
    id: 'inv2_menor', category: 'inversiones',
    nameSuffix: 'm 2.ª inv.', americanNameSuffix: 'm 2nd inv.', shortSuffix: 'm/5', americanShortSuffix: 'm/5',
    subtitle: '2.ª inversión menor (5.ª en el bajo)', formula: '5 - 1 - b3',
    intervals: [0, 3, 7], requiredIntervals: [0, 3, 7], intervalSpecs: [I.P5, I.R, I.m3], bassInterval: 7, preferFlat: true,
  },
  {
    id: 'inv1_dim', category: 'inversiones',
    nameSuffix: 'dim 1.ª inv.', americanNameSuffix: 'dim 1st inv.', shortSuffix: '°/b3', americanShortSuffix: 'dim/b3',
    subtitle: '1.ª inversión disminuida (b3 en bajo)', formula: 'b3 - b5 - 1',
    intervals: [0, 3, 6], requiredIntervals: [0, 3, 6], intervalSpecs: [I.m3, I.b5, I.R], bassInterval: 3, preferFlat: true,
  },
  {
    id: 'inv2_dim', category: 'inversiones',
    nameSuffix: 'dim 2.ª inv.', americanNameSuffix: 'dim 2nd inv.', shortSuffix: '°/b5', americanShortSuffix: 'dim/b5',
    subtitle: '2.ª inversión disminuida (b5 en bajo)', formula: 'b5 - 1 - b3',
    intervals: [0, 3, 6], requiredIntervals: [0, 3, 6], intervalSpecs: [I.b5, I.R, I.m3], bassInterval: 6, preferFlat: true,
  },
  {
    id: 'inv1_aug', category: 'inversiones',
    nameSuffix: 'aug 1.ª inv.', americanNameSuffix: 'aug 1st inv.', shortSuffix: '+/3', americanShortSuffix: 'aug/3',
    subtitle: '1.ª inversión aumentada (3.ª en bajo)', formula: '3 - #5 - 1',
    intervals: [0, 4, 8], requiredIntervals: [0, 4, 8], intervalSpecs: [I.M3, I.s5, I.R], bassInterval: 4,
  },
  {
    id: 'inv1_maj7', category: 'inversiones',
    nameSuffix: 'maj7 1.ª inv.', americanNameSuffix: 'maj7 1st inv.', shortSuffix: ' maj7/3', americanShortSuffix: 'maj7/3',
    subtitle: '1.ª inversión maj7 (3.ª en el bajo)', formula: '3 - 5 - 7 - 1',
    intervals: [0, 4, 7, 11], requiredIntervals: [0, 4, 11], intervalSpecs: [I.M3, I.P5, I.M7, I.R], bassInterval: 4,
  },
  {
    id: 'inv2_maj7', category: 'inversiones',
    nameSuffix: 'maj7 2.ª inv.', americanNameSuffix: 'maj7 2nd inv.', shortSuffix: ' maj7/5', americanShortSuffix: 'maj7/5',
    subtitle: '2.ª inversión maj7 (5.ª en el bajo)', formula: '5 - 7 - 1 - 3',
    intervals: [0, 4, 7, 11], requiredIntervals: [0, 4, 7, 11], intervalSpecs: [I.P5, I.M7, I.R, I.M3], bassInterval: 7,
  },
  {
    id: 'inv3_maj7', category: 'inversiones',
    nameSuffix: 'maj7 3.ª inv.', americanNameSuffix: 'maj7 3rd inv.', shortSuffix: ' maj7/7', americanShortSuffix: 'maj7/7',
    subtitle: '3.ª inversión maj7 (7.ª en el bajo)', formula: '7 - 1 - 3 - 5',
    intervals: [0, 4, 7, 11], requiredIntervals: [0, 4, 11], intervalSpecs: [I.M7, I.R, I.M3, I.P5], bassInterval: 11,
  },
  {
    id: 'inv1_7', category: 'inversiones',
    nameSuffix: '7 1.ª inv.', americanNameSuffix: '7 1st inv.', shortSuffix: '7/3', americanShortSuffix: '7/3',
    subtitle: '1.ª inversión dominante (3.ª en bajo)', formula: '3 - 5 - b7 - 1',
    intervals: [0, 4, 7, 10], requiredIntervals: [0, 4, 10], intervalSpecs: [I.M3, I.P5, I.m7, I.R], bassInterval: 4, preferFlat: true,
  },
  {
    id: 'inv2_7', category: 'inversiones',
    nameSuffix: '7 2.ª inv.', americanNameSuffix: '7 2nd inv.', shortSuffix: '7/5', americanShortSuffix: '7/5',
    subtitle: '2.ª inversión dominante (5.ª en bajo)', formula: '5 - b7 - 1 - 3',
    intervals: [0, 4, 7, 10], requiredIntervals: [0, 4, 7, 10], intervalSpecs: [I.P5, I.m7, I.R, I.M3], bassInterval: 7, preferFlat: true,
  },
  {
    id: 'inv3_7', category: 'inversiones',
    nameSuffix: '7 3.ª inv.', americanNameSuffix: '7 3rd inv.', shortSuffix: '7/b7', americanShortSuffix: '7/b7',
    subtitle: '3.ª inversión dominante (b7 en bajo)', formula: 'b7 - 1 - 3 - 5',
    intervals: [0, 4, 7, 10], requiredIntervals: [0, 4, 10], intervalSpecs: [I.m7, I.R, I.M3, I.P5], bassInterval: 10, preferFlat: true,
  },
  {
    id: 'inv1_m7', category: 'inversiones',
    nameSuffix: 'm7 1.ª inv.', americanNameSuffix: 'm7 1st inv.', shortSuffix: 'm7/b3', americanShortSuffix: 'm7/b3',
    subtitle: '1.ª inversión m7 (b3 en el bajo)', formula: 'b3 - 5 - b7 - 1',
    intervals: [0, 3, 7, 10], requiredIntervals: [0, 3, 10], intervalSpecs: [I.m3, I.P5, I.m7, I.R], bassInterval: 3, preferFlat: true,
  },
  {
    id: 'inv2_m7', category: 'inversiones',
    nameSuffix: 'm7 2.ª inv.', americanNameSuffix: 'm7 2nd inv.', shortSuffix: 'm7/5', americanShortSuffix: 'm7/5',
    subtitle: '2.ª inversión m7 (5.ª en el bajo)', formula: '5 - b7 - 1 - b3',
    intervals: [0, 3, 7, 10], requiredIntervals: [0, 3, 7, 10], intervalSpecs: [I.P5, I.m7, I.R, I.m3], bassInterval: 7, preferFlat: true,
  },
  {
    id: 'inv3_m7', category: 'inversiones',
    nameSuffix: 'm7 3.ª inv.', americanNameSuffix: 'm7 3rd inv.', shortSuffix: 'm7/b7', americanShortSuffix: 'm7/b7',
    subtitle: '3.ª inversión m7 (b7 en el bajo)', formula: 'b7 - 1 - b3 - 5',
    intervals: [0, 3, 7, 10], requiredIntervals: [0, 3, 10], intervalSpecs: [I.m7, I.R, I.m3, I.P5], bassInterval: 10, preferFlat: true,
  },
];

export const QUALITY_META_MAP: Record<ChordQualityId, QualityMeta> = Object.fromEntries(
  CHORD_QUALITIES.map((q) => [q.id, q])
) as Record<ChordQualityId, QualityMeta>;

export const CHORD_CATEGORIES: { id: ChordCategory | 'all'; label: string }[] = [
  { id: 'all', label: \`Todas (\${CHORD_QUALITIES.length})\` },
  { id: 'triadas', label: 'Tríadas / Díadas' },
  { id: 'suspendidos', label: 'Sus / Add / 5' },
  { id: 'sextas_septimas', label: 'Sextas y 7.ª' },
  { id: 'tensiones', label: 'Novenas / 11 / 13' },
  { id: 'alterados', label: 'Alterados' },
  { id: 'inversiones', label: 'Inversiones' },
];

interface RawVoicing {
  frets: (number | null)[];
  fingers: (number | null)[];
  barre?: ChordBarre;
  subtitle?: string;
}

// Verified canonical open & iconic voicings for Standard Tuning (E A D G B e)
const EXACT_OPEN_VOICINGS: Record<string, RawVoicing> = {
  // === MAYOR ===
  '0-mayor': { frets: [null, 3, 2, 0, 1, 0], fingers: [null, 3, 2, null, 1, null], subtitle: 'mayor, acorde abierto' },
  '2-mayor': { frets: [null, null, 0, 2, 3, 2], fingers: [null, null, null, 1, 3, 2], subtitle: 'mayor, acorde abierto' },
  '4-mayor': { frets: [0, 2, 2, 1, 0, 0], fingers: [null, 2, 3, 1, null, null], subtitle: 'mayor, acorde abierto' },
  '5-mayor': { frets: [1, 3, 3, 2, 1, 1], fingers: [1, 3, 4, 2, 1, 1], barre: { fret: 1, fromString: 0, toString: 5, finger: 1 }, subtitle: 'cejilla, forma de Mi' },
  '7-mayor': { frets: [3, 2, 0, 0, 0, 3], fingers: [2, 1, null, null, null, 3], subtitle: 'mayor, acorde abierto' },
  '9-mayor': { frets: [null, 0, 2, 2, 2, 0], fingers: [null, null, 1, 2, 3, null], subtitle: 'mayor, acorde abierto' },

  // === MENOR ===
  '2-menor': { frets: [null, null, 0, 2, 3, 1], fingers: [null, null, null, 2, 3, 1], subtitle: 'menor, acorde abierto' },
  '4-menor': { frets: [0, 2, 2, 0, 0, 0], fingers: [null, 2, 3, null, null, null], subtitle: 'menor, acorde abierto' },
  '9-menor': { frets: [null, 0, 2, 2, 1, 0], fingers: [null, null, 2, 3, 1, null], subtitle: 'menor, acorde abierto' },

  // === DISMINUIDO ===
  '2-dim': { frets: [null, null, 0, 1, 3, 1], fingers: [null, null, null, 1, 3, 1], barre: { fret: 1, fromString: 3, toString: 5, finger: 1 } },
  '11-dim': { frets: [null, 2, 3, 4, 3, null], fingers: [null, 1, 2, 4, 3, null] },
  '6-dim': { frets: [2, 3, 4, 2, null, null], fingers: [1, 2, 4, 1, null, null] },

  // === AUMENTADO ===
  '0-aug': { frets: [null, 3, 2, 1, 1, 0], fingers: [null, 3, 2, 1, 1, null], barre: { fret: 1, fromString: 3, toString: 4, finger: 1 } },
  '2-aug': { frets: [null, null, 0, 3, 3, 2], fingers: [null, null, null, 3, 4, 2] },
  '3-aug': { frets: [null, null, 1, 0, 0, null], fingers: [null, null, 1, null, null, null] },
  '4-aug': { frets: [0, 3, 2, 1, 1, 0], fingers: [null, 3, 2, 1, 1, null], barre: { fret: 1, fromString: 3, toString: 4, finger: 1 } },

  // === SUS2 / SUS4 / ADD9 / ADD4 / MADD9 ===
  '0-sus2': { frets: [null, 3, 0, 0, 1, 3], fingers: [null, 2, null, null, 1, 3] },
  '2-sus2': { frets: [null, null, 0, 2, 3, 0], fingers: [null, null, null, 1, 2, null] },
  '4-sus2': { frets: [0, 2, 4, 4, 0, 0], fingers: [null, 1, 3, 4, null, null] },
  '7-sus2': { frets: [3, 0, 0, 0, 3, 3], fingers: [2, null, null, null, 3, 4] },
  '9-sus2': { frets: [null, 0, 2, 2, 0, 0], fingers: [null, null, 1, 2, null, null] },

  '0-sus4': { frets: [null, 3, 3, 0, 1, 3], fingers: [null, 2, 3, null, 1, 4] },
  '2-sus4': { frets: [null, null, 0, 2, 3, 3], fingers: [null, null, null, 1, 2, 3] },
  '4-sus4': { frets: [0, 2, 2, 2, 0, 0], fingers: [null, 1, 2, 3, null, null] },
  '5-sus4': { frets: [1, 1, 3, 3, 1, 1], fingers: [1, 1, 2, 3, 1, 1], barre: { fret: 1, fromString: 0, toString: 5, finger: 1 } },
  '7-sus4': { frets: [3, 3, 0, 0, 1, 3], fingers: [2, 3, null, null, 1, 4] },
  '9-sus4': { frets: [null, 0, 2, 2, 3, 0], fingers: [null, null, 1, 2, 3, null] },

  '0-add9': { frets: [null, 3, 2, 0, 3, 0], fingers: [null, 2, 1, null, 3, null] },
  '4-add9': { frets: [0, 2, 4, 1, 0, 0], fingers: [null, 2, 4, 1, null, null] },
  '7-add9': { frets: [3, 2, 0, 2, 0, 3], fingers: [2, 1, null, 3, null, 4] },
  '9-add9': { frets: [null, 0, 2, 4, 2, 0], fingers: [null, null, 1, 4, 2, null] },

  // Fixed Mi add4 (contains G# = major 3rd + A = 4th!)
  '0-add4': { frets: [null, 3, 3, 0, 1, 0], fingers: [null, 2, 3, null, 1, null] },
  '4-add4': { frets: [0, 0, 2, 1, 0, 0], fingers: [null, null, 2, 1, null, null] },
  '9-add4': { frets: [null, 0, 0, 2, 2, 0], fingers: [null, null, null, 1, 2, null] },

  '4-madd9': { frets: [0, 2, 4, 0, 0, 0], fingers: [null, 1, 3, null, null, null] },
  '9-madd9': { frets: [null, 0, 2, 4, 1, 0], fingers: [null, null, 2, 4, 1, null] },
  '2-madd9': { frets: [null, null, 0, 2, 3, 0], fingers: [null, null, null, 1, 2, null] }, // wait D-A-D-E omits F! Remove this, let solver find [null, null, 0, 2, 1, 0]? No, F is fret 1 on e1, E is fret 2 on D4 -> [null, 5, 3, 2, 3, 0] or solver!

  // === QUINTAS (POWER CHORDS) ===
  '0-5': { frets: [null, 3, 5, 5, null, null], fingers: [null, 1, 3, 4, null, null] },
  '2-5': { frets: [null, null, 0, 2, 3, null], fingers: [null, null, null, 1, 3, null] },
  '4-5': { frets: [0, 2, 2, null, null, null], fingers: [null, 1, 2, null, null, null] },
  '5-5': { frets: [1, 3, 3, null, null, null], fingers: [1, 3, 4, null, null, null] },
  '7-5': { frets: [3, 5, 5, null, null, null], fingers: [1, 3, 4, null, null, null] },
  '9-5': { frets: [null, 0, 2, 2, null, null], fingers: [null, null, 1, 2, null, null] },

  // === SEXTAS ===
  '0-6': { frets: [null, 3, 2, 2, 1, 0], fingers: [null, 4, 2, 3, 1, null] },
  '2-6': { frets: [null, null, 0, 2, 0, 2], fingers: [null, null, null, 1, null, 2] },
  '4-6': { frets: [0, 2, 2, 1, 2, 0], fingers: [null, 2, 3, 1, 4, null] },
  '5-6': { frets: [null, null, 3, 2, 3, 1], fingers: [null, null, 3, 2, 4, 1] },
  '7-6': { frets: [3, 2, 0, 0, 0, 0], fingers: [2, 1, null, null, null, null] },
  '9-6': { frets: [null, 0, 2, 2, 2, 2], fingers: [null, null, 1, 1, 1, 1], barre: { fret: 2, fromString: 2, toString: 5, finger: 1 } },

  '0-m6': { frets: [null, 3, 1, 2, 1, null], fingers: [null, 4, 1, 3, 2, null] },
  '2-m6': { frets: [null, null, 0, 2, 0, 1], fingers: [null, null, null, 2, null, 1] },
  '4-m6': { frets: [0, 2, 2, 0, 2, 0], fingers: [null, 1, 2, null, 3, null] },
  '9-m6': { frets: [null, 0, 2, 2, 1, 2], fingers: [null, null, 2, 3, 1, 4] },

  // === SÉPTIMAS ===
  '0-maj7': { frets: [null, 3, 2, 0, 0, 0], fingers: [null, 3, 2, null, null, null] },
  '2-maj7': { frets: [null, null, 0, 2, 2, 2], fingers: [null, null, null, 1, 2, 3] },
  '4-maj7': { frets: [0, 2, 1, 1, 0, 0], fingers: [null, 3, 1, 2, null, null] },
  '5-maj7': { frets: [null, null, 3, 2, 1, 0], fingers: [null, null, 3, 2, 1, null] },
  '7-maj7': { frets: [3, 2, 0, 0, 0, 2], fingers: [3, 1, null, null, null, 2] },
  '9-maj7': { frets: [null, 0, 2, 1, 2, 0], fingers: [null, null, 2, 1, 3, null] },

  '2-m7': { frets: [null, null, 0, 2, 1, 1], fingers: [null, null, null, 2, 1, 1], barre: { fret: 1, fromString: 4, toString: 5, finger: 1 } },
  '4-m7': { frets: [0, 2, 0, 0, 0, 0], fingers: [null, 2, null, null, null, null] },
  '9-m7': { frets: [null, 0, 2, 0, 1, 0], fingers: [null, null, 2, null, 1, null] },
  '11-m7': { frets: [null, 2, 0, 2, 0, 2], fingers: [null, 1, null, 2, null, 3] },

  '0-7': { frets: [null, 3, 2, 3, 1, 0], fingers: [null, 3, 2, 4, 1, null] },
  '2-7': { frets: [null, null, 0, 2, 1, 2], fingers: [null, null, null, 2, 1, 3] },
  '4-7': { frets: [0, 2, 0, 1, 0, 0], fingers: [null, 2, null, 1, null, null] },
  '5-7': { frets: [1, 3, 1, 2, 1, 1], fingers: [1, 3, 1, 2, 1, 1], barre: { fret: 1, fromString: 0, toString: 5, finger: 1 } },
  '7-7': { frets: [3, 2, 0, 0, 0, 1], fingers: [3, 2, null, null, null, 1] },
  '9-7': { frets: [null, 0, 2, 0, 2, 0], fingers: [null, null, 1, null, 2, null] },
  '11-7': { frets: [null, 2, 1, 2, 0, 2], fingers: [null, 2, 1, 3, null, 4] },

  '11-m7b5': { frets: [null, 2, 3, 2, 3, null], fingers: [null, 1, 3, 2, 4, null] },
  '2-m7b5': { frets: [null, null, 0, 1, 1, 1], fingers: [null, null, null, 1, 1, 1], barre: { fret: 1, fromString: 3, toString: 5, finger: 1 } },
  '9-m7b5': { frets: [null, 0, 1, 0, 1, null], fingers: [null, null, 1, null, 2, null] },

  // === mMaj7 & HENDRIX 7#9 ICONIC OPEN ===
  '4-mMaj7': { frets: [0, 2, 1, 0, 0, 0], fingers: [null, 2, 1, null, null, null] },
  '9-mMaj7': { frets: [null, 0, 2, 1, 1, 0], fingers: [null, null, 3, 1, 2, null] },
  '2-mMaj7': { frets: [null, null, 0, 2, 2, 1], fingers: [null, null, null, 2, 3, 1] },
  '4-7#9': { frets: [0, 7, 6, 7, 8, null], fingers: [null, 2, 1, 3, 4, null], subtitle: 'acorde Hendrix abierto' },

  // === NOVENAS & TENSIONES OPEN ===
  '0-9': { frets: [null, 3, 2, 3, 3, null], fingers: [null, 2, 1, 3, 4, null] },
  '0-maj9': { frets: [null, 3, 2, 4, 3, 0], fingers: [null, 2, 1, 4, 3, null] },
  '0-m9': { frets: [null, 3, 1, 3, 3, null], fingers: [null, 2, 1, 3, 4, null] },
  '0-6/9': { frets: [null, 3, 2, 2, 3, 3], fingers: [null, 2, 1, 1, 3, 4] },
  '4-9': { frets: [0, 2, 0, 1, 0, 2], fingers: [null, 2, null, 1, null, 3] },
  '7-9': { frets: [3, 2, 0, 2, 0, 1], fingers: [3, 2, null, 4, null, 1] },
  '9-9': { frets: [null, 0, 2, 4, 2, 3], fingers: [null, null, 1, 3, 1, 2] },

  // === INVERSIONES OPEN ===
  '0-inv1_mayor': { frets: [0, 3, 2, 0, 1, 0], fingers: [null, 3, 2, null, 1, null] },
  '0-inv2_mayor': { frets: [3, 3, 2, 0, 1, 0], fingers: [3, 4, 2, null, 1, null] },
  '2-inv1_mayor': { frets: [2, 0, 0, 2, 3, 2], fingers: [1, null, null, 2, 4, 3] },
  '2-inv2_mayor': { frets: [null, 0, 0, 2, 3, 2], fingers: [null, null, null, 1, 3, 2] },
  '7-inv1_mayor': { frets: [null, 2, 0, 0, 0, 3], fingers: [null, 1, null, null, null, 3] },
  '7-inv2_mayor': { frets: [null, null, 0, 0, 0, 3], fingers: [null, null, null, null, null, 3] },
  '9-inv1_menor': { frets: [null, 3, 2, 2, 1, 0], fingers: [null, 4, 2, 3, 1, null] },
  '9-inv2_menor': { frets: [0, 0, 2, 2, 1, 0], fingers: [null, null, 2, 3, 1, null] },
};

// Fix 2-madd9 cleanly by removing the broken placeholder above
delete EXACT_OPEN_VOICINGS['2-madd9'];

// Movable template shapes anchored at root string fret = 0 (offset added by root pitch)
interface MovableTemplate {
  anchorString: 0 | 1 | 2; // 0 = E6 (open pitch 4), 1 = A5 (open pitch 9), 2 = D4 (open pitch 2)
  offsets: (number | null)[];
  fingers: (number | null)[];
  barre?: { offset: number; fromString: number; toString: number; finger: number };
  subtitle?: string;
}

const MOVABLE_TEMPLATES: Partial<Record<ChordQualityId, MovableTemplate[]>> = {
  mayor: [
    { anchorString: 0, offsets: [0, 2, 2, 1, 0, 0], fingers: [1, 3, 4, 2, 1, 1], barre: { offset: 0, fromString: 0, toString: 5, finger: 1 }, subtitle: 'cejilla, forma de Mi' },
    { anchorString: 1, offsets: [null, 0, 2, 2, 2, 0], fingers: [null, 1, 3, 3, 3, 1], barre: { offset: 0, fromString: 1, toString: 5, finger: 1 }, subtitle: 'cejilla, forma de La' },
  ],
  menor: [
    { anchorString: 0, offsets: [0, 2, 2, 0, 0, 0], fingers: [1, 3, 4, 1, 1, 1], barre: { offset: 0, fromString: 0, toString: 5, finger: 1 }, subtitle: 'cejilla, forma de Mi' },
    { anchorString: 1, offsets: [null, 0, 2, 2, 1, 0], fingers: [null, 1, 3, 4, 2, 1], barre: { offset: 0, fromString: 1, toString: 5, finger: 1 }, subtitle: 'cejilla, forma de La' },
  ],
  dim: [
    { anchorString: 1, offsets: [null, 0, 1, 2, 1, null], fingers: [null, 1, 2, 4, 3, null] },
    { anchorString: 0, offsets: [0, 1, 2, 0, null, null], fingers: [1, 2, 3, 1, null, null] },
  ],
  aug: [
    { anchorString: 1, offsets: [null, 0, 3, 2, 2, null], fingers: [null, 1, 4, 2, 3, null] },
    { anchorString: 0, offsets: [0, 3, 2, 1, 1, null], fingers: [1, 4, 3, 2, 2, null] },
  ],
  b5: [
    { anchorString: 0, offsets: [0, 1, 2, null, null, null], fingers: [1, 2, 3, null, null, null] },
    { anchorString: 1, offsets: [null, 0, 1, 2, null, null], fingers: [null, 1, 2, 3, null, null] },
  ],
  dyad_3: [
    { anchorString: 0, offsets: [0, -1, null, null, null, null], fingers: [2, 1, null, null, null, null] },
    { anchorString: 1, offsets: [null, 0, -1, null, null, null], fingers: [null, 2, 1, null, null, null] },
  ],
  dyad_m3: [
    { anchorString: 0, offsets: [0, -2, null, null, null, null], fingers: [3, 1, null, null, null, null] },
    { anchorString: 1, offsets: [null, 0, -2, null, null, null], fingers: [null, 3, 1, null, null, null] },
  ],
  dyad_8: [
    { anchorString: 0, offsets: [0, null, 2, null, null, null], fingers: [1, null, 3, null, null, null] },
    { anchorString: 1, offsets: [null, 0, null, 2, null, null], fingers: [null, 1, null, 3, null, null] },
  ],
  sus2: [
    { anchorString: 1, offsets: [null, 0, 2, 2, 0, 0], fingers: [null, 1, 3, 4, 1, 1], barre: { offset: 0, fromString: 1, toString: 5, finger: 1 } },
    { anchorString: 2, offsets: [null, null, 0, 2, 3, 0], fingers: [null, null, 1, 2, 4, 1] },
  ],
  sus4: [
    { anchorString: 0, offsets: [0, 2, 2, 2, 0, 0], fingers: [1, 2, 3, 4, 1, 1], barre: { offset: 0, fromString: 0, toString: 5, finger: 1 } },
    { anchorString: 1, offsets: [null, 0, 2, 2, 3, 0], fingers: [null, 1, 2, 3, 4, 1], barre: { offset: 0, fromString: 1, toString: 5, finger: 1 } },
  ],
  add9: [
    { anchorString: 1, offsets: [null, 0, -1, -3, 0, null], fingers: [null, 3, 2, 1, 4, null] },
    { anchorString: 0, offsets: [0, 2, 2, 1, 0, 2], fingers: [1, 2, 3, 1, 1, 4] },
  ],
  add4: [
    { anchorString: 1, offsets: [null, 0, 0, 2, 2, 0], fingers: [null, 1, 1, 3, 4, 1], barre: { offset: 0, fromString: 1, toString: 5, finger: 1 } },
    { anchorString: 0, offsets: [0, 0, 2, 1, 0, 0], fingers: [1, 1, 3, 2, 1, 1], barre: { offset: 0, fromString: 0, toString: 5, finger: 1 } },
  ],
  '5': [
    { anchorString: 0, offsets: [0, 2, 2, null, null, null], fingers: [1, 3, 4, null, null, null] },
    { anchorString: 1, offsets: [null, 0, 2, 2, null, null], fingers: [null, 1, 3, 4, null, null] },
  ],
  cuartal: [
    { anchorString: 1, offsets: [null, 0, 0, 0, null, null], fingers: [null, 1, 1, 1, null, null], barre: { offset: 0, fromString: 1, toString: 3, finger: 1 } },
    { anchorString: 0, offsets: [0, 0, 0, null, null, null], fingers: [1, 1, 1, null, null, null], barre: { offset: 0, fromString: 0, toString: 2, finger: 1 } },
  ],
  cuartal4: [
    { anchorString: 0, offsets: [0, 0, 0, 0, null, null], fingers: [1, 1, 1, 1, null, null], barre: { offset: 0, fromString: 0, toString: 3, finger: 1 } },
    { anchorString: 1, offsets: [null, 0, 0, 0, 1, null], fingers: [null, 1, 1, 1, 2, null], barre: { offset: 0, fromString: 1, toString: 3, finger: 1 } },
  ],
  quintal: [
    { anchorString: 0, offsets: [0, 2, 4, null, null, null], fingers: [1, 2, 4, null, null, null] },
    { anchorString: 1, offsets: [null, 0, 2, 4, null, null], fingers: [null, 1, 2, 4, null, null] },
  ],
  '6': [
    { anchorString: 0, offsets: [0, null, -1, 1, 0, null], fingers: [2, null, 1, 4, 3, null] },
    { anchorString: 1, offsets: [null, 0, 2, 2, 2, 2], fingers: [null, 1, 3, 3, 3, 3], barre: { offset: 2, fromString: 2, toString: 5, finger: 3 } },
  ],
  m6: [
    { anchorString: 0, offsets: [0, null, -1, 0, 0, null], fingers: [2, null, 1, 3, 4, null] },
    { anchorString: 1, offsets: [null, 0, 2, 2, 1, 2], fingers: [null, 1, 3, 3, 2, 4] },
  ],
  '6/9': [
    { anchorString: 1, offsets: [null, 0, -1, -1, 0, 0], fingers: [null, 2, 1, 1, 3, 4], barre: { offset: -1, fromString: 2, toString: 3, finger: 1 } },
    { anchorString: 0, offsets: [0, -1, -1, -1, 0, 0], fingers: [2, 1, 1, 1, 3, 4], barre: { offset: -1, fromString: 1, toString: 3, finger: 1 } },
  ],
  'm6/9': [
    { anchorString: 1, offsets: [null, 0, -2, -1, 0, 0], fingers: [null, 3, 1, 2, 4, 4] },
  ],
  maj7: [
    { anchorString: 1, offsets: [null, 0, 2, 1, 2, 0], fingers: [null, 1, 3, 2, 4, 1], barre: { offset: 0, fromString: 1, toString: 5, finger: 1 } },
    { anchorString: 0, offsets: [0, null, 1, 1, 0, null], fingers: [1, null, 3, 4, 2, null] },
  ],
  m7: [
    { anchorString: 0, offsets: [0, 2, 0, 0, 0, 0], fingers: [1, 3, 1, 1, 1, 1], barre: { offset: 0, fromString: 0, toString: 5, finger: 1 } },
    { anchorString: 1, offsets: [null, 0, 2, 0, 1, 0], fingers: [null, 1, 3, 1, 2, 1], barre: { offset: 0, fromString: 1, toString: 5, finger: 1 } },
  ],
  '7': [
    { anchorString: 0, offsets: [0, 2, 0, 1, 0, 0], fingers: [1, 3, 1, 2, 1, 1], barre: { offset: 0, fromString: 0, toString: 5, finger: 1 } },
    { anchorString: 1, offsets: [null, 0, 2, 0, 2, 0], fingers: [null, 1, 3, 1, 4, 1], barre: { offset: 0, fromString: 1, toString: 5, finger: 1 } },
  ],
  m7b5: [
    { anchorString: 1, offsets: [null, 0, 1, 0, 1, null], fingers: [null, 1, 3, 2, 4, null] },
    { anchorString: 0, offsets: [0, null, 0, 0, -1, null], fingers: [2, null, 3, 4, 1, null] },
  ],
  dim7: [
    { anchorString: 1, offsets: [null, 0, 1, -1, 1, null], fingers: [null, 2, 3, 1, 4, null] },
    { anchorString: 0, offsets: [0, null, -1, 0, -1, null], fingers: [2, null, 1, 3, 1, null] },
  ],
  '7sus4': [
    { anchorString: 0, offsets: [0, 2, 0, 2, 0, 0], fingers: [1, 3, 1, 4, 1, 1], barre: { offset: 0, fromString: 0, toString: 5, finger: 1 } },
    { anchorString: 1, offsets: [null, 0, 2, 0, 3, 0], fingers: [null, 1, 3, 1, 4, 1], barre: { offset: 0, fromString: 1, toString: 5, finger: 1 } },
  ],
  mMaj7: [
    { anchorString: 1, offsets: [null, 0, 2, 1, 1, 0], fingers: [null, 1, 4, 2, 3, 1], barre: { offset: 0, fromString: 1, toString: 5, finger: 1 } },
    { anchorString: 0, offsets: [0, null, 1, 0, 0, null], fingers: [1, null, 3, 2, 2, null] },
  ],
  'maj7#5': [
    { anchorString: 0, offsets: [0, null, 1, 1, 1, null], fingers: [1, null, 2, 3, 4, null] },
    { anchorString: 1, offsets: [null, 0, 3, 1, 2, null], fingers: [null, 1, 4, 2, 3, null] },
  ],
  '7#5': [
    { anchorString: 0, offsets: [0, null, 0, 1, 1, null], fingers: [1, null, 2, 3, 4, null] },
    { anchorString: 1, offsets: [null, 0, -1, 0, 1, null], fingers: [null, 2, 1, 3, 4, null] },
  ],
  '7b5': [
    { anchorString: 0, offsets: [0, null, 0, 1, -1, null], fingers: [2, null, 3, 4, 1, null] },
    { anchorString: 1, offsets: [null, 0, 1, 0, 2, null], fingers: [null, 1, 2, 1, 3, null] },
  ],
  maj7b5: [
    { anchorString: 0, offsets: [0, null, 1, 1, -1, null], fingers: [2, null, 3, 4, 1, null] },
    { anchorString: 1, offsets: [null, 0, 1, 1, 2, null], fingers: [null, 1, 2, 3, 4, null] },
  ],
  dimMaj7: [
    { anchorString: 0, offsets: [0, null, 1, 0, -1, null], fingers: [2, null, 4, 3, 1, null] },
    { anchorString: 1, offsets: [null, 0, 1, 1, 1, null], fingers: [null, 1, 2, 3, 4, null] },
  ],
  '9': [
    { anchorString: 1, offsets: [null, 0, -1, 0, 0, 0], fingers: [null, 2, 1, 3, 3, 3], barre: { offset: 0, fromString: 3, toString: 5, finger: 3 } },
    { anchorString: 0, offsets: [0, null, 0, 1, 0, 2], fingers: [1, null, 1, 2, 1, 4] },
  ],
  maj9: [
    { anchorString: 1, offsets: [null, 0, -1, 1, 0, null], fingers: [null, 2, 1, 4, 3, null] },
    { anchorString: 0, offsets: [0, null, 1, 1, 0, 2], fingers: [1, null, 2, 3, 1, 4] },
  ],
  m9: [
    { anchorString: 1, offsets: [null, 0, -2, 0, 0, null], fingers: [null, 2, 1, 3, 4, null] },
    { anchorString: 0, offsets: [0, 2, 0, 0, 0, 2], fingers: [1, 3, 1, 1, 1, 4], barre: { offset: 0, fromString: 0, toString: 5, finger: 1 } },
  ],
  // Fixed 11 template: A5 barre gives 1-4-b7-9-5 (NO wrong b3!)
  '11': [
    { anchorString: 1, offsets: [null, 0, 0, 0, 0, 0], fingers: [null, 1, 1, 1, 1, 1], barre: { offset: 0, fromString: 1, toString: 5, finger: 1 } },
  ],
  '13': [
    { anchorString: 0, offsets: [0, null, 0, 1, 2, 0], fingers: [1, null, 1, 2, 4, 1], barre: { offset: 0, fromString: 0, toString: 5, finger: 1 } },
    { anchorString: 1, offsets: [null, 0, -1, 0, 0, 2], fingers: [null, 2, 1, 3, 3, 4] },
  ],
  m11: [
    { anchorString: 0, offsets: [0, null, 0, 0, -2, null], fingers: [2, null, 3, 4, 1, null] },
    { anchorString: 1, offsets: [null, 0, 0, 0, 1, 0], fingers: [null, 1, 1, 1, 2, 1], barre: { offset: 0, fromString: 1, toString: 5, finger: 1 } },
  ],
  m13: [
    { anchorString: 0, offsets: [0, null, 0, 0, 2, 0], fingers: [1, null, 1, 1, 3, 1], barre: { offset: 0, fromString: 0, toString: 5, finger: 1 } },
    { anchorString: 1, offsets: [null, 0, -2, 0, 0, 2], fingers: [null, 2, 1, 3, 3, 4] },
  ],
  '7b9': [
    { anchorString: 1, offsets: [null, 0, -1, 0, -1, null], fingers: [null, 2, 1, 3, 1, null] },
    { anchorString: 0, offsets: [0, null, 0, 1, 0, 1], fingers: [1, null, 1, 2, 1, 3] },
  ],
  '7#9': [
    { anchorString: 1, offsets: [null, 0, -1, 0, 1, null], fingers: [null, 2, 1, 3, 4, null] },
    { anchorString: 0, offsets: [0, null, 0, 1, 0, 3], fingers: [1, null, 1, 2, 1, 4] },
  ],
  '7#11': [
    { anchorString: 0, offsets: [0, null, 0, 1, -1, 0], fingers: [2, null, 3, 4, 1, 2] },
    { anchorString: 1, offsets: [null, 0, -1, 0, -2, null], fingers: [null, 3, 2, 4, 1, null] },
  ],
  '7b13': [
    { anchorString: 0, offsets: [0, null, 0, 1, 1, 0], fingers: [1, null, 1, 2, 3, 1] },
    { anchorString: 1, offsets: [null, 0, -1, 0, 1, null], fingers: [null, 2, 1, 3, 4, null] },
  ],
  '7alt': [
    { anchorString: 0, offsets: [0, null, 0, 1, 1, 3], fingers: [1, null, 1, 2, 2, 4] },
    { anchorString: 1, offsets: [null, 0, -1, 0, 1, 1], fingers: [null, 2, 1, 3, 4, 4] },
  ],
  '9sus4': [
    { anchorString: 1, offsets: [null, 0, 0, 0, 0, 0], fingers: [null, 1, 1, 1, 1, 1], barre: { offset: 0, fromString: 1, toString: 5, finger: 1 } },
    { anchorString: 0, offsets: [0, null, 0, 2, 0, 2], fingers: [1, null, 1, 3, 1, 4] },
  ],
  '13sus4': [
    { anchorString: 0, offsets: [0, null, 0, 2, 2, 0], fingers: [1, null, 1, 3, 4, 1] },
    { anchorString: 1, offsets: [null, 0, 0, 0, 0, 2], fingers: [null, 1, 1, 1, 1, 3], barre: { offset: 0, fromString: 1, toString: 4, finger: 1 } },
  ],
  maj13: [
    { anchorString: 0, offsets: [0, null, 1, 1, 2, 0], fingers: [1, null, 2, 3, 4, 1] },
    { anchorString: 1, offsets: [null, 0, -1, 1, 0, 2], fingers: [null, 2, 1, 3, 2, 4] },
  ],
  'maj7#11': [
    { anchorString: 0, offsets: [0, null, 1, 1, -1, null], fingers: [2, null, 3, 4, 1, null] },
    { anchorString: 1, offsets: [null, 0, 2, 1, 0, 0], fingers: [null, 1, 3, 2, 1, 1] },
  ],
  inv1_mayor: [
    { anchorString: 0, offsets: [4, 2, 2, 1, 0, null], fingers: [4, 2, 3, 1, 1, null] },
    { anchorString: 1, offsets: [null, 4, 2, 2, 2, null], fingers: [null, 4, 1, 1, 1, null], barre: { offset: 2, fromString: 2, toString: 4, finger: 1 } },
  ],
  inv2_mayor: [
    { anchorString: 1, offsets: [0, 0, 2, 2, 2, 0], fingers: [1, 1, 2, 3, 4, 1], barre: { offset: 0, fromString: 0, toString: 5, finger: 1 } },
    { anchorString: 0, offsets: [null, 2, 2, 1, 0, 0], fingers: [null, 3, 4, 2, 1, 1] },
  ],
  inv1_menor: [
    { anchorString: 0, offsets: [3, 2, 2, 0, 0, null], fingers: [4, 2, 3, 1, 1, null] },
    { anchorString: 1, offsets: [null, 3, 2, 2, 1, null], fingers: [null, 4, 2, 3, 1, null] },
  ],
  inv2_menor: [
    { anchorString: 1, offsets: [0, 0, 2, 2, 1, 0], fingers: [1, 1, 3, 4, 2, 1], barre: { offset: 0, fromString: 0, toString: 5, finger: 1 } },
    { anchorString: 0, offsets: [null, 2, 2, 0, 0, 0], fingers: [null, 2, 3, 1, 1, 1] },
  ],
};

const STANDARD_MIDI = GUITAR_TUNINGS.standard.midi;
const ANCHOR_OPEN_PC: Record<0 | 1 | 2, number> = { 0: 4, 1: 9, 2: 2 };

function isVoicingMathematicallyValid(
  frets: (number | null)[],
  root: NoteIndex,
  q: QualityMeta,
  tuningMidi: readonly [number, number, number, number, number, number]
): boolean {
  const allowedSet = new Set(q.intervals.map((i) => (root + i) % 12));
  const actualSet = new Set<number>();
  let bassPc: number | null = null;
  let sounded = 0;

  for (let s = 0; s < 6; s++) {
    const f = frets[s];
    if (f !== null) {
      if (f < 0 || f > 24) return false;
      const pc = (tuningMidi[s] + f) % 12;
      if (!allowedSet.has(pc)) return false;
      if (bassPc === null) bassPc = pc;
      actualSet.add(pc);
      sounded++;
    }
  }

  if (sounded === 0) return false;
  const expectedBass = (root + (q.bassInterval ?? 0)) % 12;
  if (bassPc !== expectedBass) return false;

  for (const req of q.requiredIntervals) {
    if (!actualSet.has((root + req) % 12)) return false;
  }

  // Must also pass finger/barre ergonomics check (unless hand-crafted canonical)
  return assignFingersAndBarre(frets) !== null;
}

function computePrimaryStandardVoicing(root: NoteIndex, q: QualityMeta): RawVoicing {
  const id = \`\${root}-\${q.id}\`;
  const exact = EXACT_OPEN_VOICINGS[id];
  if (exact && isVoicingMathematicallyValid(exact.frets, root, q, STANDARD_MIDI)) {
    return exact;
  }

  const candidates = MOVABLE_TEMPLATES[q.id];
  if (candidates && candidates.length > 0) {
    let best: { voicing: RawVoicing; score: number } | null = null;

    for (const tpl of candidates) {
      const baseAnchor = (root - ANCHOR_OPEN_PC[tpl.anchorString] + 12) % 12;
      for (const shift of [0, 12]) {
        const anchorFret = baseAnchor + shift;
        const frets = tpl.offsets.map((off) => (off === null ? null : anchorFret + off));
        const positive = frets.filter((f): f is number => f !== null);
        if (positive.some((f) => f < 0 || f > 14)) continue;
        const nonZero = positive.filter((f) => f > 0);
        const minFret = nonZero.length > 0 ? Math.min(...nonZero) : 0;
        const maxFret = nonZero.length > 0 ? Math.max(...nonZero) : 0;
        if (maxFret - minFret > 3 && !(maxFret - minFret === 4 && minFret >= 3)) continue;
        if (!isVoicingMathematicallyValid(frets, root, q, STANDARD_MIDI)) continue;

        let barre: ChordBarre | undefined;
        if (tpl.barre) {
          const bf = anchorFret + tpl.barre.offset;
          if (bf > 0) {
            barre = {
              fret: bf,
              fromString: tpl.barre.fromString,
              toString: tpl.barre.toString,
              finger: tpl.barre.finger,
            };
          }
        }

        const score = minFret * 2 + (maxFret > 9 ? 15 : 0);
        if (!best || score < best.score) {
          best = {
            voicing: {
              frets,
              fingers: [...tpl.fingers],
              barre,
              subtitle: tpl.subtitle,
            },
            score,
          };
        }
      }
    }

    if (best) return best.voicing;
  }

  // Mathematically solve guaranteed-valid playable voicing for any quality/root
  const solved = solveVoicings({
    root,
    allowedIntervals: q.intervals,
    requiredIntervals: q.requiredIntervals,
    bassInterval: q.bassInterval ?? 0,
    tuningMidi: STANDARD_MIDI,
    minStrings: q.id === 'dyad_8' ? 2 : Math.min(Math.max(2, q.requiredIntervals.length), 6),
    maxStrings: q.id.startsWith('dyad_') ? 2 : 6,
  });

  if (solved.length > 0) {
    const top = solved[0];
    return {
      frets: top.frets,
      fingers: top.assignment.fingers,
      barre: top.assignment.barre,
    };
  }

  // Fallback for ultra-dense 5-6 note chords where 9th or 5th must be omitted on 6 strings
  const relaxedReq = q.requiredIntervals.filter((i) => i !== 7 && i !== 2);
  const solvedRelaxed = solveVoicings({
    root,
    allowedIntervals: q.intervals,
    requiredIntervals: relaxedReq.length >= 3 ? relaxedReq : q.requiredIntervals.slice(0, 4),
    bassInterval: q.bassInterval ?? 0,
    tuningMidi: STANDARD_MIDI,
    minStrings: Math.min(3, relaxedReq.length),
  });

  if (solvedRelaxed.length > 0) {
    const top = solvedRelaxed[0];
    return {
      frets: top.frets,
      fingers: top.assignment.fingers,
      barre: top.assignment.barre,
    };
  }

  // Should never be reached; verified by automated audit
  return { frets: [null, 3, 2, 0, 1, 0], fingers: [null, 3, 2, null, 1, null] };
}

export function getSoundedNoteNames(
  frets: (number | null)[],
  root: NoteIndex,
  preferFlat: boolean,
  tuningMidi: readonly [number, number, number, number, number, number] = STANDARD_MIDI
): { notes: string[]; notesAmerican: string[]; bassPc: NoteIndex } {
  const useFlat = preferFlat || [1, 3, 5, 8, 10].includes(root);
  const dictEs = useFlat ? NOTE_NAMES_FLAT_ES : NOTE_NAMES_SHARP_ES;
  const dictEn = useFlat ? NOTE_NAMES_FLAT_EN : NOTE_NAMES_SHARP_EN;
  const seen = new Set<number>();
  const orderedEs: string[] = [];
  const orderedEn: string[] = [];
  let bassPc: NoteIndex = root;
  let foundBass = false;

  for (let s = 0; s < 6; s++) {
    const f = frets[s];
    if (f !== null && f !== undefined) {
      const pc = ((tuningMidi[s] + f) % 12) as NoteIndex;
      if (!foundBass) {
        bassPc = pc;
        foundBass = true;
      }
      if (!seen.has(pc)) {
        seen.add(pc);
        orderedEs.push(dictEs[pc]);
        orderedEn.push(dictEn[pc]);
      }
    }
  }

  const rootNameEs = dictEs[root];
  const rootNameEn = dictEn[root];
  const restEs = orderedEs.filter((n) => n !== rootNameEs);
  const restEn = orderedEn.filter((n) => n !== rootNameEn);
  return {
    notes: seen.has(root) ? [rootNameEs, ...restEs] : orderedEs,
    notesAmerican: seen.has(root) ? [rootNameEn, ...restEn] : orderedEn,
    bassPc,
  };
}

function buildAllChords(): Record<string, ChordDefinition> {
  const map: Record<string, ChordDefinition> = {};
  const roots: NoteIndex[] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];

  for (const root of roots) {
    for (const q of CHORD_QUALITIES) {
      const id = \`\${root}-\${q.id}\`;
      const raw = computePrimaryStandardVoicing(root, q);
      const { notes, notesAmerican, bassPc } = getSoundedNoteNames(raw.frets, root, Boolean(q.preferFlat));
      const useFlat = Boolean(q.preferFlat) || [1, 3, 5, 8, 10].includes(root);
      const rootSimpleEs = useFlat ? NOTE_NAMES_FLAT_ES[root] : NOTE_NAMES_SHARP_ES[root];
      const rootSimpleEn = useFlat ? NOTE_NAMES_FLAT_EN[root] : NOTE_NAMES_SHARP_EN[root];
      const rootDualEs = NOTE_DISPLAY_DUAL_ES[root];
      const rootDualEn = NOTE_DISPLAY_DUAL_EN[root];

      let name = \`\${rootDualEs} \${q.nameSuffix}\`;
      let shortName = \`\${rootSimpleEs}\${q.shortSuffix}\`;
      let americanName = \`\${rootDualEn} \${q.americanNameSuffix}\`;
      let americanShortName = \`\${rootSimpleEn}\${q.americanShortSuffix}\`;

      // Proper slash notation for ALL inversions
      if (q.category === 'inversiones' && q.bassInterval !== undefined) {
        const invBassPc = ((root + q.bassInterval) % 12) as NoteIndex;
        const bassEs = (useFlat ? NOTE_NAMES_FLAT_ES : NOTE_NAMES_SHARP_ES)[invBassPc];
        const bassEn = (useFlat ? NOTE_NAMES_FLAT_EN : NOTE_NAMES_SHARP_EN)[invBassPc];
        const baseQualityPrefixEs = q.id.includes('menor')
          ? 'm'
          : q.id.includes('dim')
          ? '°'
          : q.id.includes('aug')
          ? '+'
          : q.id.includes('maj7')
          ? ' maj7'
          : q.id.includes('_m7')
          ? 'm7'
          : q.id.includes('_7')
          ? '7'
          : '';
        const baseQualityPrefixEn = q.id.includes('menor')
          ? 'm'
          : q.id.includes('dim')
          ? 'dim'
          : q.id.includes('aug')
          ? 'aug'
          : q.id.includes('maj7')
          ? 'maj7'
          : q.id.includes('_m7')
          ? 'm7'
          : q.id.includes('_7')
          ? '7'
          : '';
        shortName = \`\${rootSimpleEs}\${baseQualityPrefixEs}/\${bassEs}\`;
        name = \`\${shortName} (\${q.nameSuffix})\`;
        americanShortName = \`\${rootSimpleEn}\${baseQualityPrefixEn}/\${bassEn}\`;
        americanName = \`\${americanShortName} (\${q.americanNameSuffix})\`;
      }

      const theoreticalNotesSpanish = spellChordTheoreticalNotes(root, useFlat, q.intervalSpecs, 'spanish');
      const theoreticalNotesAmerican = spellChordTheoreticalNotes(root, useFlat, q.intervalSpecs, 'american');

      // Check omitted optional notes (5th / 9th)
      const soundedPcs = new Set(
        raw.frets
          .map((f, idx) => (f === null ? null : (STANDARD_MIDI[idx] + f) % 12))
          .filter((v): v is number => v !== null)
      );
      const missingOpt: string[] = [];
      if (q.intervals.includes(7) && !soundedPcs.has((root + 7) % 12)) missingOpt.push('5.ª');
      if (q.intervals.includes(2) && !soundedPcs.has((root + 2) % 12)) missingOpt.push('9.ª');
      const omittedNote = missingOpt.length > 0 ? \`sin \${missingOpt.join(' ni ')}\` : undefined;

      map[id] = {
        id,
        root,
        quality: q.id,
        category: q.category,
        name,
        shortName,
        americanName,
        americanShortName,
        subtitle: raw.subtitle ?? q.subtitle,
        formula: q.formula,
        notes,
        notesAmerican,
        theoreticalNotesSpanish,
        theoreticalNotesAmerican,
        frets: raw.frets,
        fingers: raw.fingers,
        barre: raw.barre,
        baseFret: calcBaseFret(raw.frets),
        omittedNote,
        bassPc,
      };
    }
  }
  return map;
}

export const CHORD_LIBRARY: Record<string, ChordDefinition> = buildAllChords();
export const ALL_CHORDS_LIST: ChordDefinition[] = Object.values(CHORD_LIBRARY);

const dynamicChordCache = new Map<string, ChordDefinition>();
const voicingCache = new Map<string, ChordVoicing[]>();

/**
 * Builds a custom hybrid Slash Chord (e.g., Fa/Sol -> "slash:5-mayor:7") with verified bass voicing.
 */
export function createSlashChord(baseChordId: string, bassPc: NoteIndex): ChordDefinition {
  const id = \`slash:\${baseChordId}:\${bassPc}\`;
  const cached = dynamicChordCache.get(id);
  if (cached) return cached;

  const base = CHORD_LIBRARY[baseChordId] ?? CHORD_LIBRARY['0-mayor'];
  const q = QUALITY_META_MAP[base.quality];
  const bassInterval = ((bassPc - base.root) % 12 + 12) % 12;
  const allowedIntervals = Array.from(new Set([...q.intervals, bassInterval]));
  const requiredIntervals = Array.from(new Set([...q.requiredIntervals, bassInterval]));

  const solved = solveVoicings({
    root: base.root,
    allowedIntervals,
    requiredIntervals,
    bassInterval,
    tuningMidi: STANDARD_MIDI,
    minStrings: Math.min(Math.max(3, requiredIntervals.length), 6),
  });

  // Fallback omitting 5th if needed for dense slash chord
  const pool =
    solved.length > 0
      ? solved
      : solveVoicings({
          root: base.root,
          allowedIntervals,
          requiredIntervals: requiredIntervals.filter((i) => i !== 7 || i === bassInterval),
          bassInterval,
          tuningMidi: STANDARD_MIDI,
          minStrings: 3,
        });

  const top = pool[0];
  const frets = top ? top.frets : base.frets;
  const fingers = top ? top.assignment.fingers : base.fingers;
  const barre = top ? top.assignment.barre : base.barre;

  const useFlat = Boolean(q.preferFlat) || [1, 3, 5, 8, 10].includes(base.root) || [1, 3, 5, 8, 10].includes(bassPc);
  const bassEs = (useFlat ? NOTE_NAMES_FLAT_ES : NOTE_NAMES_SHARP_ES)[bassPc];
  const bassEn = (useFlat ? NOTE_NAMES_FLAT_EN : NOTE_NAMES_SHARP_EN)[bassPc];
  const { notes, notesAmerican } = getSoundedNoteNames(frets, base.root, useFlat);

  const chord: ChordDefinition = {
    id,
    root: base.root,
    quality: base.quality,
    category: 'inversiones',
    name: \`\${base.shortName}/\${bassEs} (híbrido)\`,
    shortName: \`\${base.shortName}/\${bassEs}\`,
    americanName: \`\${base.americanShortName}/\${bassEn} (slash)\`,
    americanShortName: \`\${base.americanShortName}/\${bassEn}\`,
    subtitle: \`acorde híbrido con bajo en \${bassEs}\`,
    formula: \`\${base.formula} / bajo \${bassEs}\`,
    notes,
    notesAmerican,
    theoreticalNotesSpanish: [bassEs, ...base.theoreticalNotesSpanish.filter((n) => n !== bassEs)],
    theoreticalNotesAmerican: [bassEn, ...base.theoreticalNotesAmerican.filter((n) => n !== bassEn)],
    frets,
    fingers,
    barre,
    baseFret: calcBaseFret(frets),
    bassPc,
    isCustomSlash: true,
  };

  dynamicChordCache.set(id, chord);
  return chord;
}

/**
 * Builds a Polychord (Upper Triad | Lower Triad, e.g., Re | Do -> "poly:2-mayor|0-mayor")
 * with the lower chord in the bass strings and upper triad in the treble strings.
 */
export function createPolychord(
  upperRoot: NoteIndex,
  upperQuality: 'mayor' | 'menor',
  lowerRoot: NoteIndex,
  lowerQuality: 'mayor' | 'menor'
): ChordDefinition {
  const id = \`poly:\${upperRoot}-\${upperQuality}|\${lowerRoot}-\${lowerQuality}\`;
  const cached = dynamicChordCache.get(id);
  if (cached) return cached;

  const upperBase = CHORD_LIBRARY[\`\${upperRoot}-\${upperQuality}\`];
  const lowerBase = CHORD_LIBRARY[\`\${lowerRoot}-\${lowerQuality}\`];
  const upperIntervals = upperQuality === 'mayor' ? [0, 4, 7] : [0, 3, 7];
  const lowerIntervals = lowerQuality === 'mayor' ? [0, 4, 7] : [0, 3, 7];

  const upperPcs = new Set(upperIntervals.map((i) => (upperRoot + i) % 12));
  const lowerPcs = new Set(lowerIntervals.map((i) => (lowerRoot + i) % 12));
  const unionIntervals = Array.from(
    new Set([...lowerPcs, ...upperPcs].map((pc) => ((pc - lowerRoot) % 12 + 12) % 12))
  );
  // Require lower root + upper triad + at least lower 3rd
  const lowerThirdInt = lowerQuality === 'mayor' ? 4 : 3;
  const requiredIntervals = Array.from(
    new Set([
      0,
      lowerThirdInt,
      ...Array.from(upperPcs).map((pc) => ((pc - lowerRoot) % 12 + 12) % 12),
    ])
  );

  let solved = solveVoicings({
    root: lowerRoot,
    allowedIntervals: unionIntervals,
    requiredIntervals,
    bassInterval: 0,
    tuningMidi: STANDARD_MIDI,
    minStrings: 5,
    polychord: { lowerRoot, lowerPcs, upperPcs },
  });

  if (solved.length === 0) {
    // Relax lower 3rd if 6-string span is tight; still strictly lower root in bass + full upper triad on top strings
    solved = solveVoicings({
      root: lowerRoot,
      allowedIntervals: unionIntervals,
      requiredIntervals: Array.from(
        new Set([0, ...Array.from(upperPcs).map((pc) => ((pc - lowerRoot) % 12 + 12) % 12)])
      ),
      bassInterval: 0,
      tuningMidi: STANDARD_MIDI,
      minStrings: 4,
      polychord: { lowerRoot, lowerPcs, upperPcs },
    });
  }

  const top = solved[0];
  const frets = top ? top.frets : lowerBase.frets;
  const fingers = top ? top.assignment.fingers : lowerBase.fingers;
  const barre = top ? top.assignment.barre : lowerBase.barre;
  const useFlat = [1, 3, 5, 8, 10].includes(lowerRoot) || lowerQuality === 'menor';
  const { notes, notesAmerican } = getSoundedNoteNames(frets, lowerRoot, useFlat);

  const chord: ChordDefinition = {
    id,
    root: lowerRoot,
    quality: lowerQuality,
    category: 'tensiones',
    name: \`\${upperBase.shortName} | \${lowerBase.shortName} (poliacorde)\`,
    shortName: \`\${upperBase.shortName}|\${lowerBase.shortName}\`,
    americanName: \`\${upperBase.americanShortName} | \${lowerBase.americanShortName} (polychord)\`,
    americanShortName: \`\${upperBase.americanShortName}|\${lowerBase.americanShortName}\`,
    subtitle: \`poliacorde: \${upperBase.shortName} sobre \${lowerBase.shortName}\`,
    formula: \`\${upperBase.shortName} (\${upperBase.notes.join('-')}) sobre \${lowerBase.shortName} (\${lowerBase.notes.join('-')})\`,
    notes,
    notesAmerican,
    theoreticalNotesSpanish: [...lowerBase.theoreticalNotesSpanish, '|', ...upperBase.theoreticalNotesSpanish],
    theoreticalNotesAmerican: [...lowerBase.theoreticalNotesAmerican, '|', ...upperBase.theoreticalNotesAmerican],
    frets,
    fingers,
    barre,
    baseFret: calcBaseFret(frets),
    bassPc: lowerRoot,
    isPolychord: true,
    upperChordId: upperBase.id,
    lowerChordId: lowerBase.id,
  };

  dynamicChordCache.set(id, chord);
  return chord;
}

export function getChordById(id: string): ChordDefinition {
  if (CHORD_LIBRARY[id]) return CHORD_LIBRARY[id];
  if (dynamicChordCache.has(id)) return dynamicChordCache.get(id)!;

  if (id.startsWith('slash:')) {
    const parts = id.slice(6).split(':');
    if (parts.length === 2) {
      const bass = Number(parts[1]) as NoteIndex;
      if (!Number.isNaN(bass) && bass >= 0 && bass <= 11) {
        return createSlashChord(parts[0], bass);
      }
    }
  }

  if (id.startsWith('poly:')) {
    const [upperStr, lowerStr] = id.slice(5).split('|');
    if (upperStr && lowerStr) {
      const [uR, uQ] = upperStr.split('-');
      const [lR, lQ] = lowerStr.split('-');
      const uRoot = Number(uR) as NoteIndex;
      const lRoot = Number(lR) as NoteIndex;
      if (
        !Number.isNaN(uRoot) &&
        !Number.isNaN(lRoot) &&
        (uQ === 'mayor' || uQ === 'menor') &&
        (lQ === 'mayor' || lQ === 'menor')
      ) {
        return createPolychord(uRoot, uQ, lRoot, lQ);
      }
    }
  }

  return CHORD_LIBRARY['0-mayor'];
}

/**
 * Returns all curated, mathematically verified playable voicings (Abierto, CAGED, Drop 2, Drop 3, Shell)
 * for any chord (standard, slash, or polychord) in ANY of the 7 supported guitar tunings!
 */
export function getChordVoicings(chord: ChordDefinition, tuningId: TuningId = 'standard'): ChordVoicing[] {
  const cacheKey = \`\${chord.id}@@\${tuningId}\`;
  const cached = voicingCache.get(cacheKey);
  if (cached) return cached;

  const tuning = getTuningById(tuningId);
  const q = QUALITY_META_MAP[chord.quality];

  if (chord.isPolychord && chord.upperChordId && chord.lowerChordId) {
    const uBase = getChordById(chord.upperChordId);
    const lBase = getChordById(chord.lowerChordId);
    const uInts = uBase.quality === 'mayor' ? [0, 4, 7] : [0, 3, 7];
    const lInts = lBase.quality === 'mayor' ? [0, 4, 7] : [0, 3, 7];
    const upperPcs = new Set(uInts.map((i) => (uBase.root + i) % 12));
    const lowerPcs = new Set(lInts.map((i) => (lBase.root + i) % 12));
    const unionIntervals = Array.from(
      new Set([...lowerPcs, ...upperPcs].map((pc) => ((pc - lBase.root) % 12 + 12) % 12))
    );
    const reqIntervals = Array.from(
      new Set([0, ...Array.from(upperPcs).map((pc) => ((pc - lBase.root) % 12 + 12) % 12)])
    );
    const voicings = generateCuratedVoicings({
      idPrefix: cacheKey,
      root: lBase.root,
      allowedIntervals: unionIntervals,
      requiredIntervals: reqIntervals,
      bassInterval: 0,
      tuningMidi: tuning.midi,
      canonicalPrimary:
        tuningId === 'standard'
          ? { frets: chord.frets, fingers: chord.fingers, barre: chord.barre, label: \`Poliacorde · T\${chord.baseFret}\` }
          : undefined,
      polychord: { lowerRoot: lBase.root, lowerPcs, upperPcs },
    });
    voicingCache.set(cacheKey, voicings);
    return voicings;
  }

  const bassInterval =
    chord.bassPc !== undefined
      ? ((chord.bassPc - chord.root) % 12 + 12) % 12
      : q.bassInterval ?? 0;

  const allowedIntervals = chord.isCustomSlash
    ? Array.from(new Set([...q.intervals, bassInterval]))
    : q.intervals;

  const requiredIntervals = chord.isCustomSlash
    ? Array.from(new Set([...q.requiredIntervals, bassInterval]))
    : q.requiredIntervals;

  const voicings = generateCuratedVoicings({
    idPrefix: cacheKey,
    root: chord.root,
    allowedIntervals,
    requiredIntervals,
    bassInterval,
    tuningMidi: tuning.midi,
    canonicalPrimary:
      tuningId === 'standard'
        ? {
            frets: chord.frets,
            fingers: chord.fingers,
            barre: chord.barre,
          }
        : undefined,
    isInversion: q.category === 'inversiones' || Boolean(chord.isCustomSlash),
  });

  voicingCache.set(cacheKey, voicings);
  return voicings;
}

// === ALL 9 SCALE SHEETS + VARIACIONES ===
export const SCALE_SHEETS: ScaleSheet[] = [
  {
    id: 'do-mayor',
    gameLabel: 'Juego 1 · Mayor',
    title: 'Escala de Do mayor',
    subtitle: 'Un acorde por cada grado, armado con las notas 1-3-5 de la escala',
    explanation: 'Salen 3 mayores (I, IV, V), 3 menores (ii, iii, vi) y 1 disminuido (vii°). Mayúscula = mayor, minúscula = menor.',
    root: 0,
    scalePitchClasses: [0, 2, 4, 5, 7, 9, 11],
    chords: [
      { degree: 'I', chordId: '0-mayor' },
      { degree: 'ii', chordId: '2-menor' },
      { degree: 'iii', chordId: '4-menor' },
      {
        degree: 'IV',
        chordId: '5-mayor',
        customTitle: 'Fa mayor (simple)',
        customSubtitle: 'acorde mayor sin cejilla completa',
        overrideVoicing: {
          frets: [null, null, 3, 2, 1, 1],
          fingers: [null, null, 3, 2, 1, 1],
          barre: { fret: 1, fromString: 4, toString: 5, finger: 1 },
          baseFret: 1,
        },
      },
      { degree: 'V', chordId: '7-mayor' },
      { degree: 'vi', chordId: '9-menor' },
      { degree: 'vii°', chordId: '11-dim' },
      { degree: '+', chordId: '5-mayor', customTitle: 'Fa mayor (cejilla)', customSubtitle: 'forma completa con cejilla' },
    ],
    progressions: [
      { id: 'c1', number: 1, degrees: 'I - IV - V', chordIds: ['0-mayor', '5-mayor', '7-mayor'], feeling: 'base: rock, folk, blues', rhythmCode: 'N' },
      { id: 'c2', number: 2, degrees: 'I - V - vi - IV', chordIds: ['0-mayor', '7-mayor', '9-menor', '5-mayor'], feeling: 'pop actual, luminosa', rhythmCode: 'P' },
      { id: 'c3', number: 3, degrees: 'vi - IV - I - V', chordIds: ['9-menor', '5-mayor', '0-mayor', '7-mayor'], feeling: 'pop emotivo', rhythmCode: 'P' },
      { id: 'c4', number: 4, degrees: 'I - vi - IV - V', chordIds: ['0-mayor', '9-menor', '5-mayor', '7-mayor'], feeling: 'años 50, nostálgica', rhythmCode: 'C' },
      { id: 'c5', number: 5, degrees: 'ii - V - I', chordIds: ['2-menor', '7-mayor', '0-mayor'], feeling: 'cierre de jazz', rhythmCode: 'N' },
      { id: 'c6', number: 6, degrees: 'I - V - vi - iii - IV - I - IV - V', chordIds: ['0-mayor', '7-mayor', '9-menor', '4-menor', '5-mayor', '0-mayor', '5-mayor', '7-mayor'], feeling: 'canon de Pachelbel, solemne', rhythmCode: 'N' },
      { id: 'c7', number: 7, degrees: 'I - vi - ii - V', chordIds: ['0-mayor', '9-menor', '2-menor', '7-mayor'], feeling: 'balada clásica, swing suave', rhythmCode: 'P' },
      { id: 'c8', number: 8, degrees: 'IV - V - iii - vi', chordIds: ['5-mayor', '7-mayor', '4-menor', '9-menor'], feeling: '"Royal Road": J-pop, anime', rhythmCode: 'P' },
      { id: 'c9', number: 9, degrees: 'I - iii - vi - IV', chordIds: ['0-mayor', '4-menor', '9-menor', '5-mayor'], feeling: 'dulce y melancólica', rhythmCode: 'P' },
      { id: 'c10', number: 10, degrees: 'vi - IV - V - I', chordIds: ['9-menor', '5-mayor', '7-mayor', '0-mayor'], feeling: 'empieza triste, acaba en luz', rhythmCode: 'P' },
    ],
  },
  {
    id: 'do-menor',
    gameLabel: 'Juego 2 · Menor',
    title: 'Escala de Do menor natural',
    subtitle: 'Un acorde por cada grado, armado con las notas 1-3-5 de la escala',
    explanation: 'Salen 3 menores (i, iv, v), 3 mayores (III, VI, VII) y 1 disminuido (ii°). Casi todos llevan cejilla.',
    root: 0,
    scalePitchClasses: [0, 2, 3, 5, 7, 8, 10],
    chords: [
      { degree: 'i', chordId: '0-menor' },
      { degree: 'ii°', chordId: '2-dim' },
      { degree: 'III', chordId: '3-mayor' },
      { degree: 'iv', chordId: '5-menor' },
      { degree: 'v', chordId: '7-menor' },
      { degree: 'VI', chordId: '8-mayor' },
      { degree: 'VII', chordId: '10-mayor' },
      { degree: '+', chordId: '7-mayor', extraNote: 'V armónico (fuera de escala: Si)' },
    ],
    progressions: [
      { id: 'cm1', number: 1, degrees: 'i - iv - v', chordIds: ['0-menor', '5-menor', '7-menor'], feeling: 'base menor: blues, folk', rhythmCode: 'N' },
      { id: 'cm2', number: 2, degrees: 'i - VI - III - VII', chordIds: ['0-menor', '8-mayor', '3-mayor', '10-mayor'], feeling: 'épica pop en menor', rhythmCode: 'P' },
      { id: 'cm3', number: 3, degrees: 'i - VII - VI - VII', chordIds: ['0-menor', '10-mayor', '8-mayor', '10-mayor'], feeling: 'rock, groove menor', rhythmCode: 'P' },
      { id: 'cm4', number: 4, degrees: 'i - VII - VI - V', chordIds: ['0-menor', '10-mayor', '8-mayor', '7-mayor'], feeling: 'andaluza: dramática, flamenca', rhythmCode: 'C' },
      { id: 'cm5', number: 5, degrees: 'i - iv - V - i', chordIds: ['0-menor', '5-menor', '7-mayor', '0-menor'], feeling: 'cadencia menor clásica', rhythmCode: 'N' },
      { id: 'cm6', number: 6, degrees: 'i - VI - iv - V', chordIds: ['0-menor', '8-mayor', '5-menor', '7-mayor'], feeling: 'dramática, power ballad', rhythmCode: 'P' },
      { id: 'cm7', number: 7, degrees: 'VI - VII - i', chordIds: ['8-mayor', '10-mayor', '0-menor'], feeling: 'cierre épico', rhythmCode: 'N' },
    ],
  },
  {
    id: 'quintas-do',
    gameLabel: 'Juego 3 · Quintas',
    title: 'Acordes de quinta (Do mayor)',
    subtitle: 'Raíz + quinta + octava (1-5-1): las tres cuerdas graves, sin tercera',
    explanation: 'Al no tener tercera, no son ni mayores ni menores. La misma forma se desliza por el mástil.',
    root: 0,
    scalePitchClasses: [0, 2, 4, 5, 7, 9, 11],
    chords: [
      { degree: 'I', chordId: '0-5' },
      { degree: 'II', chordId: '2-5' },
      { degree: 'III', chordId: '4-5' },
      { degree: 'IV', chordId: '5-5' },
      { degree: 'V', chordId: '7-5' },
      { degree: 'VI', chordId: '9-5' },
      { degree: 'VII', chordId: '11-5', extraNote: 'fuera de la escala: Fa#' },
    ],
    progressions: [
      { id: 'q1', number: 1, degrees: 'I - IV - V', chordIds: ['0-5', '5-5', '7-5'], feeling: 'base: rock, punk', rhythmCode: 'N' },
      { id: 'q2', number: 2, degrees: 'I - V - VI - IV', chordIds: ['0-5', '7-5', '9-5', '5-5'], feeling: 'pop-punk', rhythmCode: 'M' },
      { id: 'q3', number: 3, degrees: 'VI - IV - I - V', chordIds: ['9-5', '5-5', '0-5', '7-5'], feeling: 'rock alternativo', rhythmCode: 'M' },
      { id: 'q4', number: 4, degrees: 'VI - V - IV - III', chordIds: ['9-5', '7-5', '5-5', '4-5'], feeling: 'andaluza, metal', rhythmCode: 'M' },
      { id: 'q5', number: 5, degrees: 'III - IV - III - II', chordIds: ['4-5', '5-5', '4-5', '2-5'], feeling: 'frigia: oscura, amenazante', rhythmCode: 'M' },
    ],
  },
  {
    id: 'sextas-do',
    gameLabel: 'Juego 4 · Sextas',
    title: 'Acordes de sexta (Do mayor)',
    subtitle: 'Acorde de 3 notas + la sexta (1-3-5-6)',
    explanation: 'Sonoridad cálida, swing y vintage. Si m7b5 comparte las mismas notas que Re menor 6 invertido.',
    root: 0,
    scalePitchClasses: [0, 2, 4, 5, 7, 9, 11],
    chords: [
      { degree: 'I', chordId: '0-6' },
      { degree: 'ii', chordId: '2-m6' },
      { degree: 'iii', chordId: '4-m6', extraNote: 'fuera de la escala: Do#' },
      { degree: 'IV', chordId: '5-6' },
      { degree: 'V', chordId: '7-6' },
      { degree: 'vi', chordId: '9-m6', extraNote: 'fuera de la escala: Fa#' },
      { degree: 'viiø', chordId: '11-m7b5' },
      { degree: '+', chordId: '0-m6', extraNote: 'préstamo menor: Mib' },
    ],
    progressions: [
      { id: 'sx1', number: 1, degrees: 'I - IV - V', chordIds: ['0-6', '5-6', '7-6'], feeling: 'base: swing, pop vintage', rhythmCode: 'N' },
      { id: 'sx2', number: 2, degrees: 'I - ii - V - I', chordIds: ['0-6', '2-m6', '7-6', '0-6'], feeling: 'cierre jazzero', rhythmCode: 'N' },
      { id: 'sx3', number: 3, degrees: 'I - i - IV - I', chordIds: ['0-6', '0-m6', '5-6', '0-6'], feeling: 'agridulce, nostálgica', rhythmCode: 'N' },
      { id: 'sx4', number: 4, degrees: 'I - vi - ii - V', chordIds: ['0-6', '9-m6', '2-m6', '7-6'], feeling: 'swing, nostalgia cálida', rhythmCode: 'P' },
    ],
  },
  {
    id: 'septimas-do',
    gameLabel: 'Juego extra · Séptimas',
    title: 'Acordes de séptima (Do mayor)',
    subtitle: 'Acorde de 3 notas + la séptima (1-3-5-7)',
    explanation: 'maj7 = 7.ª mayor · m7 = menor con 7.ª · 7 = dominante · m7b5 = semidisminuido. Ideal para jazz, bossa y lo-fi.',
    root: 0,
    scalePitchClasses: [0, 2, 4, 5, 7, 9, 11],
    chords: [
      { degree: 'I', chordId: '0-maj7' },
      { degree: 'ii', chordId: '2-m7' },
      { degree: 'iii', chordId: '4-m7' },
      { degree: 'IV', chordId: '5-maj7' },
      { degree: 'V', chordId: '7-7' },
      { degree: 'vi', chordId: '9-m7' },
      { degree: 'viiø', chordId: '11-m7b5' },
      { degree: '+', chordId: '2-7', extraNote: 'dominante secundario (Fa#)' },
    ],
    progressions: [
      { id: 's7-1', number: 1, degrees: 'I - vi - ii - V', chordIds: ['0-maj7', '9-m7', '2-m7', '7-7'], feeling: 'jazz, balada romántica', rhythmCode: 'N' },
      { id: 's7-2', number: 2, degrees: 'ii - V - I', chordIds: ['2-m7', '7-7', '0-maj7'], feeling: 'cierre de jazz', rhythmCode: 'N' },
      { id: 's7-3', number: 3, degrees: 'I - IV - I - IV', chordIds: ['0-maj7', '5-maj7', '0-maj7', '5-maj7'], feeling: 'flotante: lo-fi, chill', rhythmCode: 'P' },
      { id: 's7-4', number: 4, degrees: 'I - vi - II7 - V7', chordIds: ['0-maj7', '9-m7', '2-7', '7-7'], feeling: 'swing, animada', rhythmCode: 'P' },
      { id: 's7-5', number: 5, degrees: 'IV - V - iii - vi', chordIds: ['5-maj7', '7-7', '4-m7', '9-m7'], feeling: '"Royal Road": J-pop', rhythmCode: 'P' },
    ],
  },
  {
    id: 'suspendidos-do',
    gameLabel: 'Juego extra · Suspendidos',
    title: 'Suspendidos y add9 (Do mayor)',
    subtitle: 'La tercera se cambia por la 2.ª (sus2) o la 4.ª (sus4); add9 agrega la novena',
    explanation: 'Sin tercera no son ni mayores ni menores: suenan abiertos, cinematográficos y se usan mucho en indie, pop y rock.',
    root: 0,
    scalePitchClasses: [0, 2, 4, 5, 7, 9, 11],
    chords: [
      { degree: 'I', chordId: '0-sus2' },
      { degree: 'ii', chordId: '2-sus2' },
      { degree: 'iii', chordId: '4-sus4' },
      { degree: 'IV', chordId: '5-sus2' },
      { degree: 'V', chordId: '7-sus4' },
      { degree: 'vi', chordId: '9-sus2' },
      { degree: 'vii', chordId: '11-sus4', extraNote: 'fuera de la escala: Fa#' },
      { degree: '+', chordId: '0-add9', extraNote: 'mayor + novena' },
    ],
    progressions: [
      { id: 'su1', number: 1, degrees: 'I - IV - V', chordIds: ['0-sus2', '5-sus2', '7-sus4'], feeling: 'base: abierta, rock-pop', rhythmCode: 'N' },
      { id: 'su2', number: 2, degrees: 'I add9 - V - vi - IV', chordIds: ['0-add9', '7-sus4', '9-sus2', '5-sus2'], feeling: 'pop-rock con add9', rhythmCode: 'P' },
      { id: 'su3', number: 3, degrees: 'I - iii - vi - IV', chordIds: ['0-sus2', '4-sus4', '9-sus2', '5-sus2'], feeling: 'flotante: ambient, post-rock', rhythmCode: 'P' },
      { id: 'su4', number: 4, degrees: 'vi - V - IV - I', chordIds: ['9-sus2', '7-sus4', '5-sus2', '0-sus2'], feeling: 'descendente, cinematográfica', rhythmCode: 'P' },
    ],
  },
  {
    id: 'do-menor-armonica',
    gameLabel: 'Juego extra · Menor armónica',
    title: 'Escala de Do menor armónica',
    subtitle: 'Menor natural con el 7.º grado subido (Si natural)',
    explanation: 'Da un V mayor, un vii° disminuido y un III aumentado (Mib+). Tensión dramática, clásica y barroca.',
    root: 0,
    scalePitchClasses: [0, 2, 3, 5, 7, 8, 11],
    chords: [
      { degree: 'i', chordId: '0-menor' },
      { degree: 'ii°', chordId: '2-dim' },
      { degree: 'III+', chordId: '3-aug' },
      { degree: 'iv', chordId: '5-menor' },
      { degree: 'V', chordId: '7-mayor' },
      { degree: 'VI', chordId: '8-mayor' },
      { degree: 'vii°', chordId: '11-dim' },
      { degree: '+', chordId: '7-7b9', extraNote: 'dominante alterado 7b9' },
    ],
    progressions: [
      { id: 'ma1', number: 1, degrees: 'i - iv - V - i', chordIds: ['0-menor', '5-menor', '7-mayor', '0-menor'], feeling: 'cadencia menor clásica', rhythmCode: 'N' },
      { id: 'ma2', number: 2, degrees: 'i - III+ - iv - V', chordIds: ['0-menor', '3-aug', '5-menor', '7-mayor'], feeling: 'misteriosa y ascendente', rhythmCode: 'P' },
      { id: 'ma3', number: 3, degrees: 'i - VI - iv - V7b9', chordIds: ['0-menor', '8-mayor', '5-menor', '7-7b9'], feeling: 'dramática con dominante 7b9', rhythmCode: 'P' },
      { id: 'ma4', number: 4, degrees: 'i - vii° - i - V', chordIds: ['0-menor', '11-dim', '0-menor', '7-mayor'], feeling: 'el vii° tensa el regreso', rhythmCode: 'N' },
    ],
  },
  {
    id: 'sol-mayor',
    gameLabel: 'Juego extra · Sol mayor',
    title: 'Escala de Sol mayor',
    subtitle: 'Mismo patrón que Do mayor, con Fa# y digitaciones abiertas',
    explanation: '3 mayores (Sol, Do, Re), 3 menores (Lam, Sim, Mim) y 1 disminuido (Fa#°). Muy cómoda para guitarra acústica.',
    root: 7,
    scalePitchClasses: [7, 9, 11, 0, 2, 4, 6],
    chords: [
      { degree: 'I', chordId: '7-mayor' },
      { degree: 'ii', chordId: '9-menor' },
      { degree: 'iii', chordId: '11-menor' },
      { degree: 'IV', chordId: '0-mayor' },
      { degree: 'V', chordId: '2-mayor' },
      { degree: 'vi', chordId: '4-menor' },
      { degree: 'vii°', chordId: '6-dim' },
      { degree: '+', chordId: '2-7', extraNote: 'dominante V7 (Re 7)' },
    ],
    progressions: [
      { id: 'g1', number: 1, degrees: 'I - IV - V', chordIds: ['7-mayor', '0-mayor', '2-mayor'], feeling: 'base: rock, folk, blues', rhythmCode: 'N' },
      { id: 'g2', number: 2, degrees: 'I - V - vi - IV', chordIds: ['7-mayor', '2-mayor', '4-menor', '0-mayor'], feeling: 'pop actual, luminosa', rhythmCode: 'P' },
      { id: 'g3', number: 3, degrees: 'I - IV - V7 - I', chordIds: ['7-mayor', '0-mayor', '2-7', '7-mayor'], feeling: 'folk y country con 7.ª', rhythmCode: 'N' },
      { id: 'g4', number: 4, degrees: 'vi - IV - I - V', chordIds: ['4-menor', '0-mayor', '7-mayor', '2-mayor'], feeling: 'pop emotivo', rhythmCode: 'P' },
    ],
  },
  {
    id: 'pentatonica-blues',
    gameLabel: 'Juego extra · Pentatónica y Blues',
    title: 'Pentatónica y escala de blues (Do)',
    subtitle: 'Escalas de 5 notas + nota blue (Solb) para improvisar y armar punteos',
    explanation: 'La pentatónica menor o de blues de Do funciona sobre Dom, Dom7 y blues de 12 compases. La mayor de Do suena brillante sobre Do, Fa, Sol y Lam.',
    root: 0,
    scalePitchClasses: [0, 3, 5, 7, 10],
    blueNotePitchClass: 6,
    chords: [
      { degree: 'I7', chordId: '0-7', extraNote: 'dominante blues' },
      { degree: 'IV7', chordId: '5-7', extraNote: 'dominante con cejilla' },
      { degree: 'V7', chordId: '7-7', extraNote: 'dominante 7.ª menor' },
      { degree: 'i', chordId: '0-menor', extraNote: 'base pentatónica menor' },
      { degree: 'I', chordId: '0-mayor', extraNote: 'base pentatónica mayor' },
    ],
    progressions: [
      {
        id: 'bl1',
        number: 1,
        degrees: 'I7 x4 · IV7 x2 · I7 x2 · V7 · IV7 · I7 · V7',
        chordIds: ['0-7', '0-7', '0-7', '0-7', '5-7', '5-7', '0-7', '0-7', '7-7', '5-7', '0-7', '7-7'],
        feeling: 'blues clásico de 12 compases',
        rhythmCode: 'S',
      },
      {
        id: 'bl2',
        number: 2,
        degrees: 'I7 - IV7 - V7 - I7',
        chordIds: ['0-7', '5-7', '7-7', '0-7'],
        feeling: 'vuelta rápida de blues',
        rhythmCode: 'S',
      },
    ],
    pentatonicBoxes: {
      minor: [
        {
          name: 'Caja 1 · trastes 8–11',
          fretRange: [8, 11],
          positions: [
            { stringIdx: 0, fret: 8, isRoot: true }, { stringIdx: 0, fret: 11 },
            { stringIdx: 1, fret: 8 }, { stringIdx: 1, fret: 9, isBlue: true }, { stringIdx: 1, fret: 10 },
            { stringIdx: 2, fret: 8 }, { stringIdx: 2, fret: 10, isRoot: true },
            { stringIdx: 3, fret: 8 }, { stringIdx: 3, fret: 10 }, { stringIdx: 3, fret: 11, isBlue: true },
            { stringIdx: 4, fret: 8 }, { stringIdx: 4, fret: 11 },
            { stringIdx: 5, fret: 8, isRoot: true }, { stringIdx: 5, fret: 11 },
          ],
        },
        {
          name: 'Caja 2 · trastes 3–6',
          fretRange: [3, 6],
          positions: [
            { stringIdx: 0, fret: 3 }, { stringIdx: 0, fret: 6 },
            { stringIdx: 1, fret: 3, isRoot: true }, { stringIdx: 1, fret: 6 },
            { stringIdx: 2, fret: 3 }, { stringIdx: 2, fret: 4, isBlue: true }, { stringIdx: 2, fret: 5 },
            { stringIdx: 3, fret: 3 }, { stringIdx: 3, fret: 5, isRoot: true },
            { stringIdx: 4, fret: 4 }, { stringIdx: 4, fret: 6 },
            { stringIdx: 5, fret: 3 }, { stringIdx: 5, fret: 6 },
          ],
        },
      ],
      major: [
        {
          name: 'Caja 1 Mayor · trastes 5–8',
          fretRange: [5, 8],
          positions: [
            { stringIdx: 0, fret: 5 }, { stringIdx: 0, fret: 8, isRoot: true },
            { stringIdx: 1, fret: 5 }, { stringIdx: 1, fret: 7 },
            { stringIdx: 2, fret: 5 }, { stringIdx: 2, fret: 7 },
            { stringIdx: 3, fret: 5, isRoot: true }, { stringIdx: 3, fret: 7 },
            { stringIdx: 4, fret: 5 }, { stringIdx: 4, fret: 8 },
            { stringIdx: 5, fret: 5 }, { stringIdx: 5, fret: 8, isRoot: true },
          ],
        },
      ],
    },
  },
  {
    id: 'variaciones-escalas',
    gameLabel: 'Juego final · Variaciones',
    title: 'Variaciones entre escalas',
    subtitle: 'Mezclas de Do mayor, Do menor y préstamos modales',
    explanation: 'Combina gemelos de color (Do → Do maj7 → Do add9) y préstamos del modo menor (Fam, Lab, Sib, Mib) para giros cinematográficos.',
    root: 0,
    scalePitchClasses: [0, 2, 4, 5, 7, 9, 11],
    chords: [
      { degree: 'I maj7', chordId: '0-maj7' },
      { degree: 'I add9', chordId: '0-add9' },
      { degree: 'bVI', chordId: '8-mayor', extraNote: 'préstamo menor' },
      { degree: 'bVII', chordId: '10-mayor', extraNote: 'préstamo mixolidio' },
      { degree: 'bIII', chordId: '3-mayor', extraNote: 'préstamo menor' },
      { degree: 'iv', chordId: '5-menor', extraNote: 'subdominante menor' },
      { degree: 'III', chordId: '4-mayor', extraNote: 'tensión hacia Lam' },
      { degree: 'V 9sus4', chordId: '7-9sus4' },
    ],
    progressions: [
      { id: 'v1', number: 1, degrees: 'I maj7 - bVI - IV maj7 - V sus4', chordIds: ['0-maj7', '8-mayor', '5-maj7', '7-sus4'], feeling: 'cinematográfica: se oscurece y se abre', rhythmCode: 'P', isVariation: true },
      { id: 'v2', number: 2, degrees: 'I add9 - bIII - bVII - IV sus2', chordIds: ['0-add9', '3-mayor', '10-mayor', '5-sus2'], feeling: 'épica y luminosa, rock suave', rhythmCode: 'C', isVariation: true },
      { id: 'v3', number: 3, degrees: 'I maj7 - IV maj7 - iv - I add9', chordIds: ['0-maj7', '5-maj7', '5-menor', '0-add9'], feeling: 'agridulce: el iv entristece y vuelve la luz', rhythmCode: 'N', isVariation: true },
      { id: 'v4', number: 4, degrees: 'I - III - vi - IV', chordIds: ['0-mayor', '4-mayor', '9-menor', '5-mayor'], feeling: 'cromática: el Mi mayor tensa hacia Lam', rhythmCode: 'P', isVariation: true },
      { id: 'v5', number: 5, degrees: 'i - IV - i - bVII', chordIds: ['0-menor', '5-mayor', '0-menor', '10-mayor'], feeling: 'dórica: groove oscuro pero melódico', rhythmCode: 'P', isVariation: true },
      { id: 'v6', number: 6, degrees: 'IV maj7 - V 9sus4 - iii7 - vi m11', chordIds: ['5-maj7', '7-9sus4', '4-m7', '9-m11'], feeling: '"Royal Road" moderna con 9sus4 y m11', rhythmCode: 'P', isVariation: true },
    ],
  },
];
`;export{e as default};