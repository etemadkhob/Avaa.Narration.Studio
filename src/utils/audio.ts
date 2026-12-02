import { Mp3Encoder } from '@breezystack/lamejs';
import type { ExportAudioFormat } from '../types/narration.ts';

export const AUDIO_MEDIA_ACCEPT =
  '.mp3,.wav,.m4a,.aac,.ogg,.oga,.opus,.flac,.webm,.wma,.aiff,.aif,.amr,.3gp,audio/*,video/*';

export const AUDIO_ONLY_ACCEPT =
  '.mp3,.wav,.m4a,.aac,.ogg,.oga,.opus,.flac,.webm,.wma,.aiff,.aif,.amr,.3gp,audio/*';

export function base64WavToObjectUrl(base64: string): {
  url: string;
  durationSeconds: number;
  fileSizeBytes: number;
  peaks: number[];
} {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }

  const blob = new Blob([bytes], { type: 'audio/wav' });
  const url = URL.createObjectURL(blob);

  let durationSeconds = 0;
  const peaks: number[] = [];
  const barCount = 64;

  if (bytes.length > 44) {
    const view = new DataView(bytes.buffer);
    const sampleRate = view.getUint32(24, true) || 24000;
    const byteRate = view.getUint32(28, true) || sampleRate * 2;
    const pcmByteLength = bytes.length - 44;
    durationSeconds = pcmByteLength / byteRate;

    const totalSamples = Math.floor(pcmByteLength / 2);
    const samplesPerBar = Math.max(1, Math.floor(totalSamples / barCount));

    for (let bar = 0; bar < barCount; bar++) {
      const startSample = bar * samplesPerBar;
      const endSample = Math.min(totalSamples, startSample + samplesPerBar);
      let maxAmp = 0;
      const stride = Math.max(1, Math.floor((endSample - startSample) / 40));
      for (let s = startSample; s < endSample; s += stride) {
        const offset = 44 + s * 2;
        if (offset + 1 < bytes.length) {
          const sample = Math.abs(view.getInt16(offset, true)) / 32768;
          if (sample > maxAmp) {
            maxAmp = sample;
          }
        }
      }
      peaks.push(Math.max(0.1, Math.min(1, maxAmp)));
    }
  }

  return {
    url,
    durationSeconds,
    fileSizeBytes: bytes.length,
    peaks,
  };
}

export function concatenateWavBase64List(base64Chunks: string[]): string {
  if (base64Chunks.length === 0) return '';
  if (base64Chunks.length === 1) return base64Chunks[0];

  const buffers = base64Chunks.map((b64) => {
    const bin = atob(b64);
    const arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) {
      arr[i] = bin.charCodeAt(i);
    }
    return arr;
  });

  const header = buffers[0].slice(0, 44);
  const pcmArrays = buffers.map((b) => (b.length > 44 ? b.subarray(44) : new Uint8Array(0)));
  const totalPcmLength = pcmArrays.reduce((sum, p) => sum + p.length, 0);

  const merged = new Uint8Array(44 + totalPcmLength);
  merged.set(header, 0);
  let offset = 44;
  for (const pcm of pcmArrays) {
    merged.set(pcm, offset);
    offset += pcm.length;
  }

  const view = new DataView(merged.buffer);
  view.setUint32(4, 36 + totalPcmLength, true);
  view.setUint32(40, totalPcmLength, true);

  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < merged.length; i += chunkSize) {
    binary += String.fromCharCode(...merged.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) {
    return '00:00';
  }
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function estimateNarrationSeconds(text: string, wpm: number): number {
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  if (words === 0) return 0;
  return Math.max(1, Math.round((words / wpm) * 60));
}

export function detectTextDirection(text: string): 'rtl' | 'ltr' {
  const persianArabicPattern = /[\u0600-\u06FF]/;
  const latinPattern = /[A-Za-z]/;
  const trimmed = text.trim();
  if (!trimmed) {
    return 'rtl';
  }
  for (const ch of trimmed) {
    if (persianArabicPattern.test(ch)) {
      return 'rtl';
    }
    if (latinPattern.test(ch)) {
      return 'ltr';
    }
  }
  return 'rtl';
}

export function detectScriptLanguage(text: string): 'fa' | 'en' | 'bilingual' {
  const hasFa = /[\u0600-\u06FF]/.test(text);
  const hasEn = /[A-Za-z]{2,}/.test(text);
  if (hasFa && hasEn) return 'bilingual';
  if (hasEn) return 'en';
  return 'fa';
}

export function downloadAudioUrl(url: string, filename: string): void {
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
}

export async function encodeWavUrlToMp3Blob(wavUrl: string): Promise<Blob> {
  const response = await fetch(wavUrl);
  const arrayBuffer = await response.arrayBuffer();
  const bytes = new Uint8Array(arrayBuffer);

  if (bytes.length <= 44) {
    throw new Error('Invalid WAV buffer');
  }

  const view = new DataView(arrayBuffer);
  const channels = view.getUint16(22, true) === 2 ? 2 : 1;
  const sampleRate = view.getUint32(24, true) || 24000;
  const pcmStart = 44;
  const totalInt16 = Math.floor((bytes.length - pcmStart) / 2);

  const encoder = new Mp3Encoder(channels, sampleRate, 192);
  const blockSize = 1152;
  const mp3Parts: Uint8Array<ArrayBuffer>[] = [];

  if (channels === 1) {
    const mono = new Int16Array(totalInt16);
    for (let i = 0; i < totalInt16; i++) {
      mono[i] = view.getInt16(pcmStart + i * 2, true);
    }
    for (let i = 0; i < mono.length; i += blockSize) {
      const chunk = mono.subarray(i, i + blockSize);
      const mp3Buf = encoder.encodeBuffer(chunk);
      if (mp3Buf.length > 0) {
        mp3Parts.push(new Uint8Array(mp3Buf));
      }
    }
  } else {
    const frames = Math.floor(totalInt16 / 2);
    const left = new Int16Array(frames);
    const right = new Int16Array(frames);
    for (let i = 0; i < frames; i++) {
      left[i] = view.getInt16(pcmStart + i * 4, true);
      right[i] = view.getInt16(pcmStart + i * 4 + 2, true);
    }
    for (let i = 0; i < frames; i += blockSize) {
      const lChunk = left.subarray(i, i + blockSize);
      const rChunk = right.subarray(i, i + blockSize);
      const mp3Buf = encoder.encodeBuffer(lChunk, rChunk);
      if (mp3Buf.length > 0) {
        mp3Parts.push(new Uint8Array(mp3Buf));
      }
    }
  }

  const endBuf = encoder.flush();
  if (endBuf.length > 0) {
    mp3Parts.push(new Uint8Array(endBuf));
  }

  return new Blob(mp3Parts, { type: 'audio/mpeg' });
}

export async function downloadFormattedAudio(
  wavUrl: string,
  baseFilename: string,
  format: ExportAudioFormat
): Promise<void> {
  if (format === 'wav') {
    downloadAudioUrl(wavUrl, `${baseFilename}.wav`);
    return;
  }

  const mp3Blob = await encodeWavUrlToMp3Blob(wavUrl);
  const mp3Url = URL.createObjectURL(mp3Blob);
  downloadAudioUrl(mp3Url, `${baseFilename}.mp3`);
  window.setTimeout(() => URL.revokeObjectURL(mp3Url), 5000);
}

export function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIndex = result.indexOf(',');
      resolve(commaIndex >= 0 ? result.slice(commaIndex + 1) : result);
    };
    reader.onerror = () => reject(new Error('Failed to read audio file'));
    reader.readAsDataURL(blob);
  });
}
