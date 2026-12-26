var e=`import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Eraser,
  Grid,
  Music,
  Play,
  Plus,
  Save,
  Square,
  Trash2,
  Volume2,
} from 'lucide-react';
import {
  DRUM_PRESETS,
  DRUM_ROWS,
  STEP_LABELS_12,
  STEP_LABELS_16,
  createEmptyDrumGrid,
} from '../data/drumData';
import {
  DrumInstrumentId,
  DrumStepValue,
  FreeStaffItem,
  SavedDrumPattern,
} from '../types/music';
import { audioEngine } from '../lib/audioEngine';

interface DrumStudioProps {
  savedPatterns: SavedDrumPattern[];
  onSavePattern: (pattern: SavedDrumPattern) => void;
  onDeletePattern: (id: string) => void;
}

const STAFF_Y_FOR_POS: Record<number, number> = {
  0: 14, // Crash (ledger line above)
  1: 22, // Hi-hat (above top line)
  2: 28, // Ride (line 5 top)
  3: 35, // Tom 1 (space 4)
  4: 42, // Tom 2 (line 4)
  5: 49, // Caja (space 3)
  6: 63, // Floor tom (space 2)
  7: 77, // Bombo (space 1)
  8: 92, // Hi-hat pedal / Otro (below staff)
};

export const DrumStudio: React.FC<DrumStudioProps> = ({
  savedPatterns,
  onSavePattern,
  onDeletePattern,
}) => {
  const [viewMode, setViewMode] = useState<'grid16' | 'grid12' | 'staff'>('grid16');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('Rock básico (corcheas)');
  const [bpm, setBpm] = useState(96);
  const [timeSignature, setTimeSignature] = useState('4/4');
  const [bars, setBars] = useState(1);
  const [otherLabel, setOtherLabel] = useState('Rimshot');
  const [otherSound, setOtherSound] = useState<'rimshot' | 'clap' | 'cowbell'>('rimshot');
  const [grid16, setGrid16] = useState<Record<DrumInstrumentId, DrumStepValue[]>>(() =>
    JSON.parse(JSON.stringify(DRUM_PRESETS[0].grid))
  );
  const [grid12, setGrid12] = useState<Record<DrumInstrumentId, DrumStepValue[]>>(() =>
    JSON.parse(JSON.stringify(DRUM_PRESETS[3].grid))
  );
  const [freeItems, setFreeItems] = useState<FreeStaffItem[]>([]);
  const [freeNotes, setFreeNotes] = useState('');
  const [freeSelectedInstrument, setFreeSelectedInstrument] = useState<DrumInstrumentId>('snare');
  const [saveToast, setSaveToast] = useState<string | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentStep, setCurrentStep] = useState<number | null>(null);
  const timerRef = useRef<number | null>(null);
  const stepRef = useRef(0);

  const activeMode: '16' | '12' = viewMode === 'grid12' ? '12' : '16';
  const activeGrid = activeMode === '16' ? grid16 : grid12;
  const setActiveGrid = activeMode === '16' ? setGrid16 : setGrid12;
  const stepLabels = activeMode === '16' ? STEP_LABELS_16 : STEP_LABELS_12;
  const stepCount = activeMode === '16' ? 16 : 12;
  const beatGroupSize = activeMode === '16' ? 4 : 3;

  // Keep refs updated for real-time audio loop edits without restarting playback
  const gridRef = useRef(activeGrid);
  gridRef.current = activeGrid;
  const bpmRef = useRef(bpm);
  bpmRef.current = bpm;
  const otherSoundRef = useRef(otherSound);
  otherSoundRef.current = otherSound;
  const stepCountRef = useRef(stepCount);
  stepCountRef.current = stepCount;

  const stopSequencer = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setIsPlaying(false);
    setCurrentStep(null);
  };

  useEffect(() => {
    return () => stopSequencer();
  }, []);

  const tickStep = () => {
    const step = stepRef.current % stepCountRef.current;
    setCurrentStep(step);
    const g = gridRef.current;

    for (const row of DRUM_ROWS) {
      const val = g[row.id]?.[step] ?? 0;
      if (val > 0) {
        audioEngine.playDrum(row.id, val === 2 ? 0.96 : 0.66, otherSoundRef.current);
      }
    }

    stepRef.current = (step + 1) % stepCountRef.current;
    const stepsPerBeat = stepCountRef.current / 4;
    const stepMs = (60 / bpmRef.current / stepsPerBeat) * 1000;
    timerRef.current = window.setTimeout(tickStep, stepMs);
  };

  const togglePlay = () => {
    if (isPlaying) {
      stopSequencer();
      return;
    }
    stepRef.current = 0;
    setIsPlaying(true);
    tickStep();
  };

  const toggleCell = (instrument: DrumInstrumentId, stepIdx: number) => {
    setActiveGrid((prev) => {
      const nextRow = [...prev[instrument]];
      const cur = nextRow[stepIdx];
      // Cycle: 0 (off) -> 1 (normal) -> 2 (acento) -> 0
      const nextVal: DrumStepValue = cur === 0 ? 1 : cur === 1 ? 2 : 0;
      nextRow[stepIdx] = nextVal;
      if (nextVal > 0 && !isPlaying) {
        audioEngine.playDrum(instrument, nextVal === 2 ? 0.96 : 0.66, otherSound);
      }
      return { ...prev, [instrument]: nextRow };
    });
  };

  const handleLoadPreset = (presetId: string) => {
    const preset = DRUM_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    stopSequencer();
    setEditingId(null);
    setName(preset.name);
    setBpm(preset.bpm);
    setTimeSignature(preset.timeSignature);
    if (preset.mode === '16') {
      setGrid16(JSON.parse(JSON.stringify(preset.grid)));
      setViewMode('grid16');
    } else {
      setGrid12(JSON.parse(JSON.stringify(preset.grid)));
      setViewMode('grid12');
    }
  };

  const handleClearGrid = () => {
    setActiveGrid(createEmptyDrumGrid(stepCount));
  };

  const handleSaveCurrentPattern = () => {
    const now = new Date().toISOString();
    const id = editingId ?? \`drum-\${Date.now()}\`;
    const payload: SavedDrumPattern = {
      id,
      name: name.trim() || \`Ritmo \${activeMode} pasos\`,
      bpm,
      timeSignature,
      bars,
      mode: activeMode,
      otherLabel: otherLabel.trim() || 'Otro',
      otherSound,
      grid: JSON.parse(JSON.stringify(activeGrid)),
      freeStaffItems: freeItems,
      freeNotes,
      createdAt: now,
      updatedAt: now,
    };
    onSavePattern(payload);
    setEditingId(id);
    setSaveToast('Ritmo guardado en tu biblioteca');
    window.setTimeout(() => setSaveToast(null), 2600);
  };

  const handleLoadSaved = (pattern: SavedDrumPattern) => {
    stopSequencer();
    setEditingId(pattern.id);
    setName(pattern.name);
    setBpm(pattern.bpm);
    setTimeSignature(pattern.timeSignature);
    setBars(pattern.bars);
    setOtherLabel(pattern.otherLabel);
    setOtherSound(pattern.otherSound);
    setFreeItems(pattern.freeStaffItems ?? []);
    setFreeNotes(pattern.freeNotes ?? '');
    if (pattern.mode === '16') {
      setGrid16(JSON.parse(JSON.stringify(pattern.grid)));
      setViewMode('grid16');
    } else {
      setGrid12(JSON.parse(JSON.stringify(pattern.grid)));
      setViewMode('grid12');
    }
  };

  const handleFreeStaffClick = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const xPct = Math.max(8, Math.min(95, ((e.clientX - rect.left) / rect.width) * 100));
    audioEngine.playDrum(freeSelectedInstrument, 0.85, otherSound);
    setFreeItems((prev) => [
      ...prev,
      {
        id: \`fs-\${Date.now()}-\${Math.random().toString(36).slice(2, 6)}\`,
        xPercent: xPct,
        instrument: freeSelectedInstrument,
        noteValue: 'eighth',
      },
    ]);
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-[var(--border-subtle)] pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-[var(--text-muted)]">
            Fase 3 · Cuaderno interactivo de ritmos de batería · Rellenable con audio real
          </p>
          <h1 className="mt-1 font-display text-2xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-3xl">
            Grillas de 16 y 12 pasos, pentagramas y guía rápida
          </h1>
        </div>

        {/* View Mode Switcher */}
        <div className="inline-flex flex-wrap items-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-1 self-start lg:self-auto">
          <button
            type="button"
            onClick={() => {
              stopSequencer();
              setViewMode('grid16');
              setTimeSignature('4/4');
            }}
            className={\`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap min-h-[40px] \${
              viewMode === 'grid16' ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs' : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }\`}
          >
            <Grid className="h-3.5 w-3.5" />
            <span>Grilla 16 pasos</span>
          </button>
          <button
            type="button"
            onClick={() => {
              stopSequencer();
              setViewMode('grid12');
              setTimeSignature('12/8');
            }}
            className={\`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap min-h-[40px] \${
              viewMode === 'grid12' ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs' : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }\`}
          >
            <Grid className="h-3.5 w-3.5" />
            <span>Grilla 12 pasos (Tresillos)</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('staff')}
            className={\`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap min-h-[40px] \${
              viewMode === 'staff' ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs' : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }\`}
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>Pentagramas y Guía</span>
          </button>
        </div>
      </div>

      {/* Main Transport + Editable Notebook Metadata Bar */}
      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12 items-end">
          <div className="md:col-span-4">
            <label className="block text-xs font-medium text-[var(--text-muted)] mb-1">
              Nombre del ritmo
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej. Groove estribillo"
              className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--text-primary)] focus:bg-[var(--bg-surface)] focus:outline-none"
            />
          </div>

          <div className="md:col-span-3">
            <label className="block text-xs font-medium text-[var(--text-muted)] mb-1">
              BPM: <span className="font-mono font-semibold text-[var(--text-primary)] tabular-nums">{bpm}</span>
            </label>
            <input
              type="range"
              min={45}
              max={190}
              value={bpm}
              onChange={(e) => setBpm(Number(e.target.value))}
              className="w-full accent-[var(--accent)]"
            />
          </div>

          <div className="grid grid-cols-2 gap-2 md:col-span-2">
            <div>
              <label className="block text-xs font-medium text-[var(--text-muted)] mb-1">Compás</label>
              <input
                type="text"
                value={timeSignature}
                onChange={(e) => setTimeSignature(e.target.value)}
                className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-2.5 py-2 font-mono text-xs text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-muted)] mb-1">Compases</label>
              <input
                type="number"
                min={1}
                max={16}
                value={bars}
                onChange={(e) => setBars(Math.max(1, Number(e.target.value)))}
                className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-2.5 py-2 font-mono text-xs text-[var(--text-primary)] tabular-nums"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 md:col-span-3 md:justify-end">
            <button
              type="button"
              onClick={togglePlay}
              className={\`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-medium text-white transition-colors whitespace-nowrap min-h-[40px] \${
                isPlaying ? 'bg-[var(--accent)] hover:bg-[#B23322]' : 'bg-[var(--accent)] hover:bg-[var(--accent-hover)]'
              }\`}
            >
              {isPlaying ? <Square className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              <span>{isPlaying ? 'Detener' : 'Escuchar'}</span>
            </button>

            <button
              type="button"
              onClick={handleSaveCurrentPattern}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#B23322] transition-colors whitespace-nowrap min-h-[40px]"
            >
              <Save className="h-3.5 w-3.5" />
              <span>Guardar</span>
            </button>
          </div>
        </div>

        {/* Presets & Clear Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EFECE4] pt-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-medium text-[var(--text-muted)] mr-1">Bases rápidas:</span>
            {DRUM_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleLoadPreset(preset.id)}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs font-medium text-[#3F3F46] hover:border-[var(--text-primary)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap"
              >
                {preset.name}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3">
            {saveToast && (
              <span className="text-xs font-medium text-emerald-700">{saveToast}</span>
            )}
            <button
              type="button"
              onClick={handleClearGrid}
              className="inline-flex items-center gap-1 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--accent)]"
            >
              <Eraser className="h-3.5 w-3.5" />
              <span>Vaciar grilla</span>
            </button>
          </div>
        </div>
      </div>

      {/* INTERACTIVE 16-STEP OR 12-STEP GRID SEQUENCER (Faithful to ritmos_bateria.pdf pages 2–4) */}
      {(viewMode === 'grid16' || viewMode === 'grid12') && (
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                {viewMode === 'grid16'
                  ? 'Grilla de ritmos · 16 pasos (semicorcheas en 4/4)'
                  : 'Grilla de ritmos · 12 pasos (tresillos, shuffle y 12/8)'}
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Un clic marca golpe normal · Segundo clic marca acento fuerte (rojo) · Tercer clic borra. Pulsa el nombre de cada pieza para probar su sonido.
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs text-[var(--text-muted)]">
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-3 w-3 rounded-[3px] bg-[var(--accent)]" />
                Golpe
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-3 w-3 rounded-[3px] bg-[var(--accent)]" />
                Acento
              </span>
            </div>
          </div>

          <div className="overflow-x-auto pb-2">
            <div className={viewMode === 'grid16' ? 'min-w-[760px]' : 'min-w-[620px]'}>
              {/* Subdivision Header Row */}
              <div className="flex items-center mb-1.5">
                <div className="w-40 shrink-0 pr-3 text-right text-[11px] font-medium text-[var(--text-muted)]">
                  Instrumento
                </div>
                <div
                  className="grid flex-1 gap-1"
                  style={{ gridTemplateColumns: \`repeat(\${stepCount}, minmax(0, 1fr))\` }}
                >
                  {stepLabels.map((lbl, idx) => {
                    const isDownbeat = idx % beatGroupSize === 0;
                    const isNow = currentStep === idx;
                    return (
                      <div
                        key={\`hdr-\${idx}\`}
                        className={\`text-center font-mono text-xs py-1 rounded transition-colors \${
                          isNow
                            ? 'bg-[var(--accent)] text-white font-semibold'
                            : isDownbeat
                            ? 'font-bold text-[var(--text-primary)]'
                            : 'text-[var(--text-muted)]'
                        }\`}
                      >
                        {lbl}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 10 Instrument Rows matching PDF */}
              <div className="space-y-1.5">
                {DRUM_ROWS.map((row) => {
                  const rowSteps = activeGrid[row.id];
                  return (
                    <div key={row.id} className="flex items-center">
                      {/* Row label / audition button */}
                      <div className="w-40 shrink-0 pr-3 flex items-center justify-end gap-1.5">
                        {row.id === 'other' ? (
                          <div className="flex items-center gap-1">
                            <input
                              type="text"
                              value={otherLabel}
                              onChange={(e) => setOtherLabel(e.target.value)}
                              className="w-20 rounded border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-1.5 py-1 text-right text-xs text-[var(--text-primary)]"
                              aria-label="Nombre de instrumento personalizado"
                            />
                            <select
                              value={otherSound}
                              onChange={(e) => setOtherSound(e.target.value as 'rimshot' | 'clap' | 'cowbell')}
                              className="rounded border border-[var(--border-strong)] bg-[var(--bg-surface)] px-1 py-1 text-[10px] text-[var(--text-muted)]"
                              aria-label="Sonido personalizado"
                            >
                              <option value="rimshot">Rim</option>
                              <option value="clap">Palma</option>
                              <option value="cowbell">Cenc.</option>
                            </select>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => audioEngine.playDrum(row.id, 0.85, otherSound)}
                            className="inline-flex items-center gap-1.5 text-right text-xs font-medium text-[#27272A] hover:text-[var(--accent)] transition-colors"
                          >
                            <span>{row.label}</span>
                            <Volume2 className="h-3 w-3 opacity-50" />
                          </button>
                        )}
                      </div>

                      {/* Step Cells */}
                      <div
                        className="grid flex-1 gap-1"
                        style={{ gridTemplateColumns: \`repeat(\${stepCount}, minmax(0, 1fr))\` }}
                      >
                        {rowSteps.map((val, stepIdx) => {
                          const beatGroup = Math.floor(stepIdx / beatGroupSize);
                          const isAltGroup = beatGroup % 2 === 1;
                          const isNow = currentStep === stepIdx;
                          return (
                            <button
                              key={\`\${row.id}-\${stepIdx}\`}
                              type="button"
                              onClick={() => toggleCell(row.id, stepIdx)}
                              aria-label={\`\${row.label}, paso \${stepLabels[stepIdx]}\`}
                              aria-pressed={val > 0}
                              className={\`h-9 rounded-[5px] border transition-all flex items-center justify-center \${
                                val === 2
                                  ? 'border-[var(--accent)] bg-[var(--accent)] text-white'
                                  : val === 1
                                  ? 'border-[var(--text-primary)] bg-[var(--accent)] text-white'
                                  : isAltGroup
                                  ? 'border-[#D4D0C8] bg-[#E8E5DD] hover:border-[var(--text-muted)]'
                                  : 'border-[var(--border-subtle)] bg-[#F5F3EE] hover:border-[var(--text-muted)]'
                              } \${isNow ? 'ring-2 ring-[var(--accent)] ring-offset-1' : ''}\`}
                            >
                              {val === 2 && <span className="font-mono text-[10px] font-bold">›</span>}
                              {val === 1 && (
                                <span className="h-1.5 w-1.5 rounded-full bg-[var(--bg-surface)]/85" />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* STAFF NOTATION + QUICK GUIDE VIEW (Faithful to ritmos_bateria.pdf pages 1, 5, 6, 7) */}
      {viewMode === 'staff' && (
        <div className="space-y-6">
          {/* 1. Guía rápida (Page 1 of PDF) */}
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-5">
            <div>
              <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                Guía rápida · Dónde va cada pieza en el pentagrama
              </h2>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                Cruz (×) = platillos / hi-hat · Óvalo (●) = tambores. Haz clic en cada figura para escucharla.
              </p>
            </div>

            <div className="overflow-x-auto">
              <svg viewBox="0 0 820 132" className="w-full min-w-[640px] h-auto select-none">
                {/* 5 staff lines */}
                {[28, 42, 56, 70, 84].map((y) => (
                  <line key={y} x1="20" y1={y} x2="800" y2={y} stroke="#27272A" strokeWidth="1.2" />
                ))}
                {/* Percussion Clef */}
                <rect x="34" y="42" width="5" height="28" fill="var(--text-primary)" />
                <rect x="43" y="42" width="5" height="28" fill="var(--text-primary)" />

                {[
                  { id: 'other' as DrumInstrumentId, label: 'Hi-hat pedal', x: 110, pos: 8, sym: 'x' },
                  { id: 'kick' as DrumInstrumentId, label: 'Bombo', x: 192, pos: 7, sym: 'o' },
                  { id: 'floorTom' as DrumInstrumentId, label: 'Floor tom', x: 274, pos: 6, sym: 'o' },
                  { id: 'snare' as DrumInstrumentId, label: 'Caja', x: 356, pos: 5, sym: 'o' },
                  { id: 'tom2' as DrumInstrumentId, label: 'Tom 2', x: 438, pos: 4, sym: 'o' },
                  { id: 'tom1' as DrumInstrumentId, label: 'Tom 1', x: 520, pos: 3, sym: 'o' },
                  { id: 'ride' as DrumInstrumentId, label: 'Ride', x: 602, pos: 2, sym: 'x' },
                  { id: 'hihatClosed' as DrumInstrumentId, label: 'Hi-hat', x: 684, pos: 1, sym: 'x' },
                  { id: 'crash' as DrumInstrumentId, label: 'Crash', x: 760, pos: 0, sym: 'x' },
                ].map((item) => {
                  const cy = STAFF_Y_FOR_POS[item.pos];
                  return (
                    <g
                      key={item.label}
                      onClick={() => audioEngine.playDrum(item.id, 0.85, otherSound)}
                      className="cursor-pointer group"
                    >
                      {item.pos === 0 && (
                        <line x1={item.x - 12} y1={cy} x2={item.x + 12} y2={cy} stroke="#27272A" strokeWidth="1.2" />
                      )}
                      {item.sym === 'x' ? (
                        <g stroke="var(--text-primary)" strokeWidth="2.2" className="group-hover:stroke-[var(--accent)]">
                          <line x1={item.x - 6} y1={cy - 6} x2={item.x + 6} y2={cy + 6} />
                          <line x1={item.x + 6} y1={cy - 6} x2={item.x - 6} y2={cy + 6} />
                        </g>
                      ) : (
                        <ellipse
                          cx={item.x}
                          cy={cy}
                          rx="7.5"
                          ry="5.5"
                          fill="var(--text-primary)"
                          className="group-hover:fill-[var(--accent)]"
                        />
                      )}
                      <text
                        x={item.x}
                        y="118"
                        textAnchor="middle"
                        fontSize="11"
                        fill="#52525B"
                        fontFamily="DM Sans, sans-serif"
                      >
                        {item.label}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            {/* Rhythmic Figure Equivalence */}
            <div className="grid grid-cols-2 gap-3 border-t border-[#EFECE4] pt-4 sm:grid-cols-4 text-xs">
              <div className="rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] p-3">
                <p className="font-semibold text-[var(--text-primary)]">Negra (1/4)</p>
                <p className="text-[var(--text-muted)] mt-0.5">4 pasos en grilla de 16</p>
                <p className="font-mono text-[11px] text-[var(--text-muted)] mt-1">1 · 2 · 3 · 4</p>
              </div>
              <div className="rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] p-3">
                <p className="font-semibold text-[var(--text-primary)]">Corcheas (1/8)</p>
                <p className="text-[var(--text-muted)] mt-0.5">2 pasos c/u en grilla de 16</p>
                <p className="font-mono text-[11px] text-[var(--text-muted)] mt-1">1 &amp; 2 &amp; 3 &amp; 4 &amp;</p>
              </div>
              <div className="rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] p-3">
                <p className="font-semibold text-[var(--text-primary)]">Semicorcheas (1/16)</p>
                <p className="text-[var(--text-muted)] mt-0.5">1 paso c/u en grilla de 16</p>
                <p className="font-mono text-[11px] text-[var(--text-muted)] mt-1">1 e &amp; a 2 e &amp; a...</p>
              </div>
              <div className="rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] p-3">
                <p className="font-semibold text-[var(--text-primary)]">Tresillo de corcheas</p>
                <p className="text-[var(--text-muted)] mt-0.5">Grilla de 12 pasos (6/8 · 12/8)</p>
                <p className="font-mono text-[11px] text-[var(--text-muted)] mt-1">1 la li 2 la li...</p>
              </div>
            </div>
          </div>

          {/* 2. Pentagrama en vivo con guía de conteo (Pages 5–6 of PDF) */}
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-3">
            <div>
              <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                Pentagrama con guía de conteo (transcripción en vivo de tu grilla de 16 pasos)
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Cada nota que marcas en la grilla aparece aquí automáticamente en su línea exacta del pentagrama.
              </p>
            </div>

            <div className="overflow-x-auto">
              <svg viewBox="0 0 860 130" className="w-full min-w-[680px] h-auto select-none">
                {[28, 42, 56, 70, 84].map((y) => (
                  <line key={y} x1="20" y1={y} x2="840" y2={y} stroke="#27272A" strokeWidth="1.2" />
                ))}
                <rect x="34" y="42" width="5" height="28" fill="var(--text-primary)" />
                <rect x="43" y="42" width="5" height="28" fill="var(--text-primary)" />
                <line x1="76" y1="28" x2="76" y2="84" stroke="#27272A" strokeWidth="1.5" />
                <line x1="840" y1="28" x2="840" y2="84" stroke="#27272A" strokeWidth="2.5" />

                {STEP_LABELS_16.map((lbl, idx) => {
                  const x = 104 + idx * 46;
                  const isDown = idx % 4 === 0;
                  const isNow = currentStep === idx;
                  return (
                    <g key={\`st-\${idx}\`}>
                      <line
                        x1={x}
                        y1="14"
                        x2={x}
                        y2="96"
                        stroke={isNow ? 'var(--accent)' : isDown ? '#A1A1AA' : 'var(--border-subtle)'}
                        strokeDasharray={isDown ? undefined : '2 3'}
                        strokeWidth={isNow ? 2 : 1}
                      />
                      <text
                        x={x}
                        y="118"
                        textAnchor="middle"
                        fontSize="11"
                        fontFamily="IBM Plex Mono, monospace"
                        fontWeight={isDown || isNow ? 700 : 400}
                        fill={isNow ? 'var(--accent)' : isDown ? 'var(--text-primary)' : 'var(--text-muted)'}
                      >
                        {lbl}
                      </text>

                      {/* Render hits from grid16 */}
                      {DRUM_ROWS.map((row) => {
                        const v = grid16[row.id][idx];
                        if (!v) return null;
                        const cy = STAFF_Y_FOR_POS[row.staffPosition];
                        const color = v === 2 ? 'var(--accent)' : 'var(--text-primary)';
                        return (
                          <g key={\`\${row.id}-\${idx}\`}>
                            {row.staffPosition === 0 && (
                              <line x1={x - 10} y1={cy} x2={x + 10} y2={cy} stroke={color} strokeWidth="1.2" />
                            )}
                            {row.symbol === 'x' ? (
                              <g stroke={color} strokeWidth="2">
                                <line x1={x - 5} y1={cy - 5} x2={x + 5} y2={cy + 5} />
                                <line x1={x + 5} y1={cy - 5} x2={x - 5} y2={cy + 5} />
                              </g>
                            ) : (
                              <ellipse cx={x} cy={cy} rx="6.5" ry="4.8" fill={color} />
                            )}
                          </g>
                        );
                      })}
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>

          {/* 3. Pentagrama libre para fills e ideas sueltas (Page 7 of PDF) */}
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                  Pentagrama libre para fills e ideas sueltas
                </h2>
                <p className="text-xs text-[var(--text-muted)]">
                  Sin compás ni grilla fija: elige una pieza y haz clic en cualquier punto del pentagrama para anotar un fill.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={freeSelectedInstrument}
                  onChange={(e) => setFreeSelectedInstrument(e.target.value as DrumInstrumentId)}
                  className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)]"
                >
                  {DRUM_ROWS.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.id === 'other' ? otherLabel : r.label} ({r.symbol === 'x' ? '×' : '●'})
                    </option>
                  ))}
                </select>
                {freeItems.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setFreeItems([])}
                    className="rounded-lg border border-[var(--border-subtle)] px-2.5 py-1.5 text-xs text-[var(--text-muted)] hover:text-[var(--accent)]"
                  >
                    Limpiar notas
                  </button>
                )}
              </div>
            </div>

            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
              <svg
                viewBox="0 0 820 112"
                onClick={handleFreeStaffClick}
                className="w-full h-28 cursor-crosshair select-none"
              >
                {[28, 42, 56, 70, 84].map((y) => (
                  <line key={y} x1="16" y1={y} x2="804" y2={y} stroke="#27272A" strokeWidth="1.2" />
                ))}
                <rect x="28" y="42" width="5" height="28" fill="var(--text-primary)" />
                <rect x="37" y="42" width="5" height="28" fill="var(--text-primary)" />

                {freeItems.map((item) => {
                  const spec = DRUM_ROWS.find((r) => r.id === item.instrument) ?? DRUM_ROWS[7];
                  const cx = (item.xPercent / 100) * 820;
                  const cy = STAFF_Y_FOR_POS[spec.staffPosition];
                  return (
                    <g key={item.id}>
                      {spec.symbol === 'x' ? (
                        <g stroke="var(--accent)" strokeWidth="2.2">
                          <line x1={cx - 5.5} y1={cy - 5.5} x2={cx + 5.5} y2={cy + 5.5} />
                          <line x1={cx + 5.5} y1={cy - 5.5} x2={cx - 5.5} y2={cy + 5.5} />
                        </g>
                      ) : (
                        <ellipse cx={cx} cy={cy} rx="6.8" ry="5" fill="var(--text-primary)" />
                      )}
                    </g>
                  );
                })}
              </svg>
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--text-muted)] mb-1">
                Nota de fill / dinámica:
              </label>
              <input
                type="text"
                value={freeNotes}
                onChange={(e) => setFreeNotes(e.target.value)}
                placeholder="Ej. Redoble en Tom 1 → Tom 2 → Floor tom entrando al coro..."
                className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--text-primary)] focus:bg-[var(--bg-surface)] focus:outline-none"
              />
            </div>
          </div>
        </div>
      )}

      {/* Saved Drum Patterns Library */}
      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
              Tus ritmos guardados
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Todos los ritmos guardados aquí quedan disponibles para vincularse a tus canciones de la Fase 2.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setEditingId(null);
              setName('Nuevo ritmo personalizado');
              handleClearGrid();
            }}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent)] hover:underline"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Crear ritmo en blanco</span>
          </button>
        </div>

        {savedPatterns.length === 0 ? (
          <p className="text-sm text-[var(--text-muted)] py-3">
            Aún no has guardado ritmos propios. Marca la grilla arriba y pulsa &ldquo;Guardar&rdquo;.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {savedPatterns.map((pattern) => {
              const isSelected = editingId === pattern.id;
              return (
                <div
                  key={pattern.id}
                  className={\`flex items-center justify-between gap-3 rounded-xl border p-3.5 transition-colors \${
                    isSelected
                      ? 'border-[var(--accent)] bg-[var(--bg-canvas)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)]/60 hover:border-[#A1A1AA]'
                  }\`}
                >
                  <button
                    type="button"
                    onClick={() => handleLoadSaved(pattern)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <p className="text-sm font-semibold text-[var(--text-primary)] truncate">{pattern.name}</p>
                    <p className="text-xs text-[var(--text-muted)] font-mono tabular-nums mt-0.5">
                      {pattern.bpm} BPM · {pattern.timeSignature} · {pattern.mode} pasos
                    </p>
                  </button>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleLoadSaved(pattern)}
                      className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
                    >
                      Abrir
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeletePattern(pattern.id)}
                      className="flex h-8 w-8 items-center justify-center rounded-md text-[var(--text-muted)] hover:text-[var(--accent)]"
                      aria-label={\`Eliminar \${pattern.name}\`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
`;export{e as default};