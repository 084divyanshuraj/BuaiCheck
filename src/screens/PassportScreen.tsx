import type { AssessResult } from '../lib/assess';
import { IconBack } from '../components/Icons';

interface PassportScreenProps {
  result: AssessResult;
  brand: string;
  lotNumber: string;
  countDate: string;
  onBack: () => void;
}

export function PassportScreen({
  result,
  brand,
  lotNumber,
  countDate,
  onBack,
}: PassportScreenProps) {
  return (
    <section aria-labelledby="passport-heading">
      <h2 id="passport-heading" class="section-title">
        5. Seed Passport
      </h2>
      <div class="card">
        <p>
          <strong>Crop:</strong> {result.crop}
        </p>
        <p>
          <strong>Brand:</strong> {brand || 'Farmer seed / unspecified'}
        </p>
        <p>
          <strong>Lot number:</strong> {lotNumber || 'Not entered'}
        </p>
        <p>
          <strong>Test date:</strong> {countDate}
        </p>
        <p>
          <strong>Sprouted / Total:</strong> {result.sprouted} / {result.total} (
          {result.germinationPct}%)
        </p>
        <p>
          <strong>Status:</strong> {result.status}
        </p>
        <p class="notice notice-wheat">
          Farmer&apos;s own test, not a lab certificate
        </p>
      </div>
      <div class="action-bar">
        <button type="button" class="btn btn-secondary" onClick={onBack}>
          <IconBack />
          <span>Back to Sowing Card</span>
        </button>
      </div>
    </section>
  );
}
