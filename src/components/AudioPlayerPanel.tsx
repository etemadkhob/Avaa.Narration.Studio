import { useEffect, useRef, useState } from 'react';
import {
  Download,
  Loader2,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  RotateCw,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { CopyStrings } from '../data/i18n.ts';
import type { ExportAudioFormat } from '../types/narration.ts';
import { downloadFormattedAudio, formatBytes, formatTime } from '../utils/audio.ts';

export interface ActiveAudioTrack {
  id: string;
  url: string;
  title: string;
  voiceLabel: string;
  toneLabel: string;
  durationSeconds: number;
  fileSizeBytes: number;
  peaks: number[];
}

interface AudioPlayerPanelProps {
  copy: CopyStrings;
  track: ActiveAudioTrack | null;
  isSynthesizing: boolean;
}

const SPEED_OPTIONS = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];

export function AudioPlayerPanel({
  copy,
  track,
  isSynthesizing,
}: AudioPlayerPanelProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [isLooping, setIsLooping] = useState(false);
  const [hoverRatio, setHoverRatio] = useState<number | null>(null);
  const [exportFormat, setExportFormat] = useState<ExportAudioFormat>('wav');
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(track?.durationSeconds ?? 0);

    const audio = audioRef.current;
    if (audio && track) {
      audio.src = track.url;
      audio.playbackRate = playbackRate;
      audio.volume = isMuted ? 0 : volume;
      audio.loop = isLooping;
      audio.load();
    }
  }, [track]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = isMuted ? 0 : volume;
    }
  }, [volume, isMuted]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.loop = isLooping;
    }
  }, [isLooping]);

  const togglePlay = async () => {
    const audio = audioRef.current;
    if (!audio || !track) return;
    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      try {
        await audio.play();
        setIsPlaying(true);
      } catch {
        setIsPlaying(false);
      }
    }
  };

  const handleStop = () => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.pause();
    audio.currentTime = 0;
    setIsPlaying(false);
    setCurrentTime(0);
  };

  const handleSkip = (deltaSeconds: number) => {
    const audio = audioRef.current;
    const total = duration || track?.durationSeconds || 0;
    if (!audio || total <= 0) return;
    const next = Math.max(0, Math.min(total, audio.currentTime + deltaSeconds));
    audio.currentTime = next;
    setCurrentTime(next);
  };

  const handleSeekRatio = (ratio: number) => {
    const audio = audioRef.current;
    const total = duration || track?.durationSeconds || 0;
    if (!audio || total <= 0) return;
    const nextTime = Math.max(0, Math.min(total, ratio * total));
    audio.currentTime = nextTime;
    setCurrentTime(nextTime);
  };

  const progressRatio = duration > 0 ? Math.min(1, currentTime / duration) : 0;

  return (
    <section className="min-w-0 overflow-hidden studio-surface border studio-border rounded-xl p-4 sm:p-6">
      <audio
        ref={audioRef}
        onTimeUpdate={() => {
          if (audioRef.current) {
            setCurrentTime(audioRef.current.currentTime);
          }
        }}
        onLoadedMetadata={() => {
          if (audioRef.current && Number.isFinite(audioRef.current.duration)) {
            setDuration(audioRef.current.duration);
          }
        }}
        onEnded={() => {
          if (!isLooping) {
            setIsPlaying(false);
          }
        }}
      />

      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <h2 className="text-base font-semibold studio-ink">
          {copy.outputSectionTitle}
        </h2>
        {track && !isSynthesizing && (
          <div className="flex flex-wrap items-center gap-2 text-xs studio-ink-subtle">
            <span className="font-medium studio-ink-muted">{track.voiceLabel}</span>
            <span aria-hidden="true">·</span>
            <span>{track.toneLabel}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              24kHz WAV · {formatBytes(track.fileSizeBytes)}
            </span>
          </div>
        )}
      </div>

      {isSynthesizing ? (
        <div className="py-8 space-y-4" aria-busy="true">
          <div className="h-16 w-full rounded-lg studio-surface-muted animate-pulse" />
          <div className="flex items-center justify-between gap-4">
            <div className="h-10 w-44 rounded-lg studio-surface-muted animate-pulse" />
            <div className="h-10 w-36 rounded-lg studio-surface-muted animate-pulse" />
          </div>
        </div>
      ) : !track ? (
        <div className="py-8 px-4 text-center border border-dashed studio-border rounded-lg">
          <Volume2 className="w-7 h-7 mx-auto mb-2.5 studio-ink-subtle" />
          <p className="text-sm font-medium studio-ink">
            {copy.outputEmptyTitle}
          </p>
          <p className="mt-1 text-xs studio-ink-subtle max-w-md mx-auto leading-relaxed">
            {copy.outputEmptyBody}
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Interactive 64-bar PCM Waveform Scrubber */}
          <div className="relative">
            {hoverRatio !== null && duration > 0 && (
              <div
                dir="ltr"
                style={{ left: `${Math.min(94, Math.max(6, hoverRatio * 100))}%` }}
                className=" -translate-x-1/2 -top-7 absolute px-2 py-0.5 rounded text-[11px] font-mono tabular-nums studio-accent-bg pointer-events-none"
              >
                {formatTime(hoverRatio * duration)}
              </div>
            )}
            <div
              dir="ltr"
              role="slider"
              tabIndex={0}
              aria-label="Audio timeline"
              aria-valuemin={0}
              aria-valuemax={Math.round(duration)}
              aria-valuenow={Math.round(currentTime)}
              onMouseMove={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                setHoverRatio(Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)));
              }}
              onMouseLeave={() => setHoverRatio(null)}
              onClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const ratio = (e.clientX - rect.left) / rect.width;
                handleSeekRatio(ratio);
              }}
              onKeyDown={(e) => {
                if (e.key === 'ArrowRight') handleSeekRatio(progressRatio + 0.05);
                if (e.key === 'ArrowLeft') handleSeekRatio(progressRatio - 0.05);
              }}
              className="h-16 flex items-center gap-[2.5px] cursor-pointer select-none px-2 py-2 rounded-lg studio-canvas border studio-border focus-visible:outline-2 focus-visible:outline-sky-600"
            >
              {track.peaks.map((peak, index) => {
                const barRatio = index / track.peaks.length;
                const isPassed = barRatio <= progressRatio;
                return (
                  <div key={index} className="flex-1 h-full flex items-center">
                    <div
                      style={{ height: `${Math.round(peak * 100)}%` }}
                      className={`w-full rounded-xs transition-colors duration-75 ${
                        isPassed
                          ? 'bg-[var(--studio-accent)]'
                          : 'bg-slate-300 dark:bg-slate-700'
                      }`}
                    />
                  </div>
                );
              })}
            </div>
          </div>

          {/* Transport Controls + Volume + Speed + Loop + Download */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={togglePlay}
                className="h-10 px-4 rounded-lg studio-accent-bg text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
              >
                {isPlaying ? (
                  <>
                    <Pause className="w-4 h-4 fill-current" />
                    <span>{copy.pauseAudio}</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 fill-current" />
                    <span>{copy.playAudio}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => handleSkip(-5)}
                aria-label="-5s"
                title="-5s"
                className="h-10 w-10 rounded-lg border studio-border studio-ink-muted hover:opacity-80 inline-flex items-center justify-center transition-colors shrink-0"
              >
                <RotateCcw className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => handleSkip(5)}
                aria-label="+5s"
                title="+5s"
                className="h-10 w-10 rounded-lg border studio-border studio-ink-muted hover:opacity-80 inline-flex items-center justify-center transition-colors shrink-0"
              >
                <RotateCw className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={handleStop}
                aria-label={copy.stopAudio}
                className="h-10 px-3 rounded-lg border studio-border studio-ink-muted hover:opacity-80 inline-flex items-center gap-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0"
              >
                <Square className="w-3.5 h-3.5 fill-current" />
                <span>{copy.stopAudio}</span>
              </button>

              <span
                dir="ltr"
                className="ms-1 text-xs font-mono tabular-nums studio-ink-muted"
              >
                {formatTime(currentTime)} / {formatTime(duration)}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {/* Volume */}
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setIsMuted((prev) => !prev)}
                  aria-label={copy.volumeLabel}
                  className="h-9 w-9 rounded-lg studio-ink-muted hover:opacity-80 inline-flex items-center justify-center"
                >
                  {isMuted || volume === 0 ? (
                    <VolumeX className="w-4 h-4" />
                  ) : (
                    <Volume2 className="w-4 h-4" />
                  )}
                </button>
                <input
                  type="range"
                  dir="ltr"
                  min={0}
                  max={1}
                  step={0.05}
                  value={isMuted ? 0 : volume}
                  onChange={(e) => {
                    setIsMuted(false);
                    setVolume(Number(e.target.value));
                  }}
                  aria-label={copy.volumeLabel}
                  className="w-16 accent-[var(--studio-accent)] cursor-pointer"
                />
              </div>

              {/* Loop Toggle */}
              <button
                type="button"
                onClick={() => setIsLooping((prev) => !prev)}
                aria-pressed={isLooping}
                title={copy.loopLabel}
                className={`h-10 px-3 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                  isLooping
                    ? 'studio-accent-soft'
                    : 'studio-border studio-ink-subtle hover:opacity-80'
                }`}
              >
                <Repeat className="w-3.5 h-3.5" />
                <span>{copy.loopLabel}</span>
              </button>

              {/* Speed Selector */}
              <div className="flex items-center gap-1.5">
                <label
                  htmlFor="playbackSpeedSelect"
                  className="text-xs studio-ink-subtle whitespace-nowrap"
                >
                  {copy.playbackSpeedLabel}
                </label>
                <select
                  id="playbackSpeedSelect"
                  value={playbackRate}
                  onChange={(e) => setPlaybackRate(Number(e.target.value))}
                  dir="ltr"
                  className="h-10 px-2.5 text-xs font-mono tabular-nums rounded-lg border studio-border studio-canvas studio-ink focus:outline-none focus:border-[var(--studio-accent)]"
                >
                  {SPEED_OPTIONS.map((rate) => (
                    <option key={rate} value={rate}>
                      {rate}x
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <div className="inline-flex items-center p-0.5 rounded-lg studio-surface-muted h-10">
                  {(['wav', 'mp3'] as const).map((fmt) => (
                    <button
                      key={fmt}
                      type="button"
                      onClick={() => setExportFormat(fmt)}
                      className={`px-2.5 h-full text-xs font-mono uppercase rounded-md transition-colors ${
                        exportFormat === fmt
                          ? 'studio-surface studio-ink font-semibold shadow-xs'
                          : 'studio-ink-subtle'
                      }`}
                    >
                      {fmt}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  disabled={isExporting}
                  onClick={async () => {
                    setIsExporting(true);
                    try {
                      await downloadFormattedAudio(
                        track.url,
                        `avaa-narration-${track.id}`,
                        exportFormat
                      );
                    } finally {
                      setIsExporting(false);
                    }
                  }}
                  className="h-10 px-4 rounded-lg studio-accent-bg disabled:opacity-60 text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
                >
                  {isExporting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Download className="w-4 h-4" />
                  )}
                  <span>
                    {exportFormat === 'mp3' ? copy.downloadMp3 : copy.downloadWav}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
