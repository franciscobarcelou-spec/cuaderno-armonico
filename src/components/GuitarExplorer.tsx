import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Dices,
  Guitar,
  Layers,
  ListMusic,
  Music,
  Play,
  Plus,
  Search,
  Sparkles,
  Square,
  Volume2,
} from 'lucide-react';
import {
  ALL_CHORDS_LIST,
  CHORD_CATEGORIES,
  NOTE_DISPLAY_DUAL,
  SCALE_SHEETS,
  STRING_LABELS,
  STRUM_PATTERNS,
  getChordById,
} from '../data/guitarData';
import { getHarmonicPunteos, getRelatedChords } from '../lib/harmonyEngine';
import { audioEngine } from '../lib/audioEngine';
import { ChordCategory, ChordDefinition, NoteIndex, ScaleProgression } from '../types/music';
import { ChordDiagram } from './ChordDiagram';
import { FretboardMap } from './FretboardMap';

interface GuitarExplorerProps {
  selectedChordId: string;
  onSelectChord: (chordId: string) => void;
  onAddChordToPattern: (chordId: string) => void;
  onLoadProgressionToPattern: (chordIds: string[], title?: string, rhythmCode?: ScaleProgression['rhythmCode']) => void;
}

const ALL_ROOTS: NoteIndex[] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];

