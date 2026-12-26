var e=`import {
  ChordDefinition,
  HarmonicPunteoInfo,
  NotationSystem,
  NoteIndex,
  PunteoLick,
  RelatedChordGroup,
  TuningId,
} from '../types/music';
import { getChordById } from '../data/guitarData';
import {
  getChordDisplayShortName,
  getNoteDict,
  getTuningById,
} from './musicTheory';

function pcAdd(root: NoteIndex, semitones: number): NoteIndex {
  return (((root + semitones) % 12) + 12) % 12 as NoteIndex;
}

function isMinorQuality(q: ChordDefinition['quality']): boolean {
  return [
    'menor', 'dyad_m3', 'madd9', 'madd4', 'm6', 'm6/9', 'm7', 'm9', 'm11', 'm13',
    'mMaj7', 'mMaj9', 'mMaj11', 'mMaj13',
    'inv1_menor', 'inv2_menor', 'inv1_m7', 'inv2_m7', 'inv3_m7',
  ].includes(q);
}

function isAlteredDominantQuality(q: ChordDefinition['quality']): boolean {
  return [
    '7b9', '7#9', '7#11', '7b13', '7alt',
    '7b9b5', '7#9b5', '7b9#5', '7#9#5',
    '9b5', '9#5', '9#11', '13b9', '13#9', '13#11',
    '7#5', '7b5',
  ].includes(q);
}

function isDominantQuality(q: ChordDefinition['quality']): boolean {
  return (
    [
      '7', '9', '11', '13', '7sus4', '7sus2', '9sus4', '13sus4',
      'inv1_7', 'inv2_7', 'inv3_7',
    ].includes(q) || isAlteredDominantQuality(q)
  );
}

function isDiminishedQuality(q: ChordDefinition['quality']): boolean {
  return [
    'dim', 'dim7', 'dimMaj7', 'm7b5', 'm9b5', 'm11b5', 'b5',
    'inv1_dim', 'inv2_dim',
  ].includes(q);
}

function isLydianQuality(q: ChordDefinition['quality']): boolean {
  return ['maj7#11', 'maj9#11', 'maj13#11', 'add_sharp11', 'maj7b5'].includes(q);
}

/**
 * Computes harmonically related chords (afines para combinaciones) for ANY selected chord:
 * 1. Combinaciones diatónicas que fluyen naturalmente con este acorde
 * 2. Gemelos de color (misma raíz, distinta textura)
 * 3. Préstamos modales y tensiones expresivas
 */
export function getRelatedChords(chord: ChordDefinition): RelatedChordGroup[] {
  const r = chord.root;
  const minor = isMinorQuality(chord.quality);
  const dominant = isDominantQuality(chord.quality);
  const altered = isAlteredDominantQuality(chord.quality);
  const dim = isDiminishedQuality(chord.quality);
  const lydian = isLydianQuality(chord.quality);

  if (minor) {
    return [
      {
        label: 'Combinación diatónica (Modo menor)',
        reason: 'Acordes de la misma tonalidad menor para armar versos y estribillos fluidos.',
        items: [
          { chordId: \`\${pcAdd(r, 5)}-menor\`, relation: 'iv · subdominante' },
          { chordId: \`\${pcAdd(r, 7)}-menor\`, relation: 'v · dominante suave' },
          { chordId: \`\${pcAdd(r, 8)}-mayor\`, relation: 'VI · apertura épica' },
          { chordId: \`\${pcAdd(r, 10)}-mayor\`, relation: 'VII · impulso rock' },
          { chordId: \`\${pcAdd(r, 3)}-mayor\`, relation: 'III · relativo mayor' },
        ],
      },
      {
        label: 'Gemelos de color (misma raíz)',
        reason: 'Cambia el matiz emocional sin mover el centro tonal.',
        items: [
          { chordId: \`\${r}-m7\`, relation: 'm7 · cálido y jazz' },
          { chordId: \`\${r}-m9\`, relation: 'm9 · atmosférico' },
          { chordId: \`\${r}-m11\`, relation: 'm11 · neo-soul moderno' },
          { chordId: \`\${r}-mMaj7\`, relation: 'm(maj7) · cine / misterio' },
          { chordId: \`\${r}-madd9\`, relation: 'm(add9) · balada indie' },
          { chordId: \`\${r}-m6/9\`, relation: 'm6/9 · dórico elegante' },
        ].filter((i) => i.chordId !== chord.id),
      },
      {
        label: 'Tensión armónica y préstamos',
        reason: 'Giros dramáticos inspirados en la escala menor armónica y dórica.',
        items: [
          { chordId: \`\${pcAdd(r, 7)}-7b9\`, relation: 'V7b9 · tensión clásica menor' },
          { chordId: \`\${pcAdd(r, 7)}-7\`, relation: 'V7 · dominante directo' },
          { chordId: \`\${pcAdd(r, 5)}-13\`, relation: 'IV13 · color dórico' },
          { chordId: \`\${pcAdd(r, 11)}-dim7\`, relation: 'vii°7 · paso tenso a raíz' },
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
          { chordId: \`\${pcAdd(r, 5)}-mayor\`, relation: 'I · resolución mayor' },
          { chordId: \`\${pcAdd(r, 5)}-maj7\`, relation: 'Imaj7 · resolución jazz' },
          { chordId: \`\${pcAdd(r, 5)}-menor\`, relation: 'i · resolución menor' },
          { chordId: \`\${pcAdd(r, 5)}-m9\`, relation: 'im9 · resolución jazz menor' },
          { chordId: \`\${pcAdd(r, 5)}-7\`, relation: 'IV7 · vuelta de blues' },
        ],
      },
      {
        label: altered ? 'Variantes alteradas (misma raíz)' : 'Gemelos de tensión (misma raíz)',
        reason: 'Mantén la función dominante variando el brillo o alteración superior.',
        items: [
          { chordId: \`\${r}-7\`, relation: '7 · dominante base' },
          { chordId: \`\${r}-9\`, relation: '9 · funk y soul' },
          { chordId: \`\${r}-13\`, relation: '13 · jazz sofisticado' },
          { chordId: \`\${r}-9sus4\`, relation: '9sus4 · suspenso moderno' },
          { chordId: \`\${r}-7#9\`, relation: '7#9 · blues/Hendrix' },
          { chordId: \`\${r}-7alt\`, relation: '7alt · máxima tensión jazz' },
        ].filter((i) => i.chordId !== chord.id),
      },
      {
        label: 'Preparación ii - V y sustitución',
        reason: 'Prepara este acorde antes de caer en él.',
        items: [
          { chordId: \`\${pcAdd(r, 7)}-m7\`, relation: 'ii7 previo · cadencia jazz' },
          { chordId: \`\${pcAdd(r, 7)}-m7b5\`, relation: 'iiø7 previo · cadencia menor' },
          { chordId: \`\${pcAdd(r, 6)}-7#11\`, relation: 'bII7#11 · sustituto tritonal' },
          { chordId: \`\${pcAdd(r, 4)}-dim7\`, relation: 'dim7 sobre la 3.ª' },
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
          { chordId: \`\${pcAdd(r, 1)}-mayor\`, relation: 'Resuelve medio tono arriba' },
          { chordId: \`\${pcAdd(r, 1)}-menor\`, relation: 'Resuelve a menor' },
          { chordId: \`\${pcAdd(r, 5)}-7b9\`, relation: 'Salto a dominante V7b9' },
          { chordId: \`\${pcAdd(r, 10)}-m7\`, relation: 'Regreso al vi menor' },
        ],
      },
      {
        label: 'Simétricos y variantes',
        reason: 'Acordes disminuidos con notas comunes para caminar el bajo.',
        items: [
          { chordId: \`\${r}-dim7\`, relation: 'dim7 · simétrico total' },
          { chordId: \`\${r}-m7b5\`, relation: 'm7b5 · semidisminuido' },
          { chordId: \`\${r}-m9b5\`, relation: 'm9b5 · semidisminuido + 9' },
          { chordId: \`\${r}-dimMaj7\`, relation: 'dim(maj7) · tensión lírica' },
          { chordId: \`\${pcAdd(r, 3)}-dim7\`, relation: 'Inversión simétrica (+3)' },
        ].filter((i) => i.chordId !== chord.id),
      },
    ];
  }

  // Major, Lydian, suspended, add9, power, 6th, maj7, inversions
  return [
    {
      label: 'Combinación diatónica (Tonalidad mayor)',
      reason: 'Los grados hermanos que mejor combinan para construir progresiones pop, rock y jazz.',
      items: [
        { chordId: \`\${pcAdd(r, 5)}-mayor\`, relation: 'IV · subdominante' },
        { chordId: \`\${pcAdd(r, 7)}-mayor\`, relation: 'V · dominante' },
        { chordId: \`\${pcAdd(r, 9)}-menor\`, relation: 'vi · relativo menor' },
        { chordId: \`\${pcAdd(r, 2)}-m7\`, relation: 'ii7 · paso suave al V' },
        { chordId: \`\${pcAdd(r, 4)}-m7\`, relation: 'iii7 · puente melancólico' },
      ],
    },
    {
      label: lydian ? 'Colores lidios (misma raíz)' : 'Gemelos de color (misma raíz)',
      reason: 'Sustituye este acorde por otra textura sin cambiar la armonía base.',
      items: [
        { chordId: \`\${r}-maj7\`, relation: 'maj7 · cálido / lo-fi' },
        { chordId: \`\${r}-maj7#11\`, relation: 'maj7#11 · brillo lidio' },
        { chordId: \`\${r}-maj13\`, relation: 'maj13 · bossa / jazz' },
        { chordId: \`\${r}-add9\`, relation: 'add9 · brillante / indie' },
        { chordId: \`\${r}-sus2\`, relation: 'sus2 · abierto' },
        { chordId: \`\${r}-inv1_mayor\`, relation: '1.ª inv · bajo melódico' },
      ].filter((i) => i.chordId !== chord.id),
    },
    {
      label: 'Préstamos del modo menor',
      reason: 'Giro cinematográfico y emotivo tomando acordes prestados del modo paralelo.',
      items: [
        { chordId: \`\${pcAdd(r, 5)}-menor\`, relation: 'iv menor · giro agridulce' },
        { chordId: \`\${pcAdd(r, 8)}-maj7\`, relation: 'bVImaj7 · épico cinematográfico' },
        { chordId: \`\${pcAdd(r, 10)}-9\`, relation: 'bVII9 · aire rock / mixolidio' },
        { chordId: \`\${pcAdd(r, 4)}-7\`, relation: 'III7 · dominante hacia vi' },
      ],
    },
  ];
}

/**
 * Finds the best fretboard fret in [minFret..maxFret] on stringIdx for a given pitch class
 */
function findFretOnString(
  stringIdx: number,
  pc: NoteIndex,
  minFret: number,
  maxFret: number,
  tuningMidi: readonly [number, number, number, number, number, number]
): number {
  const openPc = tuningMidi[stringIdx] % 12;
  for (let f = minFret; f <= maxFret; f++) {
    if ((openPc + f) % 12 === pc) return f;
  }
  const base = (pc - openPc + 12) % 12;
  return base <= 12 ? base : base % 12;
}

/**
 * Computes the harmonic scale, active fretboard tones, recommended box, and playable melodic licks (punteos)
 * that activate harmonically whenever the selected chord appears, respecting notation and guitar tuning.
 */
export function getHarmonicPunteos(
  chord: ChordDefinition,
  notation: NotationSystem = 'spanish',
  tuningId: TuningId = 'standard'
): HarmonicPunteoInfo {
  const tuningMidi = getTuningById(tuningId).midi;
  const r = chord.root;
  const minor = isMinorQuality(chord.quality);
  const altered = isAlteredDominantQuality(chord.quality);
  const dominant = isDominantQuality(chord.quality);
  const dim = isDiminishedQuality(chord.quality);
  const lydian = isLydianQuality(chord.quality);
  const useFlat = minor || dominant || dim || [1, 3, 5, 8, 10].includes(r);
  const noteDict = getNoteDict(notation, useFlat);
  const flatDict = getNoteDict(notation, true);
  const rootName = noteDict[r];
  const chordShort = getChordDisplayShortName(chord, notation);

  let scaleName: string;
  let intervals: number[];
  let blueNote: NoteIndex | undefined;
  let chordToneIntervals: number[];
  let tip: string;

  if (minor) {
    scaleName = \`Pentatónica menor y Blues de \${rootName}\`;
    intervals = [0, 3, 5, 7, 10];
    blueNote = pcAdd(r, 6);
    chordToneIntervals = [0, 3, 7, 10];
    tip = \`Sobre \${chordShort} apóyate en la tónica (\${rootName}) y la 3.ª menor (\${noteDict[pcAdd(r, 3)]}). Usa la nota blue (\${flatDict[blueNote]}) solo de paso para sumar expresividad.\`;
  } else if (altered) {
    scaleName = \`Escala Alterada (Superlocria) de \${rootName}\`;
    intervals = [0, 1, 3, 4, 6, 8, 10];
    chordToneIntervals = [0, 4, 10, 3, 8];
    tip = \`Sobre \${chordShort} resalta las alteraciones (b9/\${flatDict[pcAdd(r, 1)]}, #9/\${noteDict[pcAdd(r, 3)]}, b13/\${flatDict[pcAdd(r, 8)]}) y resuelve medio tono hacia la tónica destino (\${noteDict[pcAdd(r, 5)]}).\`;
  } else if (dominant) {
    scaleName = \`Escala Mixolidia / Blues de \${rootName}\`;
    intervals = [0, 2, 4, 5, 7, 9, 10];
    blueNote = pcAdd(r, 3);
    chordToneIntervals = [0, 4, 7, 10];
    tip = \`Sobre \${chordShort} destaca la tensión entre la 3.ª mayor (\${noteDict[pcAdd(r, 4)]}) y la 7.ª menor (\${noteDict[pcAdd(r, 10)]}): es el sonido guía del blues y el funk.\`;
  } else if (dim) {
    scaleName = \`Arpegio Disminuido y Menor Armónica (resolución en \${noteDict[pcAdd(r, 1)]})\`;
    intervals = [0, 3, 6, 9, 1, 5, 8];
    chordToneIntervals = [0, 3, 6, 9];
    tip = \`Las 4 notas del acorde disminuido se repiten cada 3 trastes a lo largo del mástil. Desliza cualquier frase 3 trastes arriba o abajo.\`;
  } else if (lydian) {
    scaleName = \`Escala Lidia de \${rootName} (con #11)\`;
    intervals = [0, 2, 4, 6, 7, 9, 11];
    chordToneIntervals = [0, 4, 7, 11, 6];
    tip = \`Sobre \${chordShort} enfatiza la #11 (\${noteDict[pcAdd(r, 6)]}) y la 7.ª mayor (\${noteDict[pcAdd(r, 11)]}) para un color cinematográfico y flotante.\`;
  } else {
    scaleName = \`Pentatónica mayor de \${rootName}\`;
    intervals = [0, 2, 4, 7, 9];
    chordToneIntervals = [0, 4, 7, 11];
    tip = \`Sobre \${chordShort} evita quedarte estático en la 4.ª: la pentatónica mayor (\${intervals.map((i) => noteDict[pcAdd(r, i)]).join(' - ')}) suena siempre limpia y cantable.\`;
  }

  const scalePitchClasses = intervals.map((i) => pcAdd(r, i));
  const chordTonePitchClasses = chordToneIntervals.map((i) => pcAdd(r, i));

  // Locate comfortable Box 1 anchor on 6th string in active tuning
  const lowStringPc = tuningMidi[0] % 12;
  let boxStart = (r - lowStringPc + 12) % 12;
  if (boxStart === 0) boxStart = 12;
  if (boxStart > 9) boxStart -= 12;
  if (boxStart < 1) boxStart = minor ? 5 : 2;
  const boxEnd = Math.min(12, boxStart + 3);

  const n1 = pcAdd(r, intervals[0]);
  const n2 = pcAdd(r, intervals[1]);
  const n3 = pcAdd(r, intervals[2]);
  const n4 = pcAdd(r, intervals[3]);
  const n5 = pcAdd(r, intervals[4] ?? intervals[0]);

  const lick1: PunteoLick = {
    id: \`\${chord.id}-lick-1\`,
    title: 'Arpegio melódico de apoyo',
    style: 'Notas guía del acorde',
    description: 'Recorre tónica, tercera y quinta en las cuerdas agudas para fijar el oído armónico.',
    notes: [
      { stringIdx: 2, fret: findFretOnString(2, n1, boxStart, boxEnd + 2, tuningMidi), durationBeats: 0.5, label: noteDict[n1], isRoot: true },
      { stringIdx: 3, fret: findFretOnString(3, pcAdd(r, minor || dim ? 3 : 4), boxStart, boxEnd + 2, tuningMidi), durationBeats: 0.5, label: noteDict[pcAdd(r, minor || dim ? 3 : 4)] },
      { stringIdx: 4, fret: findFretOnString(4, pcAdd(r, dim ? 6 : 7), boxStart, boxEnd + 2, tuningMidi), durationBeats: 0.5, label: noteDict[pcAdd(r, dim ? 6 : 7)] },
      { stringIdx: 5, fret: findFretOnString(5, n1, boxStart, boxEnd + 2, tuningMidi), durationBeats: 1.0, label: noteDict[n1], isRoot: true },
    ],
  };

  const lick2: PunteoLick = {
    id: \`\${chord.id}-lick-2\`,
    title: minor
      ? 'Frase blues con nota de paso'
      : altered
      ? 'Tensión alterada de resolución'
      : dominant
      ? 'Giro mixolidio blues'
      : lydian
      ? 'Ascenso lidio brillante'
      : 'Subida pentatónica luminosa',
    style: minor ? 'Blues / Rock' : altered ? 'Jazz Alterado' : dominant ? 'Blues / Funk' : lydian ? 'Lidio / Cine' : 'Pop / Folk',
    description: 'Frase de 6 notas en la caja recomendada lista para tocar encima del rasgueo.',
    notes: [
      { stringIdx: 3, fret: findFretOnString(3, n1, boxStart, boxEnd + 1, tuningMidi), durationBeats: 0.5, label: noteDict[n1], isRoot: true },
      { stringIdx: 3, fret: findFretOnString(3, n2, boxStart, boxEnd + 2, tuningMidi), durationBeats: 0.5, label: noteDict[n2] },
      { stringIdx: 4, fret: findFretOnString(4, n3, boxStart, boxEnd + 1, tuningMidi), durationBeats: 0.5, label: noteDict[n3] },
      { stringIdx: 4, fret: findFretOnString(4, blueNote ?? n4, boxStart, boxEnd + 2, tuningMidi), durationBeats: 0.5, label: noteDict[blueNote ?? n4] },
      { stringIdx: 5, fret: findFretOnString(5, n5, boxStart, boxEnd + 2, tuningMidi), durationBeats: 0.5, label: noteDict[n5] },
      { stringIdx: 5, fret: findFretOnString(5, n1, boxStart, boxEnd + 2, tuningMidi), durationBeats: 1.0, label: noteDict[n1], isRoot: true },
    ],
  };

  const lick3: PunteoLick = {
    id: \`\${chord.id}-lick-3\`,
    title: 'Llamada y cierre descendente',
    style: 'Melodía / Solos',
    description: 'Desciende desde la cuerda aguda hacia la tónica central para cerrar un compás.',
    notes: [
      { stringIdx: 5, fret: findFretOnString(5, n4, boxStart, boxEnd + 2, tuningMidi), durationBeats: 0.5, label: noteDict[n4] },
      { stringIdx: 5, fret: findFretOnString(5, n3, boxStart, boxEnd + 2, tuningMidi), durationBeats: 0.5, label: noteDict[n3] },
      { stringIdx: 4, fret: findFretOnString(4, n2, boxStart, boxEnd + 2, tuningMidi), durationBeats: 0.5, label: noteDict[n2] },
      { stringIdx: 3, fret: findFretOnString(3, n1, boxStart, boxEnd + 1, tuningMidi), durationBeats: 1.0, label: noteDict[n1], isRoot: true },
    ],
  };

  return {
    scaleName,
    scalePitchClasses,
    blueNotePitchClass: blueNote,
    chordTonePitchClasses,
    recommendedBoxLabel: \`Caja recomendada · trastes \${boxStart}–\${boxEnd}\`,
    boxFretRange: [boxStart, boxEnd],
    tip,
    licks: [lick1, lick2, lick3],
  };
}

export function getSuggestedKeyLabel(
  chordIds: string[],
  notation: NotationSystem = 'spanish'
): string {
  if (chordIds.length === 0) return 'Sin definir';
  const first = getChordById(chordIds[0]);
  const dict = getNoteDict(notation, isMinorQuality(first.quality));
  return isMinorQuality(first.quality) ? \`\${dict[first.root]} menor\` : \`\${dict[first.root]} mayor\`;
}
`;export{e as default};