var e=`import { DrumInstrumentId, StrumPatternCode, TuningId } from '../types/music';
import { getTuningById } from './musicTheory';

// Standard guitar tuning MIDI numbers: E2, A2, D3, G3, B3, E4
export const OPEN_STRING_MIDI = [40, 45, 50, 55, 59, 64] as const;

export function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

class MusicAudioEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private activeHiHatOpenGain: GainNode | null = null;
  private activeTuningMidi: readonly [number, number, number, number, number, number] = OPEN_STRING_MIDI;

  public setTuning(tuningId: TuningId): void {
    this.activeTuningMidi = getTuningById(tuningId).midi;
  }

  public getTuningMidi(): readonly [number, number, number, number, number, number] {
    return this.activeTuningMidi;
  }

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const bufferSize = ctx.sampleRate * 1.5;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  /**
   * Warm acoustic plucked string synthesis (dual harmonic oscillators + pick transient + warm lowpass decay)
   */
  public pluckString(
    stringIdx: number,
    fret: number,
    delaySec = 0,
    durationSec = 1.9,
    velocity = 0.72,
    tuningMidi?: readonly [number, number, number, number, number, number]
  ): void {
    const ctx = this.ensureContext();
    const now = ctx.currentTime + delaySec;
    const midiBase = tuningMidi ?? this.activeTuningMidi;
    const midi = midiBase[stringIdx] + fret;
    const freq = midiToFreq(midi);

    // Master envelope for this string
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.0001, now);
    masterGain.gain.linearRampToValueAtTime(0.24 * velocity, now + 0.006);
    masterGain.gain.exponentialRampToValueAtTime(0.09 * velocity, now + 0.24);
    masterGain.gain.exponentialRampToValueAtTime(0.0008, now + durationSec);

    // Warm acoustic body low-pass filter that darkens over time like a real nylon/steel string
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(5800, freq * 9), now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(420, freq * 2.1), now + 0.55);
    filter.Q.value = 0.9;

    // Slight body resonance warmth around 220Hz
    const bodyPeak = ctx.createBiquadFilter();
    bodyPeak.type = 'peaking';
    bodyPeak.frequency.value = 210;
    bodyPeak.gain.value = 2.8;
    bodyPeak.Q.value = 1.4;

    // Fundamental + 2nd harmonic blend (triangle + soft sawtooth)
    const osc1 = ctx.createOscillator();
    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, now);

    const osc2 = ctx.createOscillator();
    osc2.type = 'sawtooth';
    osc2.frequency.setValueAtTime(freq, now);
    osc2.detune.setValueAtTime(1.8, now);

    const osc1Gain = ctx.createGain();
    osc1Gain.gain.value = 0.68;
    const osc2Gain = ctx.createGain();
    osc2Gain.gain.value = 0.26;

    // Subtle pick transient burst
    const pickNoise = ctx.createBufferSource();
    pickNoise.buffer = this.getNoiseBuffer(ctx);
    const pickFilter = ctx.createBiquadFilter();
    pickFilter.type = 'bandpass';
    pickFilter.frequency.value = Math.min(3600, freq * 4.5);
    pickFilter.Q.value = 2.0;
    const pickGain = ctx.createGain();
    pickGain.gain.setValueAtTime(0.11 * velocity, now);
    pickGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.028);

    osc1.connect(osc1Gain);
    osc2.connect(osc2Gain);
    osc1Gain.connect(filter);
    osc2Gain.connect(filter);
    pickNoise.connect(pickFilter);
    pickFilter.connect(pickGain);
    pickGain.connect(filter);

    filter.connect(bodyPeak);
    bodyPeak.connect(masterGain);
    masterGain.connect(ctx.destination);

    osc1.start(now);
    osc2.start(now);
    pickNoise.start(now);
    osc1.stop(now + durationSec + 0.05);
    osc2.stop(now + durationSec + 0.05);
    pickNoise.stop(now + 0.04);
  }

  public strumChord(
    frets: (number | null)[],
    direction: 'down' | 'up' = 'down',
    spreadSec = 0.026,
    durationSec = 1.9,
    velocity = 0.72,
    startDelay = 0
  ): void {
    const order = direction === 'down' ? [0, 1, 2, 3, 4, 5] : [5, 4, 3, 2, 1, 0];
    let step = 0;
    for (const sIdx of order) {
      const f = frets[sIdx];
      if (f !== null && f !== undefined) {
        this.pluckString(sIdx, f, startDelay + step * spreadSec, durationSec, velocity);
        step++;
      }
    }
  }

  public arpeggiateChord(
    frets: (number | null)[],
    stepSec = 0.16,
    velocity = 0.78
  ): void {
    let step = 0;
    for (let sIdx = 0; sIdx < 6; sIdx++) {
      const f = frets[sIdx];
      if (f !== null && f !== undefined) {
        this.pluckString(sIdx, f, step * stepSec, 1.5, velocity);
        step++;
      }
    }
  }

  public playStrumBar(
    frets: (number | null)[],
    pattern: StrumPatternCode,
    bpm: number,
    bars: number = 1
  ): number {
    const beatSec = 60 / bpm;
    const totalBeats = bars * 4;
    const eighthSec = beatSec / 2;

    if (pattern === 'N') {
      // Quarter notes down
      for (let b = 0; b < totalBeats; b++) {
        this.strumChord(frets, 'down', 0.024, beatSec * 1.15, b % 4 === 0 ? 0.78 : 0.62, b * beatSec);
      }
    } else if (pattern === 'P') {
      // Pop: D - D U - U D U (8th grid: 0=D, 2=D, 3=U, 5=U, 6=D, 7=U)
      const events: { eighth: number; dir: 'down' | 'up'; vel: number }[] = [
        { eighth: 0, dir: 'down', vel: 0.78 },
        { eighth: 2, dir: 'down', vel: 0.68 },
        { eighth: 3, dir: 'up', vel: 0.56 },
        { eighth: 5, dir: 'up', vel: 0.58 },
        { eighth: 6, dir: 'down', vel: 0.7 },
        { eighth: 7, dir: 'up', vel: 0.52 },
      ];
      for (let bar = 0; bar < Math.ceil(bars); bar++) {
        for (const ev of events) {
          const offsetBeats = bar * 4 + ev.eighth * 0.5;
          if (offsetBeats < totalBeats) {
            this.strumChord(frets, ev.dir, 0.02, beatSec * 0.9, ev.vel, offsetBeats * beatSec);
          }
        }
      }
    } else if (pattern === 'C') {
      // Eighth notes alternating D U
      const count = Math.round(totalBeats * 2);
      for (let i = 0; i < count; i++) {
        this.strumChord(
          frets,
          i % 2 === 0 ? 'down' : 'up',
          0.016,
          eighthSec * 1.25,
          i % 2 === 0 ? 0.72 : 0.52,
          i * eighthSec
        );
      }
    } else if (pattern === 'M') {
      // Palm-muted eighth downstrokes
      const count = Math.round(totalBeats * 2);
      for (let i = 0; i < count; i++) {
        this.strumChord(
          frets,
          'down',
          0.012,
          0.26,
          i % 4 === 0 ? 0.8 : 0.58,
          i * eighthSec
        );
      }
    } else if (pattern === 'S') {
      // Blues swing (long-short triplet feel)
      for (let b = 0; b < totalBeats; b++) {
        this.strumChord(frets, 'down', 0.02, beatSec * 0.7, 0.76, b * beatSec);
        this.strumChord(frets, 'up', 0.015, beatSec * 0.45, 0.52, b * beatSec + beatSec * 0.66);
      }
    }

    return totalBeats * beatSec * 1000;
  }

  public playLick(
    notes: { stringIdx: number; fret: number; durationBeats: number }[],
    bpm: number,
    backingFrets?: (number | null)[]
  ): number {
    const beatSec = 60 / bpm;
    if (backingFrets) {
      this.strumChord(backingFrets, 'down', 0.028, 2.8, 0.42, 0);
    }
    let offset = 0.05;
    for (const n of notes) {
      this.pluckString(n.stringIdx, n.fret, offset, Math.max(0.65, n.durationBeats * beatSec * 1.3), 0.85);
      offset += n.durationBeats * beatSec;
    }
    return offset * 1000;
  }

  /**
   * Acoustic Drum Kit Web Audio Synthesizer
   */
  public playDrum(
    instrument: DrumInstrumentId,
    velocity = 0.85,
    otherSound: 'rimshot' | 'clap' | 'cowbell' = 'rimshot'
  ): void {
    const ctx = this.ensureContext();
    const now = ctx.currentTime;

    if (instrument === 'kick') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(145, now);
      osc.frequency.exponentialRampToValueAtTime(44, now + 0.12);
      osc.frequency.exponentialRampToValueAtTime(32, now + 0.34);

      gain.gain.setValueAtTime(0.95 * velocity, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.38);
      return;
    }

    if (instrument === 'snare') {
      // Noise wires
      const noise = ctx.createBufferSource();
      noise.buffer = this.getNoiseBuffer(ctx);
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 1100;
      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(0.45 * velocity, now);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
      noise.connect(hp);
      hp.connect(noiseGain);
      noiseGain.connect(ctx.destination);
      noise.start(now);
      noise.stop(now + 0.21);

      // Drum shell tone
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(215, now);
      osc.frequency.exponentialRampToValueAtTime(130, now + 0.08);
      const oscGain = ctx.createGain();
      oscGain.gain.setValueAtTime(0.55 * velocity, now);
      oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
      osc.connect(oscGain);
      oscGain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.15);
      return;
    }

    if (instrument === 'hihatClosed' || instrument === 'hihatOpen') {
      // Choke open hi-hat when closed hits
      if (instrument === 'hihatClosed' && this.activeHiHatOpenGain) {
        try {
          this.activeHiHatOpenGain.gain.cancelScheduledValues(now);
          this.activeHiHatOpenGain.gain.setTargetAtTime(0.0001, now, 0.015);
        } catch {
          // ignore
        }
      }
      const decay = instrument === 'hihatClosed' ? 0.065 : 0.34;
      const noise = ctx.createBufferSource();
      noise.buffer = this.getNoiseBuffer(ctx);
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 6800;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 9800;
      bp.Q.value = 0.8;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.32 * velocity, now);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + decay);

      noise.connect(hp);
      hp.connect(bp);
      bp.connect(gain);
      gain.connect(ctx.destination);

      if (instrument === 'hihatOpen') {
        this.activeHiHatOpenGain = gain;
      }

      noise.start(now);
      noise.stop(now + decay + 0.03);
      return;
    }

    if (instrument === 'ride' || instrument === 'crash') {
      const decay = instrument === 'ride' ? 0.55 : 0.95;
      const noise = ctx.createBufferSource();
      noise.buffer = this.getNoiseBuffer(ctx);
      const filter = ctx.createBiquadFilter();
      filter.type = instrument === 'ride' ? 'bandpass' : 'highpass';
      filter.frequency.value = instrument === 'ride' ? 5600 : 3800;
      filter.Q.value = instrument === 'ride' ? 1.8 : 0.7;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime((instrument === 'ride' ? 0.28 : 0.38) * velocity, now);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + decay);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start(now);
      noise.stop(now + decay + 0.04);

      if (instrument === 'ride') {
        // Metallic ride ping
        const ping = ctx.createOscillator();
        ping.type = 'triangle';
        ping.frequency.value = 2850;
        const pingGain = ctx.createGain();
        pingGain.gain.setValueAtTime(0.08 * velocity, now);
        pingGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
        ping.connect(pingGain);
        pingGain.connect(ctx.destination);
        ping.start(now);
        ping.stop(now + 0.24);
      }
      return;
    }

    if (instrument === 'tom1' || instrument === 'tom2' || instrument === 'floorTom') {
      const startFreq = instrument === 'tom1' ? 220 : instrument === 'tom2' ? 165 : 112;
      const endFreq = instrument === 'tom1' ? 132 : instrument === 'tom2' ? 98 : 66;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(startFreq, now);
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + 0.22);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.68 * velocity, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.3);
      return;
    }

    // "Otro" custom percussion piece
    if (otherSound === 'clap') {
      [0, 0.012, 0.025].forEach((offset, idx) => {
        const noise = ctx.createBufferSource();
        noise.buffer = this.getNoiseBuffer(ctx);
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 1450;
        bp.Q.value = 1.4;
        const gain = ctx.createGain();
        const peak = (idx === 2 ? 0.36 : 0.22) * velocity;
        gain.gain.setValueAtTime(peak, now + offset);
        gain.gain.exponentialRampToValueAtTime(0.001, now + offset + (idx === 2 ? 0.18 : 0.03));
        noise.connect(bp);
        bp.connect(gain);
        gain.connect(ctx.destination);
        noise.start(now + offset);
        noise.stop(now + offset + 0.2);
      });
    } else if (otherSound === 'cowbell') {
      [560, 845].forEach((f) => {
        const osc = ctx.createOscillator();
        osc.type = 'square';
        osc.frequency.value = f;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 720;
        bp.Q.value = 3.2;
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.18 * velocity, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
        osc.connect(bp);
        bp.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.18);
      });
    } else {
      // Rimshot
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(620, now);
      osc.frequency.exponentialRampToValueAtTime(340, now + 0.04);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.42 * velocity, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.07);
    }
  }
}

export const audioEngine = new MusicAudioEngine();
`;export{e as default};