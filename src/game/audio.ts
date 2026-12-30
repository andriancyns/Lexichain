/**
 * Procedural Web Audio synthesizer for tactile letterpress & ceramic tile feedback.
 * Zero external audio assets; respects mute toggle gracefully.
 */

class LetterpressAudio {
  private ctx: AudioContext | null = null;
  private muted = false;

  setMuted(muted: boolean): void {
    this.muted = muted;
  }

  isMuted(): boolean {
    return this.muted;
  }

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    durationSec: number,
    type: OscillatorType,
    peakGain: number,
    delaySec = 0,
    endFreq?: number
  ): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + durationSec);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(peakGain, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  playTilePlace(slotIdx = 0): void {
    const base = 360 + slotIdx * 28 + (Math.random() - 0.5) * 18;
    this.playTone(base, 0.065, 'triangle', 0.09, 0, base * 0.72);
    this.playTone(base * 2.1, 0.03, 'sine', 0.04, 0);
  }

  playTileRemove(): void {
    this.playTone(300, 0.06, 'sine', 0.06, 0, 210);
  }

  playInvalidTap(): void {
    this.playTone(165, 0.11, 'sawtooth', 0.045, 0, 125);
  }

  playFlipVerdict(verdict: 'correct' | 'misplaced' | 'decoy', index: number): void {
    const delay = index * 0.085;
    if (verdict === 'correct') {
      const notes = [523.25, 587.33, 659.25, 783.99];
      this.playTone(notes[index % notes.length], 0.16, 'triangle', 0.09, delay);
    } else if (verdict === 'misplaced') {
      this.playTone(392, 0.12, 'sine', 0.065, delay, 370);
    } else {
      this.playTone(180, 0.14, 'triangle', 0.075, delay, 120);
    }
  }

  playHint(tier: 1 | 2 | 3): void {
    const freqs = tier === 1 ? [440, 554.37] : tier === 2 ? [493.88, 659.25] : [523.25, 659.25, 783.99];
    freqs.forEach((f, idx) => {
      this.playTone(f, 0.22, 'sine', 0.07, idx * 0.065);
    });
  }

  playVictory(): void {
    const chord = [523.25, 659.25, 783.99, 1046.5];
    chord.forEach((f, idx) => {
      this.playTone(f, 0.38, 'triangle', 0.09, 0.22 + idx * 0.075);
    });
  }

  playDefeat(): void {
    const notes = [392, 349.23, 311.13, 261.63];
    notes.forEach((f, idx) => {
      this.playTone(f, 0.26, 'sine', 0.065, 0.18 + idx * 0.09);
    });
  }
}

export const soundFX = new LetterpressAudio();
