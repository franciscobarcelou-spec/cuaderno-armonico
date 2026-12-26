import {
  ChordDefinition,
  HarmonicPunteoInfo,
  NoteIndex,
  PunteoLick,
  RelatedChordGroup,
} from '../types/music';
import { NOTE_NAMES_FLAT, NOTE_NAMES_SHARP, getChordById } from '../data/guitarData';
import { OPEN_STRING_MIDI } from './audioEngine';

function pcAdd(root: NoteIndex, semitones: number): NoteIndex {
  return (((root + semitones) % 12) + 12) % 12 as NoteIndex;
}

function isMinorQuality(q: ChordDefinition['quality']): boolean {
  return ['menor', 'm6', 'm7', 'm9', 'inv1_menor', 'inv2_menor'].includes(q);
}

function isDominantQuality(q: ChordDefinition['quality']): boolean {
  return ['7', '9', '11', '13', '7sus4'].includes(q);
}

function isDiminishedQuality(q: ChordDefinition['quality']): boolean {
  return ['dim', 'dim7', 'm7b5'].includes(q);
}

/**
 * Computes harmonically related chords (afines para combinaciones) for ANY selected chord:
 * 1. Combinaciones diatónicas que fluyen naturalmente con este acorde
 * 2. Gemelos de color (misma raíz, distinta textura — técnica de Hoja 25)
 * 3. Préstamos modales y tensiones expresivas
 */
export function getRelatedChords(chord: ChordDefinition): RelatedChordGroup[] {
  const r = chord.root;
  const minor = isMinorQuality(chord.quality);
  const dominant = isDominantQuality(chord.quality);
  const dim = isDiminishedQuality(chord.quality);

  if (minor) {
    return [
      {
        label: 'Combinación diatónica (Modo menor)',
        reason: 'Acordes de la misma tonalidad menor para armar versos y estribillos fluidos.',
        items: [
          { chordId: `${pcAdd(r, 5)}-menor`, relation: 'iv · subdominante' },
          { chordId: `${pcAdd(r, 7)}-menor`, relation: 'v · dominante suave' },
          { chordId: `${pcAdd(r, 8)}-mayor`, relation: 'VI · apertura épica' },
          { chordId: `${pcAdd(r, 10)}-mayor`, relation: 'VII · impulso rock' },
          { chordId: `${pcAdd(r, 3)}-mayor`, relation: 'III · relativo mayor' },
        ],
      },
      {
        label: 'Gemelos de color (misma raíz)',
        reason: 'Cambia el matiz emocional sin mover el centro tonal.',
        items: [
          { chordId: `${r}-m7`, relation: 'm7 · más cálido y jazz' },
          { chordId: `${r}-m9`, relation: 'm9 · atmosférico' },
          { chordId: `${r}-m6`, relation: 'm6 · toque vintage' },
          { chordId: `${r}-sus2`, relation: 'sus2 · abierto sin 3.ª' },
        ].filter((i) => i.chordId !== chord.id),
      },
      {
        label: 'Tensión armónica y préstamos',
        reason: 'Giros dramáticos inspirados en la escala menor armónica y dórica.',
        items: [
          { chordId: `${pcAdd(r, 7)}-7`, relation: 'V7 · tensión clásica' },
          { chordId: `${pcAdd(r, 5)}-mayor`, relation: 'IV mayor · color dórico' },
          { chordId: `${pcAdd(r, 11)}-dim`, relation: 'vii° · paso tenso a raíz' },
        ],
      },
    ];
  }

  if (dominant) {
    return [
      {
        label: 'Resoluciones naturales (Dominante → Tónica)',
        reason: 'Un acorde dominante pide resolver una quinta abajo o girar en blues.',
        items: [
          { chordId: `${pcAdd(r, 5)}-mayor`, relation: 'I · resolución mayor' },
          { chordId: `${pcAdd(r, 5)}-maj7`, relation: 'Imaj7 · resolución jazz' },
          { chordId: `${pcAdd(r, 5)}-menor`, relation: 'i · resolución menor' },
          { chordId: `${pcAdd(r, 5)}-7`, relation: 'IV7 · vuelta de blues' },
          { chordId: `${pcAdd(r, 7)}-7`, relation: 'V7 · tensión blues' },
        ],
      },
      {
        label: 'Gemelos de tensión (misma raíz)',
        reason: 'Mantén la función dominante variando el brillo superior.',
        items: [
          { chordId: `${r}-7`, relation: '7 · dominante base' },
          { chordId: `${r}-9`, relation: '9 · funk y soul' },
          { chordId: `${r}-13`, relation: '13 · jazz sofisticado' },
          { chordId: `${r}-7sus4`, relation: '7sus4 · suspenso antes de resolver' },
        ].filter((i) => i.chordId !== chord.id),
      },
      {
        label: 'Preparación ii - V y sustitución',
        reason: 'Prepara este acorde antes de caer en él.',
        items: [
          { chordId: `${pcAdd(r, 7)}-m7`, relation: 'ii7 previo · cadencia jazz' },
          { chordId: `${pcAdd(r, 6)}-7`, relation: 'bII7 · sustituto tritonal' },
          { chordId: `${pcAdd(r, 4)}-dim7`, relation: 'dim7 sobre la 3.ª' },
        ],
      },
    ];
  }

  if (dim) {
    return [
      {
        label: 'Resoluciones cromáticas',
        reason: 'Los disminuidos actúan como puente de tensión hacia un acorde un semitono arriba.',
        items: [
          { chordId: `${pcAdd(r, 1)}-mayor`, relation: 'Resuelve medio tono arriba' },
          { chordId: `${pcAdd(r, 1)}-menor`, relation: 'Resuelve a menor' },
          { chordId: `${pcAdd(r, 5)}-7`, relation: 'Salto a dominante' },
          { chordId: `${pcAdd(r, 10)}-menor`, relation: 'Regreso al vi menor' },
        ],
      },
      {
        label: 'Simétricos y variantes',
        reason: 'Acordes disminuidos con notas comunes para caminar el bajo.',
        items: [
          { chordId: `${r}-dim7`, relation: 'dim7 · simétrico total' },
          { chordId: `${r}-m7b5`, relation: 'm7b5 · semidisminuido' },
          { chordId: `${pcAdd(r, 3)}-dim7`, relation: 'Inversión simétrica (+3)' },
        ].filter((i) => i.chordId !== chord.id),
      },
    ];
  }

  // Major, suspended, add9, power, 6th, maj7, inversions
  return [
    {
      label: 'Combinación diatónica (Tonalidad mayor)',
      reason: 'Los grados hermanos que mejor combinan para construir progresiones pop, rock y folk.',
      items: [
        { chordId: `${pcAdd(r, 5)}-mayor`, relation: 'IV · subdominante' },
        { chordId: `${pcAdd(r, 7)}-mayor`, relation: 'V · dominante' },
        { chordId: `${pcAdd(r, 9)}-menor`, relation: 'vi · relativo menor' },
        { chordId: `${pcAdd(r, 2)}-menor`, relation: 'ii · paso suave al V' },
        { chordId: `${pcAdd(r, 4)}-menor`, relation: 'iii · puente melancólico' },
      ],
    },
    {
      label: 'Gemelos de color (misma raíz)',
      reason: 'Sustituye este acorde por otra textura sin cambiar la armonía base.',
      items: [
        { chordId: `${r}-maj7`, relation: 'maj7 · cálido / lo-fi' },
        { chordId: `${r}-add9`, relation: 'add9 · brillante / indie' },
        { chordId: `${r}-sus2`, relation: 'sus2 · abierto' },
        { chordId: `${r}-6`, relation: '6 · vintage / swing' },
        { chordId: `${r}-inv1_mayor`, relation: '1.ª inv · bajo melódico' },
      ].filter((i) => i.chordId !== chord.id),
    },
    {
      label: 'Préstamos del modo menor (Hoja 25)',
      reason: 'Giro cinematográfico y emotivo tomando acordes prestados del modo paralelo.',
      items: [
        { chordId: `${pcAdd(r, 5)}-menor`, relation: 'iv menor · giro agridulce' },
        { chordId: `${pcAdd(r, 8)}-mayor`, relation: 'bVI · épico cinematográfico' },
        { chordId: `${pcAdd(r, 10)}-mayor`, relation: 'bVII · aire rock / mixolidio' },
        { chordId: `${pcAdd(r, 4)}-mayor`, relation: 'III mayor · tensión hacia vi' },
      ],
    },
  ];
}

/**
 * Finds the best fretboard fret in [minFret..maxFret] on stringIdx for a given pitch class
 */
function findFretOnString(stringIdx: number, pc: NoteIndex, minFret: number, maxFret: number): number {
  const openPc = OPEN_STRING_MIDI[stringIdx] % 12;
  for (let f = minFret; f <= maxFret; f++) {
    if ((openPc + f) % 12 === pc) return f;
  }
  const base = (pc - openPc + 12) % 12;
  return base <= 12 ? base : base % 12;
}

/**
 * Computes the harmonic scale, active fretboard tones, recommended box, and playable melodic licks (punteos)
 * that activate harmonically whenever the selected chord appears.
 */
export function getHarmonicPunteos(chord: ChordDefinition): HarmonicPunteoInfo {
  const r = chord.root;
  const minor = isMinorQuality(chord.quality);
  const dominant = isDominantQuality(chord.quality);
  const dim = isDiminishedQuality(chord.quality);
  const useFlat = minor || dominant || dim || [1, 3, 5, 8, 10].includes(r);
  const noteDict = useFlat ? NOTE_NAMES_FLAT : NOTE_NAMES_SHARP;
  const rootName = noteDict[r];

  let scaleName: string;
  let intervals: number[];
  let blueNote: NoteIndex | undefined;
  let chordToneIntervals: number[];
  let tip: string;

  if (minor) {
    scaleName = `Pentatónica menor y Blues de ${rootName}`;
    intervals = [0, 3, 5, 7, 10];
    blueNote = pcAdd(r, 6);
    chordToneIntervals = [0, 3, 7, 10];
    tip = `Sobre ${chord.shortName} apóyate en la tónica (${rootName}) y la 3.ª menor (${noteDict[pcAdd(r, 3)]}). Usa la nota blue (${NOTE_NAMES_FLAT[blueNote]}) solo de paso para sumar expresividad.`;
  } else if (dominant) {
    scaleName = `Escala Mixolidia / Blues de ${rootName}`;
    intervals = [0, 2, 4, 5, 7, 9, 10];
    blueNote = pcAdd(r, 3); // blue minor 3rd passing into major 3rd
    chordToneIntervals = [0, 4, 7, 10];
    tip = `Sobre ${chord.shortName} destaca la tensión entre la 3.ª mayor (${noteDict[pcAdd(r, 4)]}) y la 7.ª menor (${noteDict[pcAdd(r, 10)]}): es el sonido guía del blues y el funk.`;
  } else if (dim) {
    scaleName = `Arpegio Disminuido y Menor Armónica (resolución en ${noteDict[pcAdd(r, 1)]})`;
    intervals = [0, 3, 6, 9, 1, 5, 8];
    chordToneIntervals = [0, 3, 6, 9];
    tip = `Las 4 notas del acorde (${chord.notes.join(' - ')}) se repiten cada 3 trastes a lo largo del mástil. Desliza cualquier frase 3 trastes arriba o abajo.`;
  } else {
    scaleName = `Pentatónica mayor de ${rootName}`;
    intervals = [0, 2, 4, 7, 9];
    chordToneIntervals = [0, 4, 7, 11];
    tip = `Sobre ${chord.shortName} evita quedarte estático en la 4.ª: la pentatónica mayor (${intervals.map((i) => noteDict[pcAdd(r, i)]).join(' - ')}) suena siempre limpia y cantable.`;
  }

  const scalePitchClasses = intervals.map((i) => pcAdd(r, i));
  const chordTonePitchClasses = chordToneIntervals.map((i) => pcAdd(r, i));

  // Locate comfortable Box 1 anchor on 6th string (E6 open = 4)
  let boxStart = (r - 4 + 12) % 12;
  if (boxStart === 0) boxStart = 12;
  if (boxStart > 9) boxStart -= 12;
  if (boxStart < 1) boxStart = minor ? 5 : 2;
  const boxEnd = Math.min(12, boxStart + 3);

  // Build 3 playable, musically authentic licks inside this fret window
  const n1 = pcAdd(r, intervals[0]);
  const n2 = pcAdd(r, intervals[1]);
  const n3 = pcAdd(r, intervals[2]);
  const n4 = pcAdd(r, intervals[3]);
  const n5 = pcAdd(r, intervals[4] ?? intervals[0]);

  const lick1: PunteoLick = {
    id: `${chord.id}-lick-1`,
    title: 'Arpegio melódico de apoyo',
    style: 'Notas guía del acorde',
    description: 'Recorre tónica, tercera y quinta en las cuerdas agudas para fijar el oído armónico.',
    notes: [
      { stringIdx: 2, fret: findFretOnString(2, n1, boxStart, boxEnd + 2), durationBeats: 0.5, label: noteDict[n1], isRoot: true },
      { stringIdx: 3, fret: findFretOnString(3, pcAdd(r, minor || dim ? 3 : 4), boxStart, boxEnd + 2), durationBeats: 0.5, label: noteDict[pcAdd(r, minor || dim ? 3 : 4)] },
      { stringIdx: 4, fret: findFretOnString(4, pcAdd(r, dim ? 6 : 7), boxStart, boxEnd + 2), durationBeats: 0.5, label: noteDict[pcAdd(r, dim ? 6 : 7)] },
      { stringIdx: 5, fret: findFretOnString(5, n1, boxStart, boxEnd + 2), durationBeats: 1.0, label: noteDict[n1], isRoot: true },
    ],
  };

  const lick2: PunteoLick = {
    id: `${chord.id}-lick-2`,
    title: minor ? 'Frase blues con nota de paso' : dominant ? 'Giro mixolidio blues' : 'Subida pentatónica luminosa',
    style: minor ? 'Blues / Rock' : dominant ? 'Blues / Funk' : 'Pop / Folk',
    description: 'Frase de 6 notas en la caja recomendada lista para tocar encima del rasgueo.',
    notes: [
      { stringIdx: 3, fret: findFretOnString(3, n1, boxStart, boxEnd + 1), durationBeats: 0.5, label: noteDict[n1], isRoot: true },
      { stringIdx: 3, fret: findFretOnString(3, n2, boxStart, boxEnd + 2), durationBeats: 0.5, label: noteDict[n2] },
      { stringIdx: 4, fret: findFretOnString(4, n3, boxStart, boxEnd + 1), durationBeats: 0.5, label: noteDict[n3] },
      { stringIdx: 4, fret: findFretOnString(4, blueNote ?? n4, boxStart, boxEnd + 2), durationBeats: 0.5, label: noteDict[blueNote ?? n4] },
      { stringIdx: 5, fret: findFretOnString(5, n5, boxStart, boxEnd + 2), durationBeats: 0.5, label: noteDict[n5] },
      { stringIdx: 5, fret: findFretOnString(5, n1, boxStart, boxEnd + 2), durationBeats: 1.0, label: noteDict[n1], isRoot: true },
    ],
  };

  const lick3: PunteoLick = {
    id: `${chord.id}-lick-3`,
    title: 'Llamada y cierre descendente',
    style: 'Melodía / Solos',
    description: 'Desciende desde la cuerda aguda hacia la tónica central para cerrar un compás.',
    notes: [
      { stringIdx: 5, fret: findFretOnString(5, n4, boxStart, boxEnd + 2), durationBeats: 0.5, label: noteDict[n4] },
      { stringIdx: 5, fret: findFretOnString(5, n3, boxStart, boxEnd + 2), durationBeats: 0.5, label: noteDict[n3] },
      { stringIdx: 4, fret: findFretOnString(4, n2, boxStart, boxEnd + 2), durationBeats: 0.5, label: noteDict[n2] },
      { stringIdx: 3, fret: findFretOnString(3, n1, boxStart, boxEnd + 1), durationBeats: 1.0, label: noteDict[n1], isRoot: true },
    ],
  };

  return {
    scaleName,
    scalePitchClasses,
    blueNotePitchClass: blueNote,
    chordTonePitchClasses,
    recommendedBoxLabel: `Caja recomendada · trastes ${boxStart}–${boxEnd}`,
    boxFretRange: [boxStart, boxEnd],
    tip,
    licks: [lick1, lick2, lick3],
  };
}

export function getSuggestedKeyLabel(chordIds: string[]): string {
  if (chordIds.length === 0) return 'Sin definir';
  const first = getChordById(chordIds[0]);
  return isMinorQuality(first.quality) ? `${NOTE_NAMES_FLAT[first.root]} menor` : `${NOTE_NAMES_SHARP[first.root]} mayor`;
}
