import {
  IconCamera,
  IconCheck,
  IconQr,
  IconSeed,
  IconSoil,
} from '../components/Icons';

interface HomeScreenProps {
  batchCount: number;
  savedCount: number;
  onStartTest: () => void;
  onSeeResults: () => void;
  onOpenAiDemo: () => void;
  onLoadSample: () => void;
}

export function HomeScreen({
  batchCount,
  savedCount,
  onStartTest,
  onSeeResults,
  onOpenAiDemo,
  onLoadSample,
}: HomeScreenProps) {
  return (
    <section aria-labelledby="home-heading">
      <div class="card hero-card">
        <p class="hero-kicker">Before sowing · Rice, Wheat, Maize</p>
        <h2 id="home-heading" class="hero-title">
          Is your seed and field ready for sowing?
        </h2>
        <p class="hero-body">
          Check your seed lot germination and field moisture before you sow—save
          seed, avoid patchy crops, and share results with nearby farmers.
        </p>

        <div class="hero-actions">
          <button type="button" class="btn btn-primary" onClick={onStartTest}>
            <IconSeed />
            <span>Do a New Seed &amp; Field Test</span>
          </button>

          <button type="button" class="btn btn-wheat" onClick={onSeeResults}>
            <IconCheck />
            <span>See Tested Batch Results ({batchCount})</span>
          </button>
        </div>
      </div>

      <div class="card">
        <h3 class="card-title">Quick demo shortcuts</h3>
        <div class="quick-links-grid">
          <button
            type="button"
            class="btn btn-secondary"
            onClick={onOpenAiDemo}
          >
            <IconCamera />
            <span>AI Photo Seed Counter</span>
          </button>
          <button
            type="button"
            class="btn btn-secondary"
            onClick={onLoadSample}
          >
            <IconQr />
            <span>Load Offline Sample</span>
          </button>
        </div>
        {savedCount > 0 && (
          <p class="helper-text home-saved-note">
            You have <strong>{savedCount}</strong> saved seed{' '}
            {savedCount === 1 ? 'check' : 'checks'} on this phone (open in{' '}
            <strong>1. Field</strong> or <strong>Batches</strong>).
          </p>
        )}
      </div>

      <div class="card">
        <h3 class="card-title">How BuaiCheck helps in 3 steps</h3>
        <ol class="step-cards home-steps">
          <li class="step-card">
            <span class="step-num" aria-hidden="true">
              01
            </span>
            <div>
              <strong class="step-card-title">Check field &amp; wet-cloth test</strong>
              <p class="step-card-body">
                Tap soil moisture, rain, and previous crop, then test 100 seeds
                in a damp cloth.
              </p>
            </div>
          </li>
          <li class="step-card">
            <span class="step-num" aria-hidden="true">
              02
            </span>
            <div>
              <strong class="step-card-title">Count with Gemini AI or by hand</strong>
              <p class="step-card-body">
                Snap a seed photo—AI marks sprouted seeds, and you can zoom and
                tap to adjust any marker. Works offline via queue.
              </p>
            </div>
          </li>
          <li class="step-card">
            <span class="step-num" aria-hidden="true">
              03
            </span>
            <div>
              <strong class="step-card-title">Sowing Card, QR Passport &amp; Batch Search</strong>
              <p class="step-card-body">
                Get exact seed-rate adjustments, share an offline QR Passport PNG,
                or check batches other farmers already tested.
              </p>
            </div>
          </li>
        </ol>
      </div>

      <p class="safety-note">
        <IconSoil size={16} /> Works offline after first load · Farmer&apos;s own
        test, not a lab certificate.
      </p>
    </section>
  );
}
