import React, { useState } from 'react';
import { NoteIndex } from '../types/music';
import { NOTE_NAMES_FLAT, NOTE_NAMES_SHARP } from '../data/guitarData';
import { OPEN_STRING_MIDI, audioEngine } from '../lib/audioEngine';

interface FretboardMapProps {
  title: string;
  subtitle?: string;
  root: NoteIndex;
  scalePitchClasses: NoteIndex[];
  blueNotePitchClass?: NoteIndex;
  chordTonePitchClasses?: NoteIndex[];
  highlightBox?: [number, number];
  preferFlat?: boolean;
}

// Display strings top-to-bottom: e (5), B (4), G (3), D (2), A (1), E (0) — matching the PDF!
const DISPLAY_STRINGS = [
  { idx: 5, label: 'e' },
  { idx: 4, label: 'B' },
  { idx: 3, label: 'G' },
  { idx: 2, label: 'D' },
  { idx: 1, label: 'A' },
  { idx: 0, label: 'E' },
];

const FRET_MARKERS = [3, 5, 7, 9, 12];

export const FretboardMap: React.FC<FretboardMapProps> = ({
  title,
  subtitle,
  root,
  scalePitchClasses,
  blueNotePitchClass,
  chordTonePitchClasses,
  highlightBox,
  preferFlat = false,
}) => {
  const [activeNoteKey, setActiveNoteKey] = useState<string | null>(null);
  const dict = preferFlat || [1, 3, 5, 8, 10].includes(root) ? NOTE_NAMES_FLAT : NOTE_NAMES_SHARP;

  const scaleSet = new Set(scalePitchClasses);
  const chordToneSet = chordTonePitchClasses ? new Set(chordTonePitchClasses) : null;

  const handleNoteClick = (stringIdx: number, fret: number) => {
    audioEngine.pluckString(stringIdx, fret, 0, 1.35, 0.85);
    const key = `${stringIdx}-${fret}`;
    setActiveNoteKey(key);
    window.setTimeout(() => {
      setActiveNoteKey((prev) => (prev === key ? null : prev));
    }, 360);
  };

  const frets = Array.from({ length: 13 }, (_, i) => i);

  return (
    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h3 className="font-display text-base font-semibold text-[var(--text-primary)]">{title}</h3>
          {subtitle && <p className="text-xs text-[var(--text-muted)] mt-0.5">{subtitle}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--text-muted)]">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-[var(--accent)]" />
            Tónica ({dict[root]})
          </span>
          {chordToneSet && (
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-full bg-[var(--text-primary)]" />
              Notas del acorde
            </span>
          )}
          {blueNotePitchClass !== undefined && (
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-full border-2 border-[var(--accent)] bg-[var(--bg-surface)]" />
              Nota blue ({NOTE_NAMES_FLAT[blueNotePitchClass]})
            </span>
          )}
        </div>
      </div>

      <div className="overflow-x-auto pb-1">
        <div className="min-w-[700px]">
          <div className="relative rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-3">
            {/* Highlight box range */}
            {highlightBox && (
              <div
                className="pointer-events-none absolute top-1 bottom-7 rounded-md border border-[var(--accent)]/30 bg-[var(--accent)]/[0.05]"
                style={{
                  left: `calc(34px + (${highlightBox[0]} / 13) * (100% - 42px))`,
                  width: `calc(((${highlightBox[1] - highlightBox[0] + 1}) / 13) * (100% - 42px))`,
                }}
              />
            )}

            {/* Strings grid */}
            <div className="relative space-y-0">
              {DISPLAY_STRINGS.map((str, rowIdx) => (
                <div key={str.idx} className="relative flex items-center h-8">
                  {/* String name */}
                  <div className="w-7 shrink-0 text-center font-mono text-xs font-semibold text-[var(--text-muted)]">
                    {str.label}
                  </div>

                  {/* Fret slots */}
                  <div className="relative grid flex-1 grid-cols-13 items-center h-full">
                    {/* Continuous string horizontal wire */}
                    <div
                      className="pointer-events-none absolute left-0 right-0 bg-[#27272A]/45"
                      style={{ height: `${1 + rowIdx * 0.25}px` }}
                    />

                    {frets.map((fret) => {
                      const pc = ((OPEN_STRING_MIDI[str.idx] + fret) % 12) as NoteIndex;
                      const isRoot = pc === root;
                      const isBlue = blueNotePitchClass !== undefined && pc === blueNotePitchClass;
                      const inScale = scaleSet.has(pc);
                      const isChordTone = chordToneSet ? chordToneSet.has(pc) : false;
                      const show = inScale || isBlue;
                      const key = `${str.idx}-${fret}`;
                      const isActive = activeNoteKey === key;

                      return (
                        <div
                          key={fret}
                          className={`relative flex h-full items-center justify-center ${
                            fret === 0
                              ? 'border-r-[3px] border-[var(--text-primary)]'
                              : 'border-r border-[#D6D1C7]'
                          }`}
                        >
                          {show && (
                            <button
                              type="button"
                              onClick={() => handleNoteClick(str.idx, fret)}
                              title={`Cuerda ${str.label}, traste ${fret}: ${dict[pc]}`}
                              className={`relative z-10 flex h-6 min-w-6 px-1 items-center justify-center rounded-full font-mono text-[10px] font-semibold transition-transform active:scale-90 ${
                                isActive ? 'scale-125 ring-2 ring-[var(--accent)]/40' : 'hover:scale-110'
                              } ${
                                isRoot
                                  ? 'bg-[var(--accent)] text-white'
                                  : isBlue
                                  ? 'border-2 border-[var(--accent)] bg-[var(--bg-surface)] text-[var(--accent)]'
                                  : isChordTone
                                  ? 'bg-[var(--text-primary)] text-white'
                                  : 'border border-[#27272A]/70 bg-[var(--bg-surface)] text-[var(--text-primary)]'
                              }`}
                            >
                              {isBlue ? NOTE_NAMES_FLAT[pc] : dict[pc]}
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            {/* Fret numbers row */}
            <div className="mt-2 flex items-center">
              <div className="w-7 shrink-0" />
              <div className="grid flex-1 grid-cols-13">
                {frets.map((fret) => (
                  <div
                    key={`num-${fret}`}
                    className={`text-center font-mono text-[11px] tabular-nums ${
                      FRET_MARKERS.includes(fret) ? 'font-semibold text-[var(--text-primary)]' : 'text-[var(--text-muted)]'
                    }`}
                  >
                    {fret}
                  </div>
                ))}
              </div>
            </div>
          </div>
          <p className="mt-2 text-xs text-[var(--text-muted)]">
            Toca cualquier nota del mástil para escuchar su altura real y verificar tu afinación.
          </p>
        </div>
      </div>
    </div>
  );
};
