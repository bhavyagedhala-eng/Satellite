// Optional Web Audio telemetry cues — OFF by default

class TelemetrySoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = false;

  setEnabled(value: boolean) {
    this.enabled = value;
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  private getContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx?.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  playTone(freq: number, durationMs = 110, type: OscillatorType = 'sine', gainPeak = 0.04) {
    const ctx = this.getContext();
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);

    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(gainPeak, ctx.currentTime + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + durationMs / 1000);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + durationMs / 1000 + 0.02);
  }

  playRecallChime() {
    this.playTone(587.33, 90, 'sine', 0.03);
    setTimeout(() => this.playTone(880, 130, 'triangle', 0.025), 65);
  }

  playAlertPulse() {
    this.playTone(220, 160, 'sawtooth', 0.022);
  }

  playRetainConfirm() {
    this.playTone(440, 80, 'sine', 0.025);
    setTimeout(() => this.playTone(659.25, 110, 'sine', 0.025), 75);
  }
}

export const soundEngine = new TelemetrySoundEngine();
