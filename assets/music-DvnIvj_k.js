var e=`export type NoteIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11;

export type NotationSystem = 'spanish' | 'american';

export type AccidentalPreference = 'auto' | 'sharp' | 'flat';

export type TuningId =
  | 'standard'
  | 'drop_d'
  | 'eb_standard'
  | 'd_standard'
  | 'dadgad'
  | 'open_g'
  | 'open_d';

export interface GuitarTuning {
  id: TuningId;
  name: string;
  shortLabel: string;
  midi: readonly [number, number, number, number, number, number]; // E6..e1 order
  stringLabels: readonly [string, string, string, string, string, string];
  description: string;
}

export type ChordCategory =
  | 'triadas'
  | 'suspendidos'
  | 'sextas_septimas'
  | 'tensiones'
  | 'alterados'
  | 'inversiones';

export type ChordQualityId =
  // Tríadas y díadas
  | 'mayor'
  | 'menor'
  | 'dim'
  | 'aug'
  | 'b5'
  | 'dyad_3'
  | 'dyad_m3'
  | 'dyad_8'
  // Suspendidos, add, quintas y armonía moderna
  | 'sus2'
  | 'sus4'
  | 'sus2sus4'
  | 'add9'
  | 'add4'
  | 'madd9'
  | 'madd4'
  | 'add_sharp11'
  | 'add_b9'
  | '5'
  | 'cuartal'
  | 'cuartal4'
  | 'quintal'
  | '6sus2'
  | '6sus4'
  | '7sus2'
  | 'maj7sus2'
  | 'maj7sus4'
  | '9sus4'
  | '13sus4'
  // Sextas y séptimas
  | '6'
  | 'm6'
  | '6/9'
  | 'm6/9'
  | 'maj7'
  | 'm7'
  | '7'
  | 'm7b5'
  | 'dim7'
  | '7sus4'
  | 'mMaj7'
  | 'maj7#5'
  | '7#5'
  | '7b5'
  | 'maj7b5'
  | 'dimMaj7'
  // Extensiones mayores y menores
  | '9'
  | 'maj9'
  | 'm9'
  | '11'
  | '13'
  | 'm11'
  | 'm13'
  | 'mMaj9'
  | 'mMaj11'
  | 'mMaj13'
  | 'm9b5'
  | 'm11b5'
  | 'maj7#11'
  | 'maj9#11'
  | 'maj13'
  | 'maj13#11'
  // Dominantes alterados
  | '7b9'
  | '7#9'
  | '7#11'
  | '7b13'
  | '7alt'
  | '7b9b5'
  | '7#9b5'
  | '7b9#5'
  | '7#9#5'
  | '9b5'
  | '9#5'
  | '9#11'
  | '13b9'
  | '13#9'
  | '13#11'
  // Inversiones
  | 'inv1_mayor'
  | 'inv2_mayor'
  | 'inv1_menor'
  | 'inv2_menor'
  | 'inv1_dim'
  | 'inv2_dim'
  | 'inv1_aug'
  | 'inv1_maj7'
  | 'inv2_maj7'
  | 'inv3_maj7'
  | 'inv1_7'
  | 'inv2_7'
  | 'inv3_7'
  | 'inv1_m7'
  | 'inv2_m7'
  | 'inv3_m7';

export interface ChordBarre {
  fret: number;
  fromString: number; // 0 = E6 (low), 5 = e1 (high)
  toString: number;
  finger: number;
}

export type VoicingType =
  | 'abierto'
  | 'cejilla'
  | 'posicion'
  | 'drop2'
  | 'drop3'
  | 'shell'
  | 'invertido'
  | 'poliacorde';

export interface ChordVoicing {
  id: string;
  label: string;
  voicingType: VoicingType;
  frets: (number | null)[]; // length 6, low E (0) to high e (5)
  fingers: (number | null)[]; // length 6
  barre?: ChordBarre;
  baseFret: number;
  omittedNote?: string;
}

export interface IntervalSpec {
  /** Diatonic degree offset 0..6 (0=unison/8th, 1=2nd/9th, 2=3rd, 3=4th/11th, 4=5th, 5=6th/13th, 6=7th) */
  degreeOffset: number;
  /** Chromatic semitones 0..11 */
  semitones: number;
  /** Label in chord formula, e.g. 'b3', '#11', 'bb7' */
  label: string;
}

export interface ChordDefinition {
  id: string; // e.g., "0-mayor", "slash:5-mayor:7", "poly:2-mayor|0-mayor"
  root: NoteIndex;
  quality: ChordQualityId;
  category: ChordCategory;
  name: string; // Spanish full name, e.g., "Do mayor"
  shortName: string; // Spanish short name, e.g., "Do", "Lam", "Sol7", "Do/Mi"
  americanName: string; // e.g., "C major"
  americanShortName: string; // e.g., "C", "Am", "G7", "C/E"
  subtitle: string; // e.g., "mayor, acorde abierto"
  formula: string; // e.g., "1 - 3 - 5"
  notes: string[]; // Sounded practical note names in Spanish
  notesAmerican: string[]; // Sounded practical note names in American notation
  theoreticalNotesSpanish: string[]; // Exact diatonic spelling in Spanish (e.g. Do, Mib, Solb, Sibb)
  theoreticalNotesAmerican: string[]; // Exact diatonic spelling in American (e.g. C, Eb, Gb, Bbb)
  frets: (number | null)[]; // length 6, low E (0) to high e (5). null = x, 0 = open, >0 = fret
  fingers: (number | null)[]; // length 6
  barre?: ChordBarre;
  baseFret: number; // Starting fret shown in diagram (usually 1)
  omittedNote?: string; // e.g., "sin la 5.ª"
  outOfScaleNote?: string;
  degreeLabel?: string; // Optional when displayed inside a scale
  bassPc?: NoteIndex;
  isCustomSlash?: boolean;
  isPolychord?: boolean;
  upperChordId?: string;
  lowerChordId?: string;
}

export interface ScaleProgression {
  id: string;
  number: number;
  degrees: string;
  chordIds: string[];
  feeling: string;
  rhythmCode: StrumPatternCode;
  isVariation?: boolean;
}

export type StrumPatternCode = 'N' | 'P' | 'C' | 'M' | 'S';

export interface PentatonicBox {
  name: string;
  fretRange: [number, number];
  positions: { stringIdx: number; fret: number; isRoot?: boolean; isBlue?: boolean }[];
}

export interface ScaleSheet {
  id: string;
  gameLabel: string;
  title: string;
  subtitle: string;
  explanation: string;
  root: NoteIndex;
  scalePitchClasses: NoteIndex[];
  blueNotePitchClass?: NoteIndex;
  chords: {
    degree: string;
    chordId: string;
    extraNote?: string;
    customTitle?: string;
    customSubtitle?: string;
    overrideVoicing?: {
      frets: (number | null)[];
      fingers: (number | null)[];
      barre?: ChordBarre;
      baseFret: number;
    };
  }[];
  progressions: ScaleProgression[];
  pentatonicBoxes?: {
    minor: PentatonicBox[];
    major: PentatonicBox[];
  };
}

export interface PunteoLick {
  id: string;
  title: string;
  style: string;
  description: string;
  notes: {
    stringIdx: number; // 0 = E6 .. 5 = e1
    fret: number;
    durationBeats: number;
    label: string;
    isRoot?: boolean;
  }[];
}

export interface HarmonicPunteoInfo {
  scaleName: string;
  scalePitchClasses: NoteIndex[];
  blueNotePitchClass?: NoteIndex;
  chordTonePitchClasses: NoteIndex[];
  recommendedBoxLabel: string;
  boxFretRange: [number, number];
  tip: string;
  licks: PunteoLick[];
}

export interface RelatedChordGroup {
  label: string;
  reason: string;
  items: {
    chordId: string;
    relation: string;
  }[];
}

export interface PatternSlot {
  uid: string;
  chordId: string;
  bars: 0.5 | 1 | 2;
  section?: string;
}

export interface SavedSong {
  id: string;
  title: string;
  keyLabel: string;
  style: string;
  bpm: number;
  rhythmCode: StrumPatternCode;
  slots: PatternSlot[];
  notes: string;
  linkedDrumId?: string;
  createdAt: string;
  updatedAt: string;
}

export type DrumInstrumentId =
  | 'hihatClosed'
  | 'hihatOpen'
  | 'ride'
  | 'crash'
  | 'tom1'
  | 'tom2'
  | 'floorTom'
  | 'snare'
  | 'kick'
  | 'other';

export type DrumStepValue = 0 | 1 | 2; // 0 = off, 1 = hit, 2 = accent

export interface FreeStaffItem {
  id: string;
  xPercent: number; // 4..96
  instrument: DrumInstrumentId;
  noteValue: 'quarter' | 'eighth' | 'sixteenth';
  noteText?: string;
}

export interface SavedDrumPattern {
  id: string;
  name: string;
  bpm: number;
  timeSignature: string;
  bars: number;
  mode: '16' | '12';
  otherLabel: string;
  otherSound: 'rimshot' | 'clap' | 'cowbell';
  grid: Record<DrumInstrumentId, DrumStepValue[]>;
  freeStaffItems?: FreeStaffItem[];
  freeNotes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface StudioBackupPayload {
  version: number;
  exportedAt: string;
  appName: string;
  songs: SavedSong[];
  drumPatterns: SavedDrumPattern[];
}
`;export{e as default};