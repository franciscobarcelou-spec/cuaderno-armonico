var e=`import React, { useEffect, useRef, useState } from 'react';
import {
  Copy,
  Drum,
  Guitar,
  Maximize2,
  Music2,
  Play,
  Plus,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import {
  AccidentalPreference,
  NotationSystem,
  SavedDrumPattern,
  SavedSong,
  TuningId,
} from '../types/music';
import { STRUM_PATTERNS, getChordById, getChordVoicings } from '../data/guitarData';
import { getChordDisplayShortName } from '../lib/musicTheory';
import { DRUM_ROWS } from '../data/drumData';
import { audioEngine } from '../lib/audioEngine';
import { ChordDiagram } from './ChordDiagram';

interface SongRegistryProps {
  songs: SavedSong[];
  drumPatterns: SavedDrumPattern[];
  notation: NotationSystem;
  accidentalPref: AccidentalPreference;
  tuningId: TuningId;
  onUpdateSong: (song: SavedSong) => void;
  onDeleteSong: (songId: string) => void;
  onDuplicateSong: (song: SavedSong) => void;
  onEditInGuitar: (song: SavedSong) => void;
  onGoToGuitar: () => void;
  onCreateStarterSong: () => void;
}

export const SongRegistry: React.FC<SongRegistryProps> = ({
  songs,
  drumPatterns,
  notation,
  accidentalPref,
  tuningId,
  onDeleteSong,
  onDuplicateSong,
  onEditInGuitar,
  onGoToGuitar,
  onCreateStarterSong,
}) => {
  const [playingSongId, setPlayingSongId] = useState<string | null>(null);
  const [activeSlotIdx, setActiveSlotIdx] = useState<number>(0);
  const [rehearsalSong, setRehearsalSong] = useState<SavedSong | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const timersRef = useRef<number[]>([]);
  const isPlayingRef = useRef(false);

  const stopPlayback = () => {
    isPlayingRef.current = false;
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
    setPlayingSongId(null);
  };

  useEffect(() => {
    return () => stopPlayback();
  }, []);

  const playSongLoop = (song: SavedSong) => {
    if (!isPlayingRef.current || song.slots.length === 0) return;
    let offsetMs = 0;
    const beatMs = (60 / song.bpm) * 1000;
    const linkedDrum = song.linkedDrumId
      ? drumPatterns.find((d) => d.id === song.linkedDrumId)
      : undefined;

    song.slots.forEach((slot, idx) => {
      const chord = getChordById(slot.chordId);
      const vs = getChordVoicings(chord, tuningId);
      const fretsToPlay = vs[0]?.frets ?? chord.frets;
      const durationMs = slot.bars * 4 * beatMs;
      const t = window.setTimeout(() => {
        if (!isPlayingRef.current) return;
        setActiveSlotIdx(idx);
        audioEngine.playStrumBar(fretsToPlay, song.rhythmCode, song.bpm, slot.bars);

        if (linkedDrum) {
          const stepsPerBar = linkedDrum.mode === '16' ? 16 : 12;
          const totalSteps = Math.max(1, Math.round(slot.bars * stepsPerBar));
          const stepMs = (4 * beatMs) / stepsPerBar;
          for (let s = 0; s < totalSteps; s++) {
            const gridIdx = s % stepsPerBar;
            const dt = window.setTimeout(() => {
              if (!isPlayingRef.current) return;
              for (const row of DRUM_ROWS) {
                const val = linkedDrum.grid[row.id]?.[gridIdx] ?? 0;
                if (val > 0) {
                  audioEngine.playDrum(row.id, val === 2 ? 0.85 : 0.55, linkedDrum.otherSound);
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

    const endT = window.setTimeout(() => {
      if (!isPlayingRef.current) return;
      playSongLoop(song);
    }, offsetMs);
    timersRef.current.push(endT);
  };

  const handleTogglePlay = (song: SavedSong) => {
    if (playingSongId === song.id) {
      stopPlayback();
      return;
    }
    stopPlayback();
    isPlayingRef.current = true;
    setPlayingSongId(song.id);
    setActiveSlotIdx(0);
    playSongLoop(song);
  };

  const openRehearsal = (song: SavedSong) => {
    setRehearsalSong(song);
    setActiveSlotIdx(0);
  };

  const closeRehearsal = () => {
    stopPlayback();
    setRehearsalSong(null);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold text-[var(--text-primary)]">
            Registro de Canciones
          </h1>
          <p className="text-xs text-[var(--text-muted)]">
            {songs.length === 0
              ? 'Guarda tus progresiones desde Guitarra o crea una canción base.'
              : \`\${songs.length} \${songs.length === 1 ? 'canción guardada' : 'canciones guardadas'}\`}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onCreateStarterSong}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] min-h-[40px]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Ejemplo base</span>
          </button>
          <button
            type="button"
            onClick={onGoToGuitar}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-hover)] min-h-[40px]"
          >
            <Guitar className="h-3.5 w-3.5" />
            <span>Componer</span>
          </button>
        </div>
      </div>

      {/* Empty State */}
      {songs.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] p-8 text-center space-y-3">
          <Music2 className="mx-auto h-8 w-8 text-[var(--text-muted)]" />
          <div className="font-display text-lg font-semibold text-[var(--text-primary)]">
            Tu cuaderno de canciones está vacío
          </div>
          <p className="mx-auto max-w-md text-xs text-[var(--text-muted)]">
            Arma una progresión en Guitarra o agrega una canción base para probar el nuevo Modo Ensayo.
          </p>
          <div className="pt-2 flex justify-center gap-2">
            <button
              type="button"
              onClick={onCreateStarterSong}
              className="rounded-xl bg-[var(--accent)] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[var(--accent-hover)]"
            >
              Crear progresión base
            </button>
          </div>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {songs.map((song) => {
            const isPlaying = playingSongId === song.id;
            const linkedDrum = song.linkedDrumId
              ? drumPatterns.find((d) => d.id === song.linkedDrumId)
              : undefined;

            return (
              <article
                key={song.id}
                className="flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5 space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="font-display text-lg font-semibold text-[var(--text-primary)] truncate">
                        {song.title}
                      </h2>
                      <p className="mt-0.5 font-mono text-[11px] text-[var(--text-muted)]">
                        {song.keyLabel} · {song.bpm} BPM · Rasgueo {song.rhythmCode} ({STRUM_PATTERNS[song.rhythmCode]?.name})
                      </p>
                    </div>
                    {linkedDrum && (
                      <span className="inline-flex items-center gap-1 rounded-lg bg-[var(--amber-soft)] px-2 py-1 text-[10px] font-semibold text-[var(--amber)] shrink-0">
                        <Drum className="h-3 w-3" />
                        <span>{linkedDrum.name}</span>
                      </span>
                    )}
                  </div>

                  {/* Chord Sequence Chips */}
                  <div className="flex flex-wrap gap-1.5">
                    {song.slots.map((slot, idx) => {
                      const chord = getChordById(slot.chordId);
                      const vs = getChordVoicings(chord, tuningId);
                      const highlighted = isPlaying && activeSlotIdx === idx;
                      return (
                        <button
                          key={slot.uid}
                          type="button"
                          onClick={() => audioEngine.strumChord(vs[0]?.frets ?? chord.frets)}
                          className={\`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 font-mono text-xs font-semibold transition-all \${
                            highlighted
                              ? 'border-[var(--accent)] bg-[var(--accent)] text-white scale-105'
                              : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                          }\`}
                        >
                          <span>{getChordDisplayShortName(chord, notation, accidentalPref)}</span>
                          {slot.bars > 1 && (
                            <span className="text-[10px] opacity-70">{slot.bars}c</span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {song.notes && (
                    <p className="text-xs text-[var(--text-muted)] line-clamp-2 leading-relaxed">
                      {song.notes}
                    </p>
                  )}
                </div>

                {/* Card Actions */}
                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--border-subtle)]">
                  <button
                    type="button"
                    onClick={() => openRehearsal(song)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[var(--accent)] px-3 py-2.5 text-xs font-semibold text-white hover:bg-[var(--accent-hover)] min-h-[42px]"
                  >
                    <Maximize2 className="h-3.5 w-3.5" />
                    <span>Modo Ensayo</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleTogglePlay(song)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 py-2.5 text-xs font-semibold text-[var(--text-primary)] min-h-[42px]"
                    aria-label={isPlaying ? 'Detener' : 'Reproducir'}
                  >
                    {isPlaying ? <Square className="h-3.5 w-3.5 fill-current" /> : <Play className="h-3.5 w-3.5 fill-current" />}
                  </button>

                  <button
                    type="button"
                    onClick={() => onEditInGuitar(song)}
                    className="inline-flex items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-chip)] min-h-[42px]"
                    title="Editar en Guitarra"
                  >
                    Editar
                  </button>

                  <button
                    type="button"
                    onClick={() => onDuplicateSong(song)}
                    className="flex h-[42px] w-[42px] items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                    title="Duplicar"
                    aria-label="Duplicar canción"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>

                  {confirmDeleteId === song.id ? (
                    <button
                      type="button"
                      onClick={() => {
                        if (isPlaying) stopPlayback();
                        onDeleteSong(song.id);
                        setConfirmDeleteId(null);
                      }}
                      className="rounded-xl bg-red-600 px-3 py-2 text-xs font-semibold text-white min-h-[42px]"
                    >
                      Confirmar
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(song.id)}
                      className="flex h-[42px] w-[42px] items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-red-400"
                      title="Eliminar"
                      aria-label="Eliminar canción"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* FULL-SCREEN MODO ENSAYO MODAL */}
      {rehearsalSong && (() => {
        const currentSlot = rehearsalSong.slots[activeSlotIdx] ?? rehearsalSong.slots[0];
        const nextSlot = rehearsalSong.slots[(activeSlotIdx + 1) % rehearsalSong.slots.length];
        const currentChord = currentSlot ? getChordById(currentSlot.chordId) : null;
        const nextChord = nextSlot ? getChordById(nextSlot.chordId) : null;
        const currentVoicing = currentChord ? getChordVoicings(currentChord, tuningId)[0] : null;
        const isPlaying = playingSongId === rehearsalSong.id;

        return (
          <div
            className="fixed inset-0 z-[70] flex flex-col justify-between bg-[var(--bg-canvas)] p-4 sm:p-8 pt-safe pb-safe overflow-y-auto"
            role="dialog"
            aria-modal="true"
            aria-label="Modo Ensayo"
          >
            {/* Top Bar */}
            <div className="mx-auto flex w-full max-w-3xl items-center justify-between gap-4">
              <div>
                <div className="font-mono text-[11px] font-semibold uppercase tracking-widest text-[var(--accent)]">
                  Modo Ensayo
                </div>
                <h2 className="font-display text-xl sm:text-2xl font-semibold text-[var(--text-primary)]">
                  {rehearsalSong.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={closeRehearsal}
                className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
                aria-label="Salir del Modo Ensayo"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Center Stage */}
            <div className="mx-auto my-6 flex w-full max-w-3xl flex-col items-center gap-5 text-center">
              {currentChord && (
                <>
                  <div>
                    <div className="font-mono text-xs uppercase tracking-wider text-[var(--text-muted)]">
                      Acorde actual ({activeSlotIdx + 1}/{rehearsalSong.slots.length})
                    </div>
                    <div className="mt-1 font-mono text-6xl sm:text-7xl font-bold tracking-tight text-[var(--accent)]">
                      {getChordDisplayShortName(currentChord, notation, accidentalPref)}
                    </div>
                    {nextChord && rehearsalSong.slots.length > 1 && (
                      <div className="mt-2 font-mono text-sm text-[var(--text-muted)]">
                        Siguiente:{' '}
                        <span className="font-bold text-[var(--text-primary)]">
                          {getChordDisplayShortName(nextChord, notation, accidentalPref)}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-8 py-5">
                    <ChordDiagram
                      frets={currentVoicing?.frets ?? currentChord.frets}
                      fingers={currentVoicing?.fingers ?? currentChord.fingers}
                      root={currentChord.root}
                      baseFret={currentVoicing?.baseFret ?? currentChord.baseFret}
                      barre={currentVoicing?.barre ?? currentChord.barre}
                      tuningId={tuningId}
                      size="lg"
                      interactiveStrings
                    />
                  </div>
                </>
              )}

              {/* Clickable sequence strip */}
              <div className="flex flex-wrap justify-center gap-2">
                {rehearsalSong.slots.map((slot, idx) => {
                  const ch = getChordById(slot.chordId);
                  const chVoicing = getChordVoicings(ch, tuningId)[0];
                  const active = idx === activeSlotIdx;
                  return (
                    <button
                      key={slot.uid}
                      type="button"
                      onClick={() => {
                        setActiveSlotIdx(idx);
                        audioEngine.strumChord(chVoicing?.frets ?? ch.frets);
                      }}
                      className={\`rounded-xl border px-3.5 py-2 font-mono text-sm font-bold transition-all \${
                        active
                          ? 'border-[var(--accent)] bg-[var(--accent)] text-white'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
                      }\`}
                    >
                      {getChordDisplayShortName(ch, notation, accidentalPref)}
                    </button>
                  );
                })}
              </div>

              {rehearsalSong.notes && (
                <div className="w-full max-w-xl rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-sm text-[var(--text-muted)] leading-relaxed">
                  {rehearsalSong.notes}
                </div>
              )}
            </div>

            {/* Bottom Giant Transport */}
            <div className="mx-auto flex w-full max-w-xl items-center gap-3">
              <button
                type="button"
                onClick={() => handleTogglePlay(rehearsalSong)}
                className="flex-1 inline-flex items-center justify-center gap-2.5 rounded-2xl bg-[var(--accent)] py-4 text-base font-bold text-white hover:bg-[var(--accent-hover)] transition-colors shadow-lg"
              >
                {isPlaying ? (
                  <>
                    <Square className="h-5 w-5 fill-current" />
                    <span>Detener ({rehearsalSong.bpm} BPM)</span>
                  </>
                ) : (
                  <>
                    <Play className="h-5 w-5 fill-current" />
                    <span>Reproducir ({rehearsalSong.bpm} BPM)</span>
                  </>
                )}
              </button>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
`;export{e as default};