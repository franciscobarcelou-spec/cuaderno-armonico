var e=`import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  Layers,
  ListMusic,
  Play,
  Plus,
  Search,
  SlidersHorizontal,
  Sparkles,
  Square,
  Volume2,
} from 'lucide-react';
import {
  ALL_CHORDS_LIST,
  CHORD_CATEGORIES,
  SCALE_SHEETS,
  createPolychord,
  createSlashChord,
  getChordById,
  getChordVoicings,
} from '../data/guitarData';
import {
  TUNING_LIST,
  getChordDisplayName,
  getChordDisplayNotes,
  getChordDisplayShortName,
  getEnharmonicEquivalents,
  getNoteDual,
  getTuningById,
  matchesChordSearch,
} from '../lib/musicTheory';
import { getHarmonicPunteos, getRelatedChords } from '../lib/harmonyEngine';
import { audioEngine } from '../lib/audioEngine';
import {
  AccidentalPreference,
  ChordCategory,
  ChordDefinition,
  ChordQualityId,
  NotationSystem,
  NoteIndex,
  ScaleProgression,
  TuningId,
} from '../types/music';
import { ChordDiagram } from './ChordDiagram';
import { FretboardMap } from './FretboardMap';

interface GuitarExplorerProps {
  selectedChordId: string;
  notation: NotationSystem;
  accidentalPref: AccidentalPreference;
  tuningId: TuningId;
  onChangeNotation: (n: NotationSystem) => void;
  onChangeAccidentalPref: (p: AccidentalPreference) => void;
  onChangeTuningId: (t: TuningId) => void;
  onSelectChord: (chordId: string) => void;
  onAddChordToPattern: (chordId: string) => void;
  onLoadProgressionToPattern: (
    chordIds: string[],
    title?: string,
    rhythmCode?: ScaleProgression['rhythmCode']
  ) => void;
}

type GuitarSubTab = 'acorde' | 'diapason' | 'punteos';
type CategoryFilter = ChordCategory | 'all' | 'custom_builder';

const ALL_ROOTS: NoteIndex[] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];

const SLASH_BASE_QUALITIES: { id: ChordQualityId; label: string }[] = [
  { id: 'mayor', label: 'Mayor' },
  { id: 'menor', label: 'Menor (m)' },
  { id: '7', label: 'Dominante (7)' },
  { id: 'maj7', label: 'Maj7' },
  { id: 'm7', label: 'm7' },
  { id: 'sus2', label: 'sus2' },
  { id: 'sus4', label: 'sus4' },
  { id: 'add9', label: 'add9' },
  { id: '6', label: '6' },
  { id: '9', label: '9' },
  { id: 'dim', label: 'Disminuido (°)' },
  { id: 'aug', label: 'Aumentado (+)' },
];

export const GuitarExplorer: React.FC<GuitarExplorerProps> = ({
  selectedChordId,
  notation,
  accidentalPref,
  tuningId,
  onChangeNotation,
  onChangeAccidentalPref,
  onChangeTuningId,
  onSelectChord,
  onAddChordToPattern,
  onLoadProgressionToPattern,
}) => {
  const [subTab, setSubTab] = useState<GuitarSubTab>('acorde');
  const [activeScaleId, setActiveScaleId] = useState<string>(SCALE_SHEETS[0].id);
  const [selectedCategory, setSelectedCategory] = useState<CategoryFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeVoicingIdx, setActiveVoicingIdx] = useState<number>(0);
  const [maxFret, setMaxFret] = useState<12 | 24>(12);
  const [playingProgId, setPlayingProgId] = useState<string | null>(null);
  const [playingLickId, setPlayingLickId] = useState<string | null>(null);
  const [lastPluckedInfo, setLastPluckedInfo] = useState<string | null>(null);

  // Slash & Polychord Builder state
  const [builderMode, setBuilderMode] = useState<'slash' | 'poly'>('slash');
  const [slashRoot, setSlashRoot] = useState<NoteIndex>(5); // Fa
  const [slashQuality, setSlashQuality] = useState<ChordQualityId>('mayor');
  const [slashBass, setSlashBass] = useState<NoteIndex>(7); // Sol -> Fa/Sol
  const [polyUpperRoot, setPolyUpperRoot] = useState<NoteIndex>(2); // Re
  const [polyUpperQ, setPolyUpperQ] = useState<'mayor' | 'menor'>('mayor');
  const [polyLowerRoot, setPolyLowerRoot] = useState<NoteIndex>(0); // Do
  const [polyLowerQ, setPolyLowerQ] = useState<'mayor' | 'menor'>('mayor');

  const timersRef = useRef<number[]>([]);

  const clearPlaybackTimers = () => {
    timersRef.current.forEach((t) => window.clearTimeout(t));
    timersRef.current = [];
    setPlayingProgId(null);
    setPlayingLickId(null);
  };

  const selectedChord: ChordDefinition = useMemo(
    () => getChordById(selectedChordId),
    [selectedChordId]
  );

  const activeTuning = useMemo(() => getTuningById(tuningId), [tuningId]);

  const voicings = useMemo(
    () => getChordVoicings(selectedChord, tuningId),
    [selectedChord, tuningId]
  );

  // Reset voicing index when chord or tuning changes
  useEffect(() => {
    setActiveVoicingIdx(0);
    setLastPluckedInfo(null);
  }, [selectedChordId, tuningId]);

  const currentVoicing = voicings[activeVoicingIdx] ?? voicings[0];
  const displayFrets = currentVoicing ? currentVoicing.frets : selectedChord.frets;
  const displayFingers = currentVoicing ? currentVoicing.fingers : selectedChord.fingers;
  const displayBarre = currentVoicing ? currentVoicing.barre : selectedChord.barre;
  const displayBaseFret = currentVoicing ? currentVoicing.baseFret : selectedChord.baseFret;
  const displayOmitted = currentVoicing ? currentVoicing.omittedNote : selectedChord.omittedNote;

  const activeRoot: NoteIndex = selectedChord.root;

  const activeScale = useMemo(
    () => SCALE_SHEETS.find((s) => s.id === activeScaleId) ?? SCALE_SHEETS[0],
    [activeScaleId]
  );

  const relatedGroups = useMemo(() => getRelatedChords(selectedChord), [selectedChord]);
  const punteoInfo = useMemo(
    () => getHarmonicPunteos(selectedChord, notation, tuningId),
    [selectedChord, notation, tuningId]
  );

  const chordsForRoot = useMemo(() => {
    const q = searchQuery.trim();
    if (q) {
      return ALL_CHORDS_LIST.filter((c) => matchesChordSearch(c, q));
    }
    return ALL_CHORDS_LIST.filter((c) => {
      if (c.root !== activeRoot) return false;
      if (selectedCategory !== 'all' && selectedCategory !== 'custom_builder' && c.category !== selectedCategory) {
        return false;
      }
      return true;
    });
  }, [activeRoot, selectedCategory, searchQuery]);

  const practicalNotes = getChordDisplayNotes(selectedChord, notation, false);
  const theoreticalNotes = getChordDisplayNotes(selectedChord, notation, true);
  const showTheoreticalDiff =
    !selectedChord.isPolychord &&
    theoreticalNotes.join('|') !== practicalNotes.join('|');
  const rootEnharmonics = getEnharmonicEquivalents(selectedChord.root, notation);

  const handleSelectRoot = (root: NoteIndex) => {
    setSearchQuery('');
    if (selectedCategory === 'custom_builder') {
      setSelectedCategory('all');
    }
    const sameQuality = ALL_CHORDS_LIST.find(
      (c) => c.root === root && c.quality === selectedChord.quality
    );
    const fallback = ALL_CHORDS_LIST.find((c) => c.root === root) ?? selectedChord;
    const next = sameQuality ?? fallback;
    onSelectChord(next.id);
    const nextVoicings = getChordVoicings(next, tuningId);
    audioEngine.strumChord(nextVoicings[0]?.frets ?? next.frets);
  };

  const handleApplySlash = (root: NoteIndex, quality: ChordQualityId, bass: NoteIndex) => {
    const chord = createSlashChord(\`\${root}-\${quality}\`, bass);
    setSlashRoot(root);
    setSlashQuality(quality);
    setSlashBass(bass);
    onSelectChord(chord.id);
    const vs = getChordVoicings(chord, tuningId);
    audioEngine.strumChord(vs[0]?.frets ?? chord.frets);
  };

  const handleApplyPolychord = (
    uRoot: NoteIndex,
    uQ: 'mayor' | 'menor',
    lRoot: NoteIndex,
    lQ: 'mayor' | 'menor'
  ) => {
    const chord = createPolychord(uRoot, uQ, lRoot, lQ);
    setPolyUpperRoot(uRoot);
    setPolyUpperQ(uQ);
    setPolyLowerRoot(lRoot);
    setPolyLowerQ(lQ);
    onSelectChord(chord.id);
    const vs = getChordVoicings(chord, tuningId);
    audioEngine.strumChord(vs[0]?.frets ?? chord.frets);
  };

  const handlePlayProgression = (prog: ScaleProgression) => {
    if (playingProgId === prog.id) {
      clearPlaybackTimers();
      return;
    }
    clearPlaybackTimers();
    setPlayingProgId(prog.id);
    const beatMs = (60 / 82) * 1000;
    let offset = 0;
    prog.chordIds.forEach((cid) => {
      const ch = getChordById(cid);
      const vs = getChordVoicings(ch, tuningId);
      const fretsToPlay = vs[0]?.frets ?? ch.frets;
      const t = window.setTimeout(() => {
        onSelectChord(cid);
        audioEngine.playStrumBar(fretsToPlay, prog.rhythmCode, 82, 1);
      }, offset);
      timersRef.current.push(t);
      offset += 4 * beatMs;
    });
    const endT = window.setTimeout(() => setPlayingProgId(null), offset);
    timersRef.current.push(endT);
  };

  const handlePlayLick = (lickId: string, notes: { stringIdx: number; fret: number }[]) => {
    if (playingLickId === lickId) {
      clearPlaybackTimers();
      return;
    }
    clearPlaybackTimers();
    setPlayingLickId(lickId);
    const stepMs = 240;
    notes.forEach((n, idx) => {
      const t = window.setTimeout(() => {
        audioEngine.pluckString(n.stringIdx, n.fret, 0, 1.5, 0.85, activeTuning.midi);
      }, idx * stepMs);
      timersRef.current.push(t);
    });
    const endT = window.setTimeout(() => setPlayingLickId(null), notes.length * stepMs + 200);
    timersRef.current.push(endT);
  };

  return (
    <div className="space-y-4">
      {/* Compact Music Settings Bar: Notation, Enharmonics (#/b), and Tuning */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2">
        <div className="flex flex-wrap items-center gap-2">
          {/* Notation Switch */}
          <div className="inline-flex items-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-0.5 text-[11px] font-semibold">
            <button
              type="button"
              onClick={() => onChangeNotation('spanish')}
              className={\`rounded-lg px-2.5 py-1 transition-colors \${
                notation === 'spanish'
                  ? 'bg-[var(--accent)] text-white'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }\`}
            >
              Do·Re·Mi
            </button>
            <button
              type="button"
              onClick={() => onChangeNotation('american')}
              className={\`rounded-lg px-2.5 py-1 transition-colors \${
                notation === 'american'
                  ? 'bg-[var(--accent)] text-white'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }\`}
            >
              C·D·E
            </button>
          </div>

          {/* Accidental Preference (# / b) */}
          <div
            className="inline-flex items-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-0.5 font-mono text-[11px] font-semibold"
            title="Preferencia de sostenidos o bemoles"
          >
            {(
              [
                { id: 'auto', label: 'Auto' },
                { id: 'sharp', label: '♯' },
                { id: 'flat', label: '♭' },
              ] as { id: AccidentalPreference; label: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangeAccidentalPref(opt.id)}
                className={\`rounded-lg px-2 py-1 transition-colors \${
                  accidentalPref === opt.id
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }\`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Guitar Tuning Selector */}
        <div className="flex items-center gap-1.5">
          <SlidersHorizontal className="h-3.5 w-3.5 text-[var(--text-muted)] shrink-0" />
          <label htmlFor="tuning-select" className="text-[11px] font-medium text-[var(--text-muted)] hidden sm:inline">
            Afinación:
          </label>
          <select
            id="tuning-select"
            value={tuningId}
            onChange={(e) => onChangeTuningId(e.target.value as TuningId)}
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 text-xs font-semibold text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
          >
            {TUNING_LIST.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Dual-label Root Note Strip (shows both # and b visibly!) */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1" role="tablist" aria-label="Nota raíz">
        {ALL_ROOTS.map((r) => {
          const active = r === activeRoot && !searchQuery;
          const dual = getNoteDual(r, notation);
          const parts = dual.split('/');
          const isAccidental = parts.length === 2;
          return (
            <button
              key={r}
              type="button"
              onClick={() => handleSelectRoot(r)}
              className={\`min-w-[48px] h-11 px-2 rounded-xl border font-mono transition-all shrink-0 flex flex-col items-center justify-center leading-tight \${
                active
                  ? 'border-[var(--accent)] bg-[var(--accent)] text-white shadow-sm'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
              }\`}
              title={\`Nota raíz: \${dual}\`}
            >
              {isAccidental ? (
                <>
                  <span className="text-[11px] font-bold">
                    {accidentalPref === 'flat' ? parts[1] : parts[0]}
                  </span>
                  <span className={\`text-[9px] \${active ? 'text-white/80' : 'text-[var(--text-muted)]'}\`}>
                    {accidentalPref === 'flat' ? parts[0] : parts[1]}
                  </span>
                </>
              ) : (
                <span className="text-xs font-bold">{parts[0]}</span>
              )}
            </button>
          );
        })}
      </div>

      {/* Internal Segmented Sub-tabs */}
      <div className="grid grid-cols-3 gap-1 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1">
        {(
          [
            { id: 'acorde', label: 'Acorde' },
            { id: 'diapason', label: 'Diapasón' },
            { id: 'punteos', label: 'Punteos / Afines' },
          ] as { id: GuitarSubTab; label: string }[]
        ).map((tab) => {
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={\`rounded-xl py-2.5 text-xs sm:text-sm font-semibold transition-all \${
                active
                  ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-sm'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }\`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* SUB-TAB 1: ACORDE */}
      {subTab === 'acorde' && (
        <div className="grid gap-4 lg:grid-cols-12">
          {/* Chord Card */}
          <div className="lg:col-span-5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h1 className="font-display text-2xl font-semibold text-[var(--text-primary)] leading-tight">
                  {getChordDisplayName(selectedChord, notation)}
                </h1>
                <p className="mt-1 font-mono text-xs text-[var(--text-muted)]">
                  <span className="font-bold text-[var(--accent)]">
                    {getChordDisplayShortName(selectedChord, notation, accidentalPref)}
                  </span>
                  {' · '}
                  {selectedChord.formula}
                </p>
                <p className="mt-0.5 font-mono text-[11px] text-[var(--text-primary)]/90">
                  Notas: {practicalNotes.join(' · ')}
                  {displayOmitted && (
                    <span className="ml-1.5 rounded bg-[var(--amber-soft)] px-1.5 py-0.5 text-[10px] text-[var(--amber)]">
                      {displayOmitted}
                    </span>
                  )}
                </p>
                {showTheoreticalDiff && (
                  <p className="mt-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                    Teórica: {theoreticalNotes.join(' · ')}
                  </p>
                )}
                <p className="mt-0.5 font-mono text-[10px] text-[var(--text-muted)]/80">
                  Enarmonías raíz: {rootEnharmonics.join(' = ')}
                </p>
              </div>
              <span className="rounded-lg bg-[var(--accent-soft)] px-2.5 py-1 font-mono text-xs font-semibold text-[var(--accent)] shrink-0">
                Traste {displayBaseFret}
              </span>
            </div>

            <div className="flex flex-col items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] py-4 px-3">
              <ChordDiagram
                frets={displayFrets}
                fingers={displayFingers}
                root={selectedChord.root}
                baseFret={displayBaseFret}
                barre={displayBarre}
                tuningId={tuningId}
                size="lg"
                interactiveStrings
                onStringPluck={(sIdx, fret) => {
                  setLastPluckedInfo(\`Cuerda \${activeTuning.stringLabels[sIdx]} · Traste \${fret}\`);
                }}
              />
              <p className="mt-2 text-[11px] text-[var(--text-muted)]">
                {lastPluckedInfo ?? 'Toca cada cuerda en el diagrama para escucharla'}
              </p>
            </div>

            {/* Alternative Voicings Selector (CAGED / Drop 2 / Drop 3 / Shell) */}
            {voicings.length > 1 && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                  <span className="font-semibold">
                    Posiciones / Voicings ({activeVoicingIdx + 1}/{voicings.length})
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        const nextIdx = (activeVoicingIdx - 1 + voicings.length) % voicings.length;
                        setActiveVoicingIdx(nextIdx);
                        audioEngine.strumChord(voicings[nextIdx].frets);
                      }}
                      className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-1 text-[var(--text-primary)] hover:border-[var(--accent)]"
                      aria-label="Voicing anterior"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const nextIdx = (activeVoicingIdx + 1) % voicings.length;
                        setActiveVoicingIdx(nextIdx);
                        audioEngine.strumChord(voicings[nextIdx].frets);
                      }}
                      className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-1 text-[var(--text-primary)] hover:border-[var(--accent)]"
                      aria-label="Siguiente voicing"
                    >
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                  {voicings.map((v, idx) => {
                    const active = idx === activeVoicingIdx;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => {
                          setActiveVoicingIdx(idx);
                          audioEngine.strumChord(v.frets);
                        }}
                        className={\`rounded-lg border px-2 py-1 font-mono text-[11px] font-semibold whitespace-nowrap transition-colors \${
                          active
                            ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                        }\`}
                      >
                        {v.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => audioEngine.strumChord(displayFrets, 'down')}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[var(--accent)] px-3 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-[var(--accent-hover)] transition-colors min-h-[44px]"
              >
                <ArrowDown className="h-4 w-4" />
                <span>Rasguear</span>
              </button>
              <button
                type="button"
                onClick={() => onAddChordToPattern(selectedChord.id)}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 py-2.5 text-xs sm:text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-chip)] transition-colors min-h-[44px]"
              >
                <Plus className="h-4 w-4" />
                <span>Al patrón</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => audioEngine.strumChord(displayFrets, 'up')}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                <ArrowUp className="h-3.5 w-3.5" />
                <span>Hacia arriba</span>
              </button>
              <button
                type="button"
                onClick={() => audioEngine.arpeggiateChord(displayFrets)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                <Volume2 className="h-3.5 w-3.5" />
                <span>Arpegio</span>
              </button>
            </div>
          </div>

          {/* Variations, Search & Custom Slash/Polychord Card */}
          <div className="lg:col-span-7 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                {selectedCategory === 'custom_builder' && !searchQuery
                  ? 'Constructor de Slash Chords y Poliacordes'
                  : \`Variaciones de \${getNoteDual(activeRoot, notation)}\`}
              </h2>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar (ej: Am7, Lam7, C#7#9, Gsus4)..."
                  className="w-full sm:w-64 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] pl-8 pr-3 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                />
              </div>
            </div>

            {/* Category filter */}
            {!searchQuery && (
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
                {CHORD_CATEGORIES.map((cat) => {
                  const active = selectedCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedCategory(cat.id)}
                      className={\`rounded-lg px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors \${
                        active
                          ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                          : 'bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                      }\`}
                    >
                      {cat.label}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => setSelectedCategory('custom_builder')}
                  className={\`rounded-lg px-2.5 py-1 text-xs font-semibold whitespace-nowrap transition-colors \${
                    selectedCategory === 'custom_builder'
                      ? 'bg-[var(--amber-soft)] text-[var(--amber)]'
                      : 'bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }\`}
                >
                  Slash / Poliacordes
                </button>
              </div>
            )}

            {/* Interactive Slash Chord & Polychord Builder */}
            {!searchQuery && selectedCategory === 'custom_builder' ? (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-1">
                  <button
                    type="button"
                    onClick={() => setBuilderMode('slash')}
                    className={\`rounded-lg py-1.5 text-xs font-semibold transition-colors \${
                      builderMode === 'slash'
                        ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                        : 'text-[var(--text-muted)]'
                    }\`}
                  >
                    Acorde Híbrido (X / Bajo)
                  </button>
                  <button
                    type="button"
                    onClick={() => setBuilderMode('poly')}
                    className={\`rounded-lg py-1.5 text-xs font-semibold transition-colors \${
                      builderMode === 'poly'
                        ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                        : 'text-[var(--text-muted)]'
                    }\`}
                  >
                    Poliacorde (Superior | Inferior)
                  </button>
                </div>

                {builderMode === 'slash' ? (
                  <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5">
                    <div className="grid gap-3 sm:grid-cols-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-[var(--text-muted)] mb-1">
                          Acorde superior
                        </label>
                        <select
                          value={slashRoot}
                          onChange={(e) => setSlashRoot(Number(e.target.value) as NoteIndex)}
                          className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-2 text-xs font-semibold text-[var(--text-primary)]"
                        >
                          {ALL_ROOTS.map((r) => (
                            <option key={r} value={r}>
                              {getNoteDual(r, notation)}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[var(--text-muted)] mb-1">
                          Calidad
                        </label>
                        <select
                          value={slashQuality}
                          onChange={(e) => setSlashQuality(e.target.value as ChordQualityId)}
                          className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-2 text-xs font-semibold text-[var(--text-primary)]"
                        >
                          {SLASH_BASE_QUALITIES.map((q) => (
                            <option key={q.id} value={q.id}>
                              {q.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[var(--text-muted)] mb-1">
                          Nota en el bajo (/ Bajo)
                        </label>
                        <select
                          value={slashBass}
                          onChange={(e) => setSlashBass(Number(e.target.value) as NoteIndex)}
                          className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-2 text-xs font-semibold text-[var(--text-primary)]"
                        >
                          {ALL_ROOTS.map((r) => (
                            <option key={r} value={r}>
                              {getNoteDual(r, notation)}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleApplySlash(slashRoot, slashQuality, slashBass)}
                      className="w-full rounded-xl bg-[var(--accent)] py-2.5 text-xs font-semibold text-white hover:bg-[var(--accent-hover)] transition-colors"
                    >
                      Generar y escuchar acorde híbrido
                    </button>

                    <div className="pt-1 space-y-1.5">
                      <div className="text-[11px] font-semibold text-[var(--text-muted)]">
                        Acordes híbridos clásicos
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {(
                          [
                            { r: 5 as NoteIndex, q: 'mayor' as ChordQualityId, b: 7 as NoteIndex, tag: 'G9sus4 / soul' },
                            { r: 0 as NoteIndex, q: 'mayor' as ChordQualityId, b: 2 as NoteIndex, tag: 'D11 suave' },
                            { r: 7 as NoteIndex, q: 'mayor' as ChordQualityId, b: 0 as NoteIndex, tag: 'C maj9 abierto' },
                            { r: 2 as NoteIndex, q: 'mayor' as ChordQualityId, b: 4 as NoteIndex, tag: 'E11 / folk' },
                            { r: 9 as NoteIndex, q: 'm7' as ChordQualityId, b: 7 as NoteIndex, tag: 'bajo descendente' },
                            { r: 0 as NoteIndex, q: 'mayor' as ChordQualityId, b: 10 as NoteIndex, tag: 'C7 3.ª inv' },
                          ]
                        ).map((preset, i) => {
                          const preview = createSlashChord(\`\${preset.r}-\${preset.q}\`, preset.b);
                          return (
                            <button
                              key={i}
                              type="button"
                              onClick={() => handleApplySlash(preset.r, preset.q, preset.b)}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)]"
                            >
                              <span className="font-mono">
                                {getChordDisplayShortName(preview, notation, accidentalPref)}
                              </span>
                              <span className="text-[10px] font-normal text-[var(--text-muted)]">
                                {preset.tag}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <label className="block text-[11px] font-semibold text-[var(--text-muted)]">
                          Tríada superior (cuerdas agudas)
                        </label>
                        <div className="flex gap-1.5">
                          <select
                            value={polyUpperRoot}
                            onChange={(e) => setPolyUpperRoot(Number(e.target.value) as NoteIndex)}
                            className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-2 text-xs font-semibold text-[var(--text-primary)]"
                          >
                            {ALL_ROOTS.map((r) => (
                              <option key={r} value={r}>
                                {getNoteDual(r, notation)}
                              </option>
                            ))}
                          </select>
                          <select
                            value={polyUpperQ}
                            onChange={(e) => setPolyUpperQ(e.target.value as 'mayor' | 'menor')}
                            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-2 text-xs font-semibold text-[var(--text-primary)]"
                          >
                            <option value="mayor">Mayor</option>
                            <option value="menor">Menor</option>
                          </select>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <label className="block text-[11px] font-semibold text-[var(--text-muted)]">
                          Tríada inferior (cuerdas graves)
                        </label>
                        <div className="flex gap-1.5">
                          <select
                            value={polyLowerRoot}
                            onChange={(e) => setPolyLowerRoot(Number(e.target.value) as NoteIndex)}
                            className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-2 text-xs font-semibold text-[var(--text-primary)]"
                          >
                            {ALL_ROOTS.map((r) => (
                              <option key={r} value={r}>
                                {getNoteDual(r, notation)}
                              </option>
                            ))}
                          </select>
                          <select
                            value={polyLowerQ}
                            onChange={(e) => setPolyLowerQ(e.target.value as 'mayor' | 'menor')}
                            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-2 text-xs font-semibold text-[var(--text-primary)]"
                          >
                            <option value="mayor">Mayor</option>
                            <option value="menor">Menor</option>
                          </select>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleApplyPolychord(polyUpperRoot, polyUpperQ, polyLowerRoot, polyLowerQ)}
                      className="w-full rounded-xl bg-[var(--accent)] py-2.5 text-xs font-semibold text-white hover:bg-[var(--accent-hover)] transition-colors"
                    >
                      Generar y escuchar poliacorde
                    </button>

                    <div className="pt-1 space-y-1.5">
                      <div className="text-[11px] font-semibold text-[var(--text-muted)]">
                        Poliacordes emblemáticos
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {(
                          [
                            { uR: 2 as NoteIndex, uQ: 'mayor' as const, lR: 0 as NoteIndex, lQ: 'mayor' as const, tag: 'Lidio / Cine' },
                            { uR: 4 as NoteIndex, uQ: 'mayor' as const, lR: 0 as NoteIndex, lQ: 'mayor' as const, tag: 'Maj7#5 dramático' },
                            { uR: 7 as NoteIndex, uQ: 'mayor' as const, lR: 0 as NoteIndex, lQ: 'mayor' as const, tag: 'Maj9 brillante' },
                            { uR: 6 as NoteIndex, uQ: 'mayor' as const, lR: 0 as NoteIndex, lQ: 'mayor' as const, tag: 'Petrushka / bitonal' },
                            { uR: 9 as NoteIndex, uQ: 'menor' as const, lR: 5 as NoteIndex, lQ: 'mayor' as const, tag: 'Fmaj7 cálido' },
                          ]
                        ).map((preset, i) => {
                          const preview = createPolychord(preset.uR, preset.uQ, preset.lR, preset.lQ);
                          return (
                            <button
                              key={i}
                              type="button"
                              onClick={() => handleApplyPolychord(preset.uR, preset.uQ, preset.lR, preset.lQ)}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)]"
                            >
                              <span className="font-mono">
                                {getChordDisplayShortName(preview, notation, accidentalPref)}
                              </span>
                              <span className="text-[10px] font-normal text-[var(--text-muted)]">
                                {preset.tag}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              /* Chord variation pills */
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 max-h-[420px] overflow-y-auto pr-1">
                {chordsForRoot.map((chord) => {
                  const active = chord.id === selectedChord.id;
                  const label = getChordDisplayShortName(chord, notation, accidentalPref);
                  return (
                    <button
                      key={chord.id}
                      type="button"
                      onClick={() => {
                        onSelectChord(chord.id);
                        const vs = getChordVoicings(chord, tuningId);
                        audioEngine.strumChord(vs[0]?.frets ?? chord.frets);
                      }}
                      className={\`flex flex-col items-start rounded-xl border px-3 py-2 text-left transition-all \${
                        active
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                      }\`}
                    >
                      <span className="font-mono text-sm font-bold truncate w-full">{label}</span>
                      <span className="text-[10px] text-[var(--text-muted)] truncate w-full">
                        {chord.subtitle}
                      </span>
                    </button>
                  );
                })}
                {chordsForRoot.length === 0 && (
                  <p className="col-span-full py-6 text-center text-xs text-[var(--text-muted)]">
                    No se encontraron acordes para &ldquo;{searchQuery}&rdquo;. Prueba con \`Am7\`, \`Lam7\`, \`G7#9\`, \`Sib9sus4\` o \`maj7#11\`.
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* SUB-TAB 2: DIAPASÓN Y ESCALAS */}
      {subTab === 'diapason' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                  Mapa de Escala en el Diapasón
                </h2>
                <p className="text-xs text-[var(--text-muted)]">
                  Toca cualquier nota del mástil para escucharla. Desliza horizontalmente para ver los 24 trastes.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {/* 12 / 24 Frets Toggle */}
                <div className="inline-flex items-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-0.5 text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => setMaxFret(12)}
                    className={\`rounded-lg px-2.5 py-1 transition-colors \${
                      maxFret === 12
                        ? 'bg-[var(--accent)] text-white'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }\`}
                  >
                    0–12 trastes
                  </button>
                  <button
                    type="button"
                    onClick={() => setMaxFret(24)}
                    className={\`rounded-lg px-2.5 py-1 transition-colors \${
                      maxFret === 24
                        ? 'bg-[var(--accent)] text-white'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }\`}
                  >
                    0–24 trastes
                  </button>
                </div>

                <select
                  value={activeScaleId}
                  onChange={(e) => setActiveScaleId(e.target.value)}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)] outline-none"
                >
                  {SCALE_SHEETS.map((sheet) => (
                    <option key={sheet.id} value={sheet.id}>
                      {sheet.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="overflow-x-auto pb-1">
              <FretboardMap
                title={punteoInfo.scaleName}
                subtitle={\`Sobre \${getChordDisplayName(selectedChord, notation)} · Tónica resaltada\`}
                root={selectedChord.root}
                scalePitchClasses={punteoInfo.scalePitchClasses}
                blueNotePitchClass={punteoInfo.blueNotePitchClass}
                chordTonePitchClasses={punteoInfo.chordTonePitchClasses}
                notation={notation}
                accidentalPref={accidentalPref}
                tuningId={tuningId}
                maxFret={maxFret}
              />
            </div>

            {activeScale.progressions.length > 0 && (
              <div className="pt-2 space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-muted)]">
                  <ListMusic className="h-3.5 w-3.5" />
                  <span>Progresiones de {activeScale.title}</span>
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  {activeScale.progressions.map((prog) => {
                    const playing = playingProgId === prog.id;
                    return (
                      <div
                        key={prog.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-[var(--text-primary)] truncate">
                            {prog.feeling}
                          </div>
                          <div className="mt-1 font-mono text-[11px] text-[var(--text-muted)]">
                            {prog.chordIds
                              .map((id) => getChordDisplayShortName(getChordById(id), notation, accidentalPref))
                              .join(' → ')}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => handlePlayProgression(prog)}
                            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)]"
                            aria-label={playing ? 'Detener' : 'Escuchar'}
                          >
                            {playing ? <Square className="h-3.5 w-3.5 fill-current" /> : <Play className="h-3.5 w-3.5 fill-current" />}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onLoadProgressionToPattern(prog.chordIds, prog.feeling, prog.rhythmCode)
                            }
                            className="rounded-lg bg-[var(--accent)] px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[var(--accent-hover)]"
                          >
                            Cargar
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* SUB-TAB 3: PUNTEOS Y AFINES */}
      {subTab === 'punteos' && (
        <div className="grid gap-4 lg:grid-cols-2">
          {/* Related Chords */}
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-[var(--accent)]" />
              <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                Acordes afines a {getChordDisplayShortName(selectedChord, notation, accidentalPref)}
              </h2>
            </div>

            <div className="space-y-3">
              {relatedGroups.map((group) => (
                <div
                  key={group.label}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 space-y-2"
                >
                  <div className="text-xs font-semibold text-[var(--text-primary)]">{group.label}</div>
                  <div className="flex flex-wrap gap-1.5">
                    {group.items.map((item) => {
                      const ch = getChordById(item.chordId);
                      return (
                        <button
                          key={\`\${group.label}-\${item.chordId}\`}
                          type="button"
                          onClick={() => {
                            onSelectChord(item.chordId);
                            const vs = getChordVoicings(ch, tuningId);
                            audioEngine.strumChord(vs[0]?.frets ?? ch.frets);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)]"
                        >
                          <span className="font-mono">
                            {getChordDisplayShortName(ch, notation, accidentalPref)}
                          </span>
                          {item.relation && (
                            <span className="text-[10px] font-normal text-[var(--text-muted)]">
                              {item.relation}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Harmonic Licks / Punteos */}
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[var(--amber)]" />
              <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                Punteos y frases sobre {getChordDisplayShortName(selectedChord, notation, accidentalPref)}
              </h2>
            </div>

            <p className="text-xs text-[var(--text-muted)]">{punteoInfo.tip}</p>

            <div className="space-y-2.5">
              {punteoInfo.licks.map((lick) => {
                const playing = playingLickId === lick.id;
                return (
                  <div
                    key={lick.id}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="text-xs font-semibold text-[var(--text-primary)]">{lick.title}</div>
                        <div className="text-[11px] text-[var(--text-muted)]">{lick.description}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handlePlayLick(lick.id, lick.notes)}
                        className="inline-flex items-center gap-1 rounded-lg bg-[var(--accent)] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[var(--accent-hover)] shrink-0"
                      >
                        {playing ? <Square className="h-3 w-3 fill-current" /> : <Play className="h-3 w-3 fill-current" />}
                        <span>{playing ? 'Parar' : 'Oír'}</span>
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-1.5 font-mono text-[11px]">
                      {lick.notes.map((n, i) => (
                        <span
                          key={i}
                          className="rounded-md bg-[var(--bg-chip)] px-2 py-0.5 text-[var(--text-primary)]"
                        >
                          {activeTuning.stringLabels[n.stringIdx]}:{n.fret} ({n.label})
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
`;export{e as default};