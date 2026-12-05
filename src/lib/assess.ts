export type Crop = 'Rice' | 'Wheat' | 'Maize';
export type PreviousCrop = Crop | 'Pulses / Other' | 'Fallow / None';
export type RainLevel = 'Less' | 'Normal' | 'Too much';
export type SoilState = 'Dry' | 'Moist' | 'Waterlogged';

export type SowingStatus =
  | 'Do Not Sow This Seed'
  | 'Hold and Fix Field'
  | 'Increase Seed Rate'
  | 'Sow Normally';

export type StatusTone = 'danger' | 'soil' | 'wheat' | 'green';

export interface AssessInput {
  crop: Crop;
  previousCrop: PreviousCrop;
  rain: RainLevel;
  soil: SoilState;
  sprouted: number;
  total: number;
  plannedKg: number;
}

export interface AssessResult {
  crop: Crop;
  standardPct: number;
  germinationPct: number;
  sprouted: number;
  total: number;
  status: SowingStatus;
  tone: StatusTone;
  seedReady: boolean;
  fieldReady: boolean;
  plannedKg: number;
  adjustedKg: number | null;
  extraKg: number | null;
  reasons: string[];
  actions: string[];
}

export const CROP_STANDARDS: Record<Crop, number> = {
  Wheat: 85,
  Rice: 80,
  Maize: 90,
};

export const CROP_LABELS: Record<Crop, string> = {
  Rice: 'Rice',
  Wheat: 'Wheat',
  Maize: 'Maize (hybrid)',
};

function roundOne(value: number): number {
  return Math.round(value * 10) / 10;
}

export function assess(input: AssessInput): AssessResult {
  const { crop, previousCrop, rain, soil, sprouted, total, plannedKg } = input;

  if (!Number.isFinite(total) || total <= 0) {
    throw new Error('Total seeds must be greater than 0.');
  }
  if (!Number.isFinite(sprouted) || sprouted < 0 || sprouted > total) {
    throw new Error('Sprouted seeds must be between 0 and total seeds.');
  }
  if (!Number.isFinite(plannedKg) || plannedKg <= 0) {
    throw new Error('Planned seed kg must be greater than 0.');
  }

  const standardPct = CROP_STANDARDS[crop];
  const rawGerminationPct = (sprouted / total) * 100;
  const germinationPct = roundOne(rawGerminationPct);

  const reasons: string[] = [];
  const actions: string[] = [];

  const belowMinimum = rawGerminationPct < 60;
  const belowStandard = rawGerminationPct < standardPct;
  const fieldReady = soil === 'Moist';
  const seedReady = !belowMinimum;

  let adjustedKg: number | null = null;
  let extraKg: number | null = null;

  if (belowMinimum) {
    reasons.push(
      `Germination is ${germinationPct}% (${sprouted}/${total}), below the 60% minimum.`
    );
    actions.push(
      'Do not sow this seed lot. Replace with a fresh seed lot and test 100 seeds before sowing.'
    );
  } else if (belowStandard) {
    adjustedKg = roundOne((plannedKg * standardPct) / rawGerminationPct);
    extraKg = roundOne(adjustedKg - plannedKg);
    reasons.push(
      `Germination is ${germinationPct}% (${sprouted}/${total}), below the ${standardPct}% standard for ${CROP_LABELS[crop]}.`
    );
    actions.push(
      `Increase seed rate from ${roundOne(plannedKg)} kg to ${adjustedKg} kg (+${extraKg} kg extra) to match ${standardPct}% standard.`
    );
  } else {
    adjustedKg = roundOne(plannedKg);
    extraKg = 0;
    reasons.push(
      `Germination is ${germinationPct}% (${sprouted}/${total}), meeting the ${standardPct}% standard for ${CROP_LABELS[crop]}.`
    );
  }

  if (soil === 'Dry') {
    reasons.push('Soil is dry right now, so the field is not ready for sowing.');
    actions.push('Wait for rain or give a light pre-sowing irrigation until soil is moist.');
  } else if (soil === 'Waterlogged') {
    reasons.push('Soil is waterlogged right now, so the field is not ready for sowing.');
    actions.push('Drain standing water and let the soil dry to a moist state before sowing.');
  } else {
    reasons.push('Soil is moist and ready for sowing.');
  }

  if (rain === 'Too much') {
    reasons.push('Rain this season has been too much.');
    actions.push('Check field bunds and drainage channels so excess water can flow out.');
  } else if (rain === 'Less') {
    reasons.push('Rain this season has been less than normal.');
    actions.push('Plan irrigation access before and after sowing.');
  }

  if (previousCrop === crop) {
    reasons.push(`Previous crop was also ${crop}.`);
    actions.push('Check old crop residue in the field for pests and disease before sowing.');
  }

  let status: SowingStatus;
  let tone: StatusTone;

  if (belowMinimum) {
    status = 'Do Not Sow This Seed';
    tone = 'danger';
  } else if (!fieldReady) {
    status = 'Hold and Fix Field';
    tone = 'soil';
  } else if (belowStandard) {
    status = 'Increase Seed Rate';
    tone = 'wheat';
  } else {
    status = 'Sow Normally';
    tone = 'green';
  }

  if (status === 'Sow Normally' && actions.length === 0) {
    actions.push('Proceed with normal sowing at the planned seed rate.');
  }

  return {
    crop,
    standardPct,
    germinationPct,
    sprouted,
    total,
    status,
    tone,
    seedReady,
    fieldReady,
    plannedKg: roundOne(plannedKg),
    adjustedKg,
    extraKg,
    reasons,
    actions,
  };
}
