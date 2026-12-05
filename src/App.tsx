import { useEffect, useMemo, useState } from 'preact/hooks';
import { assess } from './lib/assess';
import {
  addDaysIso,
  createInitialState,
  createSampleState,
  defaultCountDays,
  defaultPlannedKg,
  type AppState,
  type ScreenId,
} from './lib/types';
import { IconOffline, IconWifi } from './components/Icons';
import { FieldDetailsScreen } from './screens/FieldDetailsScreen';
import { SeedTestScreen } from './screens/SeedTestScreen';
import { CountScreen } from './screens/CountScreen';
import { SowingCardScreen } from './screens/SowingCardScreen';
import { PassportScreen } from './screens/PassportScreen';

const STEP_TABS: { id: Exclude<ScreenId, 'passport'>; label: string }[] = [
  { id: 'field', label: '1. Field' },
  { id: 'test', label: '2. Test' },
  { id: 'count', label: '3. Count' },
  { id: 'card', label: '4. Card' },
];

export function App() {
  const [screen, setScreen] = useState<ScreenId>('field');
  const [state, setState] = useState<AppState>(() => createInitialState());
  const [online, setOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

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

  return (
    <div class="app-shell">
      <header class="topbar">
        <div>
          <h1 class="brand-title">BuaiCheck</h1>
          <p class="brand-sub">Seed &amp; field readiness check</p>
        </div>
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
        {screen === 'field' && (
          <FieldDetailsScreen
            crop={state.crop}
            previousCrop={state.previousCrop}
            rain={state.rain}
            soil={state.soil}
            isSample={state.isSample}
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
            online={online}
            onChangeMethod={(countMethod) =>
              setState((prev) => ({ ...prev, countMethod }))
            }
            onChangeCounts={(sprouted, total) =>
              setState((prev) => ({ ...prev, sprouted, total, isSample: false }))
            }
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
            onChangeBrand={(brand) =>
              setState((prev) => ({ ...prev, brand, isSample: false }))
            }
            onChangeLotNumber={(lotNumber) =>
              setState((prev) => ({ ...prev, lotNumber, isSample: false }))
            }
            onBack={() => setScreen('card')}
          />
        )}
      </main>
    </div>
  );
}
