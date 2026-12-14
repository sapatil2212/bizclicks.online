'use client';

import { useCallback, useEffect, useState } from 'react';

const KEY = 'restaurant:sound';

/** Short two-tone chime (WebAudio), so no audio file is needed. */
export function playChime() {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    [880, 1320].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = freq;
      osc.type = 'sine';
      const t = ctx.currentTime + i * 0.18;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.25, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.32);
    });
    setTimeout(() => void ctx.close(), 1000);
  } catch {
    /* sound is optional */
  }
}

/** On/off switch for new-order sounds, remembered per browser. */
export function useSoundSetting(): [boolean, (on: boolean) => void] {
  const [on, setOn] = useState(true);
  useEffect(() => { setOn(localStorage.getItem(KEY) !== 'off'); }, []);
  const set = useCallback((v: boolean) => {
    setOn(v);
    localStorage.setItem(KEY, v ? 'on' : 'off');
    if (v) playChime();
  }, []);
  return [on, set];
}
