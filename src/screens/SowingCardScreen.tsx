import { useEffect, useState } from 'preact/hooks';
import { CROP_LABELS, type AssessResult } from '../lib/assess';
import { buildShareText, buildSmsHref } from '../lib/passport';
import {
  IconAlert,
  IconBack,
  IconCheck,
  IconQr,
  IconShare,
  IconSpeaker,
  IconStop,
} from '../components/Icons';

interface SowingCardScreenProps {
  result: AssessResult;
  plannedKg: number;
  countMethod: 'hand' | 'photo';
  isSample: boolean;
  onChangePlannedKg: (kg: number) => void;
  onSaveCheck: () => void;
  onBack: () => void;
  onOpenPassport: () => void;
}

function StatusIcon({ tone }: { tone: AssessResult['tone'] }) {
  if (tone === 'green') return <IconCheck size={24} />;
  if (tone === 'danger') return <IconStop size={24} />;
  return <IconAlert size={24} />;
}

export function SowingCardScreen({
  result,
  plannedKg,
  countMethod,
  isSample,
  onChangePlannedKg,
  onSaveCheck,
  onBack,
  onOpenPassport,
}: SowingCardScreenProps) {
  const [shareNote, setShareNote] = useState<string | null>(null);
  const [savedNote, setSavedNote] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [kgText, setKgText] = useState(() => String(plannedKg));
  const [kgError, setKgError] = useState<string | null>(null);
  const shareText = buildShareText(result);
  const smsHref = buildSmsHref(shareText);
  const speechSupported =
    typeof window !== 'undefined' && 'speechSynthesis' in window;

  useEffect(() => {
    setKgText(String(plannedKg));
    setKgError(null);
    setSavedNote(false);
  }, [plannedKg, result.crop, result.sprouted, result.total, result.status]);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const handleToggleSpeak = () => {
    if (!speechSupported) return;
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    window.speechSynthesis.cancel();
    const msg = new SpeechSynthesisUtterance(
      `${CROP_LABELS[result.crop]}. Status: ${result.status}. Germination ${result.germinationPct} percent. ${result.actions.join(' ')}`
    );
    msg.lang = 'en-IN';
    msg.rate = 0.95;
    msg.onend = () => setSpeaking(false);
    msg.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(msg);
  };

  const handleShare = async () => {
    try {
      if (typeof navigator !== 'undefined' && navigator.share) {
        await navigator.share({
          title: `BuaiCheck: ${CROP_LABELS[result.crop]}`,
          text: shareText,
        });
        setShareNote('Shared Sowing Card.');
        return;
      }
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(shareText);
        setShareNote('Sowing Card copied to clipboard. Paste into SMS or chat.');
        return;
      }
      setShareNote('Use the Send by SMS button below to share.');
    } catch (err) {
      if ((err as Error).name !== 'AbortError') {
        setShareNote('Could not open share sheet. Try Send by SMS.');
      }
    }
  };

  return (
    <section aria-labelledby="card-heading">
      <h2 id="card-heading" class="section-title">
        4. Sowing Card
      </h2>

      {isSample && (
        <div class="notice notice-wheat" role="status">
          <strong>Sample data (demo):</strong> Change any input to check your own
          seed lot.
        </div>
      )}

      <div class={`status-banner status-${result.tone}`} aria-live="polite">
        <div class="status-header">
          <StatusIcon tone={result.tone} />
          <span class="status-title">{result.status}</span>
        </div>
        <div class="status-sub">
          {CROP_LABELS[result.crop]} germination: {result.germinationPct}% (
          {result.sprouted}/{result.total}) — standard {result.standardPct}%
        </div>
        {speechSupported && (
          <button
            type="button"
            class="btn btn-secondary btn-compact speak-btn"
            onClick={handleToggleSpeak}
          >
            <IconSpeaker size={18} />
            <span>{speaking ? 'Stop reading' : 'Read aloud'}</span>
          </button>
        )}
      </div>

      <div
        class="card"
        role="region"
        aria-label={`Germination meter: ${result.germinationPct} percent vs ${result.standardPct} percent standard`}
      >
        <div class="meter-labels">
          <span>Your seed: <strong>{result.germinationPct}%</strong></span>
          <span>60% min · <strong>{result.standardPct}%</strong> std</span>
        </div>
        <div class="meter-track" aria-hidden="true">
          <div
            class={`meter-fill meter-${result.tone}`}
            style={{ width: `${Math.min(100, Math.max(0, result.germinationPct))}%` }}
          />
          <span class="meter-tick meter-tick-min" style={{ left: '60%' }} />
          <span
            class="meter-tick meter-tick-std"
            style={{ left: `${result.standardPct}%` }}
          />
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
            min={0.5}
            step="0.5"
            aria-invalid={kgError !== null}
            class="text-input input-large"
            value={kgText}
            onInput={(e) => {
              const raw = e.currentTarget.value;
              setKgText(raw);
              const val = Number(raw);
              if (raw.trim() === '' || !Number.isFinite(val) || val <= 0) {
                setKgError('Enter planned seed kg greater than 0.');
                return;
              }
              setKgError(null);
              onChangePlannedKg(val);
            }}
          />
          {kgError && (
            <p class="error-text" role="alert">
              {kgError}
            </p>
          )}
        </div>

        {result.adjustedKg === null ? (
          <div class="notice notice-danger kg-stop-note">
            <strong>No adjusted kg calculated:</strong> Germination is below 60%.
            Do not sow this seed lot — prevents wasting {result.plannedKg} kg of weak seed across your field.
          </div>
        ) : (
          <div>
            <div class="kg-grid">
              <div class="kg-box">
                <span class="kg-label">Planned kg</span>
                <strong class="kg-value">{result.plannedKg} kg</strong>
              </div>
              <div class="kg-box kg-box-highlight">
                <span class="kg-label">Adjusted kg</span>
                <strong class="kg-value">{result.adjustedKg} kg</strong>
              </div>
              <div class="kg-box">
                <span class="kg-label">Extra kg</span>
                <strong class="kg-value">+{result.extraKg} kg</strong>
              </div>
            </div>
            {result.extraKg !== null && result.extraKg > 0 && (
              <p class="stand-impact">
                Without adjusting, only{' '}
                <strong>
                  {Math.round(((result.plannedKg * result.germinationPct) / 100) * 10) / 10}{' '}
                  kg
                </strong>{' '}
                of your {result.plannedKg} kg will sprout. Adding +{result.extraKg} kg
                protects your full plant stand.
              </p>
            )}
          </div>
        )}
      </div>

      <div class="card">
        <h3 class="card-title">Every reason</h3>
        <ul class="reason-list">
          {result.reasons.map((r, i) => (
            <li key={i} class="reason-item">
              {r}
            </li>
          ))}
        </ul>
      </div>

      <div class="card">
        <h3 class="card-title">What to do now</h3>
        <ol class="action-checklist">
          {result.actions.map((a, i) => (
            <li key={i} class="action-check-item">
              <span class="action-check-box" aria-hidden="true">
                {i + 1}
              </span>
              <span>{a}</span>
            </li>
          ))}
        </ol>
      </div>

      <div class="card">
        <h3 class="card-title">Share or save offline</h3>
        <div class="share-row">
          <button
            type="button"
            class="btn btn-secondary"
            onClick={handleShare}
          >
            <IconShare />
            <span>Share / Copy</span>
          </button>
          <a href={smsHref} class="btn btn-wheat">
            <IconShare />
            <span>Send by SMS</span>
          </a>
        </div>
        <button
          type="button"
          class="btn btn-secondary save-check-btn"
          onClick={() => {
            onSaveCheck();
            setSavedNote(true);
          }}
        >
          <IconCheck />
          <span>{savedNote ? 'Saved to this phone' : 'Save check for bag comparison'}</span>
        </button>
        {shareNote && (
          <p class="helper-text share-feedback" aria-live="polite">
            {shareNote}
          </p>
        )}
      </div>

      <p class="safety-note">
        Soil and rain are as reported by the farmer.
        {countMethod === 'photo'
          ? ' AI count is an estimate — verify markers before sowing.'
          : ''}
      </p>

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
