// exporter.js — خروجی‌های آوا: TXT / SSML / JSON / Markdown / WAV
// خروجی صوتی WAV از ضبط‌های تله‌پرومپت ساخته می‌شود (decode + encode در مرورگر، بدون سرور).

import { el } from './ui.js';

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = el('a', { href: url, download: filename });
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 800);
}

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const Exporter = {
  downloadBlob,

  txt(project, scenes) {
    const body = scenes.map(s => `[${s.title}]\n${s.text}`).join('\n\n');
    const head = `# ${project.name}\n\n`;
    downloadBlob(new Blob([head + body], { type: 'text/plain;charset=utf-8' }), `${slug(project.name)}.txt`);
  },

  md(project, scenes) {
    const lines = [
      `# ${project.name}`, '',
      `- سبک: ${project.style}`, `- مخاطب: ${project.audience}`, `- مدت هدف: ${project.minutes} دقیقه`, '',
      '---', '',
      ...scenes.flatMap(s => [`## ${s.title}`, '', s.text, '']),
    ].join('\n');
    downloadBlob(new Blob([lines], { type: 'text/markdown;charset=utf-8' }), `${slug(project.name)}.md`);
  },

  ssml(project, scenes) {
    // SSML برای استفاده در موتورهای TTS سازگار (لحظه‌ی استفاده در جاهای دیگر)
    const parts = scenes.map(s =>
      `  <voice name="fa-IR">\n    <prosody rate="${((s.rate ?? 1) <= 1 ? 'medium' : 'fast')}" pitch="${(s.pitch ?? 1) >= 1 ? '+0%' : '-5%'}">\n      ${esc(s.text).replace(/\n+/g, '\n      ')}\n    </prosody>\n  </voice>`
    ).join('\n  <!-- صحنه بعد -->\n');
    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="fa-IR">\n${parts}\n</speak>`;
    downloadBlob(new Blob([xml], { type: 'application/ssml+xml' }), `${slug(project.name)}.ssml`);
  },

  json(project, scenes, recordingsMeta) {
    const data = {
      app: 'آوا — استودیوی نریشن', version: 1,
      project: { ...project },
      scenes: scenes.map(s => ({ ...s })),
      recordings: recordingsMeta || [],
      exportedAt: new Date().toISOString(),
    };
    downloadBlob(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }), `${slug(project.name)}.json`);
  },

  /** خروجی صوتی خام (blob ضبط‌شده) */
  audio(blob, name) {
    downloadBlob(blob, `${slug(name)}.${blob.type.includes('mp4') ? 'm4a' : 'webm'}`);
  },

  /**
   * تبدیل Blob صوتی به WAV (PCM 16bit) — درون مرورگر و آفلاین.
   */
  async toWav(blob) {
    const buf = await blob.arrayBuffer();
    const AC = window.AudioContext || window.webkitAudioContext;
    const ctx = new AC();
    try {
      const audio = await ctx.decodeAudioData(buf);
      return encodeWav(audio);
    } finally { ctx.close(); }
  },

  async downloadWav(blob, name) {
    const wav = await this.toWav(blob);
    downloadBlob(new Blob([wav], { type: 'audio/wav' }), `${slug(name)}.wav`);
  },
};

function slug(s) {
  return (s || 'avaa').replace(/[\\/:*?"<>|\s]+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'avaa';
}

/** AudioBuffer → ArrayBuffer فرمت WAV (16bit PCM) */
export function encodeWav(audioBuffer) {
  const numCh = Math.min(2, audioBuffer.numberOfChannels);
  const len = audioBuffer.length;
  const sampleRate = audioBuffer.sampleRate;
  const bytesPerSample = 2;
  const blockAlign = numCh * bytesPerSample;
  const dataSize = len * blockAlign;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);
  const wstr = (off, s) => { for (let i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i)); };

  wstr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  wstr(8, 'WAVE');
  wstr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);           // PCM
  view.setUint16(22, numCh, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  wstr(36, 'data');
  view.setUint32(40, dataSize, true);

  const chans = [];
  for (let c = 0; c < numCh; c++) chans.push(audioBuffer.getChannelData(c));
  let off = 44;
  for (let i = 0; i < len; i++) {
    for (let c = 0; c < numCh; c++) {
      let v = Math.max(-1, Math.min(1, chans[c][i]));
      view.setInt16(off, v < 0 ? v * 0x8000 : v * 0x7FFF, true);
      off += 2;
    }
  }
  return buffer;
}
