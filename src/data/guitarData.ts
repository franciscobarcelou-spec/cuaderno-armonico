import {
  ChordBarre,
  ChordCategory,
  ChordDefinition,
  ChordQualityId,
  NoteIndex,
  ScaleSheet,
  StrumPatternCode,
} from '../types/music';
import { OPEN_STRING_MIDI } from '../lib/audioEngine';

export const NOTE_NAMES_SHARP: Record<NoteIndex, string> = {
  0: 'Do',
  1: 'Do#',
  2: 'Re',
  3: 'Re#',
  4: 'Mi',
  5: 'Fa',
  6: 'Fa#',
  7: 'Sol',
  8: 'Sol#',
  9: 'La',
  10: 'La#',
  11: 'Si',
};

export const NOTE_NAMES_FLAT: Record<NoteIndex, string> = {
  0: 'Do',
  1: 'Reb',
  2: 'Re',
  3: 'Mib',
  4: 'Mi',
  5: 'Fa',
  6: 'Solb',
  7: 'Sol',
  8: 'Lab',
  9: 'La',
  10: 'Sib',
  11: 'Si',
};

export const NOTE_DISPLAY_DUAL: Record<NoteIndex, string> = {
  0: 'Do',
  1: 'Do#/Reb',
  2: 'Re',
  3: 'Re#/Mib',
  4: 'Mi',
  5: 'Fa',
  6: 'Fa#/Solb',
  7: 'Sol',
  8: 'Sol#/Lab',
  9: 'La',
  10: 'La#/Sib',
  11: 'Si',
};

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

export const CHORD_CATEGORIES: { id: ChordCategory | 'all'; label: string }[] = [
  { id: 'all', label: 'Todas (28)' },
  { id: 'triadas', label: 'Tríadas' },
  { id: 'suspendidos', label: 'Sus / Add / 5' },
  { id: 'sextas_septimas', label: 'Sextas y 7.ª' },
  { id: 'tensiones', label: 'Novenas / 11 / 13' },
  { id: 'inversiones', label: 'Inversiones' },
];

export interface QualityMeta {
  id: ChordQualityId;
  category: ChordCategory;
  nameSuffix: string;
  shortSuffix: string;
  subtitle: string;
  formula: string;
  intervals: number[]; // semitones from root
  preferFlat?: boolean;
}

