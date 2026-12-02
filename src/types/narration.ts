export type UILanguage = 'fa' | 'en';

export type StudioThemeId = 'daylight' | 'midnight' | 'editorial' | 'graphite' | 'nordic';

export type VoiceLanguage = 'fa' | 'en';

export type VoiceGender = 'female' | 'male';

export type VoiceCategory =
  | 'cinema'
  | 'character'
  | 'singer'
  | 'podcast'
  | 'documentary'
  | 'commercial'
  | 'news';

export type GeminiVoiceName =
  | 'Aoede'
  | 'Kore'
  | 'Zephyr'
  | 'Leda'
  | 'Despina'
  | 'Charon'
  | 'Puck'
  | 'Fenrir'
  | 'Orus'
  | 'Callirrhoe'
  | 'Autonoe'
  | 'Vindemiatrix'
  | 'Pulcherrima'
  | 'Umbriel'
  | 'Algenib'
  | 'Rasalgethi'
  | 'Enceladus';

export type NarrationMode = 'single' | 'dialogue';

export type DeliveryToneId =
  | 'natural'
  | 'news'
  | 'storyteller'
  | 'commercial'
  | 'educational'
  | 'cinematic'
  | 'vocal'
  | 'calm'
  | 'custom';

export type PacePreset = 'slow' | 'normal' | 'brisk';

export interface VoiceProfile {
  id: string;
  geminiVoice: GeminiVoiceName;
  language: VoiceLanguage;
  locale: 'fa-IR' | 'en-US' | 'en-GB';
  gender: VoiceGender;
  category: VoiceCategory;
  nameFa: string;
  nameEn: string;
  roleFa: string;
  roleEn: string;
  timbreFa: string;
  timbreEn: string;
  descriptionFa: string;
  descriptionEn: string;
  styleDirective: string;
  previewText: string;
  isCustom?: boolean;
  sourceNote?: string;
}

export interface DialogueTurn {
  id: string;
  speaker: 'A' | 'B';
  text: string;
}

export interface SynthesizeSingleRequest {
  mode: 'single';
  text: string;
  voiceId: string;
  customVoice?: VoiceProfile;
  toneId: DeliveryToneId;
  customStyle?: string;
  pace: PacePreset;
  languageHint: 'auto' | 'fa' | 'en';
}

export interface SynthesizeDialogueRequest {
  mode: 'dialogue';
  speakerA: {
    name: string;
    voiceId: string;
    customVoice?: VoiceProfile;
    toneId: DeliveryToneId;
  };
  speakerB: {
    name: string;
    voiceId: string;
    customVoice?: VoiceProfile;
    toneId: DeliveryToneId;
  };
  turns: DialogueTurn[];
}

export interface SynthesizeResponse {
  audioBase64: string;
  mimeType: 'audio/wav';
  modelUsed: string;
}

export type ExportAudioFormat = 'wav' | 'mp3';

export interface ScriptRecommendation {
  topicFa: string;
  topicEn: string;
  category: VoiceCategory;
  audienceFa: string;
  audienceEn: string;
  recommendedVoiceId: string;
  alternativeVoiceIds: string[];
  recommendedToneId: DeliveryToneId;
  recommendedPace: PacePreset;
  recommendedStyleFa: string;
  recommendedStyleEn: string;
  reasoningFa: string;
  reasoningEn: string;
}

export interface HistoryItem {
  id: string;
  createdAt: number;
  mode: NarrationMode;
  title: string;
  textPreview: string;
  voiceLabel: string;
  language: 'fa' | 'en' | 'bilingual';
  toneLabel: string;
  audioUrl: string;
  durationSeconds: number;
  fileSizeBytes: number;
  peaks: number[];
}

export type BackgroundMusicCategory =
  | 'cinematic'
  | 'ambient'
  | 'upbeat'
  | 'documentary'
  | 'custom';

export interface BackgroundMusicTrack {
  id: string;
  category: BackgroundMusicCategory;
  titleFa: string;
  titleEn: string;
  moodFa: string;
  moodEn: string;
  bpm: number;
  durationSeconds: number;
  isCustom?: boolean;
  customUrl?: string;
  fileName?: string;
}

export interface BackgroundMixSettings {
  enabled: boolean;
  trackId: string | null;
  voiceVolume: number;
  musicVolume: number;
  autoDucking: boolean;
  fadeInSeconds: number;
  fadeOutSeconds: number;
}
