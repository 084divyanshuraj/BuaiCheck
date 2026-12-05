import type { Crop, PreviousCrop, RainLevel, SoilState } from '../lib/assess';
import { pickBestLotCheck, type SavedLotCheck } from '../lib/history';
import { TapCardGroup, type TapOption } from '../components/TapCardGroup';
import {
  IconCamera,
  IconDroplet,
  IconRain,
  IconRetry,
  IconSeed,
  IconSoil,
  IconSun,
} from '../components/Icons';

interface FieldDetailsScreenProps {
  crop: Crop;
  previousCrop: PreviousCrop;
  rain: RainLevel;
  soil: SoilState;
  isSample: boolean;
  savedChecks: SavedLotCheck[];
  onSelectCrop: (crop: Crop) => void;
  onSelectPreviousCrop: (prev: PreviousCrop) => void;
  onSelectRain: (rain: RainLevel) => void;
  onSelectSoil: (soil: SoilState) => void;
  onLoadSample: () => void;
  onOpenAiDemo: () => void;
  onLoadSavedCheck: (item: SavedLotCheck) => void;
  onDeleteSavedCheck: (id: string) => void;
  onReset: () => void;
  onNext: () => void;
}

const CROP_OPTIONS: TapOption<Crop>[] = [
  { value: 'Rice', label: 'Rice', hint: 'Std 80%', icon: <IconSeed size={18} /> },
  { value: 'Wheat', label: 'Wheat', hint: 'Std 85%', icon: <IconSeed size={18} /> },
  { value: 'Maize', label: 'Maize', hint: 'Hybrid 90%', icon: <IconSeed size={18} /> },
];

const PREV_CROP_OPTIONS: TapOption<PreviousCrop>[] = [
  { value: 'Rice', label: 'Rice' },
  { value: 'Wheat', label: 'Wheat' },
  { value: 'Maize', label: 'Maize' },
  { value: 'Pulses / Other', label: 'Pulses / Other' },
  { value: 'Fallow / None', label: 'Fallow / None' },
];

const RAIN_OPTIONS: TapOption<RainLevel>[] = [
  { value: 'Less', label: 'Less', icon: <IconSun size={18} /> },
  { value: 'Normal', label: 'Normal', icon: <IconDroplet size={18} /> },
  { value: 'Too much', label: 'Too much', icon: <IconRain size={18} /> },
];

const SOIL_OPTIONS: TapOption<SoilState>[] = [
  { value: 'Dry', label: 'Dry', hint: 'Hard / dusty', icon: <IconSun size={18} /> },
  { value: 'Moist', label: 'Moist', hint: 'Ready', icon: <IconSoil size={18} /> },
  { value: 'Waterlogged', label: 'Waterlogged', hint: 'Standing water', icon: <IconDroplet size={18} /> },
];

export function FieldDetailsScreen({
  crop,
  previousCrop,
  rain,
  soil,
  isSample,
  savedChecks,
  onSelectCrop,
  onSelectPreviousCrop,
  onSelectRain,
  onSelectSoil,
  onLoadSample,
  onOpenAiDemo,
  onLoadSavedCheck,
  onDeleteSavedCheck,
  onReset,
  onNext,
}: FieldDetailsScreenProps) {
  return (
    <section aria-labelledby="field-heading">
      <div class="section-header">
        <h2 id="field-heading" class="section-title">
          1. Field details
        </h2>
        <div class="header-actions">
          {isSample && (
            <button
              type="button"
              class="btn btn-secondary btn-compact"
              onClick={onReset}
            >
              <IconRetry size={16} />
              <span>Reset</span>
            </button>
          )}
          <button
            type="button"
            class="btn btn-wheat btn-compact"
            onClick={onLoadSample}
          >
            Load sample
          </button>
        </div>
      </div>

      <div class="quick-demo-strip">
        <span>Have a seed test photo?</span>
        <button
          type="button"
          class="btn btn-secondary btn-compact"
          onClick={onOpenAiDemo}
        >
          <IconCamera size={16} />
          <span>AI Photo Counter</span>
        </button>
      </div>

      {isSample && (
        <div class="notice notice-wheat" role="status" aria-live="polite">
          <strong>Sample data loaded (demo):</strong> Wheat lot with 74/100 sprouted,
          same previous crop, and less rain. Edit any field below or go straight to
          Sowing Card.
        </div>
      )}

      <p class="helper-text">
        Before sowing: tap one card in each box. Works offline; soil and rain
        are as you see them in your field.
      </p>

      <TapCardGroup
        name="crop"
        legend="Crop to sow"
        options={CROP_OPTIONS}
        value={crop}
        onChange={onSelectCrop}
      />

      <TapCardGroup
        name="previousCrop"
        legend="Previous crop in this field"
        options={PREV_CROP_OPTIONS}
        value={previousCrop}
        onChange={onSelectPreviousCrop}
        columns={2}
      />

      <TapCardGroup
        name="rain"
        legend="Rain this season"
        options={RAIN_OPTIONS}
        value={rain}
        onChange={onSelectRain}
      />

      <TapCardGroup
        name="soil"
        legend="Soil condition now"
        options={SOIL_OPTIONS}
        value={soil}
        onChange={onSelectSoil}
      />

      <div class="action-bar">
        <button type="button" class="btn btn-primary" onClick={onNext}>
          <IconSeed />
          <span>Next: Seed test steps</span>
        </button>
      </div>

      {savedChecks.length > 0 && (() => {
        const bestLot = pickBestLotCheck(savedChecks);
        return (
          <div class="card saved-lots-card">
            <h3 class="card-title">Saved seed checks ({savedChecks.length})</h3>
            {bestLot && (
              <div class="notice notice-green-soft">
                <strong>Best lot to sow:</strong> {bestLot.crop} (
                {bestLot.germinationPct}%
                {bestLot.brand ? ` · ${bestLot.brand}` : ''})
              </div>
            )}
            <ul class="saved-lots-list">
              {savedChecks.map((item) => (
                <li
                  key={item.id}
                  class={
                    bestLot && bestLot.id === item.id
                      ? 'saved-lot-item saved-lot-best'
                      : 'saved-lot-item'
                  }
                >
                  <div class="saved-lot-main">
                    <strong>
                      {item.crop} — {item.germinationPct}% ({item.sprouted}/{item.total})
                    </strong>
                    <span class="saved-lot-meta">
                      {item.status}
                      {item.brand ? ` · ${item.brand}` : ''}
                      {item.lotNumber ? ` (${item.lotNumber})` : ''}
                    </span>
                  </div>
                  <div class="saved-lot-actions">
                    <button
                      type="button"
                      class="btn btn-secondary btn-compact"
                      onClick={() => onLoadSavedCheck(item)}
                    >
                      Open
                    </button>
                    <button
                      type="button"
                      class="btn btn-secondary btn-compact"
                      onClick={() => onDeleteSavedCheck(item.id)}
                    >
                      Delete
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        );
      })()}
    </section>
  );
}
