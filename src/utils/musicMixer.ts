import type { BackgroundMixSettings } from '../types/narration.ts';

const renderedPresetUrlCache = new Map<string, string>();
const SAMPLE_RATE = 24000;

function writeWavString(view: DataView, offset: number, text: string) {
  for (let i = 0; i < text.length; i++) {
    view.setUint8(offset + i, text.charCodeAt(i));
  }
}

export function audioBufferToWavBlob(buffer: AudioBuffer): Blob {
  const numChannels = Math.min(2, buffer.numberOfChannels || 1);
  const sampleRate = buffer.sampleRate;
  const numFrames = buffer.length;
  const bytesPerSample = 2;
  const blockAlign = numChannels * bytesPerSample;
  const dataSize = numFrames * blockAlign;
  const arrayBuffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(arrayBuffer);

  writeWavString(view, 0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeWavString(view, 8, 'WAVE');
  writeWavString(view, 12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeWavString(view, 36, 'data');
  view.setUint32(40, dataSize, true);

  const channels: Float32Array[] = [];
  for (let ch = 0; ch < numChannels; ch++) {
    channels.push(buffer.getChannelData(ch));
  }

  let offset = 44;
  for (let i = 0; i < numFrames; i++) {
    for (let ch = 0; ch < numChannels; ch++) {
      // Soft limiter to guarantee zero harsh digital clipping
      const raw = channels[ch][i];
      const limited = Math.abs(raw) > 0.92 ? Math.tanh(raw) : raw;
      const clamped = Math.max(-1, Math.min(1, limited));
      view.setInt16(offset, clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff, true);
      offset += 2;
    }
  }

  return new Blob([arrayBuffer], { type: 'audio/wav' });
}

export function extractWaveformPeaks(buffer: AudioBuffer, barCount = 64): number[] {
  const ch0 = buffer.getChannelData(0);
  const ch1 = buffer.numberOfChannels > 1 ? buffer.getChannelData(1) : ch0;
  const totalSamples = ch0.length;
  const samplesPerBar = Math.max(1, Math.floor(totalSamples / barCount));
  const peaks: number[] = [];

  for (let bar = 0; bar < barCount; bar++) {
    const start = bar * samplesPerBar;
    const end = Math.min(totalSamples, start + samplesPerBar);
    const stride = Math.max(1, Math.floor((end - start) / 40));
    let maxAmp = 0;
    for (let s = start; s < end; s += stride) {
      const amp = Math.max(Math.abs(ch0[s]), Math.abs(ch1[s]));
      if (amp > maxAmp) maxAmp = amp;
    }
    peaks.push(Math.max(0.1, Math.min(1, maxAmp)));
  }
  return peaks;
}

function scheduleWarmTone(
  ctx: OfflineAudioContext,
  dest: AudioNode,
  freq: number,
  startTime: number,
  duration: number,
  gainAmount: number,
  oscType: OscillatorType = 'triangle',
  attack = 0.25,
  release = 0.45,
  detuneCents = 0
) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = oscType;
  osc.frequency.setValueAtTime(freq, startTime);
  if (detuneCents !== 0) {
    osc.detune.setValueAtTime(detuneCents, startTime);
  }

  const safeAttack = Math.min(attack, duration * 0.45);
  const safeRelease = Math.min(release, duration * 0.45);
  const sustainEnd = Math.max(startTime + safeAttack, startTime + duration - safeRelease);

  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.linearRampToValueAtTime(gainAmount, startTime + safeAttack);
  gain.gain.setValueAtTime(gainAmount, sustainEnd);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  osc.connect(gain);
  gain.connect(dest);
  osc.start(startTime);
  osc.stop(startTime + duration + 0.02);
}

function createNoiseBuffer(ctx: OfflineAudioContext, seconds: number): AudioBuffer {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const data = buf.getChannelData(ch);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99765 * b0 + white * 0.099046;
      b1 = 0.963 * b1 + white * 0.2965164;
      b2 = 0.57 * b2 + white * 1.0526913;
      data[i] = (b0 + b1 + b2 + white * 0.1848) * 0.08;
    }
  }
  return buf;
}

interface PresetBlueprint {
  duration: number;
  bpm: number;
  chords: number[][];
  arpPattern: number[];
  padCutoff: number;
  padType: OscillatorType;
  arpType: OscillatorType;
  arpGain: number;
  padGain: number;
  hasRainTexture?: boolean;
  hasSoftBeat?: boolean;
  hasPulseKick?: boolean;
}

const PRESET_BLUEPRINTS: Record<string, PresetBlueprint> = {
  'bgm-cinematic-horizon': {
    duration: 16,
    bpm: 84,
    chords: [
      [110.0, 164.81, 220.0, 261.63, 329.63], // Am9
      [87.31, 130.81, 174.61, 220.0, 261.63], // Fmaj7
      [130.81, 196.0, 261.63, 329.63, 392.0], // Cmaj
      [98.0, 146.83, 196.0, 246.94, 293.66], // G6
    ],
    arpPattern: [2, 3, 4, 3],
    padCutoff: 1050,
    padType: 'sawtooth',
    arpType: 'triangle',
    arpGain: 0.09,
    padGain: 0.11,
    hasPulseKick: true,
  },
  'bgm-cinematic-noir': {
    duration: 16,
    bpm: 72,
    chords: [
      [110.0, 164.81, 220.0, 261.63, 311.13], // Am(b5)/suspense
      [103.83, 155.56, 207.65, 261.63, 311.13], // Abmaj7
      [87.31, 130.81, 174.61, 207.65, 261.63], // Fm7
      [82.41, 123.47, 164.81, 207.65, 246.94], // E7/dark
    ],
    arpPattern: [4, 2, 3, 1],
    padCutoff: 820,
    padType: 'triangle',
    arpType: 'sine',
    arpGain: 0.11,
    padGain: 0.14,
  },
  'bgm-cinematic-dawn': {
    duration: 16,
    bpm: 92,
    chords: [
      [130.81, 196.0, 261.63, 329.63, 392.0], // C
      [98.0, 146.83, 220.0, 246.94, 293.66], // G/B
      [110.0, 164.81, 220.0, 261.63, 329.63], // Am7
      [87.31, 130.81, 174.61, 220.0, 329.63], // Fmaj7
    ],
    arpPattern: [1, 2, 3, 4],
    padCutoff: 1300,
    padType: 'sawtooth',
    arpType: 'triangle',
    arpGain: 0.1,
    padGain: 0.1,
  },
  'bgm-ambient-rain': {
    duration: 16,
    bpm: 64,
    chords: [
      [146.83, 220.0, 261.63, 329.63], // Dm9
      [116.54, 174.61, 220.0, 293.66], // Bbmaj7
      [130.81, 196.0, 246.94, 329.63], // Cmaj7
      [110.0, 164.81, 220.0, 261.63], // Am7
    ],
    arpPattern: [2, 3, 1, 3],
    padCutoff: 780,
    padType: 'sine',
    arpType: 'sine',
    arpGain: 0.08,
    padGain: 0.14,
    hasRainTexture: true,
  },
  'bgm-ambient-cosmos': {
    duration: 16,
    bpm: 60,
    chords: [
      [130.81, 196.0, 293.66, 392.0], // Csus2
      [110.0, 164.81, 246.94, 329.63], // Asus2
      [87.31, 130.81, 196.0, 261.63], // Fsus2
      [98.0, 146.83, 220.0, 293.66], // Gsus2
    ],
    arpPattern: [3, 2, 1, 2],
    padCutoff: 950,
    padType: 'sine',
    arpType: 'sine',
    arpGain: 0.09,
    padGain: 0.15,
  },
  'bgm-ambient-lofi': {
    duration: 16,
    bpm: 78,
    chords: [
      [174.61, 220.0, 261.63, 329.63], // Fmaj7
      [164.81, 196.0, 246.94, 293.66], // Em7
      [146.83, 174.61, 220.0, 261.63], // Dm7
      [130.81, 164.81, 196.0, 246.94], // Cmaj7
    ],
    arpPattern: [1, 3, 2, 3],
    padCutoff: 1100,
    padType: 'triangle',
    arpType: 'sine',
    arpGain: 0.08,
    padGain: 0.13,
    hasSoftBeat: true,
  },
  'bgm-upbeat-spark': {
    duration: 12,
    bpm: 118,
    chords: [
      [130.81, 261.63, 329.63, 392.0, 523.25], // C
      [98.0, 246.94, 293.66, 392.0, 493.88], // G
      [110.0, 220.0, 261.63, 329.63, 440.0], // Am
      [87.31, 220.0, 261.63, 349.23, 440.0], // F
    ],
    arpPattern: [1, 2, 3, 4, 3, 2],
    padCutoff: 1700,
    padType: 'triangle',
    arpType: 'triangle',
    arpGain: 0.13,
    padGain: 0.09,
    hasSoftBeat: true,
    hasPulseKick: true,
  },
  'bgm-upbeat-promo': {
    duration: 12,
    bpm: 112,
    chords: [
      [146.83, 220.0, 293.66, 369.99, 440.0], // D
      [110.0, 220.0, 277.18, 329.63, 440.0], // A
      [123.47, 246.94, 293.66, 369.99, 493.88], // Bm
      [98.0, 196.0, 246.94, 293.66, 392.0], // G
    ],
    arpPattern: [1, 3, 2, 4],
    padCutoff: 1650,
    padType: 'triangle',
    arpType: 'sine',
    arpGain: 0.13,
    padGain: 0.09,
    hasSoftBeat: true,
    hasPulseKick: true,
  },
  'bgm-upbeat-sunny': {
    duration: 12,
    bpm: 108,
    chords: [
      [98.0, 196.0, 246.94, 293.66, 392.0], // G
      [146.83, 220.0, 293.66, 369.99, 440.0], // D
      [164.81, 246.94, 293.66, 392.0, 493.88], // Em7
      [130.81, 196.0, 261.63, 329.63, 392.0], // C
    ],
    arpPattern: [2, 3, 4, 2, 3, 1],
    padCutoff: 1550,
    padType: 'triangle',
    arpType: 'triangle',
    arpGain: 0.12,
    padGain: 0.1,
    hasSoftBeat: true,
  },
  'bgm-doc-pulse': {
    duration: 16,
    bpm: 96,
    chords: [
      [146.83, 220.0, 261.63, 349.23], // Dm7
      [130.81, 196.0, 261.63, 329.63], // C
      [116.54, 174.61, 233.08, 293.66], // Bb
      [110.0, 164.81, 220.0, 277.18], // A
    ],
    arpPattern: [1, 2, 3, 2],
    padCutoff: 1150,
    padType: 'triangle',
    arpType: 'sine',
    arpGain: 0.1,
    padGain: 0.12,
    hasPulseKick: true,
  },
  'bgm-doc-tech': {
    duration: 12,
    bpm: 104,
    chords: [
      [164.81, 246.94, 329.63, 392.0], // Em
      [130.81, 196.0, 261.63, 329.63], // C
      [146.83, 220.0, 293.66, 369.99], // D
      [123.47, 185.0, 246.94, 293.66], // Bm
    ],
    arpPattern: [1, 2, 3, 1, 2, 3],
    padCutoff: 1400,
    padType: 'triangle',
    arpType: 'sine',
    arpGain: 0.11,
    padGain: 0.1,
    hasSoftBeat: true,
  },
};

export async function getPresetBgmWavUrl(trackId: string): Promise<string> {
  const cached = renderedPresetUrlCache.get(trackId);
  if (cached) return cached;

  const spec = PRESET_BLUEPRINTS[trackId] ?? PRESET_BLUEPRINTS['bgm-cinematic-horizon'];
  const ctx = new OfflineAudioContext(2, SAMPLE_RATE * spec.duration, SAMPLE_RATE);

  const masterBus = ctx.createGain();
  masterBus.gain.setValueAtTime(0.85, 0);
  masterBus.connect(ctx.destination);

  const padFilter = ctx.createBiquadFilter();
  padFilter.type = 'lowpass';
  padFilter.frequency.setValueAtTime(spec.padCutoff, 0);
  padFilter.Q.setValueAtTime(0.7, 0);
  padFilter.connect(masterBus);

  const arpFilter = ctx.createBiquadFilter();
  arpFilter.type = 'lowpass';
  arpFilter.frequency.setValueAtTime(2400, 0);
  arpFilter.connect(masterBus);

  const chordCount = spec.chords.length;
  const chordDuration = spec.duration / chordCount;
  const beatDuration = 60 / spec.bpm;

  // Render warm chord pads & melodic arpeggio notes
  spec.chords.forEach((chord, idx) => {
    const start = idx * chordDuration;
    chord.forEach((freq, noteIdx) => {
      const voiceGain = noteIdx === 0 ? spec.padGain * 1.15 : spec.padGain * 0.72;
      scheduleWarmTone(
        ctx,
        padFilter,
        freq,
        start,
        chordDuration,
        voiceGain,
        spec.padType,
        0.55,
        0.75,
        noteIdx % 2 === 0 ? -4 : 4
      );
    });

    // Arpeggio / melody notes within the chord bar
    const stepDur = beatDuration / 2;
    const steps = Math.max(1, Math.floor(chordDuration / stepDur));
    for (let s = 0; s < steps; s++) {
      const noteTime = start + s * stepDur;
      if (noteTime >= spec.duration - 0.12) break;
      const chordDegree = spec.arpPattern[s % spec.arpPattern.length] % chord.length;
      const freq = chord[chordDegree] * (s % 4 === 0 ? 1 : 2);
      const noteLen = Math.min(stepDur * 1.5, spec.duration - noteTime);
      scheduleWarmTone(
        ctx,
        arpFilter,
        freq,
        noteTime,
        noteLen,
        spec.arpGain * (s % 2 === 0 ? 1 : 0.72),
        spec.arpType,
        0.025,
        Math.max(0.12, noteLen * 0.65)
      );
    }
  });

  // Optional gentle rain / warm room atmosphere
  if (spec.hasRainTexture) {
    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = createNoiseBuffer(ctx, spec.duration);
    const rainFilter = ctx.createBiquadFilter();
    rainFilter.type = 'bandpass';
    rainFilter.frequency.setValueAtTime(1400, 0);
    rainFilter.Q.setValueAtTime(0.6, 0);
    const rainGain = ctx.createGain();
    rainGain.gain.setValueAtTime(0.18, 0);
    noiseSrc.connect(rainFilter);
    rainFilter.connect(rainGain);
    rainGain.connect(masterBus);
    noiseSrc.start(0);
  }

  // Optional soft rhythmic pulse kick & shaker
  if (spec.hasPulseKick || spec.hasSoftBeat) {
    const noiseBuf = createNoiseBuffer(ctx, 0.08);
    const totalBeats = Math.floor(spec.duration / beatDuration);
    for (let b = 0; b < totalBeats; b++) {
      const t = b * beatDuration;
      if (spec.hasPulseKick && b % 2 === 0) {
        const kick = ctx.createOscillator();
        const kGain = ctx.createGain();
        kick.type = 'sine';
        kick.frequency.setValueAtTime(105, t);
        kick.frequency.exponentialRampToValueAtTime(42, t + 0.16);
        kGain.gain.setValueAtTime(0.22, t);
        kGain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
        kick.connect(kGain);
        kGain.connect(masterBus);
        kick.start(t);
        kick.stop(t + 0.24);
      }

      if (spec.hasSoftBeat && b % 2 === 1) {
        const hat = ctx.createBufferSource();
        hat.buffer = noiseBuf;
        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.setValueAtTime(3600, t);
        const hGain = ctx.createGain();
        hGain.gain.setValueAtTime(0.14, t);
        hGain.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
        hat.connect(hp);
        hp.connect(hGain);
        hGain.connect(masterBus);
        hat.start(t);
      }
    }
  }

  const rendered = await ctx.startRendering();
  const wavBlob = audioBufferToWavBlob(rendered);
  const url = URL.createObjectURL(wavBlob);
  renderedPresetUrlCache.set(trackId, url);
  return url;
}

export async function mixNarrationWithBackground(
  dryAudioUrl: string,
  bgmUrl: string,
  settings: BackgroundMixSettings
): Promise<{
  url: string;
  durationSeconds: number;
  fileSizeBytes: number;
  peaks: number[];
}> {
  const [dryResp, bgmResp] = await Promise.all([fetch(dryAudioUrl), fetch(bgmUrl)]);
  const [dryArr, bgmArr] = await Promise.all([
    dryResp.arrayBuffer(),
    bgmResp.arrayBuffer(),
  ]);

  const decodeCtx = new AudioContext();
  let dryBuf: AudioBuffer;
  let bgmBuf: AudioBuffer;
  try {
    [dryBuf, bgmBuf] = await Promise.all([
      decodeCtx.decodeAudioData(dryArr),
      decodeCtx.decodeAudioData(bgmArr),
    ]);
  } finally {
    await decodeCtx.close().catch(() => {});
  }

  const tailSeconds = Math.min(2.2, Math.max(0.8, settings.fadeOutSeconds * 0.65));
  const totalDuration = dryBuf.duration + tailSeconds;
  const totalSamples = Math.max(1, Math.ceil(totalDuration * SAMPLE_RATE));

  const offline = new OfflineAudioContext(2, totalSamples, SAMPLE_RATE);

  // Voice track
  const voiceSrc = offline.createBufferSource();
  voiceSrc.buffer = dryBuf;
  const voiceGain = offline.createGain();
  voiceGain.gain.setValueAtTime(settings.voiceVolume, 0);
  voiceSrc.connect(voiceGain);
  voiceGain.connect(offline.destination);
  voiceSrc.start(0);

  // Looping background music track
  const bgmSrc = offline.createBufferSource();
  bgmSrc.buffer = bgmBuf;
  bgmSrc.loop = true;

  // Gentle vocal-pocket EQ cut around 1.8kHz on music so speech clarity stays crisp
  const musicEq = offline.createBiquadFilter();
  musicEq.type = 'peaking';
  musicEq.frequency.setValueAtTime(1850, 0);
  musicEq.Q.setValueAtTime(0.9, 0);
  musicEq.gain.setValueAtTime(-3.5, 0);

  const bgmGain = offline.createGain();
  const baseVol = Math.max(0.01, Math.min(1, settings.musicVolume));
  const fadeInEnd = Math.min(settings.fadeInSeconds, totalDuration * 0.35);
  const fadeOutStart = Math.max(fadeInEnd + 0.1, totalDuration - settings.fadeOutSeconds);

  if (fadeInEnd > 0.05) {
    bgmGain.gain.setValueAtTime(0.0001, 0);
    bgmGain.gain.linearRampToValueAtTime(baseVol, fadeInEnd);
  } else {
    bgmGain.gain.setValueAtTime(baseVol, 0);
  }

  // RMS Speech Auto-Ducking envelope
  if (settings.autoDucking) {
    const windowSec = 0.08;
    const windowSamples = Math.max(1, Math.floor(dryBuf.sampleRate * windowSec));
    const voiceSamples = dryBuf.getChannelData(0);
    const duckVol = Math.max(0.01, baseVol * 0.34);

    let isDucked = false;
    for (let pos = 0; pos < voiceSamples.length; pos += windowSamples) {
      const end = Math.min(voiceSamples.length, pos + windowSamples);
      let sumSq = 0;
      for (let i = pos; i < end; i++) {
        sumSq += voiceSamples[i] * voiceSamples[i];
      }
      const rms = Math.sqrt(sumSq / Math.max(1, end - pos));
      const t = pos / dryBuf.sampleRate;
      if (t <= fadeInEnd || t >= fadeOutStart) continue;

      const speechActive = rms > 0.022;
      if (speechActive !== isDucked) {
        isDucked = speechActive;
        const target = speechActive ? duckVol : baseVol;
        const rampDur = speechActive ? 0.16 : 0.48;
        bgmGain.gain.setTargetAtTime(target, t, rampDur / 3);
      }
    }
  }

  // Smooth fade-out at end
  bgmGain.gain.setValueAtTime(baseVol * (settings.autoDucking ? 0.75 : 1), fadeOutStart);
  bgmGain.gain.exponentialRampToValueAtTime(0.0001, totalDuration);

  bgmSrc.connect(musicEq);
  musicEq.connect(bgmGain);
  bgmGain.connect(offline.destination);
  bgmSrc.start(0);
  bgmSrc.stop(totalDuration);

  const mixedBuffer = await offline.startRendering();
  const wavBlob = audioBufferToWavBlob(mixedBuffer);
  const url = URL.createObjectURL(wavBlob);

  return {
    url,
    durationSeconds: mixedBuffer.duration,
    fileSizeBytes: wavBlob.size,
    peaks: extractWaveformPeaks(mixedBuffer, 64),
  };
}