export const CHORD_QUALITIES: QualityMeta[] = [
  { id: 'mayor', category: 'triadas', nameSuffix: 'mayor', shortSuffix: '', subtitle: 'acorde mayor', formula: '1 - 3 - 5', intervals: [0, 4, 7] },
  { id: 'menor', category: 'triadas', nameSuffix: 'menor', shortSuffix: 'm', subtitle: 'acorde menor', formula: '1 - b3 - 5', intervals: [0, 3, 7], preferFlat: true },
  { id: 'dim', category: 'triadas', nameSuffix: 'dim', shortSuffix: '°', subtitle: 'disminuido (tríada)', formula: '1 - b3 - b5', intervals: [0, 3, 6], preferFlat: true },
  { id: 'aug', category: 'triadas', nameSuffix: 'aug', shortSuffix: '+', subtitle: 'aumentado (simétrico)', formula: '1 - 3 - #5', intervals: [0, 4, 8] },
  { id: 'sus2', category: 'suspendidos', nameSuffix: 'sus2', shortSuffix: ' sus2', subtitle: 'sin tercera (2.ª)', formula: '1 - 2 - 5', intervals: [0, 2, 7] },
  { id: 'sus4', category: 'suspendidos', nameSuffix: 'sus4', shortSuffix: ' sus4', subtitle: 'sin tercera (4.ª)', formula: '1 - 4 - 5', intervals: [0, 5, 7] },
  { id: 'add9', category: 'suspendidos', nameSuffix: 'add9', shortSuffix: ' add9', subtitle: 'mayor + novena (sin 7.ª)', formula: '1 - 3 - 5 - 9', intervals: [0, 4, 7, 2] },
  { id: 'add4', category: 'suspendidos', nameSuffix: 'add4', shortSuffix: ' add4', subtitle: 'mayor + cuarta (sin 7.ª)', formula: '1 - 3 - 5 - 4', intervals: [0, 4, 7, 5] },
  { id: '5', category: 'suspendidos', nameSuffix: '5', shortSuffix: '5', subtitle: 'quinta (1-5-1)', formula: '1 - 5', intervals: [0, 7] },
  { id: 'cuartal', category: 'suspendidos', nameSuffix: 'cuartal', shortSuffix: ' cuartal', subtitle: 'por cuartas (1-4-b7)', formula: '1 - 4 - b7', intervals: [0, 5, 10], preferFlat: true },
  { id: '6', category: 'sextas_septimas', nameSuffix: '6', shortSuffix: '6', subtitle: 'mayor + 6.ª', formula: '1 - 3 - 5 - 6', intervals: [0, 4, 7, 9] },
  { id: 'm6', category: 'sextas_septimas', nameSuffix: 'm6', shortSuffix: 'm6', subtitle: 'menor + 6.ª', formula: '1 - b3 - 5 - 6', intervals: [0, 3, 7, 9], preferFlat: true },
  { id: '6/9', category: 'sextas_septimas', nameSuffix: '6/9', shortSuffix: ' 6/9', subtitle: 'mayor + 6.ª + 9.ª', formula: '1 - 3 - 5 - 6 - 9', intervals: [0, 4, 7, 9, 2] },
  { id: 'maj7', category: 'sextas_septimas', nameSuffix: 'maj7', shortSuffix: ' maj7', subtitle: 'mayor con 7.ª mayor', formula: '1 - 3 - 5 - 7', intervals: [0, 4, 7, 11] },
  { id: 'm7', category: 'sextas_septimas', nameSuffix: 'm7', shortSuffix: 'm7', subtitle: 'menor con 7.ª', formula: '1 - b3 - 5 - b7', intervals: [0, 3, 7, 10], preferFlat: true },
  { id: '7', category: 'sextas_septimas', nameSuffix: '7', shortSuffix: '7', subtitle: 'dominante (7.ª menor)', formula: '1 - 3 - 5 - b7', intervals: [0, 4, 7, 10], preferFlat: true },
  { id: 'm7b5', category: 'sextas_septimas', nameSuffix: 'm7b5', shortSuffix: 'm7b5', subtitle: 'semidisminuido', formula: '1 - b3 - b5 - b7', intervals: [0, 3, 6, 10], preferFlat: true },
  { id: 'dim7', category: 'sextas_septimas', nameSuffix: 'dim7', shortSuffix: ' dim7', subtitle: 'disminuido de 7.ª (simétrico)', formula: '1 - b3 - b5 - bb7', intervals: [0, 3, 6, 9], preferFlat: true },
  { id: '7sus4', category: 'sextas_septimas', nameSuffix: '7sus4', shortSuffix: ' 7sus4', subtitle: 'dominante sin 3.ª (4.ª)', formula: '1 - 4 - 5 - b7', intervals: [0, 5, 7, 10], preferFlat: true },
  { id: '9', category: 'tensiones', nameSuffix: '9', shortSuffix: '9', subtitle: 'dominante con 9.ª', formula: '1 - 3 - 5 - b7 - 9', intervals: [0, 4, 7, 10, 2], preferFlat: true },
  { id: 'maj9', category: 'tensiones', nameSuffix: 'maj9', shortSuffix: ' maj9', subtitle: '7.ª mayor + 9.ª', formula: '1 - 3 - 5 - 7 - 9', intervals: [0, 4, 7, 11, 2] },
  { id: 'm9', category: 'tensiones', nameSuffix: 'm9', shortSuffix: 'm9', subtitle: 'menor con 7.ª + 9.ª', formula: '1 - b3 - 5 - b7 - 9', intervals: [0, 3, 7, 10, 2], preferFlat: true },
  { id: '11', category: 'tensiones', nameSuffix: '11', shortSuffix: ' 11', subtitle: 'dominante sin 3.ª: 9.ª y 11.ª', formula: '1 - 5 - b7 - 9 - 11', intervals: [0, 7, 10, 2, 5], preferFlat: true },
  { id: '13', category: 'tensiones', nameSuffix: '13', shortSuffix: ' 13', subtitle: 'dominante con 13.ª', formula: '1 - 3 - 5 - b7 - 9 - 13', intervals: [0, 4, 7, 10, 2, 9], preferFlat: true },
  { id: 'inv1_mayor', category: 'inversiones', nameSuffix: '1.ª inv.', shortSuffix: '/3', subtitle: '1.ª inversión (3.ª en el bajo)', formula: '3 - 5 - 1', intervals: [0, 4, 7] },
  { id: 'inv2_mayor', category: 'inversiones', nameSuffix: '2.ª inv.', shortSuffix: '/5', subtitle: '2.ª inversión (5.ª en el bajo)', formula: '5 - 1 - 3', intervals: [0, 4, 7] },
  { id: 'inv1_menor', category: 'inversiones', nameSuffix: 'm 1.ª inv.', shortSuffix: 'm/b3', subtitle: '1.ª inversión menor (3.ª en el bajo)', formula: 'b3 - 5 - 1', intervals: [0, 3, 7], preferFlat: true },
  { id: 'inv2_menor', category: 'inversiones', nameSuffix: 'm 2.ª inv.', shortSuffix: 'm/5', subtitle: '2.ª inversión menor (5.ª en el bajo)', formula: '5 - 1 - b3', intervals: [0, 3, 7], preferFlat: true },
];

