import type { Crop } from '../lib/assess';
import { CROP_LABELS } from '../lib/assess';
import { ClothTestDiagram, IconBack, IconCheck } from '../components/Icons';

interface SeedTestScreenProps {
  crop: Crop;
  testStartDate: string;
  countDate: string;
  brand: string;
  lotNumber: string;
  onChangeStartDate: (date: string) => void;
  onChangeCountDate: (date: string) => void;
  onChangeBrand: (brand: string) => void;
  onChangeLotNumber: (lot: string) => void;
  onBack: () => void;
  onNext: () => void;
}

export function SeedTestScreen({
  crop,
  testStartDate,
  countDate,
  brand,
  lotNumber,
  onChangeStartDate,
  onChangeCountDate,
  onChangeBrand,
  onChangeLotNumber,
  onBack,
  onNext,
}: SeedTestScreenProps) {
  const waitDays = crop === 'Wheat' ? '5 to 7' : '4 to 5';

  const steps = [
    {
      num: '01',
      title: 'Pick 100 seeds',
      body: 'Take 100 seeds at random from the bag you plan to sow.',
    },
    {
      num: '02',
      title: 'Spread on wet cloth',
      body: 'Lay seeds spaced apart on clean damp cotton cloth (10 rows of 10).',
    },
    {
      num: '03',
      title: `Keep moist ${waitDays} days`,
      body: 'Roll loosely and keep damp in shade. Do not leave standing water.',
    },
    {
      num: '04',
      title: 'Count strong sprouts',
      body: 'Open on the count date and count every seed with a clear root or shoot.',
    },
  ];

  return (
    <section aria-labelledby="test-heading">
      <h2 id="test-heading" class="section-title">
        2. Wet cloth seed test
      </h2>
      <p class="helper-text">
        Test 100 seeds of <strong>{CROP_LABELS[crop]}</strong> before sowing the
        whole field.
      </p>

      <div class="card diagram-card">
        <ClothTestDiagram />
        <p class="diagram-caption">
          Green root = sprouted · Plain seed = not sprouted
        </p>
      </div>

      <ol class="step-cards">
        {steps.map((s) => (
          <li key={s.num} class="step-card">
            <span class="step-num" aria-hidden="true">
              {s.num}
            </span>
            <div>
              <strong class="step-card-title">{s.title}</strong>
              <p class="step-card-body">{s.body}</p>
            </div>
          </li>
        ))}
      </ol>

      <div class="card">
        <h3 class="card-title">Test dates &amp; seed bag details</h3>
        <div class="form-grid">
          <div class="form-row">
            <label for="test-start-date" class="input-label">
              Date seeds put in cloth
            </label>
            <input
              id="test-start-date"
              type="date"
              class="text-input"
              value={testStartDate}
              onInput={(e) => onChangeStartDate(e.currentTarget.value)}
            />
          </div>
          <div class="form-row">
            <label for="count-date" class="input-label">
              Date to count sprouts
            </label>
            <input
              id="count-date"
              type="date"
              class="text-input"
              value={countDate}
              onInput={(e) => onChangeCountDate(e.currentTarget.value)}
            />
            {testStartDate && countDate && countDate < testStartDate && (
              <p class="error-text" role="alert">
                Count date is before the test start date. Check your dates.
              </p>
            )}
          </div>
          <div class="form-row">
            <label for="seed-brand" class="input-label">
              Seed brand / variety (optional, for Passport)
            </label>
            <input
              id="seed-brand"
              type="text"
              class="text-input"
              placeholder="e.g. Sabour / Local bag"
              value={brand}
              onInput={(e) => onChangeBrand(e.currentTarget.value)}
            />
          </div>
          <div class="form-row">
            <label for="seed-lot" class="input-label">
              Lot number (optional, for Passport)
            </label>
            <input
              id="seed-lot"
              type="text"
              class="text-input"
              placeholder="e.g. LOT-2026-04"
              value={lotNumber}
              onInput={(e) => onChangeLotNumber(e.currentTarget.value)}
            />
          </div>
        </div>
      </div>

      <div class="action-bar action-bar-split">
        <button type="button" class="btn btn-secondary" onClick={onBack}>
          <IconBack />
          <span>Back</span>
        </button>
        <button type="button" class="btn btn-primary" onClick={onNext}>
          <IconCheck />
          <span>Next: Count seeds</span>
        </button>
      </div>
    </section>
  );
}
