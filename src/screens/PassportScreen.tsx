import { useMemo, useState } from 'preact/hooks';
import type { AssessResult } from '../lib/assess';
import {
  buildPassportPayload,
  formatPassportQrText,
  generateQrMatrix,
  PASSPORT_DISCLAIMER,
} from '../lib/passport';
import { renderPassportCardBlob } from '../lib/passport-card';
import { IconBack, IconQr, IconShare } from '../components/Icons';

interface PassportScreenProps {
  result: AssessResult;
  brand: string;
  lotNumber: string;
  countDate: string;
  isSample: boolean;
  online: boolean;
  onChangeBrand: (brand: string) => void;
  onChangeLotNumber: (lot: string) => void;
  onPublishBatch: () => Promise<void>;
  onOpenBatches: () => void;
  onBack: () => void;
}

export function PassportScreen({
  result,
  brand,
  lotNumber,
  countDate,
  isSample,
  online,
  onChangeBrand,
  onChangeLotNumber,
  onPublishBatch,
  onOpenBatches,
  onBack,
}: PassportScreenProps) {
  const [copyNote, setCopyNote] = useState<string | null>(null);
  const [publishing, setPublishing] = useState(false);
  const payload = useMemo(
    () => buildPassportPayload(result, brand, lotNumber, countDate),
    [result, brand, lotNumber, countDate]
  );

  const passportText = useMemo(() => formatPassportQrText(payload), [payload]);

  const qrMatrix = useMemo(() => generateQrMatrix(passportText), [passportText]);

  const handleCopyPassport = async () => {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(passportText);
        setCopyNote('Seed Passport text copied.');
      } else {
        setCopyNote('Clipboard is not available on this browser.');
      }
    } catch {
      setCopyNote('Could not copy Passport text.');
    }
  };

  const handleSaveCardPng = async () => {
    try {
      const blob = await renderPassportCardBlob(payload, result.tone);
      const filename = `buaicheck-passport-${result.crop.toLowerCase()}.png`;
      const file = new File([blob], filename, { type: 'image/png' });

      if (
        typeof navigator !== 'undefined' &&
        navigator.canShare &&
        navigator.canShare({ files: [file] }) &&
        navigator.share
      ) {
        await navigator.share({
          title: `BuaiCheck Seed Passport (${payload.crop})`,
          files: [file],
        });
        setCopyNote('Seed Passport card shared.');
        return;
      }

      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setCopyNote('Seed Passport card saved as PNG.');
    } catch (err) {
      if ((err as Error).name !== 'AbortError') {
        setCopyNote('Could not export Passport card.');
      }
    }
  };

  const quiet = 2;
  const viewSize = qrMatrix.size + quiet * 2;

  return (
    <section aria-labelledby="passport-heading">
      <h2 id="passport-heading" class="section-title">
        Seed Passport
      </h2>

      {isSample && (
        <div class="notice notice-wheat" role="status">
          <strong>Sample data (demo):</strong> Generated completely offline.
        </div>
      )}

      <div class="card passport-card">
        <div class="passport-inner">
          <div class="passport-qr-header">
            <IconQr />
            <span>Offline Seed Lot Passport</span>
          </div>
          <div class={`passport-status-stamp status-${result.tone}`}>
            {payload.status}
          </div>

        <div class="qr-frame">
          <svg
            viewBox={`0 0 ${viewSize} ${viewSize}`}
            width="220"
            height="220"
            role="img"
            aria-label={`Seed Passport QR code for ${payload.crop}, status ${payload.status}`}
            class="qr-svg"
          >
            <rect width={viewSize} height={viewSize} fill="#FFFFFF" />
            {qrMatrix.modules.map((row, r) =>
              row.map((dark, c) =>
                dark ? (
                  <rect
                    key={`${r}-${c}`}
                    x={c + quiet}
                    y={r + quiet}
                    width={1}
                    height={1}
                    fill="#17261C"
                  />
                ) : null
              )
            )}
          </svg>
        </div>

        <dl class="passport-details">
          <div class="passport-row">
            <dt>Crop</dt>
            <dd>{payload.crop}</dd>
          </div>
          <div class="passport-row">
            <dt>Brand</dt>
            <dd>{payload.brand}</dd>
          </div>
          <div class="passport-row">
            <dt>Lot number</dt>
            <dd>{payload.lotNumber}</dd>
          </div>
          <div class="passport-row">
            <dt>Test date</dt>
            <dd>{payload.testDate}</dd>
          </div>
          <div class="passport-row">
            <dt>Sprouted / Total</dt>
            <dd>
              {payload.sprouted} / {payload.total} ({payload.germinationPct}%)
            </dd>
          </div>
          <div class="passport-row">
            <dt>Status</dt>
            <dd>{payload.status}</dd>
          </div>
        </dl>

        <div class="notice notice-wheat passport-disclaimer">
          <strong>{PASSPORT_DISCLAIMER}</strong>
        </div>

          <div class="passport-export-row">
            <button
              type="button"
              class="btn btn-wheat"
              onClick={handleSaveCardPng}
            >
              <IconQr />
              <span>Save / Share Card PNG</span>
            </button>
            <button
              type="button"
              class="btn btn-secondary"
              onClick={handleCopyPassport}
            >
              <IconShare />
              <span>Copy Passport text</span>
            </button>
            <button
              type="button"
              class="btn btn-secondary"
              disabled={publishing || !online}
              onClick={async () => {
                if (!lotNumber.trim()) {
                  setCopyNote('Enter a lot number below first to share this batch.');
                  return;
                }
                setPublishing(true);
                setCopyNote(null);
                try {
                  await onPublishBatch();
                  setCopyNote('Shared to Tested Batches list so other farmers can search it.');
                } catch (err) {
                  setCopyNote((err as Error).message || 'Could not share batch.');
                } finally {
                  setPublishing(false);
                }
              }}
            >
              <IconShare />
              <span>
                {publishing
                  ? 'Sharing batch...'
                  : online
                  ? 'Share to Tested Batches'
                  : 'Offline (share when online)'}
              </span>
            </button>
            <button
              type="button"
              class="btn btn-secondary"
              onClick={onOpenBatches}
            >
              <span>Browse Tested Batches</span>
            </button>
          </div>
          {copyNote && (
            <p class="helper-text share-feedback" aria-live="polite">
              {copyNote}
            </p>
          )}
        </div>
      </div>

      <div class="card">
        <h3 class="card-title">Update bag details (optional)</h3>
        <div class="form-grid">
          <div class="form-row">
            <label for="passport-brand" class="input-label">
              Seed brand / variety
            </label>
            <input
              id="passport-brand"
              type="text"
              class="text-input"
              placeholder="e.g. Sabour / Local bag"
              value={brand}
              onInput={(e) => onChangeBrand(e.currentTarget.value)}
            />
          </div>
          <div class="form-row">
            <label for="passport-lot" class="input-label">
              Lot number
            </label>
            <input
              id="passport-lot"
              type="text"
              class="text-input"
              placeholder="e.g. LOT-2026-04"
              value={lotNumber}
              onInput={(e) => onChangeLotNumber(e.currentTarget.value)}
            />
          </div>
        </div>
      </div>

      <div class="action-bar">
        <button type="button" class="btn btn-primary" onClick={onBack}>
          <IconBack />
          <span>Back to Sowing Card</span>
        </button>
      </div>
    </section>
  );
}