export const GuitarExplorer: React.FC<GuitarExplorerProps> = ({
  selectedChordId,
  onSelectChord,
  onAddChordToPattern,
  onLoadProgressionToPattern,
}) => {
  const [criterion, setCriterion] = useState<'escalas' | 'acordes'>('escalas');
  const [activeScaleId, setActiveScaleId] = useState<string>(SCALE_SHEETS[0].id);
  const [selectedRoot, setSelectedRoot] = useState<NoteIndex>(0);
  const [selectedCategory, setSelectedCategory] = useState<ChordCategory | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [inspectorTab, setInspectorTab] = useState<'afines' | 'punteos'>('afines');
  const [playingProgId, setPlayingProgId] = useState<string | null>(null);
  const [playingLickId, setPlayingLickId] = useState<string | null>(null);
  const [lastPluckedInfo, setLastPluckedInfo] = useState<string | null>(null);
  const [diceRoll, setDiceRoll] = useState<string[]>([]);
  const timersRef = useRef<number[]>([]);

  const clearPlaybackTimers = () => {
    timersRef.current.forEach((t) => window.clearTimeout(t));
    timersRef.current = [];
    setPlayingProgId(null);
    setPlayingLickId(null);
  };

  const activeScale = useMemo(
    () => SCALE_SHEETS.find((s) => s.id === activeScaleId) ?? SCALE_SHEETS[0],
    [activeScaleId]
  );

  const selectedChord: ChordDefinition = useMemo(
    () => getChordById(selectedChordId),
    [selectedChordId]
  );

  const relatedGroups = useMemo(() => getRelatedChords(selectedChord), [selectedChord]);
  const punteoInfo = useMemo(() => getHarmonicPunteos(selectedChord), [selectedChord]);

  const filteredChordsByNote = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ALL_CHORDS_LIST.filter((c) => {
      if (q) {
        return (
          c.name.toLowerCase().includes(q) ||
          c.shortName.toLowerCase().includes(q) ||
          c.subtitle.toLowerCase().includes(q) ||
          c.notes.join(' ').toLowerCase().includes(q)
        );
      }
      if (c.root !== selectedRoot) return false;
      if (selectedCategory !== 'all' && c.category !== selectedCategory) return false;
      return true;
    });
  }, [selectedRoot, selectedCategory, searchQuery]);

  const handleCardSelect = (chordId: string, customFrets?: (number | null)[]) => {
    onSelectChord(chordId);
    const chord = getChordById(chordId);
    audioEngine.strumChord(customFrets ?? chord.frets, 'down', 0.025, 1.8, 0.76);
  };

  const handlePlayProgression = (prog: ScaleProgression) => {
    if (playingProgId === prog.id) {
      clearPlaybackTimers();
      return;
    }
    clearPlaybackTimers();
    setPlayingProgId(prog.id);
    const patternInfo = STRUM_PATTERNS[prog.rhythmCode];
    const bpm = patternInfo.defaultBpm;
    let accMs = 0;

    prog.chordIds.forEach((cid, idx) => {
      const chord = getChordById(cid);
      const t = window.setTimeout(() => {
        onSelectChord(cid);
        audioEngine.playStrumBar(chord.frets, prog.rhythmCode, bpm, 1);
      }, accMs);
      timersRef.current.push(t);
      accMs += (60 / bpm) * 4 * 1000;
      if (idx === prog.chordIds.length - 1) {
        const endT = window.setTimeout(() => setPlayingProgId(null), accMs);
        timersRef.current.push(endT);
      }
    });
  };

  const handlePlayLick = (lickId: string, notes: { stringIdx: number; fret: number; durationBeats: number }[]) => {
    clearPlaybackTimers();
    setPlayingLickId(lickId);
    const totalMs = audioEngine.playLick(notes, 92, selectedChord.frets);
    const t = window.setTimeout(() => setPlayingLickId(null), totalMs + 350);
    timersRef.current.push(t);
  };

  const handleRollDice = () => {
    const pool = activeScale.chords.slice(0, 7);
    const chosen: string[] = [];
    for (let i = 0; i < 4; i++) {
      const pick = pool[Math.floor(Math.random() * pool.length)];
      chosen.push(pick.chordId);
    }
    setDiceRoll(chosen);
  };

  return (
    <div className="space-y-8">
      {/* Mode / Criterion Header */}
      <div className="flex flex-col gap-4 border-b border-[#E4E0D8] pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-[#71717A]">
            Fase 1 · Atlas gráfico de guitarra · 336 acordes y 9 hojas de escalas
          </p>
          <h1 className="mt-1 font-display text-2xl font-semibold tracking-tight text-[#18181B] sm:text-3xl">
            Explora escalas, acordes, afines y punteos armónicos
          </h1>
        </div>

        {/* Criterion Segmented Switcher */}
        <div
          className="inline-flex items-center rounded-xl border border-[#E4E0D8] bg-[#F3F1EC] p-1 self-start lg:self-auto"
          role="tablist"
          aria-label="Criterio de ordenamiento"
        >
          <button
            type="button"
            role="tab"
            aria-selected={criterion === 'escalas'}
            onClick={() => setCriterion('escalas')}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 min-h-[40px] ${
              criterion === 'escalas'
                ? 'bg-white text-[#18181B] shadow-xs'
                : 'text-[#52525B] hover:text-[#18181B]'
            }`}
          >
            <Layers className="h-4 w-4" />
            <span>Por Escalas</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={criterion === 'acordes'}
            onClick={() => setCriterion('acordes')}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 min-h-[40px] ${
              criterion === 'acordes'
                ? 'bg-white text-[#18181B] shadow-xs'
                : 'text-[#52525B] hover:text-[#18181B]'
            }`}
          >
            <Guitar className="h-4 w-4" />
            <span>Por Acordes (12 notas)</span>
          </button>
        </div>
      </div>

      {/* Main Split Stage: Left Atlas (7 cols) + Right Selected Chord Inspector (5 cols) */}
      <div className="grid grid-cols-1 gap-8 xl:grid-cols-12 items-start">
        {/* LEFT COLUMN: Scales OR Chords Browser */}
        <div className="xl:col-span-7 space-y-6">
          {criterion === 'escalas' ? (
            <>
              {/* Scale selector bar */}
              <div className="space-y-2.5">
                <label className="text-xs font-medium text-[#52525B]">
                  Selecciona una hoja del cuaderno de escalas
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {SCALE_SHEETS.map((sheet) => {
                    const active = sheet.id === activeScale.id;
                    return (
                      <button
                        key={sheet.id}
                        type="button"
                        onClick={() => {
                          setActiveScaleId(sheet.id);
                          if (sheet.chords[0]) {
                            onSelectChord(sheet.chords[0].chordId);
                          }
                        }}
                        className={`rounded-lg px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap min-h-[38px] border ${
                          active
                            ? 'border-[#18181B] bg-[#18181B] text-white'
                            : 'border-[#E4E0D8] bg-white text-[#3F3F46] hover:border-[#A1A1AA] hover:text-[#18181B]'
                        }`}
                      >
                        {sheet.title.replace('Escala de ', '').replace('Acordes de ', '')}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Active Scale Summary */}
              <div className="rounded-xl border border-[#E4E0D8] bg-white p-5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <p className="text-xs text-[#71717A]">{activeScale.gameLabel}</p>
                    <h2 className="font-display text-xl font-semibold text-[#18181B] mt-0.5">
                      {activeScale.title}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={handleRollDice}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4E0D8] bg-[#FAF9F6] px-3 py-1.5 text-xs font-medium text-[#18181B] hover:bg-[#F3F1EC] transition-colors whitespace-nowrap"
                  >
                    <Dices className="h-3.5 w-3.5 text-[#C83E2B]" />
                    <span>Dados (4 grados)</span>
                  </button>
                </div>
                <p className="mt-2 text-sm text-[#52525B] leading-relaxed">
                  {activeScale.explanation}
                </p>

                {diceRoll.length > 0 && (
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E4E0D8] bg-[#FAF9F6] px-3.5 py-2.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-medium text-[#52525B]">Tirada aleatoria:</span>
                      <span className="font-mono font-semibold text-[#18181B]">
                        {diceRoll.map((id) => getChordById(id).shortName).join('  —  ')}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onLoadProgressionToPattern(diceRoll, `Mezcla aleatoria · ${activeScale.title}`, 'P')}
                      className="text-xs font-medium text-[#C83E2B] hover:underline whitespace-nowrap"
                    >
                      Cargar al patrón →
                    </button>
                  </div>
                )}

                {/* Scale Chords Grid */}
                <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                  {activeScale.chords.map((entry, idx) => {
                    const chord = getChordById(entry.chordId);
                    const isSelected = selectedChord.id === chord.id;
                    const displayFrets = entry.overrideVoicing?.frets ?? chord.frets;
                    const displayFingers = entry.overrideVoicing?.fingers ?? chord.fingers;
                    const displayBarre = entry.overrideVoicing?.barre ?? chord.barre;
                    const displayBaseFret = entry.overrideVoicing?.baseFret ?? chord.baseFret;

                    return (
                      <div
                        key={`${activeScale.id}-${entry.degree}-${idx}`}
                        role="button"
                        tabIndex={0}
                        onClick={() => handleCardSelect(chord.id, displayFrets)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            handleCardSelect(chord.id, displayFrets);
                          }
                        }}
                        className={`group flex flex-col items-center rounded-xl border p-3 text-left transition-all cursor-pointer ${
                          isSelected
                            ? 'border-[#C83E2B] bg-[#FAF9F6] ring-1 ring-[#C83E2B]/30'
                            : 'border-[#E4E0D8] bg-white hover:border-[#A1A1AA]'
                        }`}
                      >
                        <div className="flex w-full items-baseline justify-between gap-1">
                          <span className="font-mono text-xs font-semibold text-[#C83E2B]">
                            {entry.degree}
                          </span>
                          <span className="truncate text-xs font-semibold text-[#18181B]">
                            {entry.customTitle ?? chord.shortName}
                          </span>
                        </div>
                        <p className="w-full truncate text-[11px] text-[#71717A] mt-0.5">
                          {chord.notes.join(' · ')}
                        </p>
                        <div className="my-1.5">
                          <ChordDiagram
                            frets={displayFrets}
                            fingers={displayFingers}
                            root={chord.root}
                            baseFret={displayBaseFret}
                            barre={displayBarre}
                            size="sm"
                          />
                        </div>
                        <div className="mt-auto flex w-full items-center justify-between pt-1 border-t border-[#F0ECE3]">
                          <span className="truncate text-[10px] text-[#71717A]">
                            {entry.extraNote ?? entry.customSubtitle ?? chord.subtitle}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onAddChordToPattern(chord.id);
                            }}
                            title={`Agregar ${chord.shortName} al patrón`}
                            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[#52525B] hover:bg-[#18181B] hover:text-white transition-colors"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Full Interactive Fretboard for this Scale */}
              <FretboardMap
                title={`Mástil completo · ${activeScale.title}`}
                subtitle="Cada nota de la escala del traste 0 al 12 · Haz clic para escuchar"
                root={activeScale.root}
                scalePitchClasses={activeScale.scalePitchClasses}
                blueNotePitchClass={activeScale.blueNotePitchClass}
                preferFlat={activeScale.id.includes('menor') || activeScale.id.includes('blues')}
              />

              {/* Pentatonic Boxes if on Pentatónica y Blues sheet */}
              {activeScale.pentatonicBoxes && (
                <div className="rounded-xl border border-[#E4E0D8] bg-white p-5 space-y-4">
                  <div>
                    <h3 className="font-display text-base font-semibold text-[#18181B]">
                      Cajas de posiciones para improvisar (2 notas por cuerda)
                    </h3>
                    <p className="text-xs text-[#52525B] mt-0.5">
                      Punto rojo = Do (tónica) · Aro rojo hueco = nota blue (Solb). Un dedo por traste.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    {[...activeScale.pentatonicBoxes.minor, ...activeScale.pentatonicBoxes.major].map((box) => (
                      <div key={box.name} className="rounded-lg border border-[#E4E0D8] bg-[#FAF9F6] p-3">
                        <p className="text-xs font-semibold text-[#18181B]">{box.name}</p>
                        <p className="mt-1 font-mono text-[11px] text-[#52525B]">
                          Trastes {box.fretRange[0]} a {box.fretRange[1]}
                        </p>
                        <div className="mt-2 space-y-1">
                          {[5, 4, 3, 2, 1, 0].map((sIdx) => {
                            const strNotes = box.positions
                              .filter((p) => p.stringIdx === sIdx)
                              .sort((a, b) => a.fret - b.fret);
                            return (
                              <div key={sIdx} className="flex items-center gap-2 font-mono text-[11px]">
                                <span className="w-3 text-[#71717A]">{STRING_LABELS[sIdx]}</span>
                                <div className="flex items-center gap-1.5">
                                  {strNotes.map((p) => (
                                    <button
                                      key={`${sIdx}-${p.fret}`}
                                      type="button"
                                      onClick={() => audioEngine.pluckString(sIdx, p.fret, 0, 1.2, 0.85)}
                                      className={`rounded px-1.5 py-0.5 text-[10px] font-semibold transition-transform active:scale-95 ${
                                        p.isRoot
                                          ? 'bg-[#C83E2B] text-white'
                                          : p.isBlue
                                          ? 'border border-[#C83E2B] bg-white text-[#C83E2B]'
                                          : 'bg-[#18181B] text-white'
                                      }`}
                                    >
                                      {p.fret}
                                    </button>
                                  ))}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Progressions Table from the PDF */}
              <div className="rounded-xl border border-[#E4E0D8] bg-white p-5">
                <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <h3 className="font-display text-base font-semibold text-[#18181B]">
                      Progresiones para practicar y mezclar
                    </h3>
                    <p className="text-xs text-[#52525B] mt-0.5">
                      Escucha cada progresión o cárgala directamente en tu patrón para editarla y guardarla como canción.
                    </p>
                  </div>
                </div>

                <div className="divide-y divide-[#EFECE4]">
                  {activeScale.progressions.map((prog) => {
                    const isPlaying = playingProgId === prog.id;
                    const strum = STRUM_PATTERNS[prog.rhythmCode];
                    return (
                      <div
                        key={prog.id}
                        className="flex flex-col gap-2.5 py-3 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                            <span className="font-mono text-xs text-[#71717A] tabular-nums">
                              {String(prog.number).padStart(2, '0')}
                            </span>
                            <span className="font-mono text-xs font-semibold text-[#18181B]">
                              {prog.degrees}
                            </span>
                            <span className="text-xs text-[#71717A]" aria-hidden="true">·</span>
                            <span className="text-xs font-medium text-[#C83E2B]">
                              {prog.chordIds.map((id) => getChordById(id).shortName).join(' – ')}
                            </span>
                          </div>
                          <p className="text-xs text-[#52525B]">
                            {prog.feeling} · Ritmo {strum.code} ({strum.name}, {strum.bpmRange})
                          </p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => handlePlayProgression(prog)}
                            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap min-h-[36px] ${
                              isPlaying
                                ? 'border-[#C83E2B] bg-[#C83E2B] text-white'
                                : 'border-[#E4E0D8] bg-[#FAF9F6] text-[#18181B] hover:bg-[#F3F1EC]'
                            }`}
                          >
                            {isPlaying ? <Square className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                            <span>{isPlaying ? 'Detener' : 'Escuchar'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onLoadProgressionToPattern(
                                prog.chordIds,
                                `${activeScale.title} · ${prog.degrees}`,
                                prog.rhythmCode
                              )
                            }
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[#18181B] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#27272A] transition-colors whitespace-nowrap min-h-[36px]"
                          >
                            <ListMusic className="h-3.5 w-3.5" />
                            <span>Al patrón</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          ) : (
            /* CRITERION 2: BY CHORDS (12 chromatic notes × 28 forms) */
            <div className="space-y-5">
              {/* Root Note Selector (12 notes) + Search */}
              <div className="rounded-xl border border-[#E4E0D8] bg-white p-5 space-y-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h2 className="font-display text-lg font-semibold text-[#18181B]">
                      Todos los acordes por nota
                    </h2>
                    <p className="text-xs text-[#52525B]">
                      28 formas por cada una de las 12 notas: tríadas, suspendidos, sextas, séptimas, novenas e inversiones.
                    </p>
                  </div>
                  <div className="relative w-full sm:w-56">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#71717A]" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Buscar (ej. Sol7, Lam9)..."
                      className="w-full rounded-lg border border-[#E4E0D8] bg-[#FAF9F6] py-2 pl-9 pr-3 text-sm text-[#18181B] placeholder:text-[#71717A] focus:border-[#18181B] focus:outline-none"
                    />
                  </div>
                </div>

                {/* 12 Note Buttons */}
                <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-6">
                  {ALL_ROOTS.map((r) => {
                    const active = !searchQuery.trim() && selectedRoot === r;
                    return (
                      <button
                        key={r}
                        type="button"
                        onClick={() => {
                          setSearchQuery('');
                          setSelectedRoot(r);
                        }}
                        className={`rounded-lg border px-2 py-2 text-xs font-mono font-medium transition-colors min-h-[40px] ${
                          active
                            ? 'border-[#C83E2B] bg-[#C83E2B] text-white'
                            : 'border-[#E4E0D8] bg-[#FAF9F6] text-[#18181B] hover:border-[#A1A1AA]'
                        }`}
                      >
                        {NOTE_DISPLAY_DUAL[r]}
                      </button>
                    );
                  })}
                </div>

                {/* Category Filter */}
                {!searchQuery.trim() && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {CHORD_CATEGORIES.map((cat) => {
                      const active = selectedCategory === cat.id;
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => setSelectedCategory(cat.id)}
                          className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap min-h-[36px] ${
                            active
                              ? 'bg-[#18181B] text-white'
                              : 'bg-[#F3F1EC] text-[#52525B] hover:text-[#18181B]'
                          }`}
                        >
                          {cat.label}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Chord Diagrams Grid */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                {filteredChordsByNote.map((chord, idx) => {
                  const isSelected = selectedChord.id === chord.id;
                  return (
                    <div
                      key={chord.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => handleCardSelect(chord.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleCardSelect(chord.id);
                        }
                      }}
                      className={`flex flex-col items-center rounded-xl border p-3 text-left transition-all cursor-pointer ${
                        isSelected
                          ? 'border-[#C83E2B] bg-[#FAF9F6] ring-1 ring-[#C83E2B]/30'
                          : 'border-[#E4E0D8] bg-white hover:border-[#A1A1AA]'
                      }`}
                    >
                      <div className="flex w-full items-baseline justify-between gap-1">
                        <span className="font-mono text-[10px] text-[#71717A] tabular-nums">
                          {idx + 1}
                        </span>
                        <span className="truncate text-xs font-semibold text-[#18181B]">
                          {chord.name}
                        </span>
                      </div>
                      <p className="w-full truncate text-[11px] text-[#71717A] mt-0.5">
                        {chord.notes.join(' · ')}
                      </p>
                      <div className="my-1.5">
                        <ChordDiagram
                          frets={chord.frets}
                          fingers={chord.fingers}
                          root={chord.root}
                          baseFret={chord.baseFret}
                          barre={chord.barre}
                          size="sm"
                        />
                      </div>
                      <div className="mt-auto flex w-full items-center justify-between pt-1 border-t border-[#F0ECE3]">
                        <span className="truncate text-[10px] text-[#71717A]">
                          {chord.omittedNote ? `${chord.subtitle} · ${chord.omittedNote}` : chord.subtitle}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onAddChordToPattern(chord.id);
                          }}
                          title={`Agregar ${chord.shortName} al patrón`}
                          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[#52525B] hover:bg-[#18181B] hover:text-white transition-colors"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {filteredChordsByNote.length === 0 && (
                <div className="rounded-xl border border-[#E4E0D8] bg-white p-8 text-center">
                  <p className="text-sm text-[#52525B]">
                    No se encontraron acordes para &ldquo;{searchQuery}&rdquo;. Prueba con Do, Lam7, Sol7 o Re sus2.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: Sticky Selected Chord Harmonic Inspector */}
        <aside className="xl:col-span-5 xl:sticky xl:top-20 space-y-5">
          <div className="rounded-xl border border-[#E4E0D8] bg-white p-5 sm:p-6">
            {/* Chord Header */}
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs text-[#71717A]">
                  Acorde seleccionado · Fórmula {selectedChord.formula}
                </p>
                <h2 className="mt-0.5 font-display text-2xl font-semibold text-[#18181B]">
                  {selectedChord.name}
                </h2>
                <p className="mt-1 text-sm text-[#52525B]">
                  Notas: <span className="font-mono font-medium text-[#18181B]">{selectedChord.notes.join(' – ')}</span>
                  {selectedChord.omittedNote && (
                    <span className="text-[#C83E2B]"> · {selectedChord.omittedNote}</span>
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onAddChordToPattern(selectedChord.id)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#C83E2B] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#B23322] transition-colors whitespace-nowrap shrink-0 min-h-[44px]"
              >
                <Plus className="h-4 w-4" />
                <span>Integrar al patrón</span>
              </button>
            </div>

            {/* Large Interactive Diagram + Verification Audio Controls */}
            <div className="mt-5 flex flex-col items-center gap-5 rounded-xl border border-[#EFECE4] bg-[#FAF9F6] p-4 sm:flex-row sm:items-center sm:justify-around">
              <div className="flex flex-col items-center">
                <ChordDiagram
                  frets={selectedChord.frets}
                  fingers={selectedChord.fingers}
                  root={selectedChord.root}
                  baseFret={selectedChord.baseFret}
                  barre={selectedChord.barre}
                  size="lg"
                  interactiveStrings
                  onStringPluck={(sIdx, f) =>
                    setLastPluckedInfo(`Cuerda ${STRING_LABELS[sIdx]} · traste ${f === 0 ? 'al aire' : f}`)
                  }
                />
                <p className="mt-1 text-[11px] text-[#71717A] text-center">
                  {lastPluckedInfo ?? 'Pulsa cualquier cuerda para verificar cada nota'}
                </p>
              </div>

              <div className="flex w-full flex-col gap-2 sm:w-44">
                <p className="text-xs font-medium text-[#52525B]">Verificar oído propio</p>
                <button
                  type="button"
                  onClick={() => audioEngine.strumChord(selectedChord.frets, 'down', 0.028, 2.1, 0.8)}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#18181B] px-3.5 py-2.5 text-xs font-medium text-white hover:bg-[#27272A] transition-colors min-h-[42px]"
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                  <span>Rasgueo abajo</span>
                </button>
                <button
                  type="button"
                  onClick={() => audioEngine.strumChord(selectedChord.frets, 'up', 0.025, 1.9, 0.72)}
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#D6D1C7] bg-white px-3.5 py-2.5 text-xs font-medium text-[#18181B] hover:bg-[#F3F1EC] transition-colors min-h-[42px]"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                  <span>Rasgueo arriba</span>
                </button>
                <button
                  type="button"
                  onClick={() => audioEngine.arpeggiateChord(selectedChord.frets, 0.17, 0.82)}
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#D6D1C7] bg-white px-3.5 py-2.5 text-xs font-medium text-[#18181B] hover:bg-[#F3F1EC] transition-colors min-h-[42px]"
                >
                  <Volume2 className="h-3.5 w-3.5 text-[#C83E2B]" />
                  <span>Arpegio cuerda a cuerda</span>
                </button>
              </div>
            </div>

            {/* Inspector Sub-Tabs: Afines vs Punteos */}
            <div className="mt-5 flex border-b border-[#E4E0D8]">
              <button
                type="button"
                onClick={() => setInspectorTab('afines')}
                className={`flex-1 inline-flex items-center justify-center gap-2 border-b-2 pb-3 text-sm font-medium transition-colors min-h-[44px] ${
                  inspectorTab === 'afines'
                    ? 'border-[#C83E2B] text-[#18181B]'
                    : 'border-transparent text-[#71717A] hover:text-[#18181B]'
                }`}
              >
                <Sparkles className="h-4 w-4" />
                <span>Acordes afines</span>
              </button>
              <button
                type="button"
                onClick={() => setInspectorTab('punteos')}
                className={`flex-1 inline-flex items-center justify-center gap-2 border-b-2 pb-3 text-sm font-medium transition-colors min-h-[44px] ${
                  inspectorTab === 'punteos'
                    ? 'border-[#C83E2B] text-[#18181B]'
                    : 'border-transparent text-[#71717A] hover:text-[#18181B]'
                }`}
              >
                <Music className="h-4 w-4" />
                <span>Punteos que se activan</span>
              </button>
            </div>

            {/* TAB 1: AFINES PARA COMBINACIONES */}
            {inspectorTab === 'afines' ? (
              <div className="mt-5 space-y-5">
                {relatedGroups.map((group) => (
                  <div key={group.label} className="space-y-2.5">
                    <div>
                      <h3 className="text-sm font-semibold text-[#18181B]">{group.label}</h3>
                      <p className="text-xs text-[#71717A]">{group.reason}</p>
                    </div>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {group.items.map((item) => {
                        const relChord = getChordById(item.chordId);
                        return (
                          <div
                            key={item.chordId}
                            className="flex items-center justify-between gap-2 rounded-lg border border-[#E4E0D8] bg-[#FAF9F6] px-3 py-2.5"
                          >
                            <button
                              type="button"
                              onClick={() => handleCardSelect(relChord.id)}
                              className="min-w-0 flex-1 text-left"
                            >
                              <p className="font-mono text-sm font-semibold text-[#18181B] hover:text-[#C83E2B] transition-colors truncate">
                                {relChord.shortName}
                              </p>
                              <p className="text-[11px] text-[#71717A] truncate">{item.relation}</p>
                            </button>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => audioEngine.strumChord(relChord.frets, 'down', 0.025, 1.5, 0.72)}
                                title={`Escuchar ${relChord.shortName}`}
                                className="flex h-8 w-8 items-center justify-center rounded-md border border-[#E4E0D8] bg-white text-[#52525B] hover:text-[#18181B]"
                              >
                                <Volume2 className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onAddChordToPattern(relChord.id)}
                                title={`Agregar ${relChord.shortName} al patrón`}
                                className="flex h-8 w-8 items-center justify-center rounded-md bg-[#18181B] text-white hover:bg-[#27272A]"
                              >
                                <Plus className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              /* TAB 2: PUNTEOS ESPECÍFICOS ACTIVADOS ARMÓNICAMENTE */
              <div className="mt-5 space-y-5">
                <div className="rounded-lg border border-[#E4E0D8] bg-[#FAF9F6] p-3.5">
                  <p className="text-xs font-semibold text-[#C83E2B]">
                    {punteoInfo.scaleName}
                  </p>
                  <p className="mt-1 text-xs text-[#3F3F46] leading-relaxed">
                    {punteoInfo.tip}
                  </p>
                  <p className="mt-1.5 font-mono text-[11px] text-[#71717A]">
                    {punteoInfo.recommendedBoxLabel}
                  </p>
                </div>

                <FretboardMap
                  title="Mapa de punteo sobre este acorde"
                  subtitle="Zona resaltada: caja ideal · Puntos negros: notas del acorde · Rojo: tónica"
                  root={selectedChord.root}
                  scalePitchClasses={punteoInfo.scalePitchClasses}
                  blueNotePitchClass={punteoInfo.blueNotePitchClass}
                  chordTonePitchClasses={punteoInfo.chordTonePitchClasses}
                  highlightBox={punteoInfo.boxFretRange}
                />

                <div className="space-y-3">
                  <h3 className="text-sm font-semibold text-[#18181B]">
                    Punteos guiados para tocar encima de {selectedChord.shortName}
                  </h3>
                  {punteoInfo.licks.map((lick) => {
                    const isPlaying = playingLickId === lick.id;
                    return (
                      <div
                        key={lick.id}
                        className="rounded-lg border border-[#E4E0D8] bg-[#FAF9F6] p-3.5 space-y-2.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-sm font-semibold text-[#18181B]">{lick.title}</p>
                            <p className="text-xs text-[#71717A]">
                              {lick.style} · {lick.description}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handlePlayLick(lick.id, lick.notes)}
                            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 min-h-[36px] ${
                              isPlaying
                                ? 'bg-[#C83E2B] text-white'
                                : 'bg-[#18181B] text-white hover:bg-[#27272A]'
                            }`}
                          >
                            <Play className="h-3 w-3" />
                            <span>{isPlaying ? 'Sonando...' : 'Escuchar punteo'}</span>
                          </button>
                        </div>

                        {/* Interactive Step-by-Step Mini TAB */}
                        <div className="flex flex-wrap items-center gap-1.5 pt-1">
                          {lick.notes.map((n, nIdx) => (
                            <button
                              key={`${lick.id}-${nIdx}`}
                              type="button"
                              onClick={() => audioEngine.pluckString(n.stringIdx, n.fret, 0, 1.1, 0.85)}
                              className={`flex flex-col items-center rounded-md border px-2 py-1 font-mono text-xs transition-colors ${
                                n.isRoot
                                  ? 'border-[#C83E2B] bg-[#C83E2B]/10 text-[#C83E2B]'
                                  : 'border-[#E4E0D8] bg-white text-[#18181B] hover:border-[#18181B]'
                              }`}
                            >
                              <span className="text-[10px] text-[#71717A]">
                                {STRING_LABELS[n.stringIdx]}·t{n.fret}
                              </span>
                              <span className="font-semibold">{n.label}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};
