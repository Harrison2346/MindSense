/**
 * audioSynth.ts
 * ─────────────────────────────────────────────────────────────────────────────
 * Real-time Web Audio API synthesizer for MINDSENSE Relaxation Center.
 *
 * Generates three immersive soundscapes entirely in the browser:
 *   • Rain      — Pink noise through dynamic lowpass / bandpass filters
 *   • Nature    — LFO-modulated pink noise simulating rolling ocean/wind
 *   • Piano     — Generative pentatonic melody with delay reverb
 *
 * Usage:
 *   const synth = new RelaxationSynth();
 *   synth.start('rain');
 *   synth.setVolume(0.7);  // 0.0 – 1.0
 *   synth.stop();
 * ─────────────────────────────────────────────────────────────────────────────
 */

export type SoundType = 'rain' | 'nature' | 'piano';

// ── Pink noise generator using Paul Kellett's efficient algorithm ─────────────
function createPinkNoiseNode(ctx: AudioContext): ScriptProcessorNode {
  // eslint-disable-next-line @typescript-eslint/no-deprecated
  const bufferSize = 4096;
  // eslint-disable-next-line @typescript-eslint/no-deprecated
  const node = ctx.createScriptProcessor(bufferSize, 1, 1);
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
  node.onaudioprocess = (e) => {
    const out = e.outputBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      const wn = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + wn * 0.0555179;
      b1 = 0.99332 * b1 + wn * 0.0750759;
      b2 = 0.96900 * b2 + wn * 0.1538520;
      b3 = 0.86650 * b3 + wn * 0.3104856;
      b4 = 0.55000 * b4 + wn * 0.5329522;
      b5 = -0.7616 * b5 - wn * 0.0168980;
      out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + wn * 0.5362) * 0.11;
      b6 = wn * 0.115926;
    }
  };
  return node;
}

// ── Pentatonic scale note frequencies (C pentatonic) ─────────────────────────
const PENTATONIC_FREQS = [261.63, 293.66, 329.63, 392.00, 440.00,
                           523.25, 587.33, 659.25, 783.99, 880.00];

function pickNote(): number {
  return PENTATONIC_FREQS[Math.floor(Math.random() * PENTATONIC_FREQS.length)];
}

// ── Main synthesizer class ─────────────────────────────────────────────────────
export class RelaxationSynth {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private activeNodes: AudioNode[] = [];
  private pianoTimer: ReturnType<typeof setInterval> | null = null;
  private currentSound: SoundType | null = null;

  private getContext(): AudioContext {
    if (!this.ctx || this.ctx.state === 'closed') {
      this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    return this.ctx;
  }

  // ── Start a soundscape ───────────────────────────────────────────────────────
  start(sound: SoundType, volume = 0.5): void {
    this.stop(); // tear down any existing sound first
    this.currentSound = sound;

    const ctx = this.getContext();
    if (ctx.state === 'suspended') ctx.resume();

    this.masterGain = ctx.createGain();
    this.masterGain.gain.setValueAtTime(volume, ctx.currentTime);
    this.masterGain.connect(ctx.destination);

    if (sound === 'rain') this._buildRain(ctx);
    else if (sound === 'nature') this._buildNature(ctx);
    else if (sound === 'piano') this._buildPiano(ctx);
  }

  // ── Rain: pink noise → lowpass → bandpass ────────────────────────────────────
  private _buildRain(ctx: AudioContext): void {
    const pink = createPinkNoiseNode(ctx);

    const lpf = ctx.createBiquadFilter();
    lpf.type = 'lowpass';
    lpf.frequency.value = 1200;
    lpf.Q.value = 0.5;

    const bpf = ctx.createBiquadFilter();
    bpf.type = 'bandpass';
    bpf.frequency.value = 600;
    bpf.Q.value = 0.8;

    const gain = ctx.createGain();
    gain.gain.value = 1.4;

    pink.connect(lpf);
    lpf.connect(bpf);
    bpf.connect(gain);
    gain.connect(this.masterGain!);
    this.activeNodes.push(pink, lpf, bpf, gain);
  }

  // ── Nature (waves/wind): LFO-modulated pink noise ────────────────────────────
  private _buildNature(ctx: AudioContext): void {
    const pink = createPinkNoiseNode(ctx);

    const lpf = ctx.createBiquadFilter();
    lpf.type = 'lowpass';
    lpf.frequency.value = 800;

    // LFO to modulate filter frequency (wave rhythm ~6s cycle)
    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 0.16; // one wave every ~6 s

    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 400; // modulation depth

    lfo.connect(lfoGain);
    lfoGain.connect(lpf.frequency);
    lfo.start();

    const gain = ctx.createGain();
    gain.gain.value = 1.2;

    pink.connect(lpf);
    lpf.connect(gain);
    gain.connect(this.masterGain!);
    this.activeNodes.push(pink, lpf, lfo, lfoGain, gain);
  }

  // ── Piano: generative pentatonic melody + delay reverb ───────────────────────
  private _buildPiano(ctx: AudioContext): void {
    // Delay/reverb tail node
    const delay = ctx.createDelay(2.0);
    delay.delayTime.value = 0.45;

    const feedback = ctx.createGain();
    feedback.gain.value = 0.38;

    const delayGain = ctx.createGain();
    delayGain.gain.value = 0.55;

    delay.connect(feedback);
    feedback.connect(delay);
    delay.connect(delayGain);
    delayGain.connect(this.masterGain!);

    const playNote = () => {
      if (!this.masterGain) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const oscGain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.value = pickNote();

      const attack = 0.04;
      const sustain = 0.6 + Math.random() * 0.8;
      const release = 1.0;

      oscGain.gain.setValueAtTime(0, now);
      oscGain.gain.linearRampToValueAtTime(0.5, now + attack);
      oscGain.gain.setValueAtTime(0.5, now + sustain);
      oscGain.gain.exponentialRampToValueAtTime(0.0001, now + sustain + release);

      osc.connect(oscGain);
      oscGain.connect(this.masterGain!);
      oscGain.connect(delay);

      osc.start(now);
      osc.stop(now + sustain + release + 0.1);
      this.activeNodes.push(osc, oscGain);
    };

    // Play first note immediately, then every 1.2–2.4 s
    playNote();
    this.pianoTimer = setInterval(() => {
      playNote();
    }, 1200 + Math.random() * 1200);

    this.activeNodes.push(delay, feedback, delayGain);
  }

  // ── Volume control ───────────────────────────────────────────────────────────
  setVolume(volume: number): void {
    if (this.masterGain && this.ctx) {
      // Clamp to 0-1
      const v = Math.max(0, Math.min(1, volume));
      this.masterGain.gain.setTargetAtTime(v, this.ctx.currentTime, 0.05);
    }
  }

  // ── Stop all audio ───────────────────────────────────────────────────────────
  stop(): void {
    if (this.pianoTimer) {
      clearInterval(this.pianoTimer);
      this.pianoTimer = null;
    }

    // Fade out master gain before disconnecting to avoid clicks
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
    }

    setTimeout(() => {
      this.activeNodes.forEach((n) => {
        try { (n as any).stop?.(); } catch {}
        try { n.disconnect(); } catch {}
      });
      this.activeNodes = [];
    }, 200);

    this.currentSound = null;
  }

  // ── Suspend / Resume (page visibility changes) ────────────────────────────────
  suspend(): void { this.ctx?.suspend(); }
  resume(): void { this.ctx?.resume(); }

  getCurrentSound(): SoundType | null { return this.currentSound; }
}
