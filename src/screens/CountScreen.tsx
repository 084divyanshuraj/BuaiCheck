import { useState } from 'preact/hooks';
import { IconBack, IconCamera, IconCheck, IconHand } from '../components/Icons';

interface CountScreenProps {
  sprouted: number;
  total: number;
  countMethod: 'hand' | 'photo';
  online: boolean;
  onChangeMethod: (method: 'hand' | 'photo') => void;
  onChangeCounts: (sprouted: number, total: number) => void;
  onBack: () => void;
  onNext: () => void;
}

export function CountScreen({
  sprouted,
  total,
  countMethod,
  online,
  onChangeMethod,
  onChangeCounts,
  onBack,
  onNext,
}: CountScreenProps) {
  const [error, setError] = useState<string | null>(null);

  const handleSproutedInput = (val: string) => {
    const num = Number(val);
    if (!Number.isFinite(num) || num < 0) {
      setError('Enter 0 or more sprouted seeds.');
      return;
    }
    const clean = Math.floor(num);
    if (clean > total) {
      setError('Sprouted seeds cannot be more than total seeds.');
    } else {
      setError(null);
    }
    onChangeCounts(clean, total);
  };

  const handleTotalInput = (val: string) => {
    const num = Number(val);
    if (!Number.isFinite(num) || num <= 0) {
      setError('Total seeds must be at least 1.');
      return;
    }
    const clean = Math.floor(num);
    if (sprouted > clean) {
      setError('Total seeds must be at least as high as sprouted seeds.');
    } else {
      setError(null);
    }
    onChangeCounts(sprouted, clean);
  };

  const valid = total > 0 && sprouted >= 0 && sprouted <= total;
  const pct = valid ? Math.round((sprouted / total) * 1000) / 10 : 0;

  return (
    <section aria-labelledby="count-heading">
      <h2 id="count-heading" class="section-title">
        3. Count sprouted seeds
      </h2>
      <p class="helper-text">
        Count from a wet cloth photo or type the numbers you counted by hand.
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
              {valid ? `${pct}% (${sprouted} / ${total})` : 'Check numbers'}
            </strong>
          </div>

          {error && (
            <p class="error-text" role="alert">
              {error}
            </p>
          )}
        </div>
      ) : (
        <div class="card">
          <p class="helper-text">
            {online
              ? 'Photo seed counting with editable markers will appear here.'
              : 'You are offline. Photos can be queued and counted when reconnected.'}
          </p>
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
          disabled={!valid}
          onClick={onNext}
        >
          <IconCheck />
          <span>See Sowing Card</span>
        </button>
      </div>
    </section>
  );
}