interface RawVoicing {
  frets: (number | null)[];
  fingers: (number | null)[];
  barre?: ChordBarre;
  subtitle?: string;
}

// Hand-crafted exact canonical open & iconic voicings directly matching the uploaded PDFs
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

  // === SUS2 / SUS4 / ADD9 / ADD4 ===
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

  '0-add4': { frets: [null, 3, 3, 0, 1, 0], fingers: [null, 2, 3, null, 1, null] },
  '4-add4': { frets: [0, 2, 2, 2, 0, 0], fingers: [null, 2, 3, 4, null, null] },
  '9-add4': { frets: [null, 0, 0, 2, 2, 0], fingers: [null, null, null, 1, 2, null] },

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

// Movable template shapes anchored at root string fret = 0 (offset added by root pitch)
interface MovableTemplate {
  anchorString: 0 | 1 | 2; // 0 = E6 (open pitch 4), 1 = A5 (open pitch 9), 2 = D4 (open pitch 2)
  offsets: (number | null)[];
  fingers: (number | null)[];
  barre?: { offset: number; fromString: number; toString: number; finger: number };
  subtitle?: string;
}

const MOVABLE_TEMPLATES: Record<ChordQualityId, MovableTemplate[]> = {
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
  sus2: [
    { anchorString: 1, offsets: [null, 0, 2, 2, 0, 0], fingers: [null, 1, 3, 4, 1, 1], barre: { offset: 0, fromString: 1, toString: 5, finger: 1 } },
    { anchorString: 2, offsets: [null, null, 0, 2, 3, 0], fingers: [null, null, 1, 2, 4, 1] },
  ],
  sus4: [
    { anchorString: 0, offsets: [0, 2, 2, 2, 0, 0], fingers: [1, 2, 3, 4, 1, 1], barre: { offset: 0, fromString: 0, toString: 5, finger: 1 } },
    { anchorString: 1, offsets: [null, 0, 2, 2, 3, 0], fingers: [null, 1, 2, 3, 4, 1], barre: { offset: 0, fromString: 1, toString: 5, finger: 1 } },
  ],
  add9: [
    { anchorString: 0, offsets: [0, 2, 4, 1, 0, 0], fingers: [1, 2, 4, 1, 1, 1], barre: { offset: 0, fromString: 0, toString: 5, finger: 1 } },
    { anchorString: 1, offsets: [null, 0, 2, 4, 2, 0], fingers: [null, 1, 2, 4, 3, 1] },
  ],
  add4: [
    { anchorString: 0, offsets: [0, 2, 2, 1, 0, 1], fingers: [1, 3, 4, 2, 1, 2] },
    { anchorString: 1, offsets: [null, 0, 0, 2, 2, 0], fingers: [null, 1, 1, 3, 4, 1] },
  ],
  '5': [
    { anchorString: 0, offsets: [0, 2, 2, null, null, null], fingers: [1, 3, 4, null, null, null] },
    { anchorString: 1, offsets: [null, 0, 2, 2, null, null], fingers: [null, 1, 3, 4, null, null] },
  ],
  cuartal: [
    { anchorString: 1, offsets: [null, 0, 0, 0, null, null], fingers: [null, 1, 1, 1, null, null], barre: { offset: 0, fromString: 1, toString: 3, finger: 1 } },
    { anchorString: 0, offsets: [0, 0, 0, null, null, null], fingers: [1, 1, 1, null, null, null], barre: { offset: 0, fromString: 0, toString: 2, finger: 1 } },
  ],
  '6': [
    { anchorString: 0, offsets: [0, null, -1, 1, 0, null], fingers: [2, null, 1, 4, 3, null] },
    { anchorString: 1, offsets: [null, 0, 2, 2, 2, 2], fingers: [null, 1, 2, 3, 3, 3], barre: { offset: 2, fromString: 2, toString: 5, finger: 3 } },
  ],
  m6: [
    { anchorString: 0, offsets: [0, null, -1, 0, 0, null], fingers: [2, null, 1, 3, 4, null] },
    { anchorString: 1, offsets: [null, 0, 2, 2, 1, 2], fingers: [null, 1, 2, 3, 1, 4] },
  ],
  '6/9': [
    { anchorString: 1, offsets: [null, 0, -1, -1, 0, 0], fingers: [null, 2, 1, 1, 3, 4], barre: { offset: -1, fromString: 2, toString: 3, finger: 1 } },
    { anchorString: 0, offsets: [0, -1, -1, -1, 0, 0], fingers: [2, 1, 1, 1, 3, 4] },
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
  '11': [
    { anchorString: 1, offsets: [null, 0, 0, 0, 0, 0], fingers: [null, 1, 1, 1, 1, 1], barre: { offset: 0, fromString: 1, toString: 5, finger: 1 } },
    { anchorString: 0, offsets: [0, 0, 0, 0, 0, null], fingers: [1, 1, 1, 1, 1, null], barre: { offset: 0, fromString: 0, toString: 4, finger: 1 } },
  ],
  '13': [
    { anchorString: 0, offsets: [0, null, 0, 1, 2, 0], fingers: [1, null, 1, 2, 4, 1], barre: { offset: 0, fromString: 0, toString: 5, finger: 1 } },
    { anchorString: 1, offsets: [null, 0, -1, 0, 0, 2], fingers: [null, 2, 1, 3, 3, 4] },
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

const ANCHOR_OPEN_PC: Record<0 | 1 | 2, number> = { 0: 4, 1: 9, 2: 2 };

function computeMovableVoicing(root: NoteIndex, quality: ChordQualityId): RawVoicing {
  const candidates = MOVABLE_TEMPLATES[quality];
  let best: { voicing: RawVoicing; score: number } | null = null;

  for (const tpl of candidates) {
    const baseAnchor = (root - ANCHOR_OPEN_PC[tpl.anchorString] + 12) % 12;
    for (const shift of [0, 12]) {
      const anchorFret = baseAnchor + shift;
      const frets = tpl.offsets.map((off) => (off === null ? null : anchorFret + off));
      const positive = frets.filter((f): f is number => f !== null);
      if (positive.some((f) => f < 0 || f > 12)) continue;
      const minFret = Math.min(...positive.filter((f) => f > 0), 12);
      const maxFret = Math.max(...positive, 0);
      if (maxFret - minFret > 4) continue;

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

      // Prefer lowest comfortable position on neck (frets 1-7)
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
  return { frets: [null, 3, 2, 0, 1, 0], fingers: [null, 3, 2, null, 1, null] };
}

export function getSoundedNoteNames(
  frets: (number | null)[],
  root: NoteIndex,
  preferFlat: boolean
): { notes: string[]; bassPc: NoteIndex } {
  const useFlat = preferFlat || [1, 3, 5, 8, 10].includes(root);
  const dict = useFlat ? NOTE_NAMES_FLAT : NOTE_NAMES_SHARP;
  const seen = new Set<number>();
  const ordered: string[] = [];
  let bassPc: NoteIndex = root;
  let foundBass = false;

  for (let s = 0; s < 6; s++) {
    const f = frets[s];
    if (f !== null && f !== undefined) {
      const pc = ((OPEN_STRING_MIDI[s] + f) % 12) as NoteIndex;
      if (!foundBass) {
        bassPc = pc;
        foundBass = true;
      }
      if (!seen.has(pc)) {
        seen.add(pc);
        ordered.push(dict[pc]);
      }
    }
  }

  // Put root first in display list for readability
  const rootName = dict[root];
  const rest = ordered.filter((n) => n !== rootName);
  return {
    notes: seen.has(root) ? [rootName, ...rest] : ordered,
    bassPc,
  };
}

function calcBaseFret(frets: (number | null)[]): number {
  const nonZero = frets.filter((f): f is number => f !== null && f > 0);
  if (nonZero.length === 0) return 1;
  const maxF = Math.max(...nonZero);
  const minF = Math.min(...nonZero);
  if (maxF <= 4) return 1;
  return minF;
}

function buildAllChords(): Record<string, ChordDefinition> {
  const map: Record<string, ChordDefinition> = {};
  const roots: NoteIndex[] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];

  for (const root of roots) {
    for (const q of CHORD_QUALITIES) {
      const id = `${root}-${q.id}`;
      const raw = EXACT_OPEN_VOICINGS[id] ?? computeMovableVoicing(root, q.id);
      const { notes, bassPc } = getSoundedNoteNames(raw.frets, root, Boolean(q.preferFlat));
      const useFlat = Boolean(q.preferFlat) || [1, 3, 5, 8, 10].includes(root);
      const rootSimple = useFlat ? NOTE_NAMES_FLAT[root] : NOTE_NAMES_SHARP[root];
      const rootDual = NOTE_DISPLAY_DUAL[root];

      let name = `${rootDual} ${q.nameSuffix}`;
      let shortName = `${rootSimple}${q.shortSuffix}`;

      // Proper slash notation for inversions (e.g., Do/Mi, Do/Sol, Dom/Mib)
      if (q.id === 'inv1_mayor') {
        const thirdPc = ((root + 4) % 12) as NoteIndex;
        const bassName = (useFlat ? NOTE_NAMES_FLAT : NOTE_NAMES_SHARP)[thirdPc];
        name = `${rootSimple}/${bassName}`;
        shortName = `${rootSimple}/${bassName}`;
      } else if (q.id === 'inv2_mayor') {
        const fifthPc = ((root + 7) % 12) as NoteIndex;
        const bassName = (useFlat ? NOTE_NAMES_FLAT : NOTE_NAMES_SHARP)[fifthPc];
        name = `${rootSimple}/${bassName}`;
        shortName = `${rootSimple}/${bassName}`;
      } else if (q.id === 'inv1_menor') {
        const m3Pc = ((root + 3) % 12) as NoteIndex;
        const bassName = NOTE_NAMES_FLAT[m3Pc];
        name = `${rootSimple}m/${bassName}`;
        shortName = `${rootSimple}m/${bassName}`;
      } else if (q.id === 'inv2_menor') {
        const fifthPc = ((root + 7) % 12) as NoteIndex;
        const bassName = (useFlat ? NOTE_NAMES_FLAT : NOTE_NAMES_SHARP)[fifthPc];
        name = `${rootSimple}m/${bassName}`;
        shortName = `${rootSimple}m/${bassName}`;
      }

      // Check if 5th is omitted
      const fifthPc = (root + 7) % 12;
      const soundedPcs = new Set(
        raw.frets
          .map((f, idx) => (f === null ? null : (OPEN_STRING_MIDI[idx] + f) % 12))
          .filter((v): v is number => v !== null)
      );
      const needsFifth = q.intervals.includes(7);
      const omittedNote = needsFifth && !soundedPcs.has(fifthPc) ? 'sin la 5.ª' : undefined;

      // Ensure bass note reflects sounded pitch on inversions
      void bassPc;

      map[id] = {
        id,
        root,
        quality: q.id,
        category: q.category,
        name,
        shortName,
        subtitle: raw.subtitle ?? q.subtitle,
        formula: q.formula,
        notes,
        frets: raw.frets,
        fingers: raw.fingers,
        barre: raw.barre,
        baseFret: calcBaseFret(raw.frets),
        omittedNote,
      };
    }
  }
  return map;
}

export const CHORD_LIBRARY: Record<string, ChordDefinition> = buildAllChords();
export const ALL_CHORDS_LIST: ChordDefinition[] = Object.values(CHORD_LIBRARY);

export function getChordById(id: string): ChordDefinition {
  return CHORD_LIBRARY[id] ?? CHORD_LIBRARY['0-mayor'];
}

// === ALL 9 SCALE SHEETS + VARIACIONES FROM fichas_escalas_y_acordes_guitarra_v8_resumen.pdf ===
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
      { degree: '+', chordId: '7-7', extraNote: 'dominante con 7.ª' },
    ],
    progressions: [
      { id: 'ma1', number: 1, degrees: 'i - iv - V - i', chordIds: ['0-menor', '5-menor', '7-mayor', '0-menor'], feeling: 'cadencia menor clásica', rhythmCode: 'N' },
      { id: 'ma2', number: 2, degrees: 'i - III+ - iv - V', chordIds: ['0-menor', '3-aug', '5-menor', '7-mayor'], feeling: 'misteriosa y ascendente', rhythmCode: 'P' },
      { id: 'ma3', number: 3, degrees: 'i - VI - iv - V7', chordIds: ['0-menor', '8-mayor', '5-menor', '7-7'], feeling: 'dramática con dominante 7.ª', rhythmCode: 'P' },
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
      { degree: 'V sus4', chordId: '7-sus4' },
    ],
    progressions: [
      { id: 'v1', number: 1, degrees: 'I maj7 - bVI - IV maj7 - V sus4', chordIds: ['0-maj7', '8-mayor', '5-maj7', '7-sus4'], feeling: 'cinematográfica: se oscurece y se abre', rhythmCode: 'P', isVariation: true },
      { id: 'v2', number: 2, degrees: 'I add9 - bIII - bVII - IV sus2', chordIds: ['0-add9', '3-mayor', '10-mayor', '5-sus2'], feeling: 'épica y luminosa, rock suave', rhythmCode: 'C', isVariation: true },
      { id: 'v3', number: 3, degrees: 'I maj7 - IV maj7 - iv - I add9', chordIds: ['0-maj7', '5-maj7', '5-menor', '0-add9'], feeling: 'agridulce: el iv entristece y vuelve la luz', rhythmCode: 'N', isVariation: true },
      { id: 'v4', number: 4, degrees: 'I - III - vi - IV', chordIds: ['0-mayor', '4-mayor', '9-menor', '5-mayor'], feeling: 'cromática: el Mi mayor tensa hacia Lam', rhythmCode: 'P', isVariation: true },
      { id: 'v5', number: 5, degrees: 'i - IV - i - bVII', chordIds: ['0-menor', '5-mayor', '0-menor', '10-mayor'], feeling: 'dórica: groove oscuro pero melódico', rhythmCode: 'P', isVariation: true },
      { id: 'v6', number: 6, degrees: 'IV maj7 - V sus4 - iii7 - vi sus2', chordIds: ['5-maj7', '7-sus4', '4-m7', '9-sus2'], feeling: '"Royal Road" con colores: soñadora', rhythmCode: 'P', isVariation: true },
    ],
  },
];
