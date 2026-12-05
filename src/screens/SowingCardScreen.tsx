import type { AssessResult } from '../lib/assess';
import { IconBack, IconQr } from '../components/Icons';

interface SowingCardScreenProps {
  result: AssessResult;
  plannedKg: number;
  isSample: boolean;
  onChangePlannedKg: (kg: number) => void;
  onBack: () => void;
  onOpenPassport: () => void;
}

export function SowingCardScreen({
  result,
  plannedKg,
  isSample,
  onChangePlannedKg,
  onBack,
  onOpenPassport,
}: SowingCardScreenProps) {
  return (
    <section aria-labelledby="card-heading">
      <h2 id="card-heading" class="section-title">
        4. Sowing Card
      </h2>

      {isSample && (
        <div class="notice notice-wheat" role="status">
          <strong>Sample data (demo):</strong> Change any input to test your own
          seed lot.
        </div>
      )}

      <div class={`status-banner status-${result.tone}`} aria-live="polite">
        <div class="status-title">{result.status}</div>
        <div class="status-sub">
          {result.crop} germination: {result.germinationPct}% ({result.sprouted}/
          {result.total}) — standard {result.standardPct}%
        </div>
      </div>

      <div class="card">
        <div class="form-row">
          <label for="planned-kg-input" class="input-label">
            Planned seed (kg for your field)
          </label>
          <input
            id="planned-kg-input"
            type="number"
            inputMode="decimal"
            min={1}
            step="0.5"
            class="text-input input-large"
            value={plannedKg}
            onInput={(e) => {
              const val = Number(e.currentTarget.value);
              if (Number.isFinite(val) && val > 0) {
                onChangePlannedKg(val);
              }
            }}
          />
        </div>

        <div class="kg-grid">
          <div class="kg-box">
            <span class="kg-label">Planned</span>
            <strong class="kg-value">{result.plannedKg} kg</strong>
          </div>
          <div class="kg-box">
            <span class="kg-label">Adjusted</span>
            <strong class="kg-value">
              {result.adjustedKg === null ? 'Do not sow' : `${result.adjustedKg} kg`}
            </strong>
          </div>
          <div class="kg-box">
            <span class="kg-label">Extra</span>
            <strong class="kg-value">
              {result.extraKg === null ? '—' : `+${result.extraKg} kg`}
            </strong>
          </div>
        </div>
      </div>

      <div class="card">
        <h3 class="card-title">Why</h3>
        <ul class="plain-list">
          {result.reasons.map((r, i) => (
            <li key={i}>{r}</li>
          ))}
        </ul>
      </div>

      <div class="card">
        <h3 class="card-title">What to do now</h3>
        <ul class="plain-list">
          {result.actions.map((a, i) => (
            <li key={i}>{a}</li>
          ))}
        </ul>
      </div>

      <div class="action-bar action-bar-split">
        <button type="button" class="btn btn-secondary" onClick={onBack}>
          <IconBack />
          <span>Back</span>
        </button>
        <button type="button" class="btn btn-primary" onClick={onOpenPassport}>
          <IconQr />
          <span>Seed Passport QR</span>
        </button>
      </div>
    </section>
  );
}
