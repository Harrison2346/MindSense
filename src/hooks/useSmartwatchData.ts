import { useState, useEffect } from 'react';
import { getHealthData, getStressData } from '../services/storageService';

export interface SmartwatchReading {
  time: string;
  stress: number;
  heartRate: number;
  hrv: number;
  activity: number;
}

export interface SmartwatchState {
  isConnected: boolean;
  deviceName: string;
  batteryLevel: number;
  currentMetrics: {
    stressScore: number; // 0-100
    heartRate: number; // BPM
    hrv: number; // ms
    sleepScore: number; // 0-100
    sleepDuration: string; // "7h 42m"
    steps: number;
    calories: number;
  };
  history: SmartwatchReading[];
}

export function useSmartwatchData() {
  const [data, setData] = useState<SmartwatchState>(() => {
    const health = getHealthData();
    const stress = getStressData();
    
    return {
      isConnected: true,
      deviceName: "Tango TG-SW-100",
      batteryLevel: 84,
      currentMetrics: {
        stressScore: stress?.stressScore ?? 20, // Calm
        heartRate: health?.latestHr?.bpm ?? 72,
        hrv: 72,
        sleepScore: stress?.wellnessScore ?? 85,
        sleepDuration: health?.latestSleep?.duration ?? "7h 30m",
        steps: health?.latestSteps?.count ?? 6000,
        calories: 320
      },
      history: [
        { time: '08:00', stress: 45, heartRate: 72, hrv: 64, activity: 120 },
        { time: '10:00', stress: 58, heartRate: 85, hrv: 55, activity: 480 },
        { time: '12:00', stress: 62, heartRate: 82, hrv: 58, activity: 200 },
        { time: '14:00', stress: 78, heartRate: 98, hrv: 42, activity: 350 }, 
        { time: '16:00', stress: 40, heartRate: 75, hrv: 68, activity: 900 }, 
        { time: '18:00', stress: 28, heartRate: 64, hrv: 78, activity: 150 },
        { time: '20:00', stress: 22, heartRate: 60, hrv: 82, activity: 80 },
        { time: '22:00', stress: 25, heartRate: 62, hrv: 80, activity: 30 }
      ]
    };
  });

  // Pull updates from localStorage every 2 seconds to synchronize across all components/pages
  useEffect(() => {
    const sync = () => {
      const health = getHealthData();
      const stress = getStressData();
      
      if (health || stress) {
        setData(prev => ({
          ...prev,
          currentMetrics: {
            ...prev.currentMetrics,
            stressScore: stress?.stressScore ?? prev.currentMetrics.stressScore,
            heartRate: health?.latestHr?.bpm ?? prev.currentMetrics.heartRate,
            sleepDuration: health?.latestSleep?.duration ?? prev.currentMetrics.sleepDuration,
            steps: health?.latestSteps?.count ?? prev.currentMetrics.steps,
            sleepScore: stress?.wellnessScore ?? prev.currentMetrics.sleepScore
          }
        }));
      }
    };

    const interval = setInterval(sync, 2000);
    
    // Also listen to storage events (if open in multiple tabs)
    window.addEventListener('storage', sync);
    
    return () => {
      clearInterval(interval);
      window.removeEventListener('storage', sync);
    };
  }, []);

  return data;
}
