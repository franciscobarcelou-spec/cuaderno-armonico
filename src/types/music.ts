export type NoteIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11;

export type ChordCategory =
  | 'triadas'
  | 'suspendidos'
  | 'sextas_septimas'
  | 'tensiones'
  | 'inversiones';

export type ChordQualityId =
  | 'mayor'
  | 'menor'
  | 'dim'
  | 'aug'
  | 'sus2'
  | 'sus4'
  | 'add9'
  | 'add4'
  | '5'
  | 'cuartal'
  | '6'
  | 'm6'
  | '6/9'
  | 'maj7'
  | 'm7'
  | '7'
  | 'm7b5'
  | 'dim7'
  | '7sus4'
  | '9'
  | 'maj9'
  | 'm9'
  | '11'
  | '13'
  | 'inv1_mayor'
  | 'inv2_mayor'
  | 'inv1_menor'
  | 'inv2_menor';

export interface ChordBarre {
  fret: number;
  fromString: number; // 0 = E6 (low), 5 = e1 (high)
  toString: number;
  finger: number;
}

export interface ChordDefinition {
  id: string; // e.g., "0-mayor"
  root: NoteIndex;
  quality: ChordQualityId;
  category: ChordCategory;
  name: string; // e.g., "Do mayor"
  shortName: string; // e.g., "Do", "Lam", "Sol7", "Do/Mi"
  subtitle: string; // e.g., "mayor, acorde abierto"
  formula: string; // e.g., "1 - 3 - 5"
  notes: string[]; // Sounded note names in Spanish
  frets: (number | null)[]; // length 6, low E (0) to high e (5). null = x, 0 = open, >0 = fret
  fingers: (number | null)[]; // length 6
  barre?: ChordBarre;
  baseFret: number; // Starting fret shown in 4-fret diagram (usually 1)
  omittedNote?: string; // e.g., "sin la 5ª"
  outOfScaleNote?: string;
  degreeLabel?: string; // Optional when displayed inside a scale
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
  // array of [stringIndex (0=E6..5=e1), fret, isRoot, isBlue?]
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
