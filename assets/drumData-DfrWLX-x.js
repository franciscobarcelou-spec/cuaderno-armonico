var e=`import { DrumInstrumentId, DrumStepValue, SavedDrumPattern } from '../types/music';

export interface DrumRowSpec {
  id: DrumInstrumentId;
  label: string;
  shortLabel: string;
  symbol: 'x' | 'o'; // Cruz (x) = platillos / hi-hat · Óvalo (o) = tambores (from ritmos_bateria.pdf page 1)
  staffPosition: number; // 0 = top ledger (Crash), 1 = above top line (Hi-hat), 2 = top line (Ride), 3 = space 4 (Tom 1), 4 = line 4 (Tom 2), 5 = space 3 (Caja), 6 = space 2 (Floor tom), 7 = space 1 (Bombo), 8 = below staff (Hi-hat pedal / Otro)
  color: string;
}

export const DRUM_ROWS: DrumRowSpec[] = [
  { id: 'hihatClosed', label: 'Hi-hat cerrado', shortLabel: 'HH', symbol: 'x', staffPosition: 1, color: '#27272A' },
  { id: 'hihatOpen', label: 'Hi-hat abierto', shortLabel: 'HHO', symbol: 'x', staffPosition: 1, color: '#52525B' },
  { id: 'ride', label: 'Ride', shortLabel: 'RD', symbol: 'x', staffPosition: 2, color: '#3F3F46' },
  { id: 'crash', label: 'Crash', shortLabel: 'CR', symbol: 'x', staffPosition: 0, color: '#B45309' },
  { id: 'tom1', label: 'Tom 1', shortLabel: 'T1', symbol: 'o', staffPosition: 3, color: '#0369A1' },
  { id: 'tom2', label: 'Tom 2', shortLabel: 'T2', symbol: 'o', staffPosition: 4, color: '#0284C7' },
  { id: 'floorTom', label: 'Floor tom', shortLabel: 'FT', symbol: 'o', staffPosition: 6, color: '#075985' },
  { id: 'snare', label: 'Caja', shortLabel: 'CJ', symbol: 'o', staffPosition: 5, color: '#C83E2B' },
  { id: 'kick', label: 'Bombo', shortLabel: 'BM', symbol: 'o', staffPosition: 7, color: '#18181B' },
  { id: 'other', label: 'Otro', shortLabel: 'OT', symbol: 'x', staffPosition: 8, color: '#6D28D9' },
];

export const STEP_LABELS_16 = ['1', 'e', '&', 'a', '2', 'e', '&', 'a', '3', 'e', '&', 'a', '4', 'e', '&', 'a'];
export const STEP_LABELS_12 = ['1', 'la', 'li', '2', 'la', 'li', '3', 'la', 'li', '4', 'la', 'li'];

export function createEmptyDrumGrid(steps: 12 | 16): Record<DrumInstrumentId, DrumStepValue[]> {
  const grid = {} as Record<DrumInstrumentId, DrumStepValue[]>;
  for (const row of DRUM_ROWS) {
    grid[row.id] = Array<DrumStepValue>(steps).fill(0);
  }
  return grid;
}

export interface DrumPreset {
  id: string;
  name: string;
  style: string;
  bpm: number;
  mode: '16' | '12';
  timeSignature: string;
  grid: Record<DrumInstrumentId, DrumStepValue[]>;
}

function buildGrid(steps: 12 | 16, hits: Partial<Record<DrumInstrumentId, number[]>>): Record<DrumInstrumentId, DrumStepValue[]> {
  const g = createEmptyDrumGrid(steps);
  for (const key of Object.keys(hits) as DrumInstrumentId[]) {
    const arr = hits[key];
    if (arr) {
      for (const idx of arr) {
        if (idx >= 0 && idx < steps) {
          g[key][idx] = idx === 0 || idx === 4 || idx === 8 || idx === 12 ? 2 : 1;
        }
      }
    }
  }
  return g;
}

export const DRUM_PRESETS: DrumPreset[] = [
  {
    id: 'rock-basico',
    name: 'Rock básico (corcheas)',
    style: 'Rock · Pop',
    bpm: 96,
    mode: '16',
    timeSignature: '4/4',
    grid: buildGrid(16, {
      hihatClosed: [0, 2, 4, 6, 8, 10, 12, 14],
      snare: [4, 12],
      kick: [0, 8, 10],
    }),
  },
  {
    id: 'pop-moderno',
    name: 'Pop moderno sincopado',
    style: 'Pop · Indie',
    bpm: 84,
    mode: '16',
    timeSignature: '4/4',
    grid: buildGrid(16, {
      hihatClosed: [0, 2, 4, 6, 8, 10, 12],
      hihatOpen: [14],
      snare: [4, 12],
      kick: [0, 3, 6, 10],
    }),
  },
  {
    id: 'funk-16',
    name: 'Groove semicorcheas',
    style: 'Funk · Rock alternativo',
    bpm: 92,
    mode: '16',
    timeSignature: '4/4',
    grid: buildGrid(16, {
      hihatClosed: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15],
      snare: [4, 9, 12, 15],
      kick: [0, 2, 7, 10],
    }),
  },
  {
    id: 'blues-shuffle',
    name: 'Blues Shuffle (12 pasos)',
    style: 'Blues · Swing 12/8',
    bpm: 90,
    mode: '12',
    timeSignature: '12/8',
    grid: buildGrid(12, {
      ride: [0, 2, 3, 5, 6, 8, 9, 11],
      snare: [3, 9],
      kick: [0, 5, 6, 11],
    }),
  },
  {
    id: 'balada-68',
    name: 'Balada en tresillos',
    style: 'Balada · Folk 6/8',
    bpm: 74,
    mode: '12',
    timeSignature: '6/8',
    grid: buildGrid(12, {
      hihatClosed: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
      snare: [3, 9],
      kick: [0, 6, 8],
    }),
  },
];

export function createDefaultDrumPattern(): SavedDrumPattern {
  const preset = DRUM_PRESETS[0];
  return {
    id: 'drum-default',
    name: preset.name,
    bpm: preset.bpm,
    timeSignature: preset.timeSignature,
    bars: 1,
    mode: preset.mode,
    otherLabel: 'Rimshot',
    otherSound: 'rimshot',
    grid: JSON.parse(JSON.stringify(preset.grid)),
    freeStaffItems: [],
    freeNotes: '',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}
`;export{e as default};