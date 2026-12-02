import { useEffect, useRef, useState } from 'react';
import { Download, Loader2, Mic, Pause, Play, RotateCcw, Square } from 'lucide-react';
import type { CopyStrings } from '../data/i18n.ts';
import type { UILanguage } from '../types/narration.ts';
import {
  blobToBase64,
  downloadAudioUrl,
  downloadFormattedAudio,
  formatTime,
} from '../utils/audio.ts';
import { convertAudioBlobToWav } from '../utils/videoAudio.ts';

export interface RecordedAudioResult {
  name: string;
  mimeType: string;
  base64: string;
  previewUrl: string;
}

interface ProMicRecorderProps {
  copy: CopyStrings;
  uiLang: UILanguage;
  maxSeconds?: number;
  onRecordingReady: (result: RecordedAudioResult | null) => void;
}

export function ProMicRecorder({
  copy,
  uiLang,
  maxSeconds = 90,
  onRecordingReady,
}: ProMicRecorderProps) {
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>('');
  const [status, setStatus] = useState<'idle' | 'recording' | 'paused' | 'ready'>('idle');
  const [seconds, setSeconds] = useState(0);
  const [recorded, setRecorded] = useState<RecordedAudioResult | null>(null);
  const [isExportingMp3, setIsExportingMp3] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const timerRef = useRef<number | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    const loadDevices = async () => {
      if (!navigator.mediaDevices?.enumerateDevices) return;
      try {
        const all = await navigator.mediaDevices.enumerateDevices();
        setDevices(all.filter((d) => d.kind === 'audioinput'));
      } catch {
        // Ignore enumeration failure before permission
      }
    };
    loadDevices();

    return () => {
      cleanupAudioPipeline();
    };
  }, []);

  const cleanupAudioPipeline = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => undefined);
      audioCtxRef.current = null;
    }
  };

  const drawFlatCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const { width, height } = canvas;
    ctx.clearRect(0, 0, width, height);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, height / 2);
    ctx.lineTo(width, height / 2);
    ctx.stroke();
  };

  useEffect(() => {
    if (status === 'idle' || status === 'ready') {
      drawFlatCanvas();
    }
  }, [status]);

  const startVisualizer = (stream: MediaStream) => {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const audioCtx = new AudioCtx();
    audioCtxRef.current = audioCtx;

    const source = audioCtx.createMediaStreamSource(stream);
    const analyser = audioCtx.createAnalyser();
    analyser.fftSize = 256;
    source.connect(analyser);

    const dataArray = new Uint8Array(analyser.frequencyBinCount);
    const canvas = canvasRef.current;
    if (!canvas) return;

    const renderFrame = () => {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      analyser.getByteFrequencyData(dataArray);

      const { width, height } = canvas;
      ctx.clearRect(0, 0, width, height);

      const barCount = 48;
      const step = Math.max(1, Math.floor(dataArray.length / barCount));
      const gap = 3;
      const barWidth = Math.max(2, (width - gap * (barCount - 1)) / barCount);

      const accent =
        getComputedStyle(document.documentElement)
          .getPropertyValue('--studio-accent')
          .trim() || '#0284c7';

      for (let i = 0; i < barCount; i++) {
        const val = dataArray[i * step] / 255;
        const barHeight = Math.max(4, val * (height - 8));
        const x = i * (barWidth + gap);
        const y = (height - barHeight) / 2;
        ctx.fillStyle = val > 0.08 ? accent : 'rgba(148, 163, 184, 0.45)';
        ctx.fillRect(x, y, barWidth, barHeight);
      }

      rafRef.current = requestAnimationFrame(renderFrame);
    };

    renderFrame();
  };

  const startRecording = async () => {
    setErrorMsg(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setErrorMsg(
        uiLang === 'fa'
          ? 'مرورگر شما از دسترسی به میکروفون پشتیبانی نمی‌کند.'
          : 'Microphone access is not supported in this browser.'
      );
      return;
    }

    try {
      const constraints: MediaStreamConstraints = {
        audio: selectedDeviceId
          ? {
              deviceId: { exact: selectedDeviceId },
              echoCancellation: true,
              noiseSuppression: true,
              autoGainControl: true,
            }
          : {
              echoCancellation: true,
              noiseSuppression: true,
              autoGainControl: true,
            },
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      streamRef.current = stream;

      // Refresh device labels once permission is granted
      try {
        const all = await navigator.mediaDevices.enumerateDevices();
        setDevices(all.filter((d) => d.kind === 'audioinput'));
      } catch {
        // Ignore
      }

      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      setSeconds(0);
      setRecorded(null);
      onRecordingReady(null);

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          chunksRef.current.push(e.data);
        }
      };

      recorder.onstop = async () => {
        cleanupAudioPipeline();
        const rawMime = recorder.mimeType || 'audio/webm';
        const rawBlob = new Blob(chunksRef.current, { type: rawMime });

        try {
          const wav = await convertAudioBlobToWav(rawBlob);
          const result: RecordedAudioResult = {
            name:
              uiLang === 'fa'
                ? 'ضبط استودیویی میکروفون.wav'
                : 'studio-mic-recording.wav',
            mimeType: 'audio/wav',
            base64: wav.base64,
            previewUrl: wav.url,
          };
          setRecorded(result);
          setStatus('ready');
          onRecordingReady(result);
        } catch {
          const base64 = await blobToBase64(rawBlob);
          const previewUrl = URL.createObjectURL(rawBlob);
          const result: RecordedAudioResult = {
            name:
              uiLang === 'fa'
                ? 'ضبط استودیویی میکروفون'
                : 'studio-mic-recording',
            mimeType: rawMime,
            base64,
            previewUrl,
          };
          setRecorded(result);
          setStatus('ready');
          onRecordingReady(result);
        }
      };

      recorderRef.current = recorder;
      recorder.start(250);
      setStatus('recording');
      startVisualizer(stream);

      timerRef.current = window.setInterval(() => {
        setSeconds((prev) => {
          if (prev + 1 >= maxSeconds) {
            if (recorderRef.current && recorderRef.current.state !== 'inactive') {
              recorderRef.current.stop();
            }
            return maxSeconds;
          }
          return prev + 1;
        });
      }, 1000);
    } catch {
      cleanupAudioPipeline();
      setStatus('idle');
      setErrorMsg(
        uiLang === 'fa'
          ? 'دسترسی به میکروفون برقرار نشد. لطفاً مجوز میکروفون را بررسی کنید.'
          : 'Could not access the microphone. Please check browser permissions.'
      );
    }
  };

  const pauseOrResume = () => {
    const recorder = recorderRef.current;
    if (!recorder) return;

    if (recorder.state === 'recording') {
      recorder.pause();
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
      setStatus('paused');
    } else if (recorder.state === 'paused') {
      recorder.resume();
      timerRef.current = window.setInterval(() => {
        setSeconds((prev) => {
          if (prev + 1 >= maxSeconds) {
            if (recorderRef.current && recorderRef.current.state !== 'inactive') {
              recorderRef.current.stop();
            }
            return maxSeconds;
          }
          return prev + 1;
        });
      }, 1000);
      setStatus('recording');
    }
  };

  const stopRecording = () => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
  };

  const resetRecording = () => {
    cleanupAudioPipeline();
    setRecorded(null);
    setSeconds(0);
    setStatus('idle');
    setErrorMsg(null);
    onRecordingReady(null);
  };

  const statusLabel =
    status === 'recording'
      ? copy.micRecordingStatus
      : status === 'paused'
        ? copy.micPausedStatus
        : copy.micReadyStatus;

  return (
    <div className="space-y-3 rounded-xl border studio-border studio-canvas p-4">
      {/* Input Device Selector + Live Timer */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <label
            htmlFor="micDeviceSelect"
            className="text-xs font-medium studio-ink-subtle whitespace-nowrap"
          >
            {copy.micInputSelectLabel}:
          </label>
          <select
            id="micDeviceSelect"
            value={selectedDeviceId}
            disabled={status === 'recording' || status === 'paused'}
            onChange={(e) => setSelectedDeviceId(e.target.value)}
            className="flex-1 min-w-[160px] max-w-xs h-9 px-2.5 text-xs rounded-lg border studio-border studio-surface studio-ink focus:outline-none focus:border-[var(--studio-accent)]"
          >
            <option value="">{copy.micDefaultDevice}</option>
            {devices.map((dev, idx) => (
              <option key={dev.deviceId || idx} value={dev.deviceId}>
                {dev.label || `${copy.micInputSelectLabel} ${idx + 1}`}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2 text-xs font-mono tabular-nums studio-ink-muted shrink-0">
          <span>{statusLabel}</span>
          <span aria-hidden="true">·</span>
          <span>
            {formatTime(seconds)} / {formatTime(maxSeconds)}
          </span>
        </div>
      </div>

      {/* Live Spectrum / Level Canvas */}
      <div className="rounded-lg border studio-border studio-surface p-2">
        <canvas
          ref={canvasRef}
          width={560}
          height={64}
          className="w-full h-14 block"
        />
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {status === 'idle' && (
            <button
              type="button"
              onClick={startRecording}
              className="h-10 px-4 rounded-lg studio-accent-bg text-xs sm:text-sm font-medium inline-flex items-center gap-2 whitespace-nowrap"
            >
              <Mic className="w-4 h-4" />
              <span>{copy.customVoiceStartMic}</span>
            </button>
          )}

          {(status === 'recording' || status === 'paused') && (
            <>
              <button
                type="button"
                onClick={pauseOrResume}
                className="h-10 px-3.5 rounded-lg border studio-border studio-surface studio-ink text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                {status === 'recording' ? (
                  <>
                    <Pause className="w-3.5 h-3.5" />
                    <span>{copy.micPauseBtn}</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>{copy.micResumeBtn}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={stopRecording}
                className="h-10 px-4 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs sm:text-sm font-medium inline-flex items-center gap-2 whitespace-nowrap"
              >
                <Square className="w-3.5 h-3.5 fill-current" />
                <span>{copy.customVoiceStopMic}</span>
              </button>
            </>
          )}

          {status === 'ready' && recorded && (
            <>
              <button
                type="button"
                onClick={resetRecording}
                className="h-10 px-3.5 rounded-lg border studio-border studio-surface studio-ink text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{copy.micResetBtn}</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  downloadAudioUrl(
                    recorded.previewUrl,
                    recorded.mimeType === 'audio/wav'
                      ? 'avaa-mic-recording.wav'
                      : 'avaa-mic-recording.webm'
                  )
                }
                className="h-10 px-3.5 rounded-lg border studio-border studio-surface studio-ink text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{copy.downloadWav}</span>
              </button>

              {recorded.mimeType === 'audio/wav' && (
                <button
                  type="button"
                  disabled={isExportingMp3}
                  onClick={async () => {
                    setIsExportingMp3(true);
                    try {
                      await downloadFormattedAudio(
                        recorded.previewUrl,
                        'avaa-mic-recording',
                        'mp3'
                      );
                    } finally {
                      setIsExportingMp3(false);
                    }
                  }}
                  className="h-10 px-3.5 rounded-lg border studio-border studio-surface studio-ink disabled:opacity-60 text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  {isExportingMp3 ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Download className="w-3.5 h-3.5" />
                  )}
                  <span>{copy.downloadMp3}</span>
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {status === 'ready' && recorded && (
        <audio controls src={recorded.previewUrl} className="w-full h-10" />
      )}

      {errorMsg && (
        <p className="text-xs text-red-500 font-medium" role="alert">
          {errorMsg}
        </p>
      )}
    </div>
  );
}
