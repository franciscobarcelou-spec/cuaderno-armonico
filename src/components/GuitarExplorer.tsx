import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Layers,
  ListMusic,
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
  onLoadProgressionToPattern: (
    chordIds: string[],
    title?: string,
    rhythmCode?: ScaleProgression['rhythmCode']
  ) => void;
}

type GuitarSubTab = 'acorde' | 'diapason' | 'punteos';

const ALL_ROOTS: NoteIndex[] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];

export const GuitarExplorer: React.FC<GuitarExplorerProps> = ({
  selectedChordId,
  onSelectChord,
  onAddChordToPattern,
  onLoadProgressionToPattern,
}) => {
  const [subTab, setSubTab] = useState<GuitarSubTab>('acorde');
  const [activeScaleId, setActiveScaleId] = useState<string>(SCALE_SHEETS[0].id);
  const [selectedCategory, setSelectedCategory] = useState<ChordCategory | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [playingProgId, setPlayingProgId] = useState<string | null>(null);
  const [playingLickId, setPlayingLickId] = useState<string | null>(null);
  const [lastPluckedInfo, setLastPluckedInfo] = useState<string | null>(null);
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

  const activeRoot: NoteIndex = selectedChord.root;

  const activeScale = useMemo(
    () => SCALE_SHEETS.find((s) => s.id === activeScaleId) ?? SCALE_SHEETS[0],
    [activeScaleId]
  );

  const relatedGroups = useMemo(() => getRelatedChords(selectedChord), [selectedChord]);
  const punteoInfo = useMemo(() => getHarmonicPunteos(selectedChord), [selectedChord]);

  const chordsForRoot = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ALL_CHORDS_LIST.filter((c) => {
      if (q) {
        return (
          c.shortName.toLowerCase().includes(q) ||
          c.name.toLowerCase().includes(q) ||
          c.subtitle.toLowerCase().includes(q)
        );
      }
      if (c.root !== activeRoot) return false;
      if (selectedCategory !== 'all' && c.category !== selectedCategory) return false;
      return true;
    });
  }, [activeRoot, selectedCategory, searchQuery]);

  const handleSelectRoot = (root: NoteIndex) => {
    setSearchQuery('');
    const sameQuality = ALL_CHORDS_LIST.find(
      (c) => c.root === root && c.quality === selectedChord.quality
    );
    const fallback = ALL_CHORDS_LIST.find((c) => c.root === root) ?? selectedChord;
    const next = sameQuality ?? fallback;
    onSelectChord(next.id);
    audioEngine.strumChord(next.frets);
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
      const t = window.setTimeout(() => {
        onSelectChord(cid);
        audioEngine.playStrumBar(ch.frets, prog.rhythmCode, 82, 1);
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
        audioEngine.pluckString(n.stringIdx, n.fret);
      }, idx * stepMs);
      timersRef.current.push(t);
    });
    const endT = window.setTimeout(() => setPlayingLickId(null), notes.length * stepMs + 200);
    timersRef.current.push(endT);
  };

  return (
    <div className="space-y-4">
      {/* Compact Root Note Strip */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1" role="tablist" aria-label="Nota raíz">
        {ALL_ROOTS.map((r) => {
          const active = r === activeRoot && !searchQuery;
          const label = NOTE_DISPLAY_DUAL[r].split('/')[0];
          return (
            <button
              key={r}
              type="button"
              onClick={() => handleSelectRoot(r)}
              className={`min-w-[44px] h-10 rounded-xl border font-mono text-xs font-semibold transition-all shrink-0 ${
                active
                  ? 'border-[var(--accent)] bg-[var(--accent)] text-white shadow-sm'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
              }`}
            >
              {label}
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
              className={`rounded-xl py-2.5 text-xs sm:text-sm font-semibold transition-all ${
                active
                  ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-sm'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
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
              <div>
                <h1 className="font-display text-2xl font-semibold text-[var(--text-primary)]">
                  {selectedChord.name}
                </h1>
                <p className="mt-0.5 font-mono text-xs text-[var(--text-muted)]">
                  {selectedChord.shortName} · {selectedChord.notes.join(' · ')}
                </p>
              </div>
              <span className="rounded-lg bg-[var(--accent-soft)] px-2.5 py-1 font-mono text-xs font-semibold text-[var(--accent)]">
                Traste {selectedChord.baseFret}
              </span>
            </div>

            <div className="flex flex-col items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] py-4 px-3">
              <ChordDiagram
                frets={selectedChord.frets}
                fingers={selectedChord.fingers}
                root={selectedChord.root}
                baseFret={selectedChord.baseFret}
                barre={selectedChord.barre}
                size="lg"
                interactiveStrings
                onStringPluck={(sIdx, fret) => {
                  setLastPluckedInfo(`Cuerda ${STRING_LABELS[sIdx]} · Traste ${fret}`);
                }}
              />
              <p className="mt-2 text-[11px] text-[var(--text-muted)]">
                {lastPluckedInfo ?? 'Toca cada cuerda en el diagrama para escucharla'}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => audioEngine.strumChord(selectedChord.frets, 'down')}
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
                onClick={() => audioEngine.strumChord(selectedChord.frets, 'up')}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                <ArrowUp className="h-3.5 w-3.5" />
                <span>Hacia arriba</span>
              </button>
              <button
                type="button"
                onClick={() => audioEngine.arpeggiateChord(selectedChord.frets)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                <Volume2 className="h-3.5 w-3.5" />
                <span>Arpegio</span>
              </button>
            </div>
          </div>

          {/* Variations & Search Card */}
          <div className="lg:col-span-7 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                Variaciones de {NOTE_DISPLAY_DUAL[activeRoot]}
              </h2>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar acorde (ej: Am7, Gsus4)..."
                  className="w-full sm:w-56 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] pl-8 pr-3 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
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
                      className={`rounded-lg px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                        active
                          ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                          : 'bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {cat.label}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Chord variation pills */}
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2 max-h-[340px] overflow-y-auto pr-1">
              {chordsForRoot.map((chord) => {
                const active = chord.id === selectedChord.id;
                return (
                  <button
                    key={chord.id}
                    type="button"
                    onClick={() => {
                      onSelectChord(chord.id);
                      audioEngine.strumChord(chord.frets);
                    }}
                    className={`flex flex-col items-start rounded-xl border px-3 py-2 text-left transition-all ${
                      active
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <span className="font-mono text-sm font-bold">{chord.shortName}</span>
                    <span className="text-[10px] text-[var(--text-muted)] truncate w-full">
                      {chord.subtitle}
                    </span>
                  </button>
                );
              })}
            </div>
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
                  Toca cualquier nota del mástil para escucharla. Desliza horizontalmente en móvil.
                </p>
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

            <div className="overflow-x-auto pb-1">
              <FretboardMap
                title={punteoInfo.scaleName}
                subtitle={`Sobre ${selectedChord.name} · Tónica resaltada`}
                root={selectedChord.root}
                scalePitchClasses={punteoInfo.scalePitchClasses}
                chordTonePitchClasses={punteoInfo.chordTonePitchClasses}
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
                            {prog.chordIds.map((id) => getChordById(id).shortName).join(' → ')}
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
                Acordes afines a {selectedChord.shortName}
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
                          key={`${group.label}-${item.chordId}`}
                          type="button"
                          onClick={() => {
                            onSelectChord(item.chordId);
                            audioEngine.strumChord(ch.frets);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)]"
                        >
                          <span className="font-mono">{ch.shortName}</span>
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
                Punteos y frases sobre {selectedChord.shortName}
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
                          {STRING_LABELS[n.stringIdx]}:{n.fret}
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
