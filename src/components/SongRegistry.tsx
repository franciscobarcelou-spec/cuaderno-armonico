import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Copy,
  Drum,
  Edit3,
  Guitar,
  Music2,
  Play,
  Plus,
  Square,
  Trash2,
} from 'lucide-react';
import { SavedDrumPattern, SavedSong } from '../types/music';
import { STRUM_PATTERNS, getChordById } from '../data/guitarData';
import { DRUM_ROWS } from '../data/drumData';
import { audioEngine } from '../lib/audioEngine';
import { ChordDiagram } from './ChordDiagram';

interface SongRegistryProps {
  songs: SavedSong[];
  drumPatterns: SavedDrumPattern[];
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
  onUpdateSong,
  onDeleteSong,
  onDuplicateSong,
  onEditInGuitar,
  onGoToGuitar,
  onCreateStarterSong,
}) => {
  const [playingSongId, setPlayingSongId] = useState<string | null>(null);
  const [activeSlotIdx, setActiveSlotIdx] = useState<number | null>(null);
  const [expandedSongId, setExpandedSongId] = useState<string | null>(songs[0]?.id ?? null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const timersRef = useRef<number[]>([]);
  const isPlayingRef = useRef(false);

  const stopPlayback = () => {
    isPlayingRef.current = false;
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
    setPlayingSongId(null);
    setActiveSlotIdx(null);
  };

  useEffect(() => {
    return () => stopPlayback();
  }, []);

  const handleTogglePlay = (song: SavedSong) => {
    if (playingSongId === song.id) {
      stopPlayback();
      return;
    }
    stopPlayback();
    if (song.slots.length === 0) return;

    isPlayingRef.current = true;
    setPlayingSongId(song.id);
    setExpandedSongId(song.id);

    const beatMs = (60 / song.bpm) * 1000;
    const linkedDrum = song.linkedDrumId
      ? drumPatterns.find((d) => d.id === song.linkedDrumId)
      : undefined;

    let offsetMs = 0;
    song.slots.forEach((slot, idx) => {
      const chord = getChordById(slot.chordId);
      const durationMs = slot.bars * 4 * beatMs;

      const t = window.setTimeout(() => {
        if (!isPlayingRef.current) return;
        setActiveSlotIdx(idx);
        audioEngine.playStrumBar(chord.frets, song.rhythmCode, song.bpm, slot.bars);

        if (linkedDrum) {
          const stepsPerBar = linkedDrum.mode === '16' ? 16 : 12;
          const totalSteps = Math.max(1, Math.round(slot.bars * stepsPerBar));
          const stepMs = (4 * beatMs) / stepsPerBar;
          for (let s = 0; s < totalSteps; s++) {
            const gIdx = s % stepsPerBar;
            const dt = window.setTimeout(() => {
              if (!isPlayingRef.current) return;
              for (const row of DRUM_ROWS) {
                const v = linkedDrum.grid[row.id]?.[gIdx] ?? 0;
                if (v > 0) {
                  audioEngine.playDrum(row.id, v === 2 ? 0.85 : 0.56, linkedDrum.otherSound);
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

    const endTimer = window.setTimeout(() => stopPlayback(), offsetMs);
    timersRef.current.push(endTimer);
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-[#E4E0D8] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-[#71717A]">
            Fase 2 · Registro de canciones creadas · {songs.length}{' '}
            {songs.length === 1 ? 'canción guardada' : 'canciones guardadas'}
          </p>
          <h1 className="mt-1 font-display text-2xl font-semibold tracking-tight text-[#18181B] sm:text-3xl">
            Tu repertorio de patrones y canciones
          </h1>
          <p className="mt-1 text-sm text-[#52525B] max-w-2xl">
            Cada patrón que armas en Guitarra queda archivado aquí con sus diagramas, rasgueo, tempo, notas y batería vinculada.
          </p>
        </div>

        <button
          type="button"
          onClick={onGoToGuitar}
          className="inline-flex items-center gap-2 rounded-lg bg-[#18181B] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#27272A] transition-colors whitespace-nowrap self-start sm:self-auto min-h-[44px]"
        >
          <Plus className="h-4 w-4" />
          <span>Armar nuevo patrón</span>
        </button>
      </div>

      {/* Empty State */}
      {songs.length === 0 ? (
        <div className="rounded-2xl border border-[#E4E0D8] bg-white p-10 text-center space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#F3F1EC] text-[#18181B]">
            <Music2 className="h-6 w-6" />
          </div>
          <div className="max-w-md mx-auto space-y-1.5">
            <h2 className="font-display text-xl font-semibold text-[#18181B]">
              Todavía no hay canciones registradas
            </h2>
            <p className="text-sm text-[#52525B]">
              Elige acordes en la Fase 1 y pulsa &ldquo;Integrar al patrón&rdquo;, o crea una canción base de práctica para probar el reproductor y el cuaderno de diagramas.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={onGoToGuitar}
              className="inline-flex items-center gap-2 rounded-lg bg-[#C83E2B] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#B23322] transition-colors min-h-[44px]"
            >
              <Guitar className="h-4 w-4" />
              <span>Ir al Atlas de Guitarra</span>
            </button>
            <button
              type="button"
              onClick={onCreateStarterSong}
              className="inline-flex items-center gap-2 rounded-lg border border-[#D6D1C7] bg-[#FAF9F6] px-4 py-2.5 text-sm font-medium text-[#18181B] hover:bg-[#F3F1EC] transition-colors min-h-[44px]"
            >
              <span>Crear canción base (Do – Sol – Lam – Fa)</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {songs.map((song) => {
            const isPlaying = playingSongId === song.id;
            const isExpanded = expandedSongId === song.id;
            const strum = STRUM_PATTERNS[song.rhythmCode];
            const linkedDrum = song.linkedDrumId
              ? drumPatterns.find((d) => d.id === song.linkedDrumId)
              : undefined;
            const totalBars = song.slots.reduce((acc, s) => acc + s.bars, 0);
            const uniqueChordIds = Array.from(new Set(song.slots.map((s) => s.chordId)));

            return (
              <article
                key={song.id}
                className="rounded-xl border border-[#E4E0D8] bg-white overflow-hidden transition-shadow"
              >
                {/* Top Summary Bar */}
                <div className="p-5 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                      <h2 className="font-display text-xl font-semibold text-[#18181B]">
                        {song.title}
                      </h2>
                      <span className="text-xs text-[#71717A]">
                        {song.keyLabel} · {song.style}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#52525B] tabular-nums">
                      <span className="font-mono font-medium text-[#18181B]">
                        {song.bpm} BPM
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        Rasgueo {strum.code} ({strum.name})
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{totalBars} compases</span>
                      {linkedDrum && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 text-[#C83E2B] font-medium">
                            <Drum className="h-3.5 w-3.5" />
                            {linkedDrum.name}
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleTogglePlay(song)}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-medium text-white transition-colors whitespace-nowrap min-h-[40px] ${
                        isPlaying
                          ? 'bg-[#C83E2B] hover:bg-[#B23322]'
                          : 'bg-[#18181B] hover:bg-[#27272A]'
                      }`}
                    >
                      {isPlaying ? <Square className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                      <span>{isPlaying ? 'Detener' : 'Reproducir'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onEditInGuitar(song)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4E0D8] bg-[#FAF9F6] px-3 py-2 text-xs font-medium text-[#18181B] hover:bg-[#F3F1EC] whitespace-nowrap min-h-[40px]"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      <span>Editar patrón</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onDuplicateSong(song)}
                      className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#E4E0D8] bg-white text-[#52525B] hover:text-[#18181B]"
                      title="Duplicar canción"
                    >
                      <Copy className="h-4 w-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(confirmDeleteId === song.id ? null : song.id)}
                      className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#E4E0D8] bg-white text-[#71717A] hover:text-[#C83E2B]"
                      title="Eliminar canción"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setExpandedSongId(isExpanded ? null : song.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#E4E0D8] bg-white px-3 py-2 text-xs font-medium text-[#3F3F46] hover:bg-[#F3F1EC] min-h-[40px]"
                    >
                      <span>{isExpanded ? 'Ocultar' : 'Diagramas y notas'}</span>
                      {isExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                </div>

                {/* Inline Delete Confirmation */}
                {confirmDeleteId === song.id && (
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-red-200 bg-red-50 px-5 py-3 text-xs">
                    <p className="text-red-900 font-medium">
                      ¿Eliminar &ldquo;{song.title}&rdquo; de tu registro local?
                    </p>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="rounded-md border border-red-200 bg-white px-3 py-1.5 font-medium text-[#3F3F46]"
                      >
                        Cancelar
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (playingSongId === song.id) stopPlayback();
                          onDeleteSong(song.id);
                          setConfirmDeleteId(null);
                        }}
                        className="rounded-md bg-[#C83E2B] px-3 py-1.5 font-medium text-white"
                      >
                        Sí, eliminar
                      </button>
                    </div>
                  </div>
                )}

                {/* Sequence Strip (Always visible) */}
                <div className="border-t border-[#EFECE4] bg-[#FAF9F6] px-5 py-3.5">
                  <div className="flex flex-wrap items-center gap-2">
                    {song.slots.map((slot, idx) => {
                      const chord = getChordById(slot.chordId);
                      const isCurrent = isPlaying && activeSlotIdx === idx;
                      return (
                        <button
                          key={slot.uid}
                          type="button"
                          onClick={() => audioEngine.strumChord(chord.frets, 'down', 0.025, 1.6, 0.78)}
                          className={`rounded-lg border px-3 py-1.5 text-left transition-all ${
                            isCurrent
                              ? 'border-[#C83E2B] bg-[#C83E2B] text-white'
                              : 'border-[#E4E0D8] bg-white text-[#18181B] hover:border-[#18181B]'
                          }`}
                        >
                          <span className="font-mono text-sm font-semibold">{chord.shortName}</span>
                          <span
                            className={`ml-1.5 font-mono text-[10px] ${
                              isCurrent ? 'text-white/85' : 'text-[#71717A]'
                            }`}
                          >
                            {slot.bars === 0.5 ? '½c' : `${slot.bars}c`}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Expanded Sheet: Chord Diagrams + Editable Notes + Drum Binding */}
                {isExpanded && (
                  <div className="border-t border-[#E4E0D8] p-5 space-y-5">
                    <div>
                      <h3 className="text-xs font-semibold text-[#52525B] mb-3">
                        Acordes utilizados en esta canción (pulsa cualquiera para escucharlo)
                      </h3>
                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-6">
                        {uniqueChordIds.map((cid) => {
                          const c = getChordById(cid);
                          return (
                            <button
                              key={cid}
                              type="button"
                              onClick={() => audioEngine.strumChord(c.frets, 'down', 0.025, 1.7, 0.8)}
                              className="flex flex-col items-center rounded-xl border border-[#E4E0D8] bg-[#FAF9F6] p-2.5 hover:border-[#18181B] transition-colors"
                            >
                              <span className="font-mono text-xs font-semibold text-[#18181B]">
                                {c.shortName}
                              </span>
                              <span className="text-[10px] text-[#71717A] mb-1">
                                {c.notes.join(' · ')}
                              </span>
                              <ChordDiagram
                                frets={c.frets}
                                fingers={c.fingers}
                                root={c.root}
                                baseFret={c.baseFret}
                                barre={c.barre}
                                size="sm"
                              />
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 md:grid-cols-3 pt-2 border-t border-[#EFECE4]">
                      <div className="md:col-span-2">
                        <label className="block text-xs font-medium text-[#52525B] mb-1.5">
                          Notas de interpretación, letra o estructura
                        </label>
                        <textarea
                          rows={3}
                          value={song.notes}
                          onChange={(e) =>
                            onUpdateSong({
                              ...song,
                              notes: e.target.value,
                              updatedAt: new Date().toISOString(),
                            })
                          }
                          placeholder="Escribe aquí la letra, indicaciones de dinámica o punteos..."
                          className="w-full rounded-lg border border-[#E4E0D8] bg-[#FAF9F6] px-3 py-2 text-sm text-[#18181B] focus:border-[#18181B] focus:bg-white focus:outline-none"
                        />
                      </div>

                      <div className="space-y-3">
                        <div>
                          <label className="block text-xs font-medium text-[#52525B] mb-1.5">
                            Batería de acompañamiento
                          </label>
                          <select
                            value={song.linkedDrumId ?? ''}
                            onChange={(e) =>
                              onUpdateSong({
                                ...song,
                                linkedDrumId: e.target.value || undefined,
                                updatedAt: new Date().toISOString(),
                              })
                            }
                            className="w-full rounded-lg border border-[#E4E0D8] bg-[#FAF9F6] px-3 py-2 text-sm text-[#18181B] focus:border-[#18181B] focus:outline-none"
                          >
                            <option value="">Sin batería</option>
                            {drumPatterns.map((dp) => (
                              <option key={dp.id} value={dp.id}>
                                {dp.name} ({dp.mode} pasos)
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-[#52525B] mb-1">
                            Tempo de reproducción: <span className="font-mono font-semibold text-[#18181B]">{song.bpm} BPM</span>
                          </label>
                          <input
                            type="range"
                            min={50}
                            max={160}
                            value={song.bpm}
                            onChange={(e) =>
                              onUpdateSong({
                                ...song,
                                bpm: Number(e.target.value),
                                updatedAt: new Date().toISOString(),
                              })
                            }
                            className="w-full accent-[#C83E2B]"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
