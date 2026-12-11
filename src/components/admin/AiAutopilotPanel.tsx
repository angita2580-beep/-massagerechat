import React, { useState } from 'react';
import {
  AlertTriangle,
  Bot,
  Check,
  CheckCircle2,
  Clock,
  Pause,
  Play,
  Plus,
  Sparkles,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import type {
  AiCadenceMinutes,
  AiDecisionItem,
  AiExecutionMode,
  AiRunHistoryEntry,
  AiTaskConfig,
  AiTaskType,
} from '../../types/adminAi';

interface AiAutopilotPanelProps {
  aiConfigured: boolean | null;
  aiModel: string;
  aiStatusError: string | null;
  autopilotEnabled: boolean;
  onToggleAutopilot: (enabled: boolean) => void;
  tasks: AiTaskConfig[];
  runningTaskIds: Record<string, boolean>;
  decisions: AiDecisionItem[];
  runHistory: AiRunHistoryEntry[];
  onRunTask: (taskId: string) => Promise<void>;
  onRunAllEnabled: () => Promise<void>;
  onUpdateTask: (taskId: string, patch: Partial<AiTaskConfig>) => void;
  onAddCustomTask: (task: {
    title: string;
    taskType: AiTaskType;
    directive: string;
    mode: AiExecutionMode;
    cadenceMinutes: AiCadenceMinutes;
  }) => void;
  onDeleteTask: (taskId: string) => void;
  onApplyDecision: (decision: AiDecisionItem) => Promise<void>;
  onDismissDecision: (decisionId: string) => void;
  onApplyAllSafeDecisions: () => Promise<void>;
  onClearResolvedHistory: () => void;
}

const RISK_STYLES: Record<string, string> = {
  critical: 'bg-[#7F1D1D] text-[#FECACA] border-[#991B1B]',
  high: 'bg-[#78350F] text-[#FDE68A] border-[#92400E]',
  medium: 'bg-[#1E3A5F] text-[#BFDBFE] border-[#1D4ED8]',
  low: 'bg-[#14532D] text-[#BBF7D0] border-[#166534]',
};

const ACTION_LABELS: Record<string, string> = {
  publish: 'Publish Profile',
  pause: 'Pause Profile',
  suspend: 'Suspend Profile',
  verify: 'Mark Verified',
  feature: 'Mark Featured',
  approve_review: 'Approve Review',
  reject_review: 'Reject Spam Review',
  takedown_resolve: 'Takedown Target & Resolve',
  resolve_report: 'Resolve Report',
  dismiss_report: 'Dismiss Report',
  approve_verification: 'Approve 18+ Verification',
  reject_verification: 'Reject Verification',
  approve_city_request: 'Add City & Resolve',
  dismiss_city_request: 'Dismiss City Request',
  approve_upgrade: 'Approve Upgrade Tier',
  dismiss_upgrade: 'Dismiss Upgrade',
  update_seo: 'Apply SEO & Hero Copy',
  update_profile_copy: 'Update Profile Copy',
  no_action: 'No Action',
};

export function AiAutopilotPanel({
  aiConfigured,
  aiModel,
  aiStatusError,
  autopilotEnabled,
  onToggleAutopilot,
  tasks,
  runningTaskIds,
  decisions,
  runHistory,
  onRunTask,
  onRunAllEnabled,
  onUpdateTask,
  onAddCustomTask,
  onDeleteTask,
  onApplyDecision,
  onDismissDecision,
  onApplyAllSafeDecisions,
  onClearResolvedHistory,
}: AiAutopilotPanelProps) {
  const [showNewForm, setShowNewForm] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newType, setNewType] = useState<AiTaskType>('custom_directive');
  const [newDirective, setNewDirective] = useState('');
  const [newMode, setNewMode] = useState<AiExecutionMode>('queue');
  const [newCadence, setNewCadence] = useState<AiCadenceMinutes>(5);
  const [queueFilter, setQueueFilter] = useState<'all' | 'high_risk' | 'safe'>('all');
  const [busyDecisionId, setBusyDecisionId] = useState<string | null>(null);
  const [bulkApplying, setBulkApplying] = useState(false);

  const queuedDecisions = decisions.filter((d) => d.status === 'queued');
  const safeQueuedCount = queuedDecisions.filter((d) => d.safeToAutoApply).length;
  const filteredQueued = queuedDecisions.filter((d) => {
    if (queueFilter === 'high_risk') return d.riskLevel === 'critical' || d.riskLevel === 'high';
    if (queueFilter === 'safe') return d.safeToAutoApply;
    return true;
  });

  const anyRunning = Object.values(runningTaskIds).some(Boolean);

  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newDirective.trim()) return;
    onAddCustomTask({
      title: newTitle.trim(),
      taskType: newType,
      directive: newDirective.trim(),
      mode: newMode,
      cadenceMinutes: newCadence,
    });
    setNewTitle('');
    setNewDirective('');
    setShowNewForm(false);
  };

  return (
    <div className="space-y-6">
      {/* AI Engine & Autopilot Master Control Bar */}
      <div className="bg-[#1A1A1A] border border-[#2E2E2E] rounded-lg p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#262111] border border-[#F2B705]/40 text-[#F2B705] text-[11px] font-semibold uppercase tracking-wider">
              <Bot className="w-3.5 h-3.5" /> AI Operations Engine
            </span>
            <span className="text-xs font-mono-tabular text-[#A3A3A3]">Model: {aiModel}</span>
            {aiConfigured === true && (
              <span className="inline-flex items-center gap-1 text-xs text-[#86EFAC]">
                <CheckCircle2 className="w-3.5 h-3.5" /> Server Connected
              </span>
            )}
            {aiConfigured === false && (
              <span className="inline-flex items-center gap-1 text-xs text-[#FCA5A5]">
                <AlertTriangle className="w-3.5 h-3.5" /> GEMINI_API_KEY Missing
              </span>
            )}
          </div>
          <p className="text-xs text-[#B3B3B3]">
            Assign ongoing compliance, moderation, SEO, and expansion tasks to AI. Scheduled tasks run automatically while the Admin Console is open, or trigger any task on demand.
          </p>
          {aiStatusError && (
            <p className="text-xs text-[#FCA5A5] pt-1">{aiStatusError}</p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onToggleAutopilot(!autopilotEnabled)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded text-xs font-semibold border cursor-pointer transition-colors ${
              autopilotEnabled
                ? 'bg-[#14532D] border-[#16A34A] text-[#DCFCE7]'
                : 'bg-[#242424] border-[#3A3A3A] text-[#D4D4D4] hover:border-[#F2B705]'
            }`}
          >
            {autopilotEnabled ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {autopilotEnabled ? 'Autopilot Running' : 'Autopilot Paused'}
          </button>

          <button
            type="button"
            disabled={anyRunning || aiConfigured === false}
            onClick={() => void onRunAllEnabled()}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#F2B705] hover:bg-[#DDA600] disabled:opacity-50 text-[#141414] rounded text-xs font-semibold cursor-pointer"
          >
            <Zap className="w-3.5 h-3.5" />
            {anyRunning ? 'Running Tasks...' : 'Run All Active Tasks'}
          </button>

          <button
            type="button"
            onClick={() => setShowNewForm((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#242424] border border-[#3A3A3A] hover:border-[#F2B705] text-white rounded text-xs font-medium cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-[#F2B705]" />
            Assign New AI Task
          </button>
        </div>
      </div>

      {aiConfigured === false && (
        <div className="bg-[#2A1515] border border-[#7F1D1D] rounded-lg p-4 text-xs text-[#FECACA] flex items-start gap-3">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#F87171]" />
          <div>
            <p className="font-semibold text-white">Gemini API key required on the server</p>
            <p className="mt-1 text-[#FCA5A5]">
              Add <code className="px-1.5 py-0.5 bg-[#141414] rounded">GEMINI_API_KEY</code> in the AI Studio Secrets panel so the backend can run live AI moderation and scheduled tasks.
            </p>
          </div>
        </div>
      )}

      {/* Assign New AI Task Form */}
      {showNewForm && (
        <form
          onSubmit={handleCreateTask}
          className="bg-[#1B1B1B] border border-[#F2B705]/40 rounded-lg p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-semibold text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#F2B705]" /> Assign Custom Work to AI
            </h3>
            <button
              type="button"
              onClick={() => setShowNewForm(false)}
              className="text-[#9E9E9E] hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-medium text-[#B3B3B3] mb-1">
                Task Title
              </label>
              <input
                type="text"
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="e.g. Audit Dubai Spa Profiles"
                className="w-full h-9 px-3 bg-[#262626] border border-[#3A3A3A] text-white rounded text-xs focus:outline-none focus:border-[#F2B705]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-[#B3B3B3] mb-1">
                Task Scope
              </label>
              <select
                value={newType}
                onChange={(e) => setNewType(e.target.value as AiTaskType)}
                className="w-full h-9 px-3 bg-[#262626] border border-[#3A3A3A] text-white rounded text-xs focus:outline-none focus:border-[#F2B705]"
              >
                <option value="custom_directive">Full Directory Custom Directive</option>
                <option value="profile_compliance">Profiles Safety &amp; Quality Audit</option>
                <option value="review_moderation">Reviews Spam &amp; Abuse Screening</option>
                <option value="report_triage">Safety Reports Triage</option>
                <option value="verification_audit">18+ Verification Pre-Check</option>
                <option value="city_and_upgrade_eval">City &amp; Upgrade Requests</option>
                <option value="seo_optimizer">Homepage &amp; SEO Copy Optimizer</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-medium text-[#B3B3B3] mb-1">
                  Execution Mode
                </label>
                <select
                  value={newMode}
                  onChange={(e) => setNewMode(e.target.value as AiExecutionMode)}
                  className="w-full h-9 px-2.5 bg-[#262626] border border-[#3A3A3A] text-white rounded text-xs focus:outline-none focus:border-[#F2B705]"
                >
                  <option value="queue">Queue (Review First)</option>
                  <option value="auto_safe">Auto-Apply Safe</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[#B3B3B3] mb-1">
                  Schedule
                </label>
                <select
                  value={newCadence}
                  onChange={(e) => setNewCadence(Number(e.target.value) as AiCadenceMinutes)}
                  className="w-full h-9 px-2.5 bg-[#262626] border border-[#3A3A3A] text-white rounded text-xs focus:outline-none focus:border-[#F2B705]"
                >
                  <option value={0}>Manual Only</option>
                  <option value={1}>Every 1 min</option>
                  <option value={5}>Every 5 min</option>
                  <option value={15}>Every 15 min</option>
                </select>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-[#B3B3B3] mb-1">
              Instructions for AI (English, Hinglish, or Urdu supported)
            </label>
            <textarea
              rows={3}
              required
              value={newDirective}
              onChange={(e) => setNewDirective(e.target.value)}
              placeholder="e.g. Check all pending profiles for clear English descriptions and 18+ compliance. Recommend copy polish for weak headlines and flag any external spam links."
              className="w-full p-3 bg-[#262626] border border-[#3A3A3A] text-white rounded text-xs focus:outline-none focus:border-[#F2B705]"
            />
          </div>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowNewForm(false)}
              className="px-4 py-2 border border-[#3A3A3A] text-[#D4D4D4] rounded text-xs cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-[#F2B705] hover:bg-[#DDA600] text-[#141414] rounded text-xs font-semibold cursor-pointer"
            >
              Save &amp; Assign Task
            </button>
          </div>
        </form>
      )}

      {/* Assigned Recurring & On-Demand Tasks Grid */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold text-white uppercase tracking-wider">
            Assigned AI Workers ({tasks.length})
          </h3>
          <span className="text-xs text-[#9E9E9E]">
            {tasks.filter((t) => t.enabled).length} active &middot;{' '}
            {tasks.filter((t) => t.enabled && t.mode === 'auto_safe').length} auto-executing safe actions
          </span>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {tasks.map((task) => {
            const isRunning = Boolean(runningTaskIds[task.id]);
            return (
              <div
                key={task.id}
                className={`bg-[#1A1A1A] border rounded-lg p-4 flex flex-col justify-between gap-3 ${
                  task.enabled ? 'border-[#2E2E2E]' : 'border-[#242424] opacity-75'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="text-sm font-semibold text-white">{task.title}</h4>
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono-tabular uppercase bg-[#262626] text-[#B3B3B3] border border-[#333333]">
                          {task.taskType.replace(/_/g, ' ')}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[#A3A3A3] leading-relaxed">
                        {task.directive}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => onUpdateTask(task.id, { enabled: !task.enabled })}
                      className={`px-2.5 py-1 rounded text-[11px] font-semibold shrink-0 cursor-pointer border ${
                        task.enabled
                          ? 'bg-[#14532D] border-[#16A34A] text-[#DCFCE7]'
                          : 'bg-[#262626] border-[#3A3A3A] text-[#9E9E9E]'
                      }`}
                    >
                      {task.enabled ? 'Enabled' : 'Disabled'}
                    </button>
                  </div>

                  {task.lastSummary && (
                    <div className="bg-[#141414] border border-[#262626] rounded p-2.5 text-[11px] text-[#D4D4D4]">
                      <span className="text-[#F2B705] font-semibold">Latest Run: </span>
                      {task.lastSummary}
                    </div>
                  )}

                  {task.lastStatus === 'error' && task.lastError && (
                    <div className="bg-[#2A1515] border border-[#7F1D1D] rounded p-2.5 text-[11px] text-[#FCA5A5]">
                      {task.lastError}
                    </div>
                  )}
                </div>

                <div className="pt-2 border-t border-[#262626] flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      aria-label={`Execution mode for ${task.title}`}
                      value={task.mode}
                      onChange={(e) =>
                        onUpdateTask(task.id, { mode: e.target.value as AiExecutionMode })
                      }
                      className="h-8 px-2 bg-[#242424] border border-[#333333] text-[#E5E5E5] rounded text-[11px]"
                    >
                      <option value="queue">Queue for Approval</option>
                      <option value="auto_safe">Auto-Apply Safe</option>
                    </select>

                    <select
                      aria-label={`Cadence for ${task.title}`}
                      value={task.cadenceMinutes}
                      onChange={(e) =>
                        onUpdateTask(task.id, {
                          cadenceMinutes: Number(e.target.value) as AiCadenceMinutes,
                        })
                      }
                      className="h-8 px-2 bg-[#242424] border border-[#333333] text-[#E5E5E5] rounded text-[11px]"
                    >
                      <option value={0}>Manual</option>
                      <option value={1}>Every 1m</option>
                      <option value={5}>Every 5m</option>
                      <option value={15}>Every 15m</option>
                    </select>

                    <span className="text-[11px] text-[#8E8E8E] font-mono-tabular inline-flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {task.lastRunAt
                        ? new Date(task.lastRunAt).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })
                        : 'Never'}
                      {' · '}
                      {task.totalActionsTaken} applied
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {task.isCustom && (
                      <button
                        type="button"
                        onClick={() => onDeleteTask(task.id)}
                        title="Remove custom task"
                        className="p-1.5 text-[#F87171] hover:bg-[#2A1515] rounded cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={isRunning || aiConfigured === false}
                      onClick={() => void onRunTask(task.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#262626] border border-[#3A3A3A] hover:border-[#F2B705] disabled:opacity-50 text-white rounded text-[11px] font-semibold cursor-pointer"
                    >
                      <Play className={`w-3 h-3 text-[#F2B705] ${isRunning ? 'animate-pulse' : ''}`} />
                      {isRunning ? 'Analyzing...' : 'Run Now'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Pending AI Decisions Queue */}
      <div className="bg-[#1A1A1A] border border-[#2E2E2E] rounded-lg p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#2B2B2B]">
          <div>
            <h3 className="text-base font-semibold text-white">
              AI Action Queue ({queuedDecisions.length} pending review)
            </h3>
            <p className="text-xs text-[#9E9E9E]">
              Review AI-recommended governance decisions before applying them directly to Firestore.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {(['all', 'high_risk', 'safe'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setQueueFilter(f)}
                className={`px-2.5 py-1 rounded text-[11px] font-medium cursor-pointer border ${
                  queueFilter === f
                    ? 'bg-[#F2B705] text-[#141414] border-[#F2B705] font-semibold'
                    : 'bg-[#242424] text-[#B3B3B3] border-[#333333]'
                }`}
              >
                {f === 'all' ? 'All' : f === 'high_risk' ? 'High / Critical' : `Safe (${safeQueuedCount})`}
              </button>
            ))}
            {safeQueuedCount > 0 && (
              <button
                type="button"
                disabled={bulkApplying}
                onClick={async () => {
                  setBulkApplying(true);
                  try {
                    await onApplyAllSafeDecisions();
                  } finally {
                    setBulkApplying(false);
                  }
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#166534] hover:bg-[#15803D] disabled:opacity-50 text-white rounded text-[11px] font-semibold cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                {bulkApplying ? 'Applying...' : `Apply All Safe (${safeQueuedCount})`}
              </button>
            )}
          </div>
        </div>

        {filteredQueued.length === 0 ? (
          <div className="py-8 text-center text-xs text-[#8E8E8E]">
            No queued AI decisions in this filter. Run any AI task above to audit live listings, reviews, or reports.
          </div>
        ) : (
          <div className="divide-y divide-[#2B2B2B]">
            {filteredQueued.map((dec) => {
              const isBusy = busyDecisionId === dec.id;
              return (
                <div
                  key={dec.id}
                  className="py-4 flex flex-col lg:flex-row lg:items-start justify-between gap-4"
                >
                  <div className="space-y-1.5 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span
                        className={`px-2 py-0.5 rounded border text-[10px] font-semibold uppercase ${
                          RISK_STYLES[dec.riskLevel] || RISK_STYLES.medium
                        }`}
                      >
                        {dec.riskLevel} risk
                      </span>
                      <span className="px-2 py-0.5 rounded bg-[#262111] border border-[#F2B705]/40 text-[#F2B705] text-[11px] font-semibold">
                        {ACTION_LABELS[dec.recommendedAction] || dec.recommendedAction}
                      </span>
                      <span className="font-mono-tabular text-[11px] text-[#9E9E9E]">
                        {dec.confidence}% confidence
                      </span>
                      {dec.safeToAutoApply && (
                        <span className="text-[11px] text-[#86EFAC]">· Safe to apply</span>
                      )}
                    </div>

                    <p className="text-sm font-semibold text-white">
                      {dec.targetLabel}{' '}
                      <span className="text-xs font-normal text-[#8E8E8E]">
                        ({dec.targetType}: {dec.targetId})
                      </span>
                    </p>
                    <p className="text-xs text-[#B3B3B3] leading-relaxed">{dec.reason}</p>

                    {dec.suggestedPayload &&
                      Object.values(dec.suggestedPayload).some(Boolean) && (
                        <div className="mt-2 bg-[#141414] border border-[#2B2B2B] rounded p-3 text-[11px] text-[#D4D4D4] space-y-1">
                          {dec.suggestedPayload.headline && (
                            <p>
                              <strong className="text-[#F2B705]">Headline:</strong>{' '}
                              {dec.suggestedPayload.headline}
                            </p>
                          )}
                          {dec.suggestedPayload.description && (
                            <p>
                              <strong className="text-[#F2B705]">Description:</strong>{' '}
                              {dec.suggestedPayload.description}
                            </p>
                          )}
                          {dec.suggestedPayload.heroTitle && (
                            <p>
                              <strong className="text-[#F2B705]">Hero Title:</strong>{' '}
                              {dec.suggestedPayload.heroTitle}
                            </p>
                          )}
                          {dec.suggestedPayload.seoTitle && (
                            <p>
                              <strong className="text-[#F2B705]">SEO Title:</strong>{' '}
                              {dec.suggestedPayload.seoTitle}
                            </p>
                          )}
                          {dec.suggestedPayload.seoDescription && (
                            <p>
                              <strong className="text-[#F2B705]">SEO Description:</strong>{' '}
                              {dec.suggestedPayload.seoDescription}
                            </p>
                          )}
                          {dec.suggestedPayload.citySummary && (
                            <p>
                              <strong className="text-[#F2B705]">City Summary:</strong>{' '}
                              {dec.suggestedPayload.citySummary}
                            </p>
                          )}
                        </div>
                      )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={async () => {
                        setBusyDecisionId(dec.id);
                        try {
                          await onApplyDecision(dec);
                        } finally {
                          setBusyDecisionId(null);
                        }
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#166534] hover:bg-[#15803D] disabled:opacity-50 text-white rounded text-xs font-semibold cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      {isBusy ? 'Applying...' : 'Approve & Apply'}
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => onDismissDecision(dec.id)}
                      className="px-3 py-2 border border-[#3A3A3A] text-[#B3B3B3] hover:text-white rounded text-xs cursor-pointer"
                    >
                      Dismiss
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* AI Run History */}
      <div className="bg-[#1A1A1A] border border-[#2E2E2E] rounded-lg p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-semibold text-white">AI Execution Log ({runHistory.length})</h3>
          {runHistory.length > 0 && (
            <button
              type="button"
              onClick={onClearResolvedHistory}
              className="text-xs text-[#9E9E9E] hover:text-white cursor-pointer"
            >
              Clear Log
            </button>
          )}
        </div>
        {runHistory.length === 0 ? (
          <p className="text-xs text-[#8E8E8E]">No AI task executions logged yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#2B2B2B] text-[#9E9E9E]">
                <tr>
                  <th className="py-2 pr-4">Time</th>
                  <th className="py-2 pr-4">Task</th>
                  <th className="py-2 pr-4">Scanned</th>
                  <th className="py-2 pr-4">Actions</th>
                  <th className="py-2">Summary / Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#242424]">
                {runHistory.slice(0, 25).map((entry) => (
                  <tr key={entry.id}>
                    <td className="py-2.5 pr-4 font-mono-tabular text-[#9E9E9E] whitespace-nowrap">
                      {new Date(entry.executedAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit',
                      })}
                    </td>
                    <td className="py-2.5 pr-4 font-medium text-white whitespace-nowrap">
                      {entry.taskTitle}
                    </td>
                    <td className="py-2.5 pr-4 font-mono-tabular text-[#D4D4D4]">
                      {entry.scannedCount}
                    </td>
                    <td className="py-2.5 pr-4 font-mono-tabular text-[#F2B705] whitespace-nowrap">
                      {entry.autoAppliedCount} auto / {entry.queuedCount} queued
                    </td>
                    <td className="py-2.5 text-[#B3B3B3]">
                      {entry.status === 'error' ? (
                        <span className="text-[#FCA5A5]">{entry.errorMessage || 'Failed'}</span>
                      ) : (
                        entry.summary
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
