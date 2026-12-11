import { auth } from './firebase';
import {
  adminModerateReview,
  adminResolveCityRequest,
  adminResolveReport,
  adminResolveUpgradeRequest,
  adminResolveVerification,
  adminSaveSiteSettings,
  adminUpdateProfileCopy,
  adminUpdateProfileFlags,
  adminUpsertCity,
  slugify,
  writeAiAuditLog,
} from '../services/directoryService';
import type {
  AiDecisionItem,
  AiRecommendedAction,
  AiRiskLevel,
  AiTaskConfig,
  AiTaskType,
} from '../types/adminAi';
import type {
  AgencyItem,
  CityItem,
  CityRequestItem,
  CountryItem,
  ProfileItem,
  ReportItem,
  ReviewItem,
  SiteSettings,
  UpgradeRequestItem,
  UserPublic,
  VerificationItem,
} from '../types/directory';

export interface AdminDirectoryDataset {
  users: UserPublic[];
  profiles: ProfileItem[];
  agencies: AgencyItem[];
  countries: CountryItem[];
  cities: CityItem[];
  reviews: ReviewItem[];
  verifications: VerificationItem[];
  reports: ReportItem[];
  cityRequests: CityRequestItem[];
  upgradeRequests: UpgradeRequestItem[];
  siteSettings: SiteSettings | null;
}

export const DEFAULT_AI_TASKS: AiTaskConfig[] = [
  {
    id: 'task-profile-compliance',
    title: 'Profile Safety & Quality Auditor',
    taskType: 'profile_compliance',
    directive:
      'Audit pending_review and published profiles for 18+ safety compliance, trafficking red flags, spam links, incomplete bios, or strong ready-to-publish profiles.',
    enabled: true,
    mode: 'queue',
    cadenceMinutes: 5,
    lastStatus: 'idle',
    totalActionsTaken: 0,
  },
  {
    id: 'task-review-spam',
    title: 'Review Spam & Policy Screener',
    taskType: 'review_moderation',
    directive:
      'Scan pending and flagged reviews for URL spam, fake promotional text, harassment, or clean authentic reviews ready to approve.',
    enabled: true,
    mode: 'auto_safe',
    cadenceMinutes: 1,
    lastStatus: 'idle',
    totalActionsTaken: 0,
  },
  {
    id: 'task-report-triage',
    title: 'Safety Report Triage Assistant',
    taskType: 'report_triage',
    directive:
      'Analyze open and reviewing user safety reports against target listings or reviews, prioritizing underage_concern and non_consensual threats.',
    enabled: true,
    mode: 'queue',
    cadenceMinutes: 5,
    lastStatus: 'idle',
    totalActionsTaken: 0,
  },
  {
    id: 'task-verification-audit',
    title: '18+ Identity Verification Pre-Check',
    taskType: 'verification_audit',
    directive:
      'Evaluate pending age and identity verification requests for complete consent statements and consistent account metadata.',
    enabled: false,
    mode: 'queue',
    cadenceMinutes: 15,
    lastStatus: 'idle',
    totalActionsTaken: 0,
  },
  {
    id: 'task-city-upgrade-eval',
    title: 'City Expansion & Upgrade Evaluator',
    taskType: 'city_and_upgrade_eval',
    directive:
      'Evaluate open city requests for high-currency/high-demand potential and check pending plan upgrade requests for listing readiness.',
    enabled: false,
    mode: 'queue',
    cadenceMinutes: 15,
    lastStatus: 'idle',
    totalActionsTaken: 0,
  },
  {
    id: 'task-seo-optimizer',
    title: 'Directory SEO & Hero Copy Optimizer',
    taskType: 'seo_optimizer',
    directive:
      'Generate crisp, trustworthy, high-converting homepage headline, subtitle, SEO meta tags, and safety notice tailored to top active destinations.',
    enabled: false,
    mode: 'queue',
    cadenceMinutes: 0,
    lastStatus: 'idle',
    totalActionsTaken: 0,
  },
];

async function getAdminAuthHeaders(): Promise<Record<string, string>> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Administrator sign-in required.');
  }
  const token = await user.getIdToken();
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };
}

export async function fetchAiStatus(): Promise<{ configured: boolean; model: string }> {
  const headers = await getAdminAuthHeaders();
  const res = await fetch('/api/admin/ai/status', { headers });
  const data = (await res.json()) as { configured?: boolean; model?: string; error?: string };
  if (!res.ok) {
    throw new Error(data.error || 'Failed to check AI engine status.');
  }
  return {
    configured: Boolean(data.configured),
    model: data.model || 'gemini-4-hydrogen',
  };
}

export function buildTaskPayload(
  taskType: AiTaskType,
  dataset: AdminDirectoryDataset,
  selectedProfileIds?: string[]
): Record<string, unknown> {
  const compactProfile = (p: ProfileItem) => ({
    id: p.id,
    displayName: p.displayName,
    accountType: p.accountType,
    countryName: p.countryName,
    cityName: p.cityName,
    primaryDivision: p.primaryDivision,
    categories: p.categories.slice(0, 8),
    headline: p.headline,
    description: p.description.slice(0, 450),
    hourlyRateLabel: p.hourlyRateLabel,
    status: p.status,
    verified: p.verified,
    featured: p.featured,
    hasVerifiedPhone: Boolean(p.hasVerifiedPhone),
    ageConfirmed18Plus: p.ageConfirmed18Plus,
    consentConfirmed: p.consentConfirmed,
    photosCount: p.photos.length,
    reviewCount: p.reviewCount,
  });

  switch (taskType) {
    case 'profile_compliance': {
      const subset =
        selectedProfileIds && selectedProfileIds.length > 0
          ? dataset.profiles.filter((p) => selectedProfileIds.includes(p.id))
          : [
              ...dataset.profiles.filter((p) => p.status === 'pending_review'),
              ...dataset.profiles.filter((p) => p.status !== 'pending_review').slice(0, 18),
            ].slice(0, 25);
      return { profiles: subset.map(compactProfile) };
    }
    case 'review_moderation': {
      const subset = [
        ...dataset.reviews.filter((r) => r.status === 'pending' || r.status === 'flagged'),
        ...dataset.reviews.filter((r) => r.status === 'approved').slice(0, 10),
      ].slice(0, 25);
      return {
        reviews: subset.map((r) => ({
          id: r.id,
          profileId: r.profileId,
          profileName: r.profileName,
          authorName: r.authorName,
          authorVerified: r.authorVerified,
          rating: r.rating,
          title: r.title,
          comment: r.comment,
          status: r.status,
        })),
      };
    }
    case 'report_triage': {
      const openReports = dataset.reports
        .filter((r) => r.status === 'open' || r.status === 'reviewing')
        .slice(0, 20);
      return {
        reports: openReports.map((rep) => {
          const targetProfile =
            rep.targetType === 'profile'
              ? dataset.profiles.find((p) => p.id === rep.targetId)
              : undefined;
          const targetReview =
            rep.targetType === 'review'
              ? dataset.reviews.find((r) => r.id === rep.targetId)
              : undefined;
          return {
            id: rep.id,
            targetType: rep.targetType,
            targetId: rep.targetId,
            targetLabel: rep.targetLabel,
            reason: rep.reason,
            details: rep.details,
            status: rep.status,
            targetSnapshot: targetProfile
              ? compactProfile(targetProfile)
              : targetReview
              ? {
                  title: targetReview.title,
                  comment: targetReview.comment,
                  status: targetReview.status,
                }
              : null,
          };
        }),
      };
    }
    case 'verification_audit': {
      const pendingVerifs = dataset.verifications
        .filter((v) => v.status === 'pending')
        .slice(0, 20);
      return { verifications: pendingVerifs };
    }
    case 'city_and_upgrade_eval': {
      return {
        cityRequests: dataset.cityRequests.filter((c) => c.status === 'open').slice(0, 15),
        upgradeRequests: dataset.upgradeRequests.filter((u) => u.status === 'pending').slice(0, 15),
        existingCountries: dataset.countries.map((c) => ({
          slug: c.slug,
          name: c.name,
          region: c.region,
        })),
      };
    }
    case 'seo_optimizer': {
      return {
        currentSettings: dataset.siteSettings,
        topCountries: dataset.countries.slice(0, 15).map((c) => c.name),
        topCities: dataset.cities.filter((c) => c.popular).slice(0, 20).map((c) => c.name),
        publishedProfilesCount: dataset.profiles.filter((p) => p.status === 'published').length,
      };
    }
    case 'custom_directive':
    default: {
      return {
        stats: {
          profilesTotal: dataset.profiles.length,
          publishedProfiles: dataset.profiles.filter((p) => p.status === 'published').length,
          pendingProfiles: dataset.profiles.filter((p) => p.status === 'pending_review').length,
          pendingReviews: dataset.reviews.filter((r) => r.status === 'pending').length,
          openReports: dataset.reports.filter((r) => r.status === 'open').length,
          pendingVerifications: dataset.verifications.filter((v) => v.status === 'pending').length,
          openCityRequests: dataset.cityRequests.filter((c) => c.status === 'open').length,
          pendingUpgradeRequests: dataset.upgradeRequests.filter((u) => u.status === 'pending').length,
        },
        profiles: dataset.profiles.slice(0, 20).map(compactProfile),
        reviews: dataset.reviews.slice(0, 15),
        reports: dataset.reports.filter((r) => r.status !== 'dismissed').slice(0, 12),
        agencies: dataset.agencies.slice(0, 12),
        cityRequests: dataset.cityRequests.filter((c) => c.status === 'open').slice(0, 10),
        upgradeRequests: dataset.upgradeRequests.filter((u) => u.status === 'pending').slice(0, 10),
        siteSettings: dataset.siteSettings,
      };
    }
  }
}

export async function runAdminAiTask(
  task: AiTaskConfig,
  dataset: AdminDirectoryDataset,
  selectedProfileIds?: string[]
): Promise<{
  executiveSummary: string;
  scannedCount: number;
  decisions: AiDecisionItem[];
  executedAt: string;
}> {
  const payload = buildTaskPayload(task.taskType, dataset, selectedProfileIds);
  const headers = await getAdminAuthHeaders();
  const res = await fetch('/api/admin/ai/run-task', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      taskType: task.taskType,
      taskTitle: task.title,
      directive: task.directive,
      payload,
    }),
  });

  const data = (await res.json()) as {
    error?: string;
    executedAt?: string;
    result?: {
      executiveSummary?: string;
      scannedCount?: number;
      decisions?: Array<{
        targetType: string;
        targetId: string;
        targetLabel: string;
        riskLevel: AiRiskLevel;
        recommendedAction: AiRecommendedAction;
        confidence: number;
        reason: string;
        safeToAutoApply: boolean;
        suggestedPayload?: AiDecisionItem['suggestedPayload'];
      }>;
    };
  };

  if (!res.ok || !data.result) {
    throw new Error(data.error || 'AI task execution failed.');
  }

  const now = data.executedAt || new Date().toISOString();
  const decisions: AiDecisionItem[] = (data.result.decisions || [])
    .filter((d) => d.recommendedAction !== 'no_action')
    .map((d, idx) => ({
      id: `dec-${Date.now().toString(36)}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      taskId: task.id,
      taskTitle: task.title,
      targetType: d.targetType,
      targetId: d.targetId,
      targetLabel: d.targetLabel,
      riskLevel: d.riskLevel,
      recommendedAction: d.recommendedAction,
      confidence: Math.max(0, Math.min(100, Number(d.confidence) || 0)),
      reason: d.reason,
      safeToAutoApply: Boolean(d.safeToAutoApply),
      suggestedPayload: d.suggestedPayload,
      status: 'queued',
      createdAt: now,
    }));

  return {
    executiveSummary: data.result.executiveSummary || 'Scan completed.',
    scannedCount: Number(data.result.scannedCount) || 0,
    decisions,
    executedAt: now,
  };
}

export async function sendAdminCopilotMessage(
  message: string,
  history: Array<{ role: 'user' | 'assistant'; text: string }>,
  dataset: AdminDirectoryDataset
): Promise<string> {
  const headers = await getAdminAuthHeaders();
  const snapshot = {
    counts: {
      users: dataset.users.length,
      profilesTotal: dataset.profiles.length,
      publishedProfiles: dataset.profiles.filter((p) => p.status === 'published').length,
      pendingProfiles: dataset.profiles.filter((p) => p.status === 'pending_review').length,
      suspendedProfiles: dataset.profiles.filter((p) => p.status === 'suspended').length,
      agencies: dataset.agencies.length,
      countries: dataset.countries.length,
      cities: dataset.cities.length,
      pendingReviews: dataset.reviews.filter((r) => r.status === 'pending').length,
      openReports: dataset.reports.filter((r) => r.status === 'open').length,
      pendingVerifications: dataset.verifications.filter((v) => v.status === 'pending').length,
      openCityRequests: dataset.cityRequests.filter((c) => c.status === 'open').length,
      pendingUpgrades: dataset.upgradeRequests.filter((u) => u.status === 'pending').length,
    },
    openReports: dataset.reports
      .filter((r) => r.status === 'open' || r.status === 'reviewing')
      .slice(0, 8),
    pendingReviews: dataset.reviews.filter((r) => r.status === 'pending').slice(0, 8),
    pendingProfiles: dataset.profiles
      .filter((p) => p.status === 'pending_review')
      .slice(0, 8)
      .map((p) => ({
        id: p.id,
        displayName: p.displayName,
        cityName: p.cityName,
        countryName: p.countryName,
        headline: p.headline,
      })),
    openCityRequests: dataset.cityRequests.filter((c) => c.status === 'open').slice(0, 8),
    pendingUpgrades: dataset.upgradeRequests.filter((u) => u.status === 'pending').slice(0, 8),
  };

  const res = await fetch('/api/admin/ai/chat', {
    method: 'POST',
    headers,
    body: JSON.stringify({ message, history, snapshot }),
  });

  const data = (await res.json()) as { reply?: string; error?: string };
  if (!res.ok) {
    throw new Error(data.error || 'AI Copilot request failed.');
  }
  return data.reply || 'No response generated.';
}

export async function applyAiDecisionToDirectory(
  decision: AiDecisionItem,
  dataset: AdminDirectoryDataset,
  isAutoApplied = false
): Promise<void> {
  const prefix = isAutoApplied ? 'AI_AUTO' : 'AI_APPROVED';
  switch (decision.recommendedAction) {
    case 'publish':
      await adminUpdateProfileFlags(decision.targetId, { status: 'published' });
      break;
    case 'pause':
      await adminUpdateProfileFlags(decision.targetId, { status: 'paused' });
      break;
    case 'suspend':
      await adminUpdateProfileFlags(decision.targetId, { status: 'suspended', featured: false });
      break;
    case 'verify':
      await adminUpdateProfileFlags(decision.targetId, { verified: true });
      break;
    case 'feature':
      await adminUpdateProfileFlags(decision.targetId, { featured: true });
      break;
    case 'update_profile_copy':
      if (decision.suggestedPayload?.headline || decision.suggestedPayload?.description) {
        await adminUpdateProfileCopy(decision.targetId, {
          headline: decision.suggestedPayload.headline,
          description: decision.suggestedPayload.description,
        });
      }
      break;
    case 'approve_review':
      await adminModerateReview(decision.targetId, 'approved');
      break;
    case 'reject_review':
      await adminModerateReview(decision.targetId, 'rejected');
      break;
    case 'takedown_resolve': {
      const rep = dataset.reports.find((r) => r.id === decision.targetId);
      if (!rep) throw new Error(`Report ${decision.targetId} not found.`);
      await adminResolveReport(rep, 'resolved', true);
      break;
    }
    case 'resolve_report': {
      const rep = dataset.reports.find((r) => r.id === decision.targetId);
      if (!rep) throw new Error(`Report ${decision.targetId} not found.`);
      await adminResolveReport(rep, 'resolved', false);
      break;
    }
    case 'dismiss_report': {
      const rep = dataset.reports.find((r) => r.id === decision.targetId);
      if (!rep) throw new Error(`Report ${decision.targetId} not found.`);
      await adminResolveReport(rep, 'dismissed', false);
      break;
    }
    case 'approve_verification': {
      const ver = dataset.verifications.find((v) => v.id === decision.targetId);
      if (!ver) throw new Error(`Verification ${decision.targetId} not found.`);
      await adminResolveVerification(
        ver,
        'approved',
        decision.suggestedPayload?.reviewerNote || decision.reason.slice(0, 260)
      );
      break;
    }
    case 'reject_verification': {
      const ver = dataset.verifications.find((v) => v.id === decision.targetId);
      if (!ver) throw new Error(`Verification ${decision.targetId} not found.`);
      await adminResolveVerification(
        ver,
        'rejected',
        decision.suggestedPayload?.reviewerNote || decision.reason.slice(0, 260)
      );
      break;
    }
    case 'approve_city_request': {
      const req = dataset.cityRequests.find((c) => c.id === decision.targetId);
      if (!req) throw new Error(`City request ${decision.targetId} not found.`);
      const country = dataset.countries.find(
        (c) =>
          c.name.toLowerCase() === req.countryName.toLowerCase() ||
          c.slug === slugify(req.countryName)
      );
      if (country) {
        await adminUpsertCity({
          slug: slugify(req.cityName),
          name: req.cityName,
          countrySlug: country.slug,
          countryName: country.name,
          summary:
            decision.suggestedPayload?.citySummary ||
            `Verified adult lifestyle, spa, and hospitality directory in ${req.cityName}, ${country.name}.`,
          active: true,
          popular: true,
          listingCount: 0,
        });
      }
      await adminResolveCityRequest(req.id, 'added');
      break;
    }
    case 'dismiss_city_request':
      await adminResolveCityRequest(decision.targetId, 'dismissed');
      break;
    case 'approve_upgrade': {
      const up = dataset.upgradeRequests.find((u) => u.id === decision.targetId);
      if (!up) throw new Error(`Upgrade request ${decision.targetId} not found.`);
      await adminResolveUpgradeRequest(up, 'approved');
      break;
    }
    case 'dismiss_upgrade': {
      const up = dataset.upgradeRequests.find((u) => u.id === decision.targetId);
      if (!up) throw new Error(`Upgrade request ${decision.targetId} not found.`);
      await adminResolveUpgradeRequest(up, 'dismissed');
      break;
    }
    case 'update_seo': {
      if (!dataset.siteSettings) throw new Error('Site settings not loaded.');
      const sp = decision.suggestedPayload;
      await adminSaveSiteSettings({
        ...dataset.siteSettings,
        heroTitle: sp?.heroTitle || dataset.siteSettings.heroTitle,
        heroSubtitle: sp?.heroSubtitle || dataset.siteSettings.heroSubtitle,
        seoTitle: sp?.seoTitle || dataset.siteSettings.seoTitle,
        seoDescription: sp?.seoDescription || dataset.siteSettings.seoDescription,
        safetyNotice: sp?.safetyNotice || dataset.siteSettings.safetyNotice,
      });
      break;
    }
    case 'no_action':
    default:
      return;
  }

  await writeAiAuditLog(
    `${prefix}_${decision.recommendedAction.toUpperCase()}`,
    decision.targetType,
    decision.targetId,
    `[${decision.confidence}%] ${decision.reason.slice(0, 320)}`
  );
}
