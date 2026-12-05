import { useRef, useState } from 'preact/hooks';
import { countPoints } from '../lib/image';
import type { SeedPoint } from '../lib/types';
import { IconRetry, IconZoom } from './Icons';

type EditMode = 'flip' | 'add-sprouted' | 'add-unsprouted' | 'remove';

interface SeedMarkerBoardProps {
  photoDataUrl: string;
  points: SeedPoint[];
  confidence: number | null;
  aiNote: string | null;
  onChangePoints: (points: SeedPoint[]) => void;
}

export function SeedMarkerBoard({
  photoDataUrl,
  points,
  confidence,
  aiNote,
  onChangePoints,
}: SeedMarkerBoardProps) {
  const [mode, setMode] = useState<EditMode>('flip');
  const [zoomed, setZoomed] = useState(false);
  const [history, setHistory] = useState<SeedPoint[][]>([]);
  const stageRef = useRef<HTMLDivElement>(null);
  const stats = countPoints(points);

  const commitPoints = (next: SeedPoint[]) => {
    setHistory((prev) => [...prev.slice(-14), points]);
    onChangePoints(next);
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    const prevPoints = history[history.length - 1];
    setHistory((prev) => prev.slice(0, -1));
    onChangePoints(prevPoints);
  };

  const handleStageClick = (e: MouseEvent) => {
    if (mode !== 'add-sprouted' && mode !== 'add-unsprouted') {
      return;
    }
    const stage = stageRef.current;
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const x = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    const y = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));
    commitPoints([
      ...points,
      {
        x: Math.round(x * 10000) / 10000,
        y: Math.round(y * 10000) / 10000,
        sprouted: mode === 'add-sprouted',
      },
    ]);
  };

  const handleMarkerClick = (e: MouseEvent, idx: number) => {
    e.stopPropagation();
    if (mode === 'remove') {
      commitPoints(points.filter((_, i) => i !== idx));
      return;
    }
    commitPoints(
      points.map((p, i) => (i === idx ? { ...p, sprouted: !p.sprouted } : p))
    );
  };

  return (
    <div class="marker-board">
      <div class="marker-toolbar" role="group" aria-label="Marker edit mode">
        <button
          type="button"
          class={mode === 'flip' ? 'mode-btn mode-btn-active' : 'mode-btn'}
          aria-pressed={mode === 'flip'}
          onClick={() => setMode('flip')}
        >
          Tap to flip
        </button>
        <button
          type="button"
          class={mode === 'add-sprouted' ? 'mode-btn mode-btn-active' : 'mode-btn'}
          aria-pressed={mode === 'add-sprouted'}
          onClick={() => setMode('add-sprouted')}
        >
          + Sprouted
        </button>
        <button
          type="button"
          class={mode === 'add-unsprouted' ? 'mode-btn mode-btn-active' : 'mode-btn'}
          aria-pressed={mode === 'add-unsprouted'}
          onClick={() => setMode('add-unsprouted')}
        >
          + Not sprouted
        </button>
        <button
          type="button"
          class={mode === 'remove' ? 'mode-btn mode-btn-active' : 'mode-btn'}
          aria-pressed={mode === 'remove'}
          onClick={() => setMode('remove')}
        >
          Remove
        </button>
      </div>

      <div class="marker-subbar">
        <button
          type="button"
          class={zoomed ? 'btn btn-wheat btn-compact' : 'btn btn-secondary btn-compact'}
          aria-pressed={zoomed}
          onClick={() => setZoomed((z) => !z)}
        >
          <IconZoom size={16} />
          <span>{zoomed ? '1x Fit' : '2x Zoom'}</span>
        </button>
        <button
          type="button"
          class="btn btn-secondary btn-compact"
          disabled={history.length === 0}
          onClick={handleUndo}
        >
          <IconRetry size={16} />
          <span>Undo ({history.length})</span>
        </button>
      </div>

      <p class="helper-text marker-hint">
        {mode === 'flip' && 'Tap any seed marker to switch Sprouted / Not sprouted.'}
        {mode === 'add-sprouted' && 'Tap on a missed sprouted seed in the photo to mark it.'}
        {mode === 'add-unsprouted' && 'Tap on a missed unsprouted seed in the photo to mark it.'}
        {mode === 'remove' && 'Tap a marker to remove it.'}
      </p>

      <div class="marker-legend" aria-hidden="true">
        <span class="legend-item">
          <span class="legend-dot legend-dot-yes">✓</span>
          <span>Sprouted ({stats.sprouted})</span>
        </span>
        <span class="legend-item">
          <span class="legend-dot legend-dot-no">×</span>
          <span>Not sprouted ({stats.notSprouted})</span>
        </span>
      </div>

      <div class={zoomed ? 'marker-scroll marker-scroll-zoomed' : 'marker-scroll'}>
        <div
          ref={stageRef}
          class={zoomed ? 'marker-stage marker-stage-zoomed' : 'marker-stage'}
          onClick={handleStageClick}
        >
          <img
            src={photoDataUrl}
            alt="Seed test photo with germination markers"
            class="marker-photo"
          />
          {points.map((pt, idx) => (
            <button
              key={idx}
              type="button"
              class={pt.sprouted ? 'seed-pin seed-pin-yes' : 'seed-pin seed-pin-no'}
              style={{
                left: `${pt.x * 100}%`,
                top: `${pt.y * 100}%`,
              }}
              aria-label={`Seed ${idx + 1}: ${pt.sprouted ? 'Sprouted' : 'Not sprouted'}. Activate to ${
                mode === 'remove' ? 'remove' : 'flip'
              }.`}
              onClick={(e) => handleMarkerClick(e, idx)}
            >
              {pt.sprouted ? '✓' : '×'}
            </button>
          ))}
        </div>
      </div>

      <div class="summary-strip" aria-live="polite">
        <span>
          <strong>{stats.sprouted}</strong> sprouted ·{' '}
          <strong>{stats.notSprouted}</strong> not
        </span>
        <strong>
          {stats.total > 0
            ? `${stats.germinationPct}% (${stats.sprouted}/${stats.total})`
            : '0 seeds'}
        </strong>
      </div>

      <p class="safety-note">
        AI count is an estimate
        {confidence !== null ? ` (confidence ${Math.round(confidence * 100)}%)` : ''}.
        Tap markers to fix any mistake.
        {aiNote ? ` ${aiNote}` : ''}
      </p>
    </div>
  );
}
