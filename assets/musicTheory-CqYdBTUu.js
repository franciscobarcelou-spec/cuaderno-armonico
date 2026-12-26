var e=`import {
  AccidentalPreference,
  ChordDefinition,
  GuitarTuning,
  IntervalSpec,
  NotationSystem,
  NoteIndex,
  TuningId,
} from '../types/music';

export const NOTE_NAMES_SHARP_ES: Record<NoteIndex, string> = {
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

export const NOTE_NAMES_FLAT_ES: Record<NoteIndex, string> = {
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

export const NOTE_DISPLAY_DUAL_ES: Record<NoteIndex, string> = {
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

export const NOTE_NAMES_SHARP_EN: Record<NoteIndex, string> = {
  0: 'C',
  1: 'C#',
  2: 'D',
  3: 'D#',
  4: 'E',
  5: 'F',
  6: 'F#',
  7: 'G',
  8: 'G#',
  9: 'A',
  10: 'A#',
  11: 'B',
};

export const NOTE_NAMES_FLAT_EN: Record<NoteIndex, string> = {
  0: 'C',
  1: 'Db',
  2: 'D',
  3: 'Eb',
  4: 'E',
  5: 'F',
  6: 'Gb',
  7: 'G',
  8: 'Ab',
  9: 'A',
  10: 'Bb',
  11: 'B',
};

export const NOTE_DISPLAY_DUAL_EN: Record<NoteIndex, string> = {
  0: 'C',
  1: 'C#/Db',
  2: 'D',
  3: 'D#/Eb',
  4: 'E',
  5: 'F',
  6: 'F#/Gb',
  7: 'G',
  8: 'G#/Ab',
  9: 'A',
  10: 'A#/Bb',
  11: 'B',
};

const NATURAL_LETTERS_ES = ['Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Si'] as const;
const NATURAL_LETTERS_EN = ['C', 'D', 'E', 'F', 'G', 'A', 'B'] as const;
const NATURAL_PCS = [0, 2, 4, 5, 7, 9, 11] as const;

export const GUITAR_TUNINGS: Record<TuningId, GuitarTuning> = {
  standard: {
    id: 'standard',
    name: 'Estándar (E A D G B e)',
    shortLabel: 'Estándar',
    midi: [40, 45, 50, 55, 59, 64],
    stringLabels: ['E', 'A', 'D', 'G', 'B', 'e'],
    description: 'Afinación estándar universal de guitarra de 6 cuerdas.',
  },
  drop_d: {
    id: 'drop_d',
    name: 'Drop D (D A D G B e)',
    shortLabel: 'Drop D',
    midi: [38, 45, 50, 55, 59, 64],
    stringLabels: ['D', 'A', 'D', 'G', 'B', 'e'],
    description: '6.ª cuerda bajada un tono a Re. Power chords con un dedo y graves profundos.',
  },
  eb_standard: {
    id: 'eb_standard',
    name: 'Medio tono abajo (Eb Ab Db Gb Bb eb)',
    shortLabel: 'Eb Std',
    midi: [39, 44, 49, 54, 58, 63],
    stringLabels: ['Eb', 'Ab', 'Db', 'Gb', 'Bb', 'eb'],
    description: 'Todas las cuerdas medio tono abajo. Clásica en rock, blues (Hendrix, SRV) y voz.',
  },
  d_standard: {
    id: 'd_standard',
    name: 'Un tono abajo (D G C F A d)',
    shortLabel: 'D Std',
    midi: [38, 43, 48, 53, 57, 62],
    stringLabels: ['D', 'G', 'C', 'F', 'A', 'd'],
    description: 'Todas las cuerdas un tono abajo. Más cuerpo y menor tensión de cuerdas.',
  },
  dadgad: {
    id: 'dadgad',
    name: 'DADGAD (D A D G A d)',
    shortLabel: 'DADGAD',
    midi: [38, 45, 50, 55, 57, 62],
    stringLabels: ['D', 'A', 'D', 'G', 'A', 'd'],
    description: 'Afinación modal celta/folk (Re sus4 abierto). Ideal para fingerstyle y acordes abiertos.',
  },
  open_g: {
    id: 'open_g',
    name: 'Open G (D G D G B d)',
    shortLabel: 'Open G',
    midi: [38, 43, 50, 55, 59, 62],
    stringLabels: ['D', 'G', 'D', 'G', 'B', 'd'],
    description: 'Sol mayor abierto al aire. Clásica de blues slide y rock clásico.',
  },
  open_d: {
    id: 'open_d',
    name: 'Open D (D A D F# A d)',
    shortLabel: 'Open D',
    midi: [38, 45, 50, 54, 57, 62],
    stringLabels: ['D', 'A', 'D', 'F#', 'A', 'd'],
    description: 'Re mayor abierto al aire. Muy resonante para acústica, folk y slide.',
  },
};

export const TUNING_LIST: GuitarTuning[] = Object.values(GUITAR_TUNINGS);

export function getTuningById(id: TuningId): GuitarTuning {
  return GUITAR_TUNINGS[id] ?? GUITAR_TUNINGS.standard;
}

export function getNoteDict(notation: NotationSystem, useFlat: boolean): Record<NoteIndex, string> {
  if (notation === 'american') {
    return useFlat ? NOTE_NAMES_FLAT_EN : NOTE_NAMES_SHARP_EN;
  }
  return useFlat ? NOTE_NAMES_FLAT_ES : NOTE_NAMES_SHARP_ES;
}

export function getNoteDual(pc: NoteIndex, notation: NotationSystem): string {
  return notation === 'american' ? NOTE_DISPLAY_DUAL_EN[pc] : NOTE_DISPLAY_DUAL_ES[pc];
}

export function resolveUseFlat(
  root: NoteIndex,
  preferFlatQuality: boolean,
  accidentalPref: AccidentalPreference = 'auto'
): boolean {
  if (accidentalPref === 'flat') return true;
  if (accidentalPref === 'sharp') return false;
  return preferFlatQuality || [1, 3, 5, 8, 10].includes(root);
}

export function formatNote(
  pc: NoteIndex,
  notation: NotationSystem,
  useFlat: boolean
): string {
  return getNoteDict(notation, useFlat)[pc];
}

export interface RootLetterSpelling {
  letterIdx: number; // 0..6 (C/Do .. B/Si)
  accidental: -1 | 0 | 1;
}

/**
 * Returns the diatonic letter index & accidental for a root pitch class,
 * honoring sharp vs flat spelling preference.
 */
export function getRootLetterSpelling(root: NoteIndex, useFlat: boolean): RootLetterSpelling {
  switch (root) {
    case 0: return { letterIdx: 0, accidental: 0 };
    case 1: return useFlat ? { letterIdx: 1, accidental: -1 } : { letterIdx: 0, accidental: 1 };
    case 2: return { letterIdx: 1, accidental: 0 };
    case 3: return useFlat ? { letterIdx: 2, accidental: -1 } : { letterIdx: 1, accidental: 1 };
    case 4: return { letterIdx: 2, accidental: 0 };
    case 5: return { letterIdx: 3, accidental: 0 };
    case 6: return useFlat ? { letterIdx: 4, accidental: -1 } : { letterIdx: 3, accidental: 1 };
    case 7: return { letterIdx: 4, accidental: 0 };
    case 8: return useFlat ? { letterIdx: 5, accidental: -1 } : { letterIdx: 4, accidental: 1 };
    case 9: return { letterIdx: 5, accidental: 0 };
    case 10: return useFlat ? { letterIdx: 6, accidental: -1 } : { letterIdx: 5, accidental: 1 };
    case 11: return { letterIdx: 6, accidental: 0 };
  }
}

function accidentalToSymbol(acc: number): string {
  if (acc === 0) return '';
  if (acc === 1) return '#';
  if (acc === 2) return '##';
  if (acc === -1) return 'b';
  if (acc === -2) return 'bb';
  return '';
}

/**
 * Spells a single diatonic interval from a spelled root, supporting theoretical
 * enharmonics (Mi#, Fab, Si#, Dob) and double accidentals (##, bb).
 */
export function spellIntervalNote(
  root: NoteIndex,
  useFlat: boolean,
  spec: IntervalSpec,
  notation: NotationSystem
): string {
  const rootSpell = getRootLetterSpelling(root, useFlat);
  const targetLetterIdx = (rootSpell.letterIdx + spec.degreeOffset) % 7;
  const targetPc = ((root + spec.semitones) % 12) as NoteIndex;
  const naturalPc = NATURAL_PCS[targetLetterIdx];
  const diff = (targetPc - naturalPc + 12) % 12;

  let acc: number | null = null;
  if (diff === 0) acc = 0;
  else if (diff === 1) acc = 1;
  else if (diff === 2) acc = 2;
  else if (diff === 11) acc = -1;
  else if (diff === 10) acc = -2;

  if (acc === null) {
    // Fallback to simple practical enharmonic if triple accidental would be needed
    return formatNote(targetPc, notation, useFlat);
  }
  const letters = notation === 'american' ? NATURAL_LETTERS_EN : NATURAL_LETTERS_ES;
  return \`\${letters[targetLetterIdx]}\${accidentalToSymbol(acc)}\`;
}

/**
 * Spells all theoretical notes of a chord formula in exact diatonic notation
 * (e.g., Do dim7 -> Do, Mib, Solb, Sibb; Do# mayor -> Do#, Mi#, Sol#).
 */
export function spellChordTheoreticalNotes(
  root: NoteIndex,
  useFlat: boolean,
  specs: IntervalSpec[],
  notation: NotationSystem
): string[] {
  return specs.map((spec) => spellIntervalNote(root, useFlat, spec, notation));
}

/**
 * Useful enharmonic equivalents reference for theoretical notes
 * (Mi# = Fa, Fab = Mi, Si# = Do, Dob = Si, etc.)
 */
export function getEnharmonicEquivalents(pc: NoteIndex, notation: NotationSystem): string[] {
  const mapEs: Record<NoteIndex, string[]> = {
    0: ['Do', 'Si#', 'Rebb'],
    1: ['Do#', 'Reb', 'Si##'],
    2: ['Re', 'Do##', 'Mibb'],
    3: ['Re#', 'Mib', 'Fabb'],
    4: ['Mi', 'Fab', 'Re##'],
    5: ['Fa', 'Mi#', 'Solbb'],
    6: ['Fa#', 'Solb', 'Mi##'],
    7: ['Sol', 'Fa##', 'Labb'],
    8: ['Sol#', 'Lab'],
    9: ['La', 'Sol##', 'Sibb'],
    10: ['La#', 'Sib', 'Dobb'],
    11: ['Si', 'Dob', 'La##'],
  };
  const mapEn: Record<NoteIndex, string[]> = {
    0: ['C', 'B#', 'Dbb'],
    1: ['C#', 'Db', 'B##'],
    2: ['D', 'C##', 'Ebb'],
    3: ['D#', 'Eb', 'Fbb'],
    4: ['E', 'Fb', 'D##'],
    5: ['F', 'E#', 'Gbb'],
    6: ['F#', 'Gb', 'E##'],
    7: ['G', 'F##', 'Abb'],
    8: ['G#', 'Ab'],
    9: ['A', 'G##', 'Bbb'],
    10: ['A#', 'Bb', 'Cbb'],
    11: ['B', 'Cb', 'A##'],
  };
  return notation === 'american' ? mapEn[pc] : mapEs[pc];
}

/**
 * Format chord short name dynamically for active notation and accidental preference.
 */
export function getChordDisplayShortName(
  chord: ChordDefinition,
  notation: NotationSystem,
  accidentalPref: AccidentalPreference = 'auto'
): string {
  if (accidentalPref === 'auto') {
    return notation === 'american' ? chord.americanShortName : chord.shortName;
  }
  const base = notation === 'american' ? chord.americanShortName : chord.shortName;
  const useFlat = accidentalPref === 'flat';
  // Replace leading root token when root is accidental (1,3,6,8,10)
  if (![1, 3, 6, 8, 10].includes(chord.root) || chord.isPolychord) {
    return base;
  }
  const sharpRoot = notation === 'american' ? NOTE_NAMES_SHARP_EN[chord.root] : NOTE_NAMES_SHARP_ES[chord.root];
  const flatRoot = notation === 'american' ? NOTE_NAMES_FLAT_EN[chord.root] : NOTE_NAMES_FLAT_ES[chord.root];
  const wantedRoot = useFlat ? flatRoot : sharpRoot;
  const otherRoot = useFlat ? sharpRoot : flatRoot;

  let out = base;
  if (out.startsWith(otherRoot)) {
    out = wantedRoot + out.slice(otherRoot.length);
  }
  // Also adjust bass note after slash if present
  if (out.includes('/') && chord.bassPc !== undefined && [1, 3, 6, 8, 10].includes(chord.bassPc)) {
    const [left, right] = out.split('/');
    const sBass = notation === 'american' ? NOTE_NAMES_SHARP_EN[chord.bassPc] : NOTE_NAMES_SHARP_ES[chord.bassPc];
    const fBass = notation === 'american' ? NOTE_NAMES_FLAT_EN[chord.bassPc] : NOTE_NAMES_FLAT_ES[chord.bassPc];
    const wBass = useFlat ? fBass : sBass;
    const oBass = useFlat ? sBass : fBass;
    if (right === oBass) {
      out = \`\${left}/\${wBass}\`;
    }
  }
  return out;
}

export function getChordDisplayName(
  chord: ChordDefinition,
  notation: NotationSystem
): string {
  return notation === 'american' ? chord.americanName : chord.name;
}

export function getChordDisplayNotes(
  chord: ChordDefinition,
  notation: NotationSystem,
  theoretical = false
): string[] {
  if (theoretical) {
    return notation === 'american' ? chord.theoreticalNotesAmerican : chord.theoreticalNotesSpanish;
  }
  return notation === 'american' ? chord.notesAmerican : chord.notes;
}

function normalizeSearchToken(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\\u0300-\\u036f]/g, '')
    .replace(/♭/g, 'b')
    .replace(/♯/g, '#')
    .replace(/ø/g, 'm7b5')
    .replace(/°/g, 'dim')
    .replace(/\\s+/g, '');
}

/**
 * Matches a chord against a search query in EITHER Spanish or American notation,
 * supporting both sharp and flat enharmonic root spellings (e.g., "Am7", "Lam7", "Bb9sus4", "Sib9sus4", "C#7#9").
 */
export function matchesChordSearch(chord: ChordDefinition, rawQuery: string): boolean {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return true;
  const qNorm = normalizeSearchToken(q);

  // Direct substring match against human-readable fields
  if (
    chord.shortName.toLowerCase().includes(q) ||
    chord.name.toLowerCase().includes(q) ||
    chord.americanShortName.toLowerCase().includes(q) ||
    chord.americanName.toLowerCase().includes(q) ||
    chord.subtitle.toLowerCase().includes(q) ||
    chord.formula.toLowerCase().includes(q)
  ) {
    return true;
  }

  // Normalized compact match (ignores spaces, accents, handles sharp & flat root variants)
  const variants = [
    chord.shortName,
    chord.americanShortName,
    chord.name,
    chord.americanName,
    getChordDisplayShortName(chord, 'spanish', 'sharp'),
    getChordDisplayShortName(chord, 'spanish', 'flat'),
    getChordDisplayShortName(chord, 'american', 'sharp'),
    getChordDisplayShortName(chord, 'american', 'flat'),
  ];

  for (const v of variants) {
    if (normalizeSearchToken(v).includes(qNorm)) {
      return true;
    }
  }
  return false;
}
`;export{e as default};