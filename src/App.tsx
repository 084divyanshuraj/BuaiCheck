import { useCallback, useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { assess } from './lib/assess';
import {
  fetchTestedBatches,
  loadCachedBatches,
  mergeBatches,
  publishTestedBatch,
  type TestedBatch,
} from './lib/batches';
import {
  deleteLotCheck,
  listLotChecks,
  saveLotCheck,
  type SavedLotCheck,
} from './lib/history';
import { countPoints } from './lib/image';
import {
  deleteQueueItem,
  enqueuePhoto,
  listQueueItems,
  NetworkRetryError,
  postPhotoCount,
  resetStaleSendingItems,
  updateQueueItem,
  type PhotoQueueItem,
} from './lib/queue';
import {
  addDaysIso,
  createInitialState,
  createSampleState,
  defaultCountDays,
  defaultPlannedKg,
  type AppState,
  type ScreenId,
  type SeedPoint,
} from './lib/types';
import { IconBrandEmblem, IconOffline, IconWifi } from './components/Icons';
import { FieldDetailsScreen } from './screens/FieldDetailsScreen';
import { SeedTestScreen } from './screens/SeedTestScreen';
import { CountScreen } from './screens/CountScreen';
import { SowingCardScreen } from './screens/SowingCardScreen';
import { PassportScreen } from './screens/PassportScreen';
import { BatchesScreen } from './screens/BatchesScreen';
import { HomeScreen } from './screens/HomeScreen';

const STORAGE_KEY = 'buaicheck:state:v1';

function loadSavedState(): AppState {
  const fallback = createInitialState();
  if (typeof window === 'undefined' || !window.localStorage) return fallback;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<AppState>;
    if (!parsed || typeof parsed !== 'object') return fallback;
    return {
      ...fallback,
      ...parsed,
      // Never persist large photo data URLs or transient marker arrays in localStorage
      photoDataUrl: null,
      points: [],
      confidence: null,
      aiNote: null,
      countMethod: 'hand',
    };
  } catch {
    return fallback;
  }
}

const STEP_TABS: { id: Exclude<ScreenId, 'passport'>; label: string }[] = [
  { id: 'field', label: '1. Field' },
  { id: 'test', label: '2. Test' },
  { id: 'count', label: '3. AI' },
  { id: 'card', label: '4. Card' },
  { id: 'batches', label: 'Batches' },
];

export function App() {
  const [screen, setScreen] = useState<ScreenId>('home');
  const [state, setState] = useState<AppState>(() => loadSavedState());
  const [savedChecks, setSavedChecks] = useState<SavedLotCheck[]>(() =>
    listLotChecks()
  );
  const [serverBatches, setServerBatches] = useState<TestedBatch[]>(() =>
    loadCachedBatches()
  );
  const [batchesFromServer, setBatchesFromServer] = useState(false);
  const [batchesLoading, setBatchesLoading] = useState(false);
  const [queue, setQueue] = useState<PhotoQueueItem[]>([]);
  const [online, setOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const processingRef = useRef(false);

  const refreshQueue = useCallback(async () => {
    try {
      const items = await listQueueItems();
      setQueue(items);
    } catch {
      // IndexedDB unavailable in restricted environments
    }
  }, []);

  const refreshBatches = useCallback(async () => {
    setBatchesLoading(true);
    try {
      const res = await fetchTestedBatches();
      setServerBatches(res.batches);
      setBatchesFromServer(res.fromServer);
    } finally {
      setBatchesLoading(false);
    }
  }, []);

  const applyPhotoResult = useCallback(
    (
      dataUrl: string,
      points: SeedPoint[],
      confidence: number,
      aiNote?: string
    ) => {
      const stats = countPoints(points);
      setState((prev) => ({
        ...prev,
        countMethod: 'photo',
        photoDataUrl: dataUrl,
        points,
        confidence,
        aiNote: aiNote ?? null,
        sprouted: stats.total > 0 ? stats.sprouted : prev.sprouted,
        total: stats.total > 0 ? stats.total : prev.total,
        isSample: false,
      }));
    },
    []
  );

  const processItem = useCallback(
    async (item: PhotoQueueItem) => {
      const sending: PhotoQueueItem = {
        ...item,
        status: 'Sending',
        error: undefined,
      };
      await updateQueueItem(sending);
      await refreshQueue();

      try {
        const res = await postPhotoCount(item.base64);
        const done: PhotoQueueItem = {
          ...sending,
          status: 'Done',
          result: res,
          error: res.isSeedPhoto
            ? undefined
            : res.note ||
              'Photo did not look like seeds on a cloth. Take another clear top-down photo.',
        };
        await updateQueueItem(done);
        await refreshQueue();
        if (res.isSeedPhoto && res.points.length > 0) {
          applyPhotoResult(item.dataUrl, res.points, res.confidence, res.note);
        }
        return done;
      } catch (err) {
        const isNetDrop = err instanceof NetworkRetryError;
        const failed: PhotoQueueItem = {
          ...sending,
          status: isNetDrop ? 'Waiting' : 'Failed',
          error: (err as Error).message || 'Could not count seeds from photo.',
        };
        await updateQueueItem(failed);
        await refreshQueue();
        return failed;
      }
    },
    [applyPhotoResult, refreshQueue]
  );

  const flushWaitingQueue = useCallback(async () => {
    if (processingRef.current) return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) return;
    processingRef.current = true;
    try {
      const items = await listQueueItems();
      const waiting = items.filter((item) => item.status === 'Waiting');
      for (const item of waiting) {
        if (typeof navigator !== 'undefined' && !navigator.onLine) break;
        await processItem(item);
      }
    } finally {
      processingRef.current = false;
    }
  }, [processItem]);

  useEffect(() => {
    let mounted = true;
    resetStaleSendingItems()
      .then((items) => {
        if (mounted) setQueue(items);
        if (typeof navigator === 'undefined' || navigator.onLine) {
          void flushWaitingQueue();
        }
      })
      .catch(() => {
        // Ignore IndexedDB unavailability
      });

    void refreshBatches();

    const onOnline = () => {
      setOnline(true);
      void flushWaitingQueue();
      void refreshBatches();
    };
    const onOffline = () => setOnline(false);

    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      mounted = false;
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [flushWaitingQueue, refreshBatches]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.localStorage) return;
    try {
      const toSave = {
        crop: state.crop,
        previousCrop: state.previousCrop,
        rain: state.rain,
        soil: state.soil,
        testStartDate: state.testStartDate,
        countDate: state.countDate,
        brand: state.brand,
        lotNumber: state.lotNumber,
        sprouted: state.sprouted,
        total: state.total,
        plannedKg: state.plannedKg,
        isSample: state.isSample,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
    } catch {
      // Ignore storage quota / privacy mode errors
    }
  }, [
    state.crop,
    state.previousCrop,
    state.rain,
    state.soil,
    state.testStartDate,
    state.countDate,
    state.brand,
    state.lotNumber,
    state.sprouted,
    state.total,
    state.plannedKg,
    state.isSample,
  ]);

  const handleSubmitPhoto = async (dataUrl: string, base64: string) => {
    const item = await enqueuePhoto(dataUrl, base64, { status: 'Waiting' });
    await refreshQueue();
    if (!online) {
      return;
    }
    const done = await processItem(item);
    if (done.status === 'Waiting') {
      throw new Error(
        done.error || 'Network dropped. Saved to queue to auto-retry when back online.'
      );
    }
    if (done.status === 'Failed') {
      throw new Error(done.error || 'Photo count failed. Saved in queue to retry.');
    }
    if (done.result && !done.result.isSeedPhoto) {
      throw new Error(
        done.result.note ||
          'This does not look like a seed test photo. Take a clear photo of seeds on a cloth or enter by hand.'
      );
    }
  };

  const handleRetryQueueItem = async (item: PhotoQueueItem) => {
    await processItem(item);
  };

  const handleLoadQueueItem = (item: PhotoQueueItem) => {
    if (!item.result) return;
    applyPhotoResult(
      item.dataUrl,
      item.result.points,
      item.result.confidence,
      item.result.note
    );
  };

  const handleDeleteQueueItem = async (id: string) => {
    await deleteQueueItem(id);
    await refreshQueue();
  };

  const result = useMemo(() => {
    const safeTotal = state.total > 0 ? state.total : 100;
    const safeSprouted = Math.min(Math.max(0, state.sprouted), safeTotal);
    const safeKg = state.plannedKg > 0 ? state.plannedKg : 30;
    return assess({
      crop: state.crop,
      previousCrop: state.previousCrop,
      rain: state.rain,
      soil: state.soil,
      sprouted: safeSprouted,
      total: safeTotal,
      plannedKg: safeKg,
    });
  }, [state]);

  const handleLoadSample = () => {
    setState(createSampleState());
    setScreen('card');
  };

  const handleOpenAiDemo = () => {
    setState((prev) => ({ ...prev, countMethod: 'photo' }));
    setScreen('count');
  };

  const handleReset = () => {
    setState(createInitialState());
  };

  const handleSaveCheck = () => {
    const next = saveLotCheck({
      crop: state.crop,
      previousCrop: state.previousCrop,
      rain: state.rain,
      soil: state.soil,
      brand: state.brand,
      lotNumber: state.lotNumber,
      countDate: state.countDate,
      sprouted: result.sprouted,
      total: result.total,
      germinationPct: result.germinationPct,
      plannedKg: result.plannedKg,
      adjustedKg: result.adjustedKg,
      status: result.status,
      tone: result.tone,
    });
    setSavedChecks(next);
  };

  const handleLoadSavedCheck = (item: SavedLotCheck) => {
    setState((prev) => ({
      ...prev,
      crop: item.crop,
      previousCrop: item.previousCrop,
      rain: item.rain,
      soil: item.soil,
      brand: item.brand,
      lotNumber: item.lotNumber,
      countDate: item.countDate,
      sprouted: item.sprouted,
      total: item.total,
      plannedKg: item.plannedKg,
      countMethod: 'hand',
      photoDataUrl: null,
      points: [],
      confidence: null,
      aiNote: null,
      isSample: false,
    }));
    setScreen('card');
  };

  const handleDeleteSavedCheck = (id: string) => {
    setSavedChecks(deleteLotCheck(id));
  };

  const mergedBatches = useMemo(
    () => mergeBatches(serverBatches, savedChecks),
    [serverBatches, savedChecks]
  );

  const handlePublishBatch = async () => {
    await publishTestedBatch({
      crop: state.crop,
      brand: state.brand,
      lotNumber: state.lotNumber,
      testDate: state.countDate,
      sprouted: result.sprouted,
      total: result.total,
      status: result.status,
      isSample: state.isSample,
    });
    await refreshBatches();
  };

  const handleOpenBatchPassport = (batch: TestedBatch) => {
    setState((prev) => ({
      ...prev,
      crop: batch.crop,
      brand: batch.brand,
      lotNumber: batch.lotNumber,
      countDate: batch.testDate,
      sprouted: batch.sprouted,
      total: batch.total,
      plannedKg: defaultPlannedKg(batch.crop),
      soil: batch.status === 'Hold and Fix Field' ? 'Dry' : 'Moist',
      rain: 'Normal',
      previousCrop: batch.crop === 'Rice' ? 'Wheat' : 'Rice',
      countMethod: 'hand',
      photoDataUrl: null,
      points: [],
      confidence: null,
      aiNote: null,
      isSample: batch.isSample,
    }));
    setScreen('passport');
  };

  const handleUseBatchForField = (batch: TestedBatch) => {
    setState((prev) => ({
      ...prev,
      crop: batch.crop,
      brand: batch.brand,
      lotNumber: batch.lotNumber,
      countDate: batch.testDate,
      sprouted: batch.sprouted,
      total: batch.total,
      plannedKg: defaultPlannedKg(batch.crop),
      countMethod: 'hand',
      photoDataUrl: null,
      points: [],
      confidence: null,
      aiNote: null,
      isSample: batch.isSample,
    }));
    setScreen('field');
  };

  return (
    <div class="app-shell">
      <header class="topbar">
        <button
          type="button"
          class="brand-lockup brand-home-btn"
          aria-label="BuaiCheck Home"
          onClick={() => setScreen('home')}
        >
          <IconBrandEmblem />
          <div class="brand-text-col">
            <h1 class="brand-title">BuaiCheck</h1>
            <p class="brand-sub">Pre-sowing seed &amp; field guide</p>
          </div>
        </button>
        <div
          class={online ? 'net-badge net-online' : 'net-badge net-offline'}
          aria-live="polite"
        >
          {online ? <IconWifi size={18} /> : <IconOffline size={18} />}
          <span>{online ? 'Online' : 'Offline'}</span>
        </div>
      </header>

      <nav class="step-nav" aria-label="Check steps">
        {STEP_TABS.map((tab) => {
          const active =
            screen === tab.id || (screen === 'passport' && tab.id === 'card');
          return (
            <button
              key={tab.id}
              type="button"
              class={active ? 'step-tab step-tab-active' : 'step-tab'}
              aria-current={active ? 'step' : undefined}
              onClick={() => setScreen(tab.id)}
            >
              {tab.label}
            </button>
          );
        })}
      </nav>

      <main>
        {screen === 'home' && (
          <HomeScreen
            batchCount={mergedBatches.length}
            savedCount={savedChecks.length}
            onStartTest={() => setScreen('field')}
            onSeeResults={() => setScreen('batches')}
            onOpenAiDemo={handleOpenAiDemo}
            onLoadSample={handleLoadSample}
          />
        )}

        {screen === 'field' && (
          <FieldDetailsScreen
            crop={state.crop}
            previousCrop={state.previousCrop}
            rain={state.rain}
            soil={state.soil}
            isSample={state.isSample}
            savedChecks={savedChecks}
            onSelectCrop={(crop) =>
              setState((prev) => ({
                ...prev,
                crop,
                plannedKg: defaultPlannedKg(crop),
                countDate: addDaysIso(prev.testStartDate, defaultCountDays(crop)),
                isSample: false,
              }))
            }
            onSelectPreviousCrop={(previousCrop) =>
              setState((prev) => ({ ...prev, previousCrop, isSample: false }))
            }
            onSelectRain={(rain) =>
              setState((prev) => ({ ...prev, rain, isSample: false }))
            }
            onSelectSoil={(soil) =>
              setState((prev) => ({ ...prev, soil, isSample: false }))
            }
            onLoadSample={handleLoadSample}
            onOpenAiDemo={handleOpenAiDemo}
            onLoadSavedCheck={handleLoadSavedCheck}
            onDeleteSavedCheck={handleDeleteSavedCheck}
            onReset={handleReset}
            onNext={() => setScreen('test')}
          />
        )}

        {screen === 'test' && (
          <SeedTestScreen
            crop={state.crop}
            testStartDate={state.testStartDate}
            countDate={state.countDate}
            brand={state.brand}
            lotNumber={state.lotNumber}
            onChangeStartDate={(testStartDate) =>
              setState((prev) => ({
                ...prev,
                testStartDate,
                countDate: addDaysIso(
                  testStartDate,
                  defaultCountDays(prev.crop)
                ),
                isSample: false,
              }))
            }
            onChangeCountDate={(countDate) =>
              setState((prev) => ({ ...prev, countDate, isSample: false }))
            }
            onChangeBrand={(brand) =>
              setState((prev) => ({ ...prev, brand, isSample: false }))
            }
            onChangeLotNumber={(lotNumber) =>
              setState((prev) => ({ ...prev, lotNumber, isSample: false }))
            }
            onBack={() => setScreen('field')}
            onNext={() => setScreen('count')}
          />
        )}

        {screen === 'count' && (
          <CountScreen
            sprouted={state.sprouted}
            total={state.total}
            countMethod={state.countMethod}
            photoDataUrl={state.photoDataUrl}
            points={state.points}
            confidence={state.confidence}
            aiNote={state.aiNote}
            online={online}
            queue={queue}
            onChangeMethod={(countMethod) =>
              setState((prev) => ({ ...prev, countMethod }))
            }
            onChangeCounts={(sprouted, total) =>
              setState((prev) => ({ ...prev, sprouted, total, isSample: false }))
            }
            onChangePoints={(points) => {
              const stats = countPoints(points);
              setState((prev) => ({
                ...prev,
                points,
                sprouted: stats.sprouted,
                total: stats.total,
                isSample: false,
              }));
            }}
            onSubmitPhoto={handleSubmitPhoto}
            onRetryQueueItem={handleRetryQueueItem}
            onLoadQueueItem={handleLoadQueueItem}
            onDeleteQueueItem={handleDeleteQueueItem}
            onBack={() => setScreen('test')}
            onNext={() => setScreen('card')}
          />
        )}

        {screen === 'card' && (
          <SowingCardScreen
            result={result}
            plannedKg={state.plannedKg}
            countMethod={state.countMethod}
            isSample={state.isSample}
            onChangePlannedKg={(plannedKg) =>
              setState((prev) => ({ ...prev, plannedKg }))
            }
            onSaveCheck={handleSaveCheck}
            onBack={() => setScreen('count')}
            onOpenPassport={() => setScreen('passport')}
          />
        )}

        {screen === 'passport' && (
          <PassportScreen
            result={result}
            brand={state.brand}
            lotNumber={state.lotNumber}
            countDate={state.countDate}
            isSample={state.isSample}
            online={online}
            onChangeBrand={(brand) =>
              setState((prev) => ({ ...prev, brand, isSample: false }))
            }
            onChangeLotNumber={(lotNumber) =>
              setState((prev) => ({ ...prev, lotNumber, isSample: false }))
            }
            onPublishBatch={handlePublishBatch}
            onOpenBatches={() => setScreen('batches')}
            onBack={() => setScreen('card')}
          />
        )}

        {screen === 'batches' && (
          <BatchesScreen
            batches={mergedBatches}
            loading={batchesLoading}
            online={online}
            fromServer={batchesFromServer}
            onRefresh={() => void refreshBatches()}
            onUseBatchForField={handleUseBatchForField}
            onOpenBatchPassport={handleOpenBatchPassport}
            onStartOwnCheck={() => setScreen('field')}
          />
        )}
      </main>
    </div>
  );
}
