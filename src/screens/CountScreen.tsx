import { useEffect, useRef, useState } from 'preact/hooks';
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
  aiNote: string | null;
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
  aiNote,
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
  const [sproutedText, setSproutedText] = useState(() => String(sprouted));
  const [totalText, setTotalText] = useState(() => String(total));
  const [handError, setHandError] = useState<string | null>(null);
  const [photoStage, setPhotoStage] = useState<
    'idle' | 'compressing' | 'counting'
  >('idle');
  const [photoMessage, setPhotoMessage] = useState<{
    tone: 'wheat' | 'danger';
    text: string;
  } | null>(null);

  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const handTabRef = useRef<HTMLButtonElement>(null);
  const photoTabRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setSproutedText(String(sprouted));
    setTotalText(String(total));
  }, [sprouted, total]);

  const validateAndApply = (nextSproutedStr: string, nextTotalStr: string) => {
    const trimmedS = nextSproutedStr.trim();
    const trimmedT = nextTotalStr.trim();
    if (trimmedS === '' || trimmedT === '') {
      setHandError('Enter both sprouted and total seeds.');
      return;
    }
    const s = Number(trimmedS);
    const t = Number(trimmedT);
    if (!Number.isInteger(t) || t < 1 || t > 500) {
      setHandError('Total seeds must be a whole number from 1 to 500.');
      return;
    }
    if (!Number.isInteger(s) || s < 0) {
      setHandError('Sprouted seeds must be 0 or more.');
      return;
    }
    if (s > t) {
      setHandError('Sprouted seeds cannot be more than total seeds.');
      return;
    }
    setHandError(null);
    onChangeCounts(s, t);
  };

  const handleSproutedInput = (val: string) => {
    setSproutedText(val);
    validateAndApply(val, totalText);
  };

  const handleTotalInput = (val: string) => {
    setTotalText(val);
    validateAndApply(sproutedText, val);
  };

  const handleFile = async (file: File, isSamplePhoto = false) => {
    setPhotoStage('compressing');
    setPhotoMessage(null);
    try {
      const compressed = await compressPhotoToJpeg(file);
      if (online) {
        setPhotoStage('counting');
      }
      await onSubmitPhoto(compressed.dataUrl, compressed.base64);
      if (!online) {
        setPhotoMessage({
          tone: 'wheat',
          text: 'You are offline. Photo saved to queue and will count when back online.',
        });
      } else if (isSamplePhoto) {
        setPhotoMessage({
          tone: 'wheat',
          text: 'Sample seed photo (demo) counted by AI. Tap any marker below to adjust.',
        });
      }
    } catch (err) {
      setPhotoMessage({
        tone: 'danger',
        text: (err as Error).message || 'Could not process photo.',
      });
    } finally {
      setPhotoStage('idle');
    }
  };

  const handleFileChange = async (e: Event) => {
    const input = e.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    await handleFile(file, false);
  };

  const handleUseSamplePhoto = async () => {
    setPhotoStage('compressing');
    setPhotoMessage(null);
    try {
      const res = await fetch('/sample-seeds.jpg');
      if (!res.ok) {
        throw new Error('Sample photo is not available right now.');
      }
      const blob = await res.blob();
      const file = new File([blob], 'sample-seeds.jpg', {
        type: 'image/jpeg',
      });
      await handleFile(file, true);
    } catch (err) {
      setPhotoMessage({
        tone: 'danger',
        text: (err as Error).message || 'Could not load sample photo.',
      });
      setPhotoStage('idle');
    }
  };

  const handleTabKeyDown = (e: KeyboardEvent) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    const next = countMethod === 'hand' ? 'photo' : 'hand';
    onChangeMethod(next);
    if (next === 'hand') {
      handTabRef.current?.focus();
    } else {
      photoTabRef.current?.focus();
    }
  };

  const photoBusy = photoStage !== 'idle';
  const handValid =
    handError === null && total > 0 && sprouted >= 0 && sprouted <= total;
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
          ref={handTabRef}
          id="tab-hand"
          type="button"
          role="tab"
          aria-selected={countMethod === 'hand'}
          aria-controls="panel-hand"
          class={countMethod === 'hand' ? 'tab-btn tab-btn-active' : 'tab-btn'}
          onClick={() => onChangeMethod('hand')}
          onKeyDown={handleTabKeyDown}
        >
          <IconHand />
          <span>Enter by hand</span>
        </button>
        <button
          ref={photoTabRef}
          id="tab-photo"
          type="button"
          role="tab"
          aria-selected={countMethod === 'photo'}
          aria-controls="panel-photo"
          class={countMethod === 'photo' ? 'tab-btn tab-btn-active' : 'tab-btn'}
          onClick={() => onChangeMethod('photo')}
          onKeyDown={handleTabKeyDown}
        >
          <IconCamera />
          <span>Photo count</span>
        </button>
      </div>

      {countMethod === 'hand' ? (
        <div
          id="panel-hand"
          role="tabpanel"
          aria-labelledby="tab-hand"
          class="card"
        >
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
                aria-invalid={handError !== null}
                class="text-input input-large"
                value={sproutedText}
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
                aria-invalid={handError !== null}
                class="text-input input-large"
                value={totalText}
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
        <div id="panel-photo" role="tabpanel" aria-labelledby="tab-photo">
          <div class="card">
            <div class="photo-pick-row">
              <button
                type="button"
                class="btn btn-wheat"
                disabled={photoBusy}
                onClick={() => cameraInputRef.current?.click()}
              >
                <IconCamera />
                <span>
                  {photoStage === 'compressing'
                    ? 'Compressing...'
                    : photoStage === 'counting'
                    ? 'Counting...'
                    : online
                    ? 'Take photo'
                    : 'Camera (queue)'}
                </span>
              </button>
              <button
                type="button"
                class="btn btn-secondary"
                disabled={photoBusy}
                onClick={() => galleryInputRef.current?.click()}
              >
                <IconCamera />
                <span>
                  {online ? 'Upload picture' : 'Upload (queue)'}
                </span>
              </button>
            </div>
            <button
              type="button"
              class="btn btn-secondary sample-photo-btn"
              disabled={photoBusy}
              onClick={handleUseSamplePhoto}
            >
              <span>
                {online
                  ? 'Try sample seed photo with AI (demo)'
                  : 'Queue sample seed photo (demo)'}
              </span>
            </button>
            <input
              ref={cameraInputRef}
              id="seed-camera-input"
              type="file"
              accept="image/*"
              capture="environment"
              aria-label="Take seed test photo with camera"
              class="sr-only"
              disabled={photoBusy}
              onChange={handleFileChange}
            />
            <input
              ref={galleryInputRef}
              id="seed-gallery-input"
              type="file"
              accept="image/*"
              aria-label="Upload seed test picture from device"
              class="sr-only"
              disabled={photoBusy}
              onChange={handleFileChange}
            />
            <p class="helper-text photo-tip">
              Best accuracy: space seeds apart on a plain (ideally darker) cloth in bright light.
            </p>

            {photoBusy && (
              <div class="notice notice-wheat" role="status" aria-live="polite">
                {photoStage === 'compressing'
                  ? 'Shrinking photo to JPEG under 2 MB...'
                  : 'Sending photo to server for seed counting. Please wait...'}
              </div>
            )}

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

            {!photoDataUrl && !photoBusy && queue.length === 0 && (
              <p class="helper-text">
                No photo checked yet. Take a clear photo above or switch to
                Enter by hand.
              </p>
            )}

            {photoDataUrl && points.length > 0 && (
              <SeedMarkerBoard
                photoDataUrl={photoDataUrl}
                points={points}
                confidence={confidence}
                aiNote={aiNote}
                onChangePoints={onChangePoints}
              />
            )}

            {photoDataUrl && points.length === 0 && !photoBusy && (
              <div class="notice notice-wheat" role="status">
                No seeds marked yet. Try another clear photo or enter numbers by
                hand.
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
