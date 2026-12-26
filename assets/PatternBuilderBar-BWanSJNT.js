var e=`import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Drum,
  Play,
  Repeat,
  Save,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AccidentalPreference,
  NotationSystem,
  PatternSlot,
  SavedDrumPattern,
  SavedSong,
  StrumPatternCode,
  TuningId,
} from '../types/music';
import { STRUM_PATTERNS, getChordById, getChordVoicings } from '../data/guitarData';
import { getChordDisplayShortName } from '../lib/musicTheory';
import { getSuggestedKeyLabel } from '../lib/harmonyEngine';
import { audioEngine } from '../lib/audioEngine';
import { DRUM_ROWS } from '../data/drumData';

interface PatternBuilderBarProps {
  slots: PatternSlot[];
  rhythmCode: StrumPatternCode;
  bpm: number;
  songTitleDraft: string;
  drumPatterns: SavedDrumPattern[];
  notation: NotationSystem;
  accidentalPref: AccidentalPreference;
  tuningId: TuningId;
  onChangeSlots: (slots: PatternSlot[]) => void;
  onChangeRhythm: (r: StrumPatternCode) => void;
  onChangeBpm: (bpm: number) => void;
  onChangeTitleDraft: (title: string) => void;
  onSelectChord: (chordId: string) => void;
  onSaveSong: (song: Omit<SavedSong, 'id' | 'createdAt' | 'updatedAt'>) => void;
}

export const PatternBuilderBar: React.FC<PatternBuilderBarProps> = ({
  slots,
  rhythmCode,
  bpm,
  songTitleDraft,
  drumPatterns,
  notation,
  accidentalPref,
  tuningId,
  onChangeSlots,
  onChangeRhythm,
  onChangeBpm,
  onChangeTitleDraft,
  onSelectChord,
  onSaveSong,
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [loopEnabled, setLoopEnabled] = useState(true);
  const [activeSlotIdx, setActiveSlotIdx] = useState<number | null>(null);
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [songStyle, setSongStyle] = useState('Acústico · Pop');
  const [songNotes, setSongNotes] = useState('');
  const [linkedDrumId, setLinkedDrumId] = useState<string>('');
  const [withDrumBacking, setWithDrumBacking] = useState(false);

  const timersRef = useRef<number[]>([]);
  const isPlayingRef = useRef(false);

  const stopPlayback = () => {
    isPlayingRef.current = false;
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
    setIsPlaying(false);
    setActiveSlotIdx(null);
  };

  useEffect(() => {
    return () => stopPlayback();
  }, []);

  useEffect(() => {
    if (slots.length === 0) {
      stopPlayback();
      setIsSheetOpen(false);
    }
  }, [slots.length]);

  const schedulePass = () => {
    if (!isPlayingRef.current || slots.length === 0) return;
    let offsetMs = 0;
    const beatMs = (60 / bpm) * 1000;
    const activeDrum = withDrumBacking
      ? drumPatterns.find((d) => d.id === linkedDrumId) ?? drumPatterns[0]
      : undefined;

    slots.forEach((slot, idx) => {
      const chord = getChordById(slot.chordId);
      const vs = getChordVoicings(chord, tuningId);
      const fretsToPlay = vs[0]?.frets ?? chord.frets;
      const durationMs = slot.bars * 4 * beatMs;

      const t = window.setTimeout(() => {
        if (!isPlayingRef.current) return;
        setActiveSlotIdx(idx);
        onSelectChord(slot.chordId);
        audioEngine.playStrumBar(fretsToPlay, rhythmCode, bpm, slot.bars);

        if (activeDrum) {
          const stepsPerBar = activeDrum.mode === '16' ? 16 : 12;
          const totalSteps = Math.max(1, Math.round(slot.bars * stepsPerBar));
          const stepMs = (4 * beatMs) / stepsPerBar;
          for (let s = 0; s < totalSteps; s++) {
            const gridIdx = s % stepsPerBar;
            const dt = window.setTimeout(() => {
              if (!isPlayingRef.current) return;
              for (const row of DRUM_ROWS) {
                const val = activeDrum.grid[row.id]?.[gridIdx] ?? 0;
                if (val > 0) {
                  audioEngine.playDrum(row.id, val === 2 ? 0.85 : 0.58, activeDrum.otherSound);
                }
              }
            }, s * stepMs);
            timersRef.current.push(dt);
          }
        }
      }, offsetMs);

      timersRef.current.push(t);
      offsetMs += durationMs;
    });

    const endTimer = window.setTimeout(() => {
      if (!isPlayingRef.current) return;
      if (loopEnabled) {
        schedulePass();
      } else {
        stopPlayback();
      }
    }, offsetMs);
    timersRef.current.push(endTimer);
  };

  const handleTogglePlay = () => {
    if (isPlaying) {
      stopPlayback();
      return;
    }
    if (slots.length === 0) return;
    isPlayingRef.current = true;
    setIsPlaying(true);
    schedulePass();
  };

  const handleMoveSlot = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= slots.length) return;
    const next = [...slots];
    const [moved] = next.splice(idx, 1);
    next.splice(target, 0, moved);
    onChangeSlots(next);
  };

  const handleCycleBars = (idx: number) => {
    const next: PatternSlot[] = slots.map((s, i) =>
      i === idx ? { ...s, bars: (s.bars === 1 ? 2 : s.bars === 2 ? 0.5 : 1) as 0.5 | 1 | 2 } : s
    );
    onChangeSlots(next);
  };

  const handleRemoveSlot = (idx: number) => {
    onChangeSlots(slots.filter((_, i) => i !== idx));
  };

  const handleConfirmSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (slots.length === 0) return;
    const suggestedKey = getSuggestedKeyLabel(slots.map((s) => s.chordId), notation);
    const title = songTitleDraft.trim() || \`Patrón en \${suggestedKey}\`;
    onSaveSong({
      title,
      keyLabel: suggestedKey,
      style: songStyle.trim() || 'Acústico',
      bpm,
      rhythmCode,
      slots,
      notes: songNotes.trim(),
      linkedDrumId: linkedDrumId || undefined,
    });
    setShowSaveModal(false);
    setIsSheetOpen(false);
    setSongNotes('');
  };

  if (slots.length === 0) return null;

  const totalBars = slots.reduce((sum, s) => sum + s.bars, 0);
  const previewNames = slots
    .map((s) => getChordDisplayShortName(getChordById(s.chordId), notation, accidentalPref))
    .join(' → ');
  const activeChordName =
    activeSlotIdx !== null && slots[activeSlotIdx]
      ? getChordDisplayShortName(getChordById(slots[activeSlotIdx].chordId), notation, accidentalPref)
      : null;

  return (
    <>
      {/* Persistent Floating Mini-Player */}
      <div
        className="fixed left-3 right-3 bottom-[70px] z-30 md:bottom-5 md:left-1/2 md:right-auto md:-translate-x-1/2 md:w-[580px]"
        role="region"
        aria-label="Reproductor de patrón activo"
      >
        <div
          className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-elevated)]/95 px-3 py-2.5 backdrop-blur-md"
          style={{ boxShadow: 'var(--shadow-float)' }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={handleTogglePlay}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)] transition-colors"
              aria-label={isPlaying ? 'Detener patrón' : 'Reproducir patrón'}
            >
              {isPlaying ? <Square className="h-4 w-4 fill-current" /> : <Play className="h-4 w-4 fill-current ml-0.5" />}
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)] truncate">
                {activeChordName ? (
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-[var(--emerald)] animate-pulse" />
                    <span className="font-mono text-[var(--accent)]">{activeChordName}</span>
                    <span className="text-[var(--text-muted)] truncate">· {previewNames}</span>
                  </span>
                ) : (
                  <span className="font-mono truncate">{previewNames}</span>
                )}
              </div>
              <div className="mt-0.5 font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                {bpm} BPM · Rasgueo {rhythmCode} · {totalBars} {totalBars === 1 ? 'compás' : 'compases'}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsSheetOpen(true)}
            className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-chip)] transition-colors shrink-0 min-h-[38px]"
          >
            <span>Editar</span>
            <ChevronUp className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Expandable Bottom Sheet */}
      <AnimatePresence>
        {isSheetOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 backdrop-blur-sm"
            onClick={() => setIsSheetOpen(false)}
          >
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 300 }}
              className="w-full max-w-2xl rounded-t-3xl border-t border-[var(--border-strong)] bg-[var(--bg-surface)] p-5 pb-safe max-h-[85vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-[var(--border-strong)]" />

              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                    Constructor de Patrón
                  </h3>
                  <p className="text-xs text-[var(--text-muted)]">
                    Toca un acorde para seleccionarlo o ajusta compases, rasgueo y tempo.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsSheetOpen(false)}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  aria-label="Cerrar panel"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Slots list */}
              <div className="mt-4 flex flex-wrap gap-2">
                {slots.map((slot, idx) => {
                  const chord = getChordById(slot.chordId);
                  const active = activeSlotIdx === idx;
                  return (
                    <div
                      key={slot.uid}
                      className={\`flex items-center gap-1 rounded-xl border px-2 py-1.5 transition-colors \${
                        active
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]'
                      }\`}
                    >
                      <button
                        type="button"
                        onClick={() => handleMoveSlot(idx, -1)}
                        disabled={idx === 0}
                        className="p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] disabled:opacity-30"
                        aria-label="Mover a la izquierda"
                      >
                        <ChevronLeft className="h-3.5 w-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          onSelectChord(slot.chordId);
                          const vs = getChordVoicings(chord, tuningId);
                          audioEngine.strumChord(vs[0]?.frets ?? chord.frets);
                        }}
                        className="px-1.5 font-mono text-sm font-semibold text-[var(--text-primary)]"
                      >
                        {getChordDisplayShortName(chord, notation, accidentalPref)}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleCycleBars(idx)}
                        className="rounded-md bg-[var(--bg-chip)] px-1.5 py-0.5 font-mono text-[11px] font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                        title="Cambiar compases"
                      >
                        {slot.bars}c
                      </button>

                      <button
                        type="button"
                        onClick={() => handleMoveSlot(idx, 1)}
                        disabled={idx === slots.length - 1}
                        className="p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] disabled:opacity-30"
                        aria-label="Mover a la derecha"
                      >
                        <ChevronRight className="h-3.5 w-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleRemoveSlot(idx)}
                        className="p-1 text-[var(--text-muted)] hover:text-[var(--accent)]"
                        aria-label="Quitar acorde"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Rhythm & BPM Controls */}
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3">
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    Patrón de rasgueo
                  </label>
                  <select
                    value={rhythmCode}
                    onChange={(e) => {
                      const code = e.target.value as StrumPatternCode;
                      onChangeRhythm(code);
                      onChangeBpm(STRUM_PATTERNS[code].defaultBpm);
                    }}
                    className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none"
                  >
                    {(Object.keys(STRUM_PATTERNS) as StrumPatternCode[]).map((code) => (
                      <option key={code} value={code}>
                        {code} — {STRUM_PATTERNS[code].name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                      Tempo (BPM)
                    </label>
                    <span className="font-mono text-sm font-semibold text-[var(--accent)] tabular-nums">
                      {bpm} BPM
                    </span>
                  </div>
                  <input
                    type="range"
                    min={48}
                    max={180}
                    value={bpm}
                    onChange={(e) => onChangeBpm(Number(e.target.value))}
                    className="mt-2.5 w-full accent-[var(--accent)]"
                  />
                </div>
              </div>

              {/* Loop & Drum Backing */}
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setLoopEnabled((v) => !v)}
                  className={\`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors \${
                    loopEnabled
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-muted)]'
                  }\`}
                >
                  <Repeat className="h-3.5 w-3.5" />
                  <span>Loop {loopEnabled ? 'activo' : 'apagado'}</span>
                </button>

                {drumPatterns.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setWithDrumBacking((v) => !v)}
                    className={\`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors \${
                      withDrumBacking
                        ? 'border-[var(--amber)] bg-[var(--amber-soft)] text-[var(--amber)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-muted)]'
                    }\`}
                  >
                    <Drum className="h-3.5 w-3.5" />
                    <span>Batería {withDrumBacking ? 'sincronizada' : 'off'}</span>
                  </button>
                )}
              </div>

              {/* Bottom Actions */}
              <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-4">
                <button
                  type="button"
                  onClick={() => {
                    stopPlayback();
                    onChangeSlots([]);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--accent)]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Limpiar</span>
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleTogglePlay}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 py-2.5 text-xs font-semibold text-[var(--text-primary)]"
                  >
                    {isPlaying ? <Square className="h-3.5 w-3.5 fill-current" /> : <Play className="h-3.5 w-3.5 fill-current" />}
                    <span>{isPlaying ? 'Detener' : 'Escuchar'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowSaveModal(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[var(--accent-hover)]"
                  >
                    <Save className="h-3.5 w-3.5" />
                    <span>Guardar canción</span>
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Save Song Modal */}
      {showSaveModal && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          onClick={() => setShowSaveModal(false)}
        >
          <form
            onSubmit={handleConfirmSave}
            className="w-full max-w-md rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-5 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                Guardar en Registro de Canciones
              </h3>
              <button
                type="button"
                onClick={() => setShowSaveModal(false)}
                className="rounded-lg p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--text-muted)]">Título</label>
              <input
                type="text"
                value={songTitleDraft}
                onChange={(e) => onChangeTitleDraft(e.target.value)}
                placeholder={\`Patrón en \${getSuggestedKeyLabel(slots.map((s) => s.chordId))}\`}
                className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--text-muted)]">Estilo / Sensación</label>
              <input
                type="text"
                value={songStyle}
                onChange={(e) => setSongStyle(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
              />
            </div>

            {drumPatterns.length > 0 && (
              <div>
                <label className="block text-xs font-medium text-[var(--text-muted)]">
                  Ritmo de batería vinculado (opcional)
                </label>
                <select
                  value={linkedDrumId}
                  onChange={(e) => setLinkedDrumId(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none"
                >
                  <option value="">Sin batería</option>
                  {drumPatterns.map((dp) => (
                    <option key={dp.id} value={dp.id}>
                      {dp.name} ({dp.bpm} BPM)
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-[var(--text-muted)]">Notas de interpretación</label>
              <textarea
                rows={3}
                value={songNotes}
                onChange={(e) => setSongNotes(e.target.value)}
                placeholder="Ej: Capotraste en traste 2, entrar suave en el verso..."
                className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowSaveModal(false)}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)]"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-hover)]"
              >
                Guardar canción
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
};
`;export{e as default};