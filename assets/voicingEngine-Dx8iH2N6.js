var e=`import {
  ChordBarre,
  ChordVoicing,
  NoteIndex,
  VoicingType,
} from '../types/music';

export interface FingerAssignment {
  fingers: (number | null)[];
  barre?: ChordBarre;
  difficulty: number; // lower is easier
}

export function calcBaseFret(frets: (number | null)[]): number {
  const nonZero = frets.filter((f): f is number => f !== null && f > 0);
  if (nonZero.length === 0) return 1;
  const maxF = Math.max(...nonZero);
  const minF = Math.min(...nonZero);
  if (maxF <= 4) return 1;
  return minF;
}

/**
 * Validates human guitar playability (<= 4 fingers with valid barre/mini-barre geometry)
 * and computes finger numbers + optional barre descriptor. Returns null if unplayable.
 */
export function assignFingersAndBarre(frets: (number | null)[]): FingerAssignment | null {
  const fretted: { s: number; f: number }[] = [];
  for (let s = 0; s < 6; s++) {
    const f = frets[s];
    if (f !== null && f > 0) {
      fretted.push({ s, f });
    }
  }

  if (fretted.length === 0) {
    return { fingers: [null, null, null, null, null, null], difficulty: 0 };
  }

  const minF = Math.min(...fretted.map((x) => x.f));
  const maxF = Math.max(...fretted.map((x) => x.f));
  const span = maxF - minF;
  // Max stretch: 3 frets (4-fret window) at low neck, up to 4 frets (5-fret window) allowed
  if (span > 4) return null;
  if (span === 4 && minF <= 2) return null; // 5-fret stretch at frets 1-5 is too wide

  const hasOpenStrings = frets.some((f) => f === 0);

  // Strategy 1: Barre with finger 1 at minF (preferred when >= 2 strings share minF and no open strings under barre)
  const atMin = fretted.filter((x) => x.f === minF);
  const aboveMin = fretted.filter((x) => x.f > minF);

  if (atMin.length >= 2) {
    const fromS = atMin[0].s;
    const toS = atMin[atMin.length - 1].s;
    let validBarre = true;
    let mutedInside = 0;

    for (let s = fromS; s <= toS; s++) {
      const f = frets[s];
      if (f === 0) {
        validBarre = false;
        break;
      }
      if (f === null) {
        // Only allow muting string 1 (A5) when barring from E6 (classic jazz thumb/index mute)
        if (!(fromS === 0 && s === 1)) {
          mutedInside++;
        }
      }
    }
    if (mutedInside > 0) validBarre = false;

    // Also cannot have open strings on lower strings than a full barre starting at s=0 (already impossible),
    // and avoid awkward open strings below a high-fret barre (> 4)
    if (validBarre && hasOpenStrings && minF > 4) {
      validBarre = false;
    }

    if (validBarre) {
      if (aboveMin.length <= 3) {
        const fingers: (number | null)[] = [null, null, null, null, null, null];
        for (const x of atMin) fingers[x.s] = 1;
        const sortedAbove = [...aboveMin].sort((a, b) => a.f - b.f || a.s - b.s);
        sortedAbove.forEach((x, idx) => {
          fingers[x.s] = idx + 2;
        });
        const useBarreObject = atMin.length >= 2 && (fretted.length > 4 || toS - fromS >= 1);
        return {
          fingers,
          barre: useBarreObject
            ? { fret: minF, fromString: fromS, toString: toS, finger: 1 }
            : undefined,
          difficulty: span * 2 + (atMin.length >= 3 ? 2 : 1) + (mutedInside > 0 ? 2 : 0),
        };
      }

      // Check secondary mini-barre (e.g. A-shape major: [x, 1, 3, 3, 3, 1])
      const fretGroups = new Map<number, number[]>();
      for (const x of aboveMin) {
        const arr = fretGroups.get(x.f) ?? [];
        arr.push(x.s);
        fretGroups.set(x.f, arr);
      }
      for (const [f2, strs] of fretGroups.entries()) {
        if (strs.length >= 2) {
          const sA = strs[0];
          const sB = strs[strs.length - 1];
          let contiguousOk = true;
          for (let s = sA; s <= sB; s++) {
            const val = frets[s];
            if (val === null || val < f2) {
              contiguousOk = false;
              break;
            }
          }
          const others = aboveMin.filter((x) => !(x.f === f2 && x.s >= sA && x.s <= sB));
          if (contiguousOk && others.length <= 2) {
            const fingers: (number | null)[] = [null, null, null, null, null, null];
            for (const x of atMin) fingers[x.s] = 1;
            const miniFinger = others.some((o) => o.f < f2) ? 3 : 3;
            for (const s of strs) fingers[s] = miniFinger;
            let nextF = 2;
            for (const o of others.sort((a, b) => a.f - b.f || a.s - b.s)) {
              if (nextF === miniFinger) nextF++;
              fingers[o.s] = Math.min(4, nextF++);
            }
            return {
              fingers,
              barre: { fret: minF, fromString: fromS, toString: toS, finger: 1 },
              difficulty: span * 2 + 4,
            };
          }
        }
      }
    }
  }

  // Strategy 2: Individual fingers (<= 4 fretted notes)
  if (fretted.length <= 4) {
    const fingers: (number | null)[] = [null, null, null, null, null, null];
    const sorted = [...fretted].sort((a, b) => a.f - b.f || a.s - b.s);
    sorted.forEach((x, idx) => {
      fingers[x.s] = idx + 1;
    });
    return {
      fingers,
      difficulty: span * 2 + (hasOpenStrings ? 0 : 1),
    };
  }

  // Strategy 3: Higher-fret mini-barre with finger 3 (e.g. C9 [x, 3, 2, 3, 3, 3] or C6/9 [x, 3, 2, 2, 3, 3])
  const groups = new Map<number, number[]>();
  for (const x of fretted) {
    const arr = groups.get(x.f) ?? [];
    arr.push(x.s);
    groups.set(x.f, arr);
  }
  for (const [barFret, strs] of groups.entries()) {
    if (strs.length >= 2) {
      // Find longest contiguous run in strs
      const sA = strs[0];
      const sB = strs[strs.length - 1];
      let ok = true;
      for (let s = sA; s <= sB; s++) {
        const val = frets[s];
        if (val === null || val < barFret) {
          ok = false;
          break;
        }
      }
      if (!ok) continue;
      const others = fretted.filter((x) => !(x.f === barFret && x.s >= sA && x.s <= sB));
      if (others.length <= 3) {
        const fingers: (number | null)[] = [null, null, null, null, null, null];
        const sortedOthers = [...others].sort((a, b) => a.f - b.f || a.s - b.s);
        // Decide finger number for mini-barre relative to other notes
        const lowerOthers = sortedOthers.filter((o) => o.f < barFret);
        const barFinger = Math.min(4, lowerOthers.length + 1);
        for (const s of strs) fingers[s] = barFinger;
        let fNum = 1;
        for (const o of sortedOthers) {
          if (fNum === barFinger) fNum++;
          fingers[o.s] = Math.min(4, fNum++);
        }
        return {
          fingers,
          barre: { fret: barFret, fromString: sA, toString: sB, finger: barFinger },
          difficulty: span * 2 + 3,
        };
      }
    }
  }

  return null;
}

export interface SolveVoicingOptions {
  root: NoteIndex;
  allowedIntervals: number[]; // semitones 0..11
  requiredIntervals: number[]; // semitones 0..11 that MUST sound
  bassInterval?: number; // semitones from root required on lowest sounding string (default 0)
  tuningMidi: readonly [number, number, number, number, number, number];
  maxResults?: number;
  minStrings?: number;
  maxStrings?: number;
  preferOpen?: boolean;
  /** Optional strict string subset restriction (e.g., for Drop 2 / Drop 3 / Shell) */
  stringMask?: boolean[];
  /** Optional polychord split: lower strings must cover lowerPcs, upper strings upperPcs */
  polychord?: {
    lowerRoot: NoteIndex;
    lowerPcs: Set<number>;
    upperPcs: Set<number>;
  };
}

interface CandidateVoicing {
  frets: (number | null)[];
  assignment: FingerAssignment;
  score: number;
  soundedCount: number;
  minPosFret: number;
  maxPosFret: number;
  hasOpen: boolean;
  distinctPcs: Set<number>;
  mutedInteriorCount: number;
  soundedStrings: number[];
}

function countInteriorMutes(frets: (number | null)[]): number {
  let first = -1;
  let last = -1;
  for (let s = 0; s < 6; s++) {
    if (frets[s] !== null) {
      if (first === -1) first = s;
      last = s;
    }
  }
  if (first === -1) return 0;
  let mutes = 0;
  for (let s = first + 1; s < last; s++) {
    if (frets[s] === null) mutes++;
  }
  return mutes;
}

function classifyVoicingType(
  c: CandidateVoicing,
  isInversion: boolean,
  isPolychord: boolean
): VoicingType {
  if (isPolychord) return 'poliacorde';
  if (isInversion) return 'invertido';
  const ss = c.soundedStrings;
  // Drop 3: 4 strings, bass string + 1 muted gap + 3 adjacent treble strings
  if (
    ss.length === 4 &&
    c.mutedInteriorCount === 1 &&
    ss[1] - ss[0] === 2 &&
    ss[2] - ss[1] === 1 &&
    ss[3] - ss[2] === 1 &&
    c.distinctPcs.size >= 4
  ) {
    return 'drop3';
  }
  // Drop 2: 4 adjacent strings with 4 distinct pitch classes
  if (
    ss.length === 4 &&
    c.mutedInteriorCount === 0 &&
    c.distinctPcs.size >= 4
  ) {
    return 'drop2';
  }
  // Shell: 3 sounding strings with 3 distinct notes
  if (ss.length === 3 && c.distinctPcs.size === 3) {
    return 'shell';
  }
  if (c.hasOpen && c.maxPosFret <= 4) return 'abierto';
  if (c.assignment.barre) return 'cejilla';
  return 'posicion';
}

function computeOmittedNoteLabel(
  root: NoteIndex,
  allowedIntervals: number[],
  distinctPcs: Set<number>
): string | undefined {
  const missingNames: string[] = [];
  if (allowedIntervals.includes(7) && !distinctPcs.has((root + 7) % 12)) {
    missingNames.push('5.ª');
  }
  if (allowedIntervals.includes(2) && !distinctPcs.has((root + 2) % 12)) {
    missingNames.push('9.ª');
  }
  if (allowedIntervals.includes(5) && !distinctPcs.has((root + 5) % 12)) {
    missingNames.push('11.ª');
  }
  if (missingNames.length === 0) return undefined;
  return \`sin \${missingNames.join(' ni ')}\`;
}

/**
 * Mathematically searches playable guitar voicings across frets 0..14 for ANY tuning and formula.
 */
export function solveVoicings(options: SolveVoicingOptions): CandidateVoicing[] {
  const {
    root,
    allowedIntervals,
    requiredIntervals,
    bassInterval = 0,
    tuningMidi,
    minStrings = Math.min(requiredIntervals.length, 6),
    maxStrings = 6,
    preferOpen = true,
    stringMask,
    polychord,
  } = options;

  const allowedSet = new Set(allowedIntervals.map((i) => ((root + i) % 12 + 12) % 12));
  const requiredPcs = requiredIntervals.map((i) => ((root + i) % 12 + 12) % 12);
  const targetBassPc = ((root + bassInterval) % 12 + 12) % 12;

  const seenKeys = new Set<string>();
  const results: CandidateVoicing[] = [];

  // Search fret windows 0..11 (covers frets 0..14)
  for (let winStart = 0; winStart <= 11; winStart++) {
    const winEnd = winStart === 0 ? 4 : winStart + 3;
    const perStringChoices: (number | null)[][] = [];

    for (let s = 0; s < 6; s++) {
      const choices: (number | null)[] = [];
      if (stringMask && !stringMask[s]) {
        choices.push(null);
        perStringChoices.push(choices);
        continue;
      }

      const openPc = tuningMidi[s] % 12;
      if (winStart === 0 && allowedSet.has(openPc)) {
        choices.push(0);
      }

      const fStart = winStart === 0 ? 1 : winStart;
      for (let f = fStart; f <= winEnd; f++) {
        const pc = (tuningMidi[s] + f) % 12;
        if (allowedSet.has(pc)) {
          // For polychord, constrain lower strings to lowerPcs and top strings to upperPcs (with overlap allowed on string 2/3)
          if (polychord) {
            if (s <= 1 && !polychord.lowerPcs.has(pc)) continue;
            if (s >= 4 && !polychord.upperPcs.has(pc)) continue;
          }
          choices.push(f);
        }
      }

      // Allow muting if stringMask doesn't force sounding
      if (!stringMask || !stringMask[s]) {
        choices.push(null);
      }

      perStringChoices.push(choices);
    }

    const current: (number | null)[] = [null, null, null, null, null, null];

    const dfs = (s: number, sounded: number, bassSet: boolean, interiorMutes: number) => {
      if (interiorMutes > 1) return; // At most 1 interior muted string (allows Drop 3 / Shell / E6-root jazz)
      if (sounded + (6 - s) < minStrings) return;
      if (sounded > maxStrings) return;

      if (s === 6) {
        if (!bassSet || sounded < minStrings) return;
        const key = current.map((v) => (v === null ? 'x' : v)).join(',');
        if (seenKeys.has(key)) return;

        // Check pitch classes
        const pcs = new Set<number>();
        let bassPc = -1;
        let minPosFret = 99;
        let maxPosFret = 0;
        let hasOpen = false;
        const soundedStrings: number[] = [];

        for (let i = 0; i < 6; i++) {
          const f = current[i];
          if (f !== null) {
            const pc = (tuningMidi[i] + f) % 12;
            if (bassPc === -1) bassPc = pc;
            pcs.add(pc);
            soundedStrings.push(i);
            if (f === 0) hasOpen = true;
            else {
              if (f < minPosFret) minPosFret = f;
              if (f > maxPosFret) maxPosFret = f;
            }
          }
        }

        if (bassPc !== targetBassPc) return;

        for (const req of requiredPcs) {
          if (!pcs.has(req)) return;
        }

        // Polychord validation: lower strings must establish lower chord, upper strings upper chord
        if (polychord) {
          if (bassPc !== polychord.lowerRoot) return;
          const lowPcs = new Set<number>();
          const highPcs = new Set<number>();
          for (let i = 0; i < 6; i++) {
            const f = current[i];
            if (f !== null) {
              const pc = (tuningMidi[i] + f) % 12;
              if (i <= 2) lowPcs.add(pc);
              if (i >= 3) highPcs.add(pc);
            }
          }
          if (lowPcs.size < 2 || highPcs.size < 3) return;
          for (const up of polychord.upperPcs) {
            if (!highPcs.has(up)) return;
          }
        }

        const assignment = assignFingersAndBarre(current);
        if (!assignment) return;

        seenKeys.add(key);

        const actualInteriorMutes = countInteriorMutes(current);
        // Score (lower = better)
        const basePos = minPosFret === 99 ? 0 : minPosFret;
        const coverageBonus = pcs.size * 5;
        const fullnessBonus = sounded * 1.6;
        const openBonus = preferOpen && hasOpen && maxPosFret <= 4 ? 6 : 0;
        const interiorPenalty = actualInteriorMutes * 9;
        const highFretPenalty = basePos * 1.4 + (maxPosFret > 10 ? 8 : 0);
        const topStringBonus = current[5] !== null || current[4] !== null ? 2 : 0;

        const score =
          assignment.difficulty * 2.2 +
          interiorPenalty +
          highFretPenalty -
          coverageBonus -
          fullnessBonus -
          openBonus -
          topStringBonus;

        results.push({
          frets: [...current],
          assignment,
          score,
          soundedCount: sounded,
          minPosFret: minPosFret === 99 ? 0 : minPosFret,
          maxPosFret,
          hasOpen,
          distinctPcs: pcs,
          mutedInteriorCount: actualInteriorMutes,
          soundedStrings,
        });
        return;
      }

      const choices = perStringChoices[s];
      for (let i = 0; i < choices.length; i++) {
        const f = choices[i];
        if (f === null) {
          current[s] = null;
          dfs(s + 1, sounded, bassSet, bassSet ? interiorMutes + 1 : 0);
        } else {
          const pc = (tuningMidi[s] + f) % 12;
          if (!bassSet && pc !== targetBassPc) continue;
          current[s] = f;
          dfs(s + 1, sounded + 1, true, interiorMutes);
        }
      }
      current[s] = null;
    };

    dfs(0, 0, false, 0);
  }

  results.sort((a, b) => a.score - b.score);
  return results;
}

/**
 * Generates a curated, musically diverse list of verified playable voicings for a chord:
 * - Primary / canonical voicing (if provided and valid for current tuning)
 * - Alternative neck positions (CAGED / low, mid, high)
 * - Drop 2 voicing (when 4-note chord)
 * - Drop 3 voicing (when 4-note chord)
 * - Shell voicing (3-note guide tones for 7th/extended chords)
 */
export function generateCuratedVoicings(params: {
  idPrefix: string;
  root: NoteIndex;
  allowedIntervals: number[];
  requiredIntervals: number[];
  bassInterval?: number;
  tuningMidi: readonly [number, number, number, number, number, number];
  canonicalPrimary?: {
    frets: (number | null)[];
    fingers: (number | null)[];
    barre?: ChordBarre;
    label?: string;
  };
  isInversion?: boolean;
  polychord?: SolveVoicingOptions['polychord'];
}): ChordVoicing[] {
  const {
    idPrefix,
    root,
    allowedIntervals,
    requiredIntervals,
    bassInterval = 0,
    tuningMidi,
    canonicalPrimary,
    isInversion = false,
    polychord,
  } = params;

  const curated: ChordVoicing[] = [];
  const usedFretKeys = new Set<string>();

  const toKey = (frets: (number | null)[]) => frets.map((f) => (f === null ? 'x' : f)).join(',');

  // 1. Add canonical hand-crafted primary voicing first if provided
  if (canonicalPrimary) {
    const pcs = new Set<number>();
    canonicalPrimary.frets.forEach((f, s) => {
      if (f !== null) pcs.add((tuningMidi[s] + f) % 12);
    });
    const hasOpen = canonicalPrimary.frets.some((f) => f === 0);
    const bf = calcBaseFret(canonicalPrimary.frets);
    const key = toKey(canonicalPrimary.frets);
    usedFretKeys.add(key);
    curated.push({
      id: \`\${idPrefix}-v0\`,
      label:
        canonicalPrimary.label ??
        (hasOpen && bf === 1
          ? 'Abierto (Base)'
          : canonicalPrimary.barre
          ? \`Cejilla · T\${bf}\`
          : \`Base · T\${bf}\`),
      voicingType: isInversion
        ? 'invertido'
        : hasOpen && bf === 1
        ? 'abierto'
        : canonicalPrimary.barre
        ? 'cejilla'
        : 'posicion',
      frets: canonicalPrimary.frets,
      fingers: canonicalPrimary.fingers,
      barre: canonicalPrimary.barre,
      baseFret: bf,
      omittedNote: computeOmittedNoteLabel(root, allowedIntervals, pcs),
    });
  }

  // 2. Solve full candidate pool
  const minStrings = polychord ? 5 : Math.min(Math.max(2, requiredIntervals.length), 6);
  const allCandidates = solveVoicings({
    root,
    allowedIntervals,
    requiredIntervals,
    bassInterval,
    tuningMidi,
    minStrings,
    polychord,
  });

  // Fallback for very dense 5-6 note chords (e.g. maj13#11) where a 5-note shape may require relaxing optional tones
  let pool = allCandidates;
  if (pool.length === 0 && requiredIntervals.length > 4) {
    // Relax 9th (2) or 5th (7) if present in requiredIntervals
    const relaxedReq = requiredIntervals.filter((i) => i !== 7 && i !== 2);
    pool = solveVoicings({
      root,
      allowedIntervals,
      requiredIntervals: relaxedReq.length >= 3 ? relaxedReq : requiredIntervals.slice(0, 4),
      bassInterval,
      tuningMidi,
      minStrings: Math.min(3, relaxedReq.length),
      polychord,
    });
  }

  const pushCandidate = (c: CandidateVoicing, customLabel?: string, forceType?: VoicingType) => {
    const key = toKey(c.frets);
    if (usedFretKeys.has(key)) return false;
    usedFretKeys.add(key);
    const bf = calcBaseFret(c.frets);
    const vType = forceType ?? classifyVoicingType(c, isInversion, Boolean(polychord));
    const defaultLabel =
      vType === 'drop2'
        ? \`Drop 2 · T\${bf}\`
        : vType === 'drop3'
        ? \`Drop 3 · T\${bf}\`
        : vType === 'shell'
        ? \`Shell · T\${bf}\`
        : vType === 'abierto'
        ? 'Abierto'
        : vType === 'cejilla'
        ? \`Cejilla · T\${bf}\`
        : vType === 'poliacorde'
        ? \`Poliacorde · T\${bf}\`
        : \`Posición · T\${bf}\`;

    curated.push({
      id: \`\${idPrefix}-v\${curated.length}\`,
      label: customLabel ?? defaultLabel,
      voicingType: vType,
      frets: c.frets,
      fingers: c.assignment.fingers,
      barre: c.assignment.barre,
      baseFret: bf,
      omittedNote: computeOmittedNoteLabel(root, allowedIntervals, c.distinctPcs),
    });
    return true;
  };

  // Ensure a strong primary voicing if none was provided
  if (curated.length === 0 && pool.length > 0) {
    const best = pool[0];
    const bf = calcBaseFret(best.frets);
    const label = polychord
      ? \`Poliacorde · T\${bf}\`
      : best.hasOpen && bf === 1
      ? 'Abierto (Base)'
      : \`Base · T\${bf}\`;
    pushCandidate(best, label);
  }

  const isNearDuplicate = (frets: (number | null)[], existing: ChordVoicing[]): boolean => {
    for (const ex of existing) {
      let diffStrings = 0;
      let sharedFretted = 0;
      for (let s = 0; s < 6; s++) {
        if (frets[s] !== ex.frets[s]) diffStrings++;
        else if (frets[s] !== null) sharedFretted++;
      }
      // Skip if it only differs by muting/changing 1 string while sharing >= 3 identical notes
      if (diffStrings <= 1 && sharedFretted >= 3) return true;
    }
    return false;
  };

  // Pick diverse positions across neck zones (CAGED spread: open/low, T3-5, T6-8, T9-12)
  const zones: [number, number][] = [
    [1, 2],
    [3, 5],
    [6, 8],
    [9, 13],
  ];
  for (const [zMin, zMax] of zones) {
    const match = pool.find((c) => {
      const bf = calcBaseFret(c.frets);
      return (
        bf >= zMin &&
        bf <= zMax &&
        c.mutedInteriorCount === 0 &&
        !usedFretKeys.has(toKey(c.frets)) &&
        !isNearDuplicate(c.frets, curated)
      );
    });
    if (match && curated.length < 4) {
      pushCandidate(match);
    }
  }

  // Pick a genuine Drop 2 (4 adjacent strings, 4 distinct notes)
  if (!polychord && allowedIntervals.length >= 4) {
    const drop2 = pool.find(
      (c) =>
        c.soundedCount === 4 &&
        c.mutedInteriorCount === 0 &&
        c.distinctPcs.size >= 4 &&
        !usedFretKeys.has(toKey(c.frets)) &&
        !isNearDuplicate(c.frets, curated)
    );
    if (drop2) pushCandidate(drop2, \`Drop 2 · T\${calcBaseFret(drop2.frets)}\`, 'drop2');

    // Pick a genuine Drop 3 (bass + 1 muted gap + 3 adjacent treble strings)
    const drop3 = pool.find(
      (c) =>
        c.soundedCount === 4 &&
        c.mutedInteriorCount === 1 &&
        c.soundedStrings[1] - c.soundedStrings[0] === 2 &&
        c.distinctPcs.size >= 4 &&
        !usedFretKeys.has(toKey(c.frets)) &&
        !isNearDuplicate(c.frets, curated)
    );
    if (drop3) pushCandidate(drop3, \`Drop 3 · T\${calcBaseFret(drop3.frets)}\`, 'drop3');
  }

  // Pick a clean Shell voicing (3 guide tones: root + 3rd/4th + 7th/6th) for 7th & extended chords
  if (!polychord && !isInversion && allowedIntervals.length >= 4 && bassInterval === 0) {
    const guide3 = [4, 3, 5, 2].find((i) => allowedIntervals.includes(i));
    const guide7 = [11, 10, 9].find((i) => allowedIntervals.includes(i));
    if (guide3 !== undefined && guide7 !== undefined) {
      const shellPool = solveVoicings({
        root,
        allowedIntervals: [0, guide3, guide7],
        requiredIntervals: [0, guide3, guide7],
        bassInterval: 0,
        tuningMidi,
        minStrings: 3,
        maxStrings: 3,
        preferOpen: false,
      });
      const shell = shellPool.find(
        (c) =>
          (c.soundedStrings[0] === 0 || c.soundedStrings[0] === 1) &&
          !usedFretKeys.has(toKey(c.frets)) &&
          !isNearDuplicate(c.frets, curated)
      );
      if (shell) {
        pushCandidate(shell, \`Shell · T\${calcBaseFret(shell.frets)}\`, 'shell');
      }
    }
  }

  // If still fewer than 4 voicings, fill from best distinct remaining in pool
  for (const c of pool) {
    if (curated.length >= 5) break;
    if (!isNearDuplicate(c.frets, curated)) {
      pushCandidate(c);
    }
  }

  return curated;
}
`;export{e as default};