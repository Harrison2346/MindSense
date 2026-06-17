import { useState, useEffect, useRef, useCallback } from 'react';

export type NotificationPermissionState = NotificationPermission | 'unsupported';

interface UseWellnessAlertsOptions {
  cooldownMs?: number;
  enabled?: boolean;
}

export function useWellnessAlerts(
  stressLevel: 'Low' | 'Medium' | 'High',
  options: UseWellnessAlertsOptions = {}
) {
  const { cooldownMs = 5 * 60 * 1000, enabled = true } = options; // 5-minute cooldown default
  
  const [permission, setPermission] = useState<NotificationPermissionState>(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      return 'unsupported';
    }
    return Notification.permission;
  });

  const lastNotifiedRef = useRef<number>(0);
  const prevStressLevelRef = useRef<'Low' | 'Medium' | 'High'>('Low');

  // Request browser notification permissions
  const requestPermission = useCallback(async (): Promise<boolean> => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setPermission('unsupported');
      return false;
    }

    try {
      const res = await Notification.requestPermission();
      setPermission(res);
      return res === 'granted';
    } catch (e) {
      console.error('Error requesting notification permission', e);
      return false;
    }
  }, []);

  // Send a custom notification helper
  const sendNotification = useCallback((title: string, body: string) => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    if (Notification.permission !== 'granted') return;

    try {
      // Create a native HTML5 notification
      new Notification(title, {
        body,
        // We can add a custom icon if available, otherwise default browser icon is fine
        tag: 'mindsense-stress-alert', // Prevents stack of alerts
        requireInteraction: false,
      });
    } catch (err) {
      console.error('Failed to create notification', err);
    }
  }, []);

  // Watch stress level for transitions to High stress
  useEffect(() => {
    if (!enabled || permission !== 'granted' || stressLevel !== 'High') {
      // Record previous stress level for edge transition detection
      prevStressLevelRef.current = stressLevel;
      return;
    }

    const prevStress = prevStressLevelRef.current;
    const now = Date.now();
    const timeSinceLastNotification = now - lastNotifiedRef.current;

    // Trigger conditions:
    // 1. Stress transitioned to High (edge trigger: Low/Medium -> High)
    // 2. Cooldown period has elapsed (in case stress stays High for a long time)
    const isTransition = prevStress !== 'High';
    const isCooldownElapsed = timeSinceLastNotification >= cooldownMs;

    if (isTransition || isCooldownElapsed) {
      sendNotification(
        'High Stress Detected',
        'High stress detected. Try breathing exercises or calming music.'
      );
      lastNotifiedRef.current = now;
    }

    prevStressLevelRef.current = stressLevel;
  }, [stressLevel, permission, enabled, cooldownMs, sendNotification]);

  // Expose a direct trigger for manual simulator testing (ignores edge-triggering, respects permission)
  const triggerManualAlert = useCallback(() => {
    if (permission === 'default') {
      requestPermission().then((granted) => {
        if (granted) {
          sendNotification(
            'High Stress Detected',
            'High stress detected. Try breathing exercises or calming music.'
          );
        }
      });
    } else if (permission === 'granted') {
      sendNotification(
        'High Stress Detected',
        'High stress detected. Try breathing exercises or calming music.'
      );
    }
  }, [permission, requestPermission, sendNotification]);

  return {
    permission,
    requestPermission,
    triggerManualAlert,
  };
}

export default useWellnessAlerts;
