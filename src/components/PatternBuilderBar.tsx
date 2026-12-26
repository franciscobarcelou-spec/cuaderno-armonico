import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  ChevronLeft,
  ChevronRight,
  Play,
  Repeat,
  RotateCw,
  Save,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import { PatternSlot, SavedDrumPattern, SavedSong, StrumPatternCode } from '../types/music';
import { STRUM_PATTERNS, getChordById } from '../data/guitarData';
import { getSuggestedKeyLabel } from '../lib/harmonyEngine';
import { audioEngine } from '../lib/audioEngine';
import { DRUM_ROWS } from '../data/drumData';

interface PatternBuilderBarProps {
  slots: PatternSlot[];
  rhythmCode: StrumPatternCode;
  bpm: number;
  songTitleDraft: string;
  drumPatterns: SavedDrumPattern[];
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

  const schedulePass = () => {
    if (!isPlayingRef.current || slots.length === 0) return;
    let offsetMs = 0;
    const beatMs = (60 / bpm) * 1000;
    const activeDrum = withDrumBacking
      ? drumPatterns.find((d) => d.id === linkedDrumId) ?? drumPatterns[0]
      : undefined;

    slots.forEach((slot, idx) => {
      const chord = getChordById(slot.chordId);
      const durationMs = slot.bars * 4 * beatMs;

      const t = window.setTimeout(() => {
        if (!isPlayingRef.current) return;
        setActiveSlotIdx(idx);
        onSelectChord(slot.chordId);
        audioEngine.playStrumBar(chord.frets, rhythmCode, bpm, slot.bars);

        // Optional synced drum groove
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

  const togglePlayback = () => {
    if (isPlaying) {
      stopPlayback();
      return;
    }
    if (slots.length === 0) return;
    isPlayingRef.current = true;
    setIsPlaying(true);
    schedulePass();
  };

  const moveSlot = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= slots.length) return;
    const next = [...slots];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    onChangeSlots(next);
  };

  const cycleBars = (index: number) => {
    const order: (0.5 | 1 | 2)[] = [1, 2, 0.5];
    const next = [...slots];
    const current = next[index].bars;
    next[index] = {
      ...next[index],
      bars: order[(order.indexOf(current) + 1) % order.length],
    };
    onChangeSlots(next);
  };

  const rotateSlots = () => {
    if (slots.length < 2) return;
    onChangeSlots([...slots.slice(1), slots[0]]);
  };

  const invertSlots = () => {
    if (slots.length < 2) return;
    onChangeSlots([...slots].reverse());
  };

  const handleConfirmSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (slots.length === 0) return;
    const title = songTitleDraft.trim() || `Patrón ${slots.map((s) => getChordById(s.chordId).shortName).slice(0, 4).join(' – ')}`;
    onSaveSong({
      title,
      keyLabel: getSuggestedKeyLabel(slots.map((s) => s.chordId)),
      style: songStyle.trim() || 'Acústico',
      bpm,
      rhythmCode,
      slots,
      notes: songNotes.trim(),
      linkedDrumId: linkedDrumId || undefined,
    });
    setShowSaveModal(false);
    setSongNotes('');
  };

  if (slots.length === 0) {
    return (
      <section className="rounded-xl border border-dashed border-[#D6D1C7] bg-white/70 p-5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-base font-semibold text-[#18181B]">
              Constructor de patrón de acordes
            </h2>
            <p className="text-xs text-[#52525B] mt-0.5">
              Pulsa <span className="font-medium text-[#18181B]">+ Integrar al patrón</span> en cualquier acorde o carga una progresión para armar tu canción y registrarla en la Fase 2.
            </p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="rounded-xl border border-[#18181B]/15 bg-white p-5 shadow-xs">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex flex-wrap items-baseline gap-2">
            <h2 className="font-display text-lg font-semibold text-[#18181B]">
              Patrón en construcción
            </h2>
            <span className="text-xs text-[#71717A] tabular-nums">
              {slots.length} {slots.length === 1 ? 'acorde' : 'acordes'} · {slots.reduce((a, b) => a + b.bars, 0)} compases
            </span>
          </div>
          <p className="text-xs text-[#52525B] mt-0.5">
            Rota, invierte, cambia la duración por acorde o guárdalo en el registro de canciones.
          </p>
        </div>

        {/* Transport & Transform Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={togglePlayback}
            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-medium text-white transition-colors whitespace-nowrap min-h-[40px] ${
              isPlaying ? 'bg-[#C83E2B] hover:bg-[#B23322]' : 'bg-[#18181B] hover:bg-[#27272A]'
            }`}
          >
            {isPlaying ? <Square className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            <span>{isPlaying ? 'Detener' : 'Reproducir patrón'}</span>
          </button>

          <button
            type="button"
            onClick={() => setLoopEnabled((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap min-h-[40px] ${
              loopEnabled
                ? 'border-[#18181B] bg-[#F3F1EC] text-[#18181B]'
                : 'border-[#E4E0D8] bg-white text-[#71717A]'
            }`}
            title="Repetir en bucle"
          >
            <Repeat className="h-3.5 w-3.5" />
            <span>Bucle</span>
          </button>

          <button
            type="button"
            onClick={rotateSlots}
            className="inline-flex items-center gap-1 rounded-lg border border-[#E4E0D8] bg-white px-3 py-2 text-xs font-medium text-[#3F3F46] hover:bg-[#F3F1EC] whitespace-nowrap min-h-[40px]"
            title="Rotar: empieza el patrón por el segundo acorde"
          >
            <RotateCw className="h-3.5 w-3.5" />
            <span>Rotar</span>
          </button>

          <button
            type="button"
            onClick={invertSlots}
            className="inline-flex items-center gap-1 rounded-lg border border-[#E4E0D8] bg-white px-3 py-2 text-xs font-medium text-[#3F3F46] hover:bg-[#F3F1EC] whitespace-nowrap min-h-[40px]"
            title="Invertir orden de los acordes"
          >
            <ArrowLeftRight className="h-3.5 w-3.5" />
            <span>Invertir</span>
          </button>

          <button
            type="button"
            onClick={() => {
              stopPlayback();
              onChangeSlots([]);
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-[#E4E0D8] bg-white px-3 py-2 text-xs font-medium text-[#71717A] hover:text-[#C83E2B] whitespace-nowrap min-h-[40px]"
            title="Vaciar patrón"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Limpiar</span>
          </button>

          <button
            type="button"
            onClick={() => setShowSaveModal(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#C83E2B] px-4 py-2 text-xs font-medium text-white hover:bg-[#B23322] transition-colors whitespace-nowrap min-h-[40px]"
          >
            <Save className="h-3.5 w-3.5" />
            <span>Guardar en canciones</span>
          </button>
        </div>
      </div>

      {/* Rhythm + BPM + Optional Drum Sync Row */}
      <div className="mt-4 flex flex-wrap items-center gap-4 border-y border-[#EFECE4] py-3 text-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-medium text-[#52525B]">Rasgueo:</span>
          {(Object.keys(STRUM_PATTERNS) as StrumPatternCode[]).map((code) => (
            <button
              key={code}
              type="button"
              onClick={() => {
                onChangeRhythm(code);
                onChangeBpm(STRUM_PATTERNS[code].defaultBpm);
              }}
              className={`rounded-md px-2.5 py-1 font-mono text-xs font-medium transition-colors ${
                rhythmCode === code
                  ? 'bg-[#18181B] text-white'
                  : 'bg-[#F3F1EC] text-[#52525B] hover:text-[#18181B]'
              }`}
              title={STRUM_PATTERNS[code].description}
            >
              {code} · {STRUM_PATTERNS[code].name}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2.5">
          <label htmlFor="pattern-bpm" className="font-medium text-[#52525B] whitespace-nowrap">
            Tempo: <span className="font-mono font-semibold text-[#18181B] tabular-nums">{bpm} BPM</span>
          </label>
          <input
            id="pattern-bpm"
            type="range"
            min={50}
            max={160}
            value={bpm}
            onChange={(e) => onChangeBpm(Number(e.target.value))}
            className="w-28 accent-[#C83E2B]"
          />
        </div>

        {drumPatterns.length > 0 && (
          <label className="inline-flex items-center gap-2 cursor-pointer text-[#52525B]">
            <input
              type="checkbox"
              checked={withDrumBacking}
              onChange={(e) => setWithDrumBacking(e.target.checked)}
              className="h-4 w-4 accent-[#C83E2B]"
            />
            <span>Acompañar con batería</span>
          </label>
        )}
      </div>

      {/* Horizontal Slot Strip */}
      <div className="mt-4 flex flex-wrap gap-2.5">
        {slots.map((slot, idx) => {
          const chord = getChordById(slot.chordId);
          const isActive = activeSlotIdx === idx;
          return (
            <div
              key={slot.uid}
              className={`flex flex-col justify-between rounded-xl border p-3 min-w-[126px] transition-all ${
                isActive
                  ? 'border-[#C83E2B] bg-[#C83E2B]/[0.06] ring-1 ring-[#C83E2B]'
                  : 'border-[#E4E0D8] bg-[#FAF9F6]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[10px] text-[#71717A] tabular-nums">
                  #{idx + 1}
                </span>
                <button
                  type="button"
                  onClick={() => onChangeSlots(slots.filter((s) => s.uid !== slot.uid))}
                  className="text-[#71717A] hover:text-[#C83E2B]"
                  aria-label={`Quitar ${chord.shortName}`}
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  onSelectChord(chord.id);
                  audioEngine.strumChord(chord.frets, 'down', 0.025, 1.5, 0.78);
                }}
                className="my-1.5 text-left"
              >
                <p className="font-mono text-base font-semibold text-[#18181B]">
                  {chord.shortName}
                </p>
                <p className="text-[11px] text-[#71717A] truncate">{chord.notes.join(' · ')}</p>
              </button>

              <div className="mt-1 flex items-center justify-between gap-1 pt-1.5 border-t border-[#E4E0D8]">
                <button
                  type="button"
                  onClick={() => cycleBars(idx)}
                  className="font-mono text-[11px] font-medium text-[#52525B] hover:text-[#18181B]"
                  title="Cambiar duración en compases (½, 1, 2)"
                >
                  {slot.bars === 0.5 ? '½ comp.' : `${slot.bars} comp.`}
                </button>
                <div className="flex items-center gap-0.5">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveSlot(idx, -1)}
                    className="rounded p-0.5 text-[#52525B] hover:bg-white disabled:opacity-30"
                    aria-label="Mover a la izquierda"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === slots.length - 1}
                    onClick={() => moveSlot(idx, 1)}
                    className="rounded p-0.5 text-[#52525B] hover:bg-white disabled:opacity-30"
                    aria-label="Mover a la derecha"
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Save Song Modal */}
      {showSaveModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="save-song-title"
        >
          <form
            onSubmit={handleConfirmSave}
            className="w-full max-w-lg rounded-2xl border border-[#E4E0D8] bg-[#FAF9F6] p-6 shadow-xl space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 id="save-song-title" className="font-display text-xl font-semibold text-[#18181B]">
                  Registrar canción creada
                </h3>
                <p className="text-xs text-[#52525B] mt-0.5">
                  Tu secuencia de {slots.length} acordes quedará guardada en la Fase 2 y se incluirá al exportar tu ZIP.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowSaveModal(false)}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-[#52525B] hover:bg-[#EAE6DE]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-[#3F3F46] mb-1">
                  Nombre de la canción o idea
                </label>
                <input
                  type="text"
                  required
                  value={songTitleDraft}
                  onChange={(e) => onChangeTitleDraft(e.target.value)}
                  placeholder="Ej. Amanecer en Do mayor"
                  className="w-full rounded-lg border border-[#D6D1C7] bg-white px-3.5 py-2.5 text-sm text-[#18181B] focus:border-[#18181B] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-[#3F3F46] mb-1">
                    Estilo o sensación
                  </label>
                  <input
                    type="text"
                    value={songStyle}
                    onChange={(e) => setSongStyle(e.target.value)}
                    placeholder="Ej. Indie acústico, Balada"
                    className="w-full rounded-lg border border-[#D6D1C7] bg-white px-3.5 py-2 text-sm text-[#18181B] focus:border-[#18181B] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#3F3F46] mb-1">
                    Ritmo de batería vinculado (opcional)
                  </label>
                  <select
                    value={linkedDrumId}
                    onChange={(e) => setLinkedDrumId(e.target.value)}
                    className="w-full rounded-lg border border-[#D6D1C7] bg-white px-3 py-2 text-sm text-[#18181B] focus:border-[#18181B] focus:outline-none"
                  >
                    <option value="">Sin batería vinculada</option>
                    {drumPatterns.map((dp) => (
                      <option key={dp.id} value={dp.id}>
                        {dp.name} ({dp.bpm} BPM)
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#3F3F46] mb-1">
                  Notas, letra o estructura (Intro / Estrofa / Coro)
                </label>
                <textarea
                  rows={3}
                  value={songNotes}
                  onChange={(e) => setSongNotes(e.target.value)}
                  placeholder="Anota ideas de melodía, letra o cambios de dinámica..."
                  className="w-full rounded-lg border border-[#D6D1C7] bg-white px-3.5 py-2 text-sm text-[#18181B] focus:border-[#18181B] focus:outline-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowSaveModal(false)}
                className="rounded-lg border border-[#D6D1C7] bg-white px-4 py-2.5 text-sm font-medium text-[#3F3F46] hover:bg-[#F3F1EC]"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#C83E2B] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#B23322]"
              >
                Guardar canción
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
};
