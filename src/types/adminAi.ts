export type AiTaskType =
  | 'profile_compliance'
  | 'review_moderation'
  | 'report_triage'
  | 'verification_audit'
  | 'city_and_upgrade_eval'
  | 'seo_optimizer'
  | 'custom_directive';

export type AiExecutionMode = 'queue' | 'auto_safe';

export type AiCadenceMinutes = 0 | 1 | 5 | 15;

export type AiRecommendedAction =
  | 'publish'
  | 'pause'
  | 'suspend'
  | 'verify'
  | 'feature'
  | 'approve_review'
  | 'reject_review'
  | 'takedown_resolve'
  | 'resolve_report'
  | 'dismiss_report'
  | 'approve_verification'
  | 'reject_verification'
  | 'approve_city_request'
  | 'dismiss_city_request'
  | 'approve_upgrade'
  | 'dismiss_upgrade'
  | 'update_seo'
  | 'update_profile_copy'
  | 'no_action';

export type AiRiskLevel = 'low' | 'medium' | 'high' | 'critical';

export interface AiDecisionPayload {
  headline?: string;
  description?: string;
  reviewerNote?: string;
  heroTitle?: string;
  heroSubtitle?: string;
  seoTitle?: string;
  seoDescription?: string;
  safetyNotice?: string;
  citySummary?: string;
  countryRegion?: string;
}

export interface AiDecisionItem {
  id: string;
  taskId: string;
  taskTitle: string;
  targetType: string;
  targetId: string;
  targetLabel: string;
  riskLevel: AiRiskLevel;
  recommendedAction: AiRecommendedAction;
  confidence: number;
  reason: string;
  safeToAutoApply: boolean;
  suggestedPayload?: AiDecisionPayload;
  status: 'queued' | 'applied' | 'auto_applied' | 'dismissed' | 'failed';
  createdAt: string;
  resolvedAt?: string;
  errorMessage?: string;
}

export interface AiTaskConfig {
  id: string;
  title: string;
  taskType: AiTaskType;
  directive: string;
  enabled: boolean;
  mode: AiExecutionMode;
  cadenceMinutes: AiCadenceMinutes;
  lastRunAt?: string;
  lastSummary?: string;
  lastStatus?: 'idle' | 'running' | 'success' | 'error';
  lastError?: string;
  totalActionsTaken: number;
  isCustom?: boolean;
}

export interface AiRunHistoryEntry {
  id: string;
  taskId: string;
  taskTitle: string;
  taskType: AiTaskType;
  executedAt: string;
  scannedCount: number;
  decisionsCount: number;
  autoAppliedCount: number;
  queuedCount: number;
  summary: string;
  status: 'success' | 'error';
  errorMessage?: string;
}

export interface AiChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  createdAt: string;
}
