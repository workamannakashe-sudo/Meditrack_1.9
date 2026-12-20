export function notificationsSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export function getNotificationPermission(): NotificationPermission | 'unsupported' {
  if (!notificationsSupported()) return 'unsupported';
  return Notification.permission;
}

export async function requestNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (!notificationsSupported()) return 'unsupported';
  try {
    return await Notification.requestPermission();
  } catch {
    return 'denied';
  }
}

export function showDoseNotification(title: string, body: string): void {
  if (!notificationsSupported()) return;
  if (Notification.permission !== 'granted') return;
  try {
    new Notification(title, {
      body,
      icon: '/icon.svg',
    });
  } catch {
    // Ignore errors in restricted iframe sandboxes
  }
}

let sharedAudioUnlocked = false;

export function unlockAlarmAudio(): void {
  if (sharedAudioUnlocked || typeof window === 'undefined') return;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
  if (!AudioCtx) return;
  try {
    const ctx = new AudioCtx();
    void ctx.resume().then(() => {
      sharedAudioUnlocked = true;
      void ctx.close().catch(() => {});
    }).catch(() => {});
  } catch {
    // ignore
  }
}

export function playAlarmChime(): () => void {
  if (typeof window === 'undefined') return () => {};
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
  if (!AudioCtx) return () => {};

  let stopped = false;
  let timerId: number | null = null;
  let ctx: AudioContext | null = null;

  try {
    ctx = new AudioCtx();
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
    const playTone = (freq: number, start: number, dur: number) => {
      if (!ctx || stopped) return;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.14, start + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, start + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + dur + 0.02);
    };

    const pulse = () => {
      if (!ctx || stopped) return;
      const now = ctx.currentTime;
      playTone(587.33, now, 0.28); // D5
      playTone(783.99, now + 0.22, 0.34); // G5
      playTone(880.0, now + 0.48, 0.42); // A5
    };

    pulse();
    let count = 1;
    timerId = window.setInterval(() => {
      if (stopped || count >= 5) {
        if (timerId !== null) window.clearInterval(timerId);
        return;
      }
      pulse();
      count += 1;
    }, 3600);
  } catch {
    // Audio context may be blocked before user gesture
  }

  return () => {
    stopped = true;
    if (timerId !== null) window.clearInterval(timerId);
    try {
      void ctx?.close();
    } catch {
      // ignore
    }
  };
}

export function triggerAlarmVibration(): void {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate([220, 120, 220]);
    } catch {
      // ignore
    }
  }
}

