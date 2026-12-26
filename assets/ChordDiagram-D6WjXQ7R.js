var e=`import React from 'react';
import { ChordBarre, NoteIndex, TuningId } from '../types/music';
import { getTuningById } from '../lib/musicTheory';
import { audioEngine } from '../lib/audioEngine';

interface ChordDiagramProps {
  frets: (number | null)[];
  fingers: (number | null)[];
  root: NoteIndex;
  baseFret?: number;
  barre?: ChordBarre;
  tuningId?: TuningId;
  size?: 'sm' | 'md' | 'lg';
  interactiveStrings?: boolean;
  onStringPluck?: (stringIdx: number, fret: number) => void;
}

export const ChordDiagram: React.FC<ChordDiagramProps> = ({
  frets,
  fingers,
  root,
  baseFret = 1,
  barre,
  tuningId = 'standard',
  size = 'md',
  interactiveStrings = false,
  onStringPluck,
}) => {
  const tuning = getTuningById(tuningId);
  const nonZero = frets.filter((f): f is number => f !== null && f > 0);
  const maxFret = nonZero.length > 0 ? Math.max(...nonZero) : baseFret;
  const fretCount = Math.min(5, Math.max(4, maxFret - baseFret + 1));

  const width = size === 'lg' ? 224 : size === 'md' ? 152 : 118;
  const baseHeight = size === 'lg' ? 236 : size === 'md' ? 162 : 130;
  const height = fretCount === 5 ? Math.round(baseHeight * 1.15) : baseHeight;

  const leftPad = size === 'lg' ? 38 : size === 'md' ? 26 : 20;
  const rightPad = size === 'lg' ? 22 : 16;
  const topPad = size === 'lg' ? 32 : size === 'md' ? 24 : 20;
  const bottomPad = size === 'lg' ? 28 : 22;

  const gridW = width - leftPad - rightPad;
  const gridH = height - topPad - bottomPad;
  const stringGap = gridW / 5;
  const fretGap = gridH / fretCount;
  const dotRadius = size === 'lg' ? 11.2 : size === 'md' ? 7.6 : 6.0;

  const isRootAt = (sIdx: number, fret: number): boolean => {
    return (tuning.midi[sIdx] + fret) % 12 === root;
  };

  const handlePluck = (sIdx: number) => {
    if (!interactiveStrings) return;
    const f = frets[sIdx];
    if (f !== null && f !== undefined) {
      audioEngine.pluckString(sIdx, f, 0, 1.5, 0.85, tuning.midi);
      onStringPluck?.(sIdx, f);
    }
  };

  const fretRows = Array.from({ length: fretCount + 1 }, (_, i) => i);

  return (
    <svg
      viewBox={\`0 0 \${width} \${height}\`}
      width={width}
      height={height}
      className="select-none overflow-visible"
      role="img"
      aria-label="Diagrama de acorde de guitarra"
    >
      {/* Nut or top fret line */}
      {baseFret === 1 ? (
        <rect
          x={leftPad - 1}
          y={topPad - 3}
          width={gridW + 2}
          height={4.5}
          rx={1}
          fill="var(--text-primary)"
        />
      ) : (
        <line
          x1={leftPad}
          y1={topPad}
          x2={leftPad + gridW}
          y2={topPad}
          stroke="var(--text-muted)"
          strokeWidth={1.5}
        />
      )}

      {/* Fret lines and fret numbers */}
      {fretRows.map((row) => {
        const y = topPad + row * fretGap;
        return (
          <g key={\`fret-\${row}\`}>
            {row > 0 && (
              <line
                x1={leftPad}
                y1={y}
                x2={leftPad + gridW}
                y2={y}
                stroke="var(--fret-wire)"
                strokeWidth={row === fretCount ? 1.4 : 1.1}
              />
            )}
            {row < fretCount && (
              <text
                x={leftPad - (size === 'lg' ? 14 : 10)}
                y={y + fretGap * 0.62}
                textAnchor="end"
                fontSize={size === 'lg' ? 11 : size === 'md' ? 9 : 8}
                fontFamily="IBM Plex Mono, monospace"
                fill="var(--text-muted)"
              >
                {baseFret + row}
              </text>
            )}
          </g>
        );
      })}

      {/* Strings */}
      {tuning.stringLabels.map((label, sIdx) => {
        const x = leftPad + sIdx * stringGap;
        const fret = frets[sIdx];
        const isMuted = fret === null || fret === undefined;
        const isOpen = fret === 0;
        const openIsRoot = isOpen && isRootAt(sIdx, 0);

        return (
          <g
            key={\`str-\${sIdx}\`}
            onClick={() => handlePluck(sIdx)}
            className={interactiveStrings && !isMuted ? 'cursor-pointer group' : ''}
          >
            {interactiveStrings && !isMuted && (
              <rect
                x={x - stringGap / 2}
                y={topPad - 18}
                width={stringGap}
                height={gridH + 36}
                fill="transparent"
              />
            )}
            <line
              x1={x}
              y1={topPad}
              x2={x}
              y2={topPad + gridH}
              stroke={isMuted ? 'var(--fret-wire)' : 'var(--string-metal)'}
              strokeWidth={1.1 + (5 - sIdx) * 0.14}
            />

            {/* Top o / x marker */}
            {isMuted && (
              <text
                x={x}
                y={topPad - (size === 'lg' ? 11 : 8)}
                textAnchor="middle"
                fontSize={size === 'lg' ? 13 : 10}
                fontWeight={600}
                fill="var(--text-muted)"
              >
                ×
              </text>
            )}
            {isOpen && (
              <circle
                cx={x}
                cy={topPad - (size === 'lg' ? 14 : 10)}
                r={size === 'lg' ? 5.2 : 3.8}
                fill="none"
                stroke={openIsRoot ? 'var(--accent)' : 'var(--text-primary)'}
                strokeWidth={openIsRoot ? 2.2 : 1.5}
              />
            )}

            {/* Bottom string label (adapts to tuning) */}
            <text
              x={x}
              y={topPad + gridH + (size === 'lg' ? 18 : 14)}
              textAnchor="middle"
              fontSize={size === 'lg' ? (label.length > 1 ? 9.5 : 11.5) : size === 'md' ? 8.5 : 7.5}
              fontFamily="IBM Plex Mono, monospace"
              fontWeight={500}
              fill={isMuted ? 'var(--string-metal)' : 'var(--text-muted)'}
            >
              {label}
            </text>
          </g>
        );
      })}

      {/* Barre indicator */}
      {barre && barre.fret >= baseFret && barre.fret < baseFret + fretCount && (
        <g>
          {(() => {
            const relRow = barre.fret - baseFret;
            const y = topPad + relRow * fretGap + fretGap / 2;
            const x1 = leftPad + barre.fromString * stringGap;
            const x2 = leftPad + barre.toString * stringGap;
            const barH = dotRadius * 1.45;
            return (
              <>
                <rect
                  x={x1 - dotRadius * 0.8}
                  y={y - barH / 2}
                  width={x2 - x1 + dotRadius * 1.6}
                  height={barH}
                  rx={barH / 2}
                  fill="var(--text-primary)"
                />
                <text
                  x={x1}
                  y={y + (size === 'lg' ? 4 : 3)}
                  textAnchor="middle"
                  fontSize={size === 'lg' ? 10.5 : 8}
                  fontWeight={700}
                  fill="var(--bg-surface)"
                >
                  {barre.finger}
                </text>
              </>
            );
          })()}
        </g>
      )}

      {/* Finger dots */}
      {frets.map((fret, sIdx) => {
        if (fret === null || fret === undefined || fret <= 0) return null;
        const relRow = fret - baseFret;
        if (relRow < 0 || relRow >= fretCount) return null;

        const isCoveredByBarre =
          barre &&
          barre.fret === fret &&
          sIdx >= barre.fromString &&
          sIdx <= barre.toString;
        const isRoot = isRootAt(sIdx, fret);

        if (isCoveredByBarre && !isRoot) return null;

        const cx = leftPad + sIdx * stringGap;
        const cy = topPad + relRow * fretGap + fretGap / 2;
        const finger = fingers[sIdx];

        return (
          <g
            key={\`dot-\${sIdx}\`}
            onClick={() => handlePluck(sIdx)}
            className={interactiveStrings ? 'cursor-pointer' : ''}
          >
            <circle
              cx={cx}
              cy={cy}
              r={dotRadius}
              fill={isRoot ? 'var(--accent)' : 'var(--text-primary)'}
              stroke={isCoveredByBarre && isRoot ? 'var(--bg-canvas)' : 'none'}
              strokeWidth={isCoveredByBarre && isRoot ? 1.5 : 0}
            />
            {finger && (
              <text
                x={cx}
                y={cy + (size === 'lg' ? 4 : size === 'md' ? 3 : 2.5)}
                textAnchor="middle"
                fontSize={size === 'lg' ? 11 : size === 'md' ? 8.5 : 7}
                fontWeight={700}
                fill="var(--bg-surface)"
              >
                {finger}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
};
`;export{e as default};