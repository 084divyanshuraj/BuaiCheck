import { useMemo, useState } from 'preact/hooks';
import type { Crop } from '../lib/assess';
import { filterBatches, statusTone, type TestedBatch } from '../lib/batches';
import { PASSPORT_DISCLAIMER } from '../lib/passport';
import { IconQr, IconRetry } from '../components/Icons';

interface BatchesScreenProps {
  batches: TestedBatch[];
  loading: boolean;
  online: boolean;
  fromServer: boolean;
  onRefresh: () => void;
  onUseBatchForField: (batch: TestedBatch) => void;
  onOpenBatchPassport: (batch: TestedBatch) => void;
  onStartOwnCheck: () => void;
}

const CROP_FILTERS: ('All' | Crop)[] = ['All', 'Rice', 'Wheat', 'Maize'];

export function BatchesScreen({
  batches,
  loading,
  online,
  fromServer,
  onRefresh,
  onUseBatchForField,
  onOpenBatchPassport,
  onStartOwnCheck,
}: BatchesScreenProps) {
  const [query, setQuery] = useState('');
  const [cropFilter, setCropFilter] = useState<'All' | Crop>('All');

  const filtered = useMemo(
    () => filterBatches(batches, query, cropFilter),
    [batches, query, cropFilter]
  );

  return (
    <section aria-labelledby="batches-heading">
      <div class="section-header">
        <h2 id="batches-heading" class="section-title">
          Tested batches
        </h2>
        <button
          type="button"
          class="btn btn-secondary btn-compact"
          disabled={loading || !online}
          onClick={onRefresh}
        >
          <IconRetry size={16} />
          <span>{loading ? 'Loading...' : 'Refresh'}</span>
        </button>
      </div>

      <p class="helper-text">
        Check if a seed lot has already been tested before testing a new bag.
        {!online || !fromServer
          ? ' Showing saved & demo batches cached offline.'
          : ''}
      </p>

      <div class="card">
        <div class="form-row">
          <label for="batch-search" class="input-label">
            Search lot number, brand, or crop
          </label>
          <input
            id="batch-search"
            type="search"
            class="text-input"
            placeholder="e.g. SAMPLE-BIH-2026, Sabour, Wheat"
            value={query}
            onInput={(e) => setQuery(e.currentTarget.value)}
          />
        </div>

        <div class="filter-row" role="group" aria-label="Filter by crop">
          {CROP_FILTERS.map((c) => (
            <button
              key={c}
              type="button"
              class={cropFilter === c ? 'filter-btn filter-btn-active' : 'filter-btn'}
              aria-pressed={cropFilter === c}
              onClick={() => setCropFilter(c)}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      <p class="helper-text" aria-live="polite">
        Showing <strong>{filtered.length}</strong> of {batches.length} tested{' '}
        {batches.length === 1 ? 'batch' : 'batches'}.
      </p>

      {filtered.length === 0 ? (
        <div class="card">
          <p class="helper-text">
            No matching seed batch found for &ldquo;{query.trim() || cropFilter}&rdquo;.
          </p>
          <button
            type="button"
            class="btn btn-primary"
            onClick={onStartOwnCheck}
          >
            <span>Test this batch now</span>
          </button>
        </div>
      ) : (
        <ul class="batches-list">
          {filtered.map((batch) => {
            const tone = statusTone(batch.status);
            return (
              <li key={batch.id} class="card batch-card">
                <div class="batch-top">
                  <div>
                    <strong class="batch-lot">{batch.lotNumber}</strong>
                    <div class="batch-brand">
                      {batch.crop} · {batch.brand}
                    </div>
                  </div>
                  <span class={`batch-stamp status-${tone}`}>
                    {batch.germinationPct}%
                  </span>
                </div>

                <div class="batch-meta-row">
                  <span>
                    Count: <strong>{batch.sprouted}/{batch.total}</strong>
                  </span>
                  <span>Tested: {batch.testDate}</span>
                </div>

                <div class="batch-bottom">
                  <span class="batch-status-text">
                    {batch.status}
                    {batch.isSample ? ' (Sample)' : ''}
                  </span>
                  <div class="batch-actions">
                    <button
                      type="button"
                      class="btn btn-wheat btn-compact"
                      onClick={() => onUseBatchForField(batch)}
                    >
                      <span>Check my field</span>
                    </button>
                    <button
                      type="button"
                      class="btn btn-secondary btn-compact"
                      onClick={() => onOpenBatchPassport(batch)}
                    >
                      <IconQr size={16} />
                      <span>Passport</span>
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <p class="safety-note">{PASSPORT_DISCLAIMER}.</p>
    </section>
  );
}
