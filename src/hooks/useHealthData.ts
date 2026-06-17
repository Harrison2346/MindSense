/**
 * useHealthData.ts
 * ─────────────────────────────────────────────────────────────────────────────
 * React hook that drives the full Android Health Connect lifecycle:
 *
 *   1. On mount → check availability → request permissions if available.
 *   2. Fetch all three metrics in parallel.
 *   3. Expose loading / error states per metric.
 *   4. Refresh automatically every `refreshIntervalMs` milliseconds (default 30 s).
 *   5. Expose a manual `refresh()` trigger.
 *
 * The hook never throws; every metric has its own `loading` and `error`
 * fields so the UI can show granular skeleton states.
 * ─────────────────────────────────────────────────────────────────────────────
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import {
  checkAvailability,
  requestPermissions,
  getHeartRate,
  getSleepData,
  getSteps,
  type PermissionStatus,
  type HeartRateResult,
  type SleepResult,
  type StepsResult,
} from '../services/healthService';
import { getHealthData, saveHealthData } from '../services/storageService';

// ─── Per-metric loading wrapper ───────────────────────────────────────────────

export interface LoadableMetric<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
}

// ─── Hook return type ─────────────────────────────────────────────────────────

export interface HealthDataState {
  /** Whether Health Connect is available in this environment */
  isAvailable: boolean;
  /** Permission status: 'granted' | 'denied' | 'unavailable' | 'pending' */
  permissionStatus: PermissionStatus | 'pending';
  /** True while the initial fetch is running */
  initialising: boolean;

  heartRate: LoadableMetric<HeartRateResult>;
  sleep:     LoadableMetric<SleepResult>;
  steps:     LoadableMetric<StepsResult>;

  /** Manually trigger a fresh fetch of all metrics */
  refresh: () => void;
  /** Last successful refresh timestamp */
  lastRefreshed: Date | null;
}

// ─── Defaults ─────────────────────────────────────────────────────────────────

const LOADING_METRIC = { data: null, loading: true, error: null };
const DEFAULT_INTERVAL_MS = 30_000; // 30 seconds

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useHealthData(refreshIntervalMs = DEFAULT_INTERVAL_MS): HealthDataState {
  const [isAvailable, setIsAvailable]           = useState(false);
  const [permissionStatus, setPermissionStatus] = useState<PermissionStatus | 'pending'>('pending');
  const [initialising, setInitialising]         = useState(true);
  const [lastRefreshed, setLastRefreshed]        = useState<Date | null>(null);

  // Initialize metrics from localStorage cache if available
  const [heartRate, setHeartRate] = useState<LoadableMetric<HeartRateResult>>(() => {
    const saved = getHealthData();
    return saved?.latestHr 
      ? { data: saved.latestHr, loading: false, error: null }
      : LOADING_METRIC;
  });
  const [sleep, setSleep] = useState<LoadableMetric<SleepResult>>(() => {
    const saved = getHealthData();
    return saved?.latestSleep 
      ? { data: saved.latestSleep, loading: false, error: null }
      : LOADING_METRIC;
  });
  const [steps, setSteps] = useState<LoadableMetric<StepsResult>>(() => {
    const saved = getHealthData();
    return saved?.latestSteps 
      ? { data: saved.latestSteps, loading: false, error: null }
      : LOADING_METRIC;
  });

  // Ref-guard: prevents state updates after unmount
  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; };
  }, []);

  // ── Core fetch function ────────────────────────────────────────────────────
  const fetchAll = useCallback(async () => {
    if (!mountedRef.current) return;

    // Set metrics to loading state (keep existing cached data as visual fallback)
    setHeartRate((prev) => ({ ...prev, loading: true, error: null }));
    setSleep    ((prev) => ({ ...prev, loading: true, error: null }));
    setSteps    ((prev) => ({ ...prev, loading: true, error: null }));

    // Fetch all three in parallel for maximum speed
    const [hrResult, sleepResult, stepsResult] = await Promise.all([
      getHeartRate(),
      getSleepData(),
      getSteps(),
    ]);

    if (!mountedRef.current) return;

    setHeartRate({ data: hrResult,    loading: false, error: hrResult.error    ?? null });
    setSleep    ({ data: sleepResult, loading: false, error: sleepResult.error  ?? null });
    setSteps    ({ data: stepsResult, loading: false, error: stepsResult.error  ?? null });
    setLastRefreshed(new Date());

    // Save fetched results to LocalStorage
    const saved = getHealthData();
    const existingHistory = saved?.heartRateHistory ?? [];
    const currentTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    let updatedHistory = [...existingHistory];
    const lastRecord = updatedHistory[updatedHistory.length - 1];

    if (!lastRecord || lastRecord.time !== currentTime) {
      updatedHistory.push({ time: currentTime, bpm: hrResult.bpm });
      if (updatedHistory.length > 24) {
        updatedHistory.shift();
      }
    } else {
      updatedHistory[updatedHistory.length - 1] = { time: currentTime, bpm: hrResult.bpm };
    }

    saveHealthData({
      latestHr: hrResult,
      latestSleep: sleepResult,
      latestSteps: stepsResult,
      heartRateHistory: updatedHistory,
      lastUpdated: new Date().toISOString()
    });
  }, []);

  // ── Initialisation: check availability → request permissions → fetch ───────
  useEffect(() => {
    let cancelled = false;

    async function init() {
      const available = checkAvailability() !== 'unavailable';
      if (!mountedRef.current || cancelled) return;
      setIsAvailable(available);

      if (available) {
        const status = await requestPermissions();
        if (!mountedRef.current || cancelled) return;
        setPermissionStatus(status);
      } else {
        setPermissionStatus('unavailable');
      }

      // Fetch regardless (service always falls back to demo)
      await fetchAll();
      if (!mountedRef.current || cancelled) return;
      setInitialising(false);
    }

    init();
    return () => { cancelled = true; };
  }, [fetchAll]);

  // ── Auto-refresh interval ─────────────────────────────────────────────────
  useEffect(() => {
    if (initialising) return; // wait until first load is done

    const id = setInterval(() => {
      if (mountedRef.current) fetchAll();
    }, refreshIntervalMs);

    return () => clearInterval(id);
  }, [initialising, fetchAll, refreshIntervalMs]);

  // ── Public refresh trigger ────────────────────────────────────────────────
  const refresh = useCallback(() => {
    if (!initialising) fetchAll();
  }, [initialising, fetchAll]);

  return {
    isAvailable,
    permissionStatus,
    initialising,
    heartRate,
    sleep,
    steps,
    refresh,
    lastRefreshed,
  };
}
