import type { Crop, PreviousCrop, RainLevel, SoilState } from '../lib/assess';
import { TapCardGroup } from '../components/TapCardGroup';
import { IconSeed } from '../components/Icons';

interface FieldDetailsScreenProps {
  crop: Crop;
  previousCrop: PreviousCrop;
  rain: RainLevel;
  soil: SoilState;
  isSample: boolean;
  onSelectCrop: (crop: Crop) => void;
  onSelectPreviousCrop: (prev: PreviousCrop) => void;
  onSelectRain: (rain: RainLevel) => void;
  onSelectSoil: (soil: SoilState) => void;
  onLoadSample: () => void;
  onNext: () => void;
}

const CROP_OPTIONS: { value: Crop; label: string; hint: string }[] = [
  { value: 'Rice', label: 'Rice', hint: 'Std 80%' },
  { value: 'Wheat', label: 'Wheat', hint: 'Std 85%' },
  { value: 'Maize', label: 'Maize', hint: 'Hybrid 90%' },
];

const PREV_CROP_OPTIONS: { value: PreviousCrop; label: string }[] = [
  { value: 'Rice', label: 'Rice' },
  { value: 'Wheat', label: 'Wheat' },
  { value: 'Maize', label: 'Maize' },
  { value: 'Pulses / Other', label: 'Pulses / Other' },
  { value: 'Fallow / None', label: 'Fallow / None' },
];

const RAIN_OPTIONS: { value: RainLevel; label: string }[] = [
  { value: 'Less', label: 'Less' },
  { value: 'Normal', label: 'Normal' },
  { value: 'Too much', label: 'Too much' },
];

const SOIL_OPTIONS: { value: SoilState; label: string; hint: string }[] = [
  { value: 'Dry', label: 'Dry', hint: 'Hard / dusty' },
  { value: 'Moist', label: 'Moist', hint: 'Ready' },
  { value: 'Waterlogged', label: 'Waterlogged', hint: 'Standing water' },
];

export function FieldDetailsScreen({
  crop,
  previousCrop,
  rain,
  soil,
  isSample,
  onSelectCrop,
  onSelectPreviousCrop,
  onSelectRain,
  onSelectSoil,
  onLoadSample,
  onNext,
}: FieldDetailsScreenProps) {
  return (
    <section aria-labelledby="field-heading">
      <div class="section-header">
        <h2 id="field-heading" class="section-title">
          1. Field details
        </h2>
        <button
          type="button"
          class="btn btn-secondary btn-compact"
          onClick={onLoadSample}
        >
          Load sample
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
    </section>
  );
}
