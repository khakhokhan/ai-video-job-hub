export type Role = 'partner' | 'worker';

export type JobStatus =
  | 'pending'
  | 'in_progress'
  | 'delivered'
  | 'revision'
  | 'completed';

export type JobPriority = 'normal' | 'high' | 'urgent';

export interface LinkItem {
  id: string;
  label: string;
  url: string;
}

export interface DeliveryItem {
  id: string;
  version: string;
  links: LinkItem[];
  note: string;
  submittedAt: string;
  submittedBy: string;
}

export interface RevisionItem {
  id: string;
  round: number;
  note: string;
  requestedAt: string;
  requestedBy: string;
}

export interface Job {
  id: string;
  code: string;
  monthKey: string; // YYYY-MM
  clientId: string;
  clientName: string;
  title: string;
  videoCount: number;
  status: JobStatus;
  priority: JobPriority;
  deadline: string; // YYYY-MM-DD or YYYY-MM-DDTHH:mm
  aspectRatio: string; // 9:16 | 16:9 | 1:1 | 4:5
  duration: string; // e.g. 15-30s, 30-60s
  aiTool: string; // e.g. Veo 3, Kling AI, HeyGen...
  requirements: string;
  latestOutputLink: string;
  videoLinks: LinkItem[];
  imageLinks: LinkItem[];
  brollLinks: LinkItem[]; // Link cảnh trám (B-roll / cutaway)
  referenceLinks: LinkItem[]; // Link mẫu cần thực hiện theo
  elementLinks: LinkItem[]; // Link yếu tố (logo, nhạc, voice, assets...)
  deliveries: DeliveryItem[];
  revisions: RevisionItem[];
  createdAt: string;
  updatedAt: string;
  acceptedAt: string;
  completedAt: string;
  createdBy: string;
  seenBy?: {
    worker?: string;
    partner?: string;
  };
}

export interface JobDraft {
  id?: string;
  monthKey?: string;
  clientId: string;
  clientName: string;
  title: string;
  videoCount: number;
  priority: JobPriority;
  deadline: string;
  aspectRatio: string;
  duration: string;
  aiTool: string;
  requirements: string;
  videoLinks: LinkItem[];
  imageLinks: LinkItem[];
  brollLinks: LinkItem[];
  referenceLinks: LinkItem[];
  elementLinks: LinkItem[];
}

export interface ClientProfile {
  id: string;
  name: string;
  color: string;
  styleNotes: string;
  voiceStyle: string;
  defaultDriveFolder: string;
  internalNotes: string;
  active: boolean;
  createdAt: string;
}

export interface SessionUser {
  token: string;
  role: Role;
  username: string;
  displayName: string;
}

export interface AppSettings {
  monthlyTargetVideos: number;
  monthlyBudgetVnd: number;
  workerDisplayName: string;
  partnerDisplayName: string;
  // Worker-only fields
  workerUsername?: string;
  partnerUsername?: string;
  telegramEnabled?: boolean;
  telegramBotToken?: string;
  telegramWorkerChatId?: string;
  telegramPartnerChatId?: string;
  telegramNotifyNewJob?: boolean;
  telegramNotifyRevision?: boolean;
  telegramNotifyDelivery?: boolean;
  hasGeminiApiKey?: boolean;
  geminiModel?: string;
  customPromptTemplate?: string;
}

export interface SettingsUpdatePayload {
  monthlyTargetVideos?: number;
  monthlyBudgetVnd?: number;
  workerUsername?: string;
  workerDisplayName?: string;
  workerNewPassword?: string;
  partnerUsername?: string;
  partnerDisplayName?: string;
  partnerNewPassword?: string;
  telegramEnabled?: boolean;
  telegramBotToken?: string;
  telegramWorkerChatId?: string;
  telegramPartnerChatId?: string;
  telegramNotifyNewJob?: boolean;
  telegramNotifyRevision?: boolean;
  telegramNotifyDelivery?: boolean;
  geminiApiKey?: string;
  geminiModel?: string;
  customPromptTemplate?: string;
}

export type PromptPresetId =
  | 'kimmy_editorial'
  | 'mai_fitness'
  | 'thanh_storytelling'
  | 'general_ai'
  | 'short_doc'
  | 'toan_dien'
  | 'editorial'
  | 'motion_ai'
  | 'ai_scene_gen'
  | 'revision_fix';

export interface PromptPreset {
  id: PromptPresetId;
  label: string;
  badge: string;
  description: string;
  skillHint: string;
  directive: string;
}
