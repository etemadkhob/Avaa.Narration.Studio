import { base64WavToObjectUrl, blobToBase64 } from './audio.ts';

function encodeMonoWavFromFloat32(
  samples: Float32Array,
  sampleRate: number
): Blob {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);

  const writeString = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeString(0, 'RIFF');
  view.setUint32(4, 36 + samples.length * 2, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true); // Byte rate
  view.setUint16(32, 2, true); // Block align
  view.setUint16(34, 16, true); // Bits per sample
  writeString(36, 'data');
  view.setUint32(40, samples.length * 2, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff, true);
    offset += 2;
  }

  return new Blob([buffer], { type: 'audio/wav' });
}

export async function convertAudioBufferToMonoWavBlob(
  audioBuffer: AudioBuffer,
  targetSampleRate = 24000
): Promise<Blob> {
  const channelCount = audioBuffer.numberOfChannels;
  const length = audioBuffer.length;
  const mono = new Float32Array(length);

  for (let ch = 0; ch < channelCount; ch++) {
    const channelData = audioBuffer.getChannelData(ch);
    for (let i = 0; i < length; i++) {
      mono[i] += channelData[i] / channelCount;
    }
  }

  // Resample cleanly to targetSampleRate via OfflineAudioContext
  const targetLength = Math.max(
    1,
    Math.ceil((length / audioBuffer.sampleRate) * targetSampleRate)
  );
  const offline = new OfflineAudioContext(1, targetLength, targetSampleRate);
  const monoBuffer = offline.createBuffer(1, length, audioBuffer.sampleRate);
  monoBuffer.copyToChannel(mono, 0);

  const source = offline.createBufferSource();
  source.buffer = monoBuffer;
  source.connect(offline.destination);
  source.start(0);

  const rendered = await offline.startRendering();
  return encodeMonoWavFromFloat32(rendered.getChannelData(0), targetSampleRate);
}

export interface ExtractedVideoAudio {
  wavBlob: Blob;
  base64: string;
  url: string;
  durationSeconds: number;
  fileSizeBytes: number;
  peaks: number[];
}

export async function extractAudioFromVideoFile(
  file: File
): Promise<ExtractedVideoAudio> {
  const arrayBuffer = await file.arrayBuffer();
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const audioCtx = new AudioCtx();

  try {
    const decoded = await audioCtx.decodeAudioData(arrayBuffer.slice(0));
    const wavBlob = await convertAudioBufferToMonoWavBlob(decoded, 24000);
    const base64 = await blobToBase64(wavBlob);
    const parsed = base64WavToObjectUrl(base64);
    return {
      wavBlob,
      base64,
      url: parsed.url,
      durationSeconds: parsed.durationSeconds,
      fileSizeBytes: parsed.fileSizeBytes,
      peaks: parsed.peaks,
    };
  } finally {
    await audioCtx.close().catch(() => undefined);
  }
}

export async function convertAudioBlobToWav(blob: Blob): Promise<ExtractedVideoAudio> {
  const arrayBuffer = await blob.arrayBuffer();
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const audioCtx = new AudioCtx();

  try {
    const decoded = await audioCtx.decodeAudioData(arrayBuffer.slice(0));
    const wavBlob = await convertAudioBufferToMonoWavBlob(decoded, 24000);
    const base64 = await blobToBase64(wavBlob);
    const parsed = base64WavToObjectUrl(base64);
    return {
      wavBlob,
      base64,
      url: parsed.url,
      durationSeconds: parsed.durationSeconds,
      fileSizeBytes: parsed.fileSizeBytes,
      peaks: parsed.peaks,
    };
  } finally {
    await audioCtx.close().catch(() => undefined);
  }
}

export interface PreparedMediaPayload {
  name: string;
  mimeType: string;
  base64: string;
  previewUrl: string;
}

const DIRECT_GEMINI_AUDIO_EXT = /\.(mp3|wav|ogg|oga|flac|aac|aiff|aif)$/i;
const DIRECT_GEMINI_AUDIO_MIME = new Set([
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/x-wav',
  'audio/wave',
  'audio/ogg',
  'audio/flac',
  'audio/aac',
  'audio/aiff',
  'audio/x-aiff',
]);

export async function prepareMediaFileForApi(
  file: File
): Promise<PreparedMediaPayload> {
  const isVideo =
    file.type.startsWith('video/') ||
    /\.(mp4|mov|webm|mkv|avi|m4v)$/i.test(file.name);

  if (isVideo) {
    if (file.size > 150 * 1024 * 1024) {
      throw new Error('VIDEO_TOO_LARGE');
    }
    const extracted = await extractAudioFromVideoFile(file);
    if (extracted.fileSizeBytes > 10 * 1024 * 1024) {
      throw new Error('EXTRACTED_TOO_LARGE');
    }
    return {
      name: `${file.name} (WAV)`,
      mimeType: 'audio/wav',
      base64: extracted.base64,
      previewUrl: extracted.url,
    };
  }

  const normalizedMime = file.type.split(';')[0].trim().toLowerCase();
  const isDirectlySupported =
    (DIRECT_GEMINI_AUDIO_MIME.has(normalizedMime) ||
      DIRECT_GEMINI_AUDIO_EXT.test(file.name)) &&
    file.size <= 10 * 1024 * 1024;

  if (isDirectlySupported) {
    const base64 = await blobToBase64(file);
    const previewUrl = URL.createObjectURL(file);
    return {
      name: file.name,
      mimeType: normalizedMime || 'audio/mpeg',
      base64,
      previewUrl,
    };
  }

  // Convert M4A, WMA, OPUS, WebM, 3GP, or >10MB audio into normalized 24kHz mono WAV
  try {
    const converted = await convertAudioBlobToWav(file);
    if (converted.fileSizeBytes > 10 * 1024 * 1024) {
      throw new Error('AUDIO_TOO_LARGE');
    }
    return {
      name: `${file.name}`,
      mimeType: 'audio/wav',
      base64: converted.base64,
      previewUrl: converted.url,
    };
  } catch (err) {
    if (err instanceof Error && err.message === 'AUDIO_TOO_LARGE') {
      throw err;
    }
    if (file.size <= 10 * 1024 * 1024) {
      const base64 = await blobToBase64(file);
      const previewUrl = URL.createObjectURL(file);
      return {
        name: file.name,
        mimeType: normalizedMime || 'application/octet-stream',
        base64,
        previewUrl,
      };
    }
    throw new Error('AUDIO_TOO_LARGE');
  }
}
