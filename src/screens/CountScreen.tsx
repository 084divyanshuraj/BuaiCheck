import { useState } from 'preact/hooks';
import { compressPhotoToJpeg, countPoints } from '../lib/image';
import type { PhotoQueueItem } from '../lib/queue';
import type { SeedPoint } from '../lib/types';
import { SeedMarkerBoard } from '../components/SeedMarkerBoard';
import {
  IconBack,
  IconCamera,
  IconCheck,
  IconHand,
  IconRetry,
} from '../components/Icons';

interface CountScreenProps {
  sprouted: number;
  total: number;
  countMethod: 'hand' | 'photo';
  photoDataUrl: string | null;
  points: SeedPoint[];
  confidence: number | null;
  online: boolean;
  queue: PhotoQueueItem[];
  onChangeMethod: (method: 'hand' | 'photo') => void;
  onChangeCounts: (sprouted: number, total: number) => void;
  onChangePoints: (points: SeedPoint[]) => void;
  onSubmitPhoto: (dataUrl: string, base64: string) => Promise<void>;
  onRetryQueueItem: (item: PhotoQueueItem) => Promise<void>;
  onLoadQueueItem: (item: PhotoQueueItem) => void;
  onDeleteQueueItem: (id: string) => Promise<void>;
  onBack: () => void;
  onNext: () => void;
}

export function CountScreen({
  sprouted,
  total,
  countMethod,
  photoDataUrl,
  points,
  confidence,
  online,
  queue,
  onChangeMethod,
  onChangeCounts,
  onChangePoints,
  onSubmitPhoto,
  onRetryQueueItem,
  onLoadQueueItem,
  onDeleteQueueItem,
  onBack,
  onNext,
}: CountScreenProps) {
  const [handError, setHandError] = useState<string | null>(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoMessage, setPhotoMessage] = useState<{
    tone: 'wheat' | 'danger';
    text: string;
  } | null>(null);

  const handleSproutedInput = (val: string) => {
    const num = Number(val);
    if (!Number.isFinite(num) || num < 0) {
      setHandError('Enter 0 or more sprouted seeds.');
      return;
    }
    const clean = Math.floor(num);
    setHandError(
      clean > total ? 'Sprouted seeds cannot be more than total seeds.' : null
    );
    onChangeCounts(clean, total);
  };

  const handleTotalInput = (val: string) => {
    const num = Number(val);
    if (!Number.isFinite(num) || num <= 0) {
      setHandError('Total seeds must be at least 1.');
      return;
    }
    const clean = Math.floor(num);
    setHandError(
      sprouted > clean
        ? 'Total seeds must be at least as high as sprouted seeds.'
        : null
    );
    onChangeCounts(sprouted, clean);
  };

  const handleFileChange = async (e: Event) => {
    const input = e.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;

    setPhotoBusy(true);
    setPhotoMessage(null);
    try {
      const compressed = await compressPhotoToJpeg(file);
      await onSubmitPhoto(compressed.dataUrl, compressed.base64);
      if (!online) {
        setPhotoMessage({
          tone: 'wheat',
          text: 'You are offline. Photo saved to queue and will count when back online.',
        });
      }
    } catch (err) {
      setPhotoMessage({
        tone: 'danger',
        text: (err as Error).message || 'Could not process photo.',
      });
    } finally {
      setPhotoBusy(false);
    }
  };

  const handValid = total > 0 && sprouted >= 0 && sprouted <= total;
  const photoValid = Boolean(photoDataUrl) && points.length > 0;
  const canProceed = countMethod === 'hand' ? handValid : photoValid;
  const handPct = handValid ? Math.round((sprouted / total) * 1000) / 10 : 0;
  const photoStats = countPoints(points);

  return (
    <section aria-labelledby="count-heading">
      <h2 id="count-heading" class="section-title">
        3. Count sprouted seeds
      </h2>
      <p class="helper-text">
        Take a photo for AI counting or enter the numbers by hand.
      </p>

      <div class="tab-row" role="tablist" aria-label="Counting method">
        <button
          type="button"
          role="tab"
          aria-selected={countMethod === 'hand'}
          class={countMethod === 'hand' ? 'tab-btn tab-btn-active' : 'tab-btn'}
          onClick={() => onChangeMethod('hand')}
        >
          <IconHand />
          <span>Enter by hand</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={countMethod === 'photo'}
          class={countMethod === 'photo' ? 'tab-btn tab-btn-active' : 'tab-btn'}
          onClick={() => onChangeMethod('photo')}
        >
          <IconCamera />
          <span>Photo count</span>
        </button>
      </div>

      {countMethod === 'hand' ? (
        <div class="card">
          <div class="form-grid">
            <div class="form-row">
              <label for="sprouted-input" class="input-label">
                Sprouted seeds
              </label>
              <input
                id="sprouted-input"
                type="number"
                inputMode="numeric"
                min={0}
                max={total}
                class="text-input input-large"
                value={sprouted}
                onInput={(e) => handleSproutedInput(e.currentTarget.value)}
              />
            </div>

            <div class="form-row">
              <label for="total-input" class="input-label">
                Total seeds tested
              </label>
              <input
                id="total-input"
                type="number"
                inputMode="numeric"
                min={1}
                max={500}
                class="text-input input-large"
                value={total}
                onInput={(e) => handleTotalInput(e.currentTarget.value)}
              />
            </div>
          </div>

          <div class="summary-strip" aria-live="polite">
            <span>Germination:</span>
            <strong>
              {handValid ? `${handPct}% (${sprouted} / ${total})` : 'Check numbers'}
            </strong>
          </div>

          {handError && (
            <p class="error-text" role="alert">
              {handError}
            </p>
          )}
        </div>
      ) : (
        <div>
          <div class="card">
            <label for="seed-photo-input" class="btn btn-wheat upload-label">
              <IconCamera />
              <span>
                {photoBusy
                  ? 'Preparing photo...'
                  : online
                  ? 'Take or choose seed photo'
                  : 'Save photo to offline queue'}
              </span>
            </label>
            <input
              id="seed-photo-input"
              type="file"
              accept="image/*"
              capture="environment"
              class="sr-only"
              disabled={photoBusy}
              onChange={handleFileChange}
            />
            <p class="helper-text photo-tip">
              Spread seeds on a flat cloth in good light so every seed is visible.
            </p>

            {photoMessage && (
              <div
                class={
                  photoMessage.tone === 'danger'
                    ? 'notice notice-danger'
                    : 'notice notice-wheat'
                }
                role="status"
                aria-live="polite"
              >
                {photoMessage.text}
              </div>
            )}

            {photoDataUrl && points.length > 0 && (
              <SeedMarkerBoard
                photoDataUrl={photoDataUrl}
                points={points}
                confidence={confidence}
                onChangePoints={onChangePoints}
              />
            )}

            {photoDataUrl && points.length === 0 && !photoBusy && (
              <div class="notice notice-wheat" role="status">
                No seeds marked yet. Try another clear photo or enter numbers by hand.
              </div>
            )}
          </div>

          {queue.length > 0 && (
            <div class="card">
              <h3 class="card-title">Photo queue ({queue.length})</h3>
              <ul class="queue-list">
                {queue.map((item) => {
                  const itemStats = item.result?.points
                    ? countPoints(item.result.points)
                    : null;
                  return (
                    <li key={item.id} class="queue-item">
                      <img
                        src={item.dataUrl}
                        alt="Queued seed test"
                        class="queue-thumb"
                      />
                      <div class="queue-meta">
                        <div class="queue-top">
                          <span
                            class={`queue-badge queue-${item.status.toLowerCase()}`}
                          >
                            {item.status}
                          </span>
                          <span class="queue-time">
                            {new Date(item.createdAt).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>

                        {item.status === 'Done' && item.result && (
                          <p class="queue-note">
                            {item.result.isSeedPhoto && itemStats
                              ? `${itemStats.sprouted}/${itemStats.total} sprouted (${itemStats.germinationPct}%)`
                              : 'Not recognized as a seed photo'}
                          </p>
                        )}
                        {item.error && (
                          <p class="queue-error">{item.error}</p>
                        )}

                        <div class="queue-actions">
                          {item.status === 'Done' &&
                            item.result?.isSeedPhoto &&
                            item.result.points.length > 0 && (
                              <button
                                type="button"
                                class="btn btn-secondary btn-compact"
                                onClick={() => onLoadQueueItem(item)}
                              >
                                Edit markers
                              </button>
                            )}
                          {(item.status === 'Failed' || item.status === 'Waiting') && (
                            <button
                              type="button"
                              class="btn btn-wheat btn-compact"
                              disabled={!online}
                              onClick={() => onRetryQueueItem(item)}
                            >
                              <IconRetry size={16} />
                              <span>Retry</span>
                            </button>
                          )}
                          <button
                            type="button"
                            class="btn btn-secondary btn-compact"
                            onClick={() => onDeleteQueueItem(item.id)}
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>
      )}

      <div class="action-bar action-bar-split">
        <button type="button" class="btn btn-secondary" onClick={onBack}>
          <IconBack />
          <span>Back</span>
        </button>
        <button
          type="button"
          class="btn btn-primary"
          disabled={!canProceed}
          onClick={onNext}
        >
          <IconCheck />
          <span>
            {countMethod === 'photo' && photoValid
              ? `See Sowing Card (${photoStats.sprouted}/${photoStats.total})`
              : 'See Sowing Card'}
          </span>
        </button>
      </div>
    </section>
  );
}
