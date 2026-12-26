var e=`import React, { useState } from 'react';
import {
  AccidentalPreference,
  NotationSystem,
  NoteIndex,
  TuningId,
} from '../types/music';
import { getNoteDict, getTuningById, resolveUseFlat } from '../lib/musicTheory';
import { audioEngine } from '../lib/audioEngine';

interface FretboardMapProps {
  title: string;
  subtitle?: string;
  root: NoteIndex;
  scalePitchClasses: NoteIndex[];
  blueNotePitchClass?: NoteIndex;
  chordTonePitchClasses?: NoteIndex[];
  highlightBox?: [number, number];
  preferFlat?: boolean;
  notation?: NotationSystem;
  accidentalPref?: AccidentalPreference;
  tuningId?: TuningId;
  maxFret?: 12 | 24;
}

const FRET_MARKERS = [3, 5, 7, 9, 12, 15, 17, 19, 21, 24];

export const FretboardMap: React.FC<FretboardMapProps> = ({
  title,
  subtitle,
  root,
  scalePitchClasses,
  blueNotePitchClass,
  chordTonePitchClasses,
  highlightBox,
  preferFlat = false,
  notation = 'spanish',
  accidentalPref = 'auto',
  tuningId = 'standard',
  maxFret = 12,
}) => {
  const [activeNoteKey, setActiveNoteKey] = useState<string | null>(null);
  const tuning = getTuningById(tuningId);
  const useFlat = resolveUseFlat(root, preferFlat, accidentalPref);
  const dict = getNoteDict(notation, useFlat);
  const flatDict = getNoteDict(notation, true);

  // Display strings top-to-bottom: high string (5) down to low string (0)
  const displayStrings = [5, 4, 3, 2, 1, 0].map((idx) => ({
    idx,
    label: tuning.stringLabels[idx],
  }));

  const scaleSet = new Set(scalePitchClasses);
  const chordToneSet = chordTonePitchClasses ? new Set(chordTonePitchClasses) : null;

  const handleNoteClick = (stringIdx: number, fret: number) => {
    audioEngine.pluckString(stringIdx, fret, 0, 1.35, 0.85, tuning.midi);
    const key = \`\${stringIdx}-\${fret}\`;
    setActiveNoteKey(key);
    window.setTimeout(() => {
      setActiveNoteKey((prev) => (prev === key ? null : prev));
    }, 360);
  };

  const totalCols = maxFret + 1;
  const frets = Array.from({ length: totalCols }, (_, i) => i);
  const minWidthPx = maxFret === 24 ? 1280 : 700;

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
              Nota blue ({flatDict[blueNotePitchClass]})
            </span>
          )}
        </div>
      </div>

      <div className="overflow-x-auto pb-1">
        <div style={{ minWidth: \`\${minWidthPx}px\` }}>
          <div className="relative rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-3">
            {/* Highlight box range */}
            {highlightBox && (
              <div
                className="pointer-events-none absolute top-1 bottom-7 rounded-md border border-[var(--accent)]/30 bg-[var(--accent)]/[0.05]"
                style={{
                  left: \`calc(38px + (\${highlightBox[0]} / \${totalCols}) * (100% - 46px))\`,
                  width: \`calc(((\${highlightBox[1] - highlightBox[0] + 1}) / \${totalCols}) * (100% - 46px))\`,
                }}
              />
            )}

            {/* Strings grid */}
            <div className="relative space-y-0">
              {displayStrings.map((str, rowIdx) => (
                <div key={str.idx} className="relative flex items-center h-8">
                  {/* String name */}
                  <div className="w-8 shrink-0 text-center font-mono text-[11px] font-semibold text-[var(--text-muted)]">
                    {str.label}
                  </div>

                  {/* Fret slots */}
                  <div
                    className="relative grid flex-1 items-center h-full"
                    style={{ gridTemplateColumns: \`repeat(\${totalCols}, minmax(0, 1fr))\` }}
                  >
                    {/* Continuous string horizontal wire */}
                    <div
                      className="pointer-events-none absolute left-0 right-0 bg-[var(--string-metal)]/45"
                      style={{ height: \`\${1 + rowIdx * 0.25}px\` }}
                    />

                    {frets.map((fret) => {
                      const pc = ((tuning.midi[str.idx] + fret) % 12) as NoteIndex;
                      const isRoot = pc === root;
                      const isBlue = blueNotePitchClass !== undefined && pc === blueNotePitchClass;
                      const inScale = scaleSet.has(pc);
                      const isChordTone = chordToneSet ? chordToneSet.has(pc) : false;
                      const show = inScale || isBlue;
                      const key = \`\${str.idx}-\${fret}\`;
                      const isActive = activeNoteKey === key;

                      return (
                        <div
                          key={fret}
                          className={\`relative flex h-full items-center justify-center \${
                            fret === 0
                              ? 'border-r-[3px] border-[var(--text-primary)]'
                              : fret === 12 || fret === 24
                              ? 'border-r-2 border-[var(--accent)]/40'
                              : 'border-r border-[var(--fret-wire)]'
                          }\`}
                        >
                          {show && (
                            <button
                              type="button"
                              onClick={() => handleNoteClick(str.idx, fret)}
                              title={\`Cuerda \${str.label}, traste \${fret}: \${dict[pc]}\`}
                              className={\`relative z-10 flex h-6 min-w-6 px-1 items-center justify-center rounded-full font-mono text-[10px] font-semibold transition-transform active:scale-90 \${
                                isActive ? 'scale-125 ring-2 ring-[var(--accent)]/40' : 'hover:scale-110'
                              } \${
                                isRoot
                                  ? 'bg-[var(--accent)] text-white'
                                  : isBlue
                                  ? 'border-2 border-[var(--accent)] bg-[var(--bg-surface)] text-[var(--accent)]'
                                  : isChordTone
                                  ? 'bg-[var(--text-primary)] text-[var(--bg-surface)]'
                                  : 'border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
                              }\`}
                            >
                              {isBlue ? flatDict[pc] : dict[pc]}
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
              <div className="w-8 shrink-0" />
              <div
                className="grid flex-1"
                style={{ gridTemplateColumns: \`repeat(\${totalCols}, minmax(0, 1fr))\` }}
              >
                {frets.map((fret) => (
                  <div
                    key={\`num-\${fret}\`}
                    className={\`text-center font-mono text-[11px] tabular-nums \${
                      FRET_MARKERS.includes(fret)
                        ? 'font-semibold text-[var(--text-primary)]'
                        : 'text-[var(--text-muted)]'
                    }\`}
                  >
                    {fret}
                  </div>
                ))}
              </div>
            </div>
          </div>
          <p className="mt-2 text-xs text-[var(--text-muted)]">
            Toca cualquier nota del mástil ({tuning.name} · 0–{maxFret} trastes) para escuchar su altura real.
          </p>
        </div>
      </div>
    </div>
  );
};
`;export{e as default};