import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  Bot,
  Building2,
  CheckCircle2,
  Database,
  Download,
  Eye,
  FileText,
  Globe,
  Layers,
  LayoutDashboard,
  Mail,
  Menu,
  MessageSquare,
  Palette,
  RefreshCw,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { AiAutopilotPanel } from '../components/admin/AiAutopilotPanel';
import { AiCopilotDrawer } from '../components/admin/AiCopilotDrawer';
import { useApp } from '../context/AppContext';
import {
  applyGreyTheme,
  getSavedGreyThemeId,
  GREY_TEXTURE_THEMES,
} from '../lib/backgroundThemes';
import {
  applyAiDecisionToDirectory,
  DEFAULT_AI_TASKS,
  fetchAiStatus,
  runAdminAiTask,
  sendAdminCopilotMessage,
  type AdminDirectoryDataset,
} from '../lib/adminAiClient';
import {
  adminBulkUpdateProfiles,
  adminDeleteAgency,
  adminDeleteCategory,
  adminDeleteCity,
  adminDeleteCountry,
  adminDeleteProfile,
  adminDeleteReview,
  adminFetchInquiries,
  adminModerateReview,
  adminResolveCityRequest,
  adminResolveReport,
  adminResolveUpgradeRequest,
  adminResolveVerification,
  adminSaveSiteSettings,
  adminUpdateAgencyFlags,
  adminUpdateProfileFlags,
  adminUpdateUserVerification,
  adminUpsertCategory,
  adminUpsertCity,
  adminUpsertCountry,
  fetchAdminDashboardData,
  publishStarterCatalogToFirestore,
  slugify,
} from '../services/directoryService';
import type {
  AiCadenceMinutes,
  AiChatMessage,
  AiDecisionItem,
  AiExecutionMode,
  AiRunHistoryEntry,
  AiTaskConfig,
  AiTaskType,
} from '../types/adminAi';
import type {
  AgencyItem,
  AuditLogItem,
  CategoryItem,
  CityItem,
  CityRequestItem,
  CountryItem,
  InquiryItem,
  ListingStatus,
  ProfileItem,
  ReportItem,
  ReviewItem,
  ServiceDivisionGroup,
  SiteSettings,
  UpgradeRequestItem,
  UserPublic,
  VerificationItem,
} from '../types/directory';

type AdminTab =
  | 'overview'
  | 'ai'
  | 'profiles'
  | 'agencies'
  | 'verifications'
  | 'locations'
  | 'categories'
  | 'reviews'
  | 'reports'
  | 'users'
  | 'inquiries'
  | 'logs'
  | 'settings';

const AI_STORAGE_KEY = 'serenespace_admin_ai_v1';

interface PersistedAiState {
  autopilotEnabled: boolean;
  tasks: AiTaskConfig[];
  decisions: AiDecisionItem[];
  runHistory: AiRunHistoryEntry[];
}

function loadPersistedAiState(): PersistedAiState {
  try {
    const raw = localStorage.getItem(AI_STORAGE_KEY);
    if (!raw) {
      return {
        autopilotEnabled: false,
        tasks: DEFAULT_AI_TASKS,
        decisions: [],
        runHistory: [],
      };
    }
    const parsed = JSON.parse(raw) as Partial<PersistedAiState>;
    const savedTasks = Array.isArray(parsed.tasks) ? parsed.tasks : [];
    const mergedDefaults = DEFAULT_AI_TASKS.map((def) => {
      const match = savedTasks.find((t) => t.id === def.id);
      return match ? { ...def, ...match, lastStatus: 'idle' as const } : def;
    });
    const customTasks = savedTasks
      .filter((t) => t.isCustom)
      .map((t) => ({ ...t, lastStatus: 'idle' as const }));

    return {
      autopilotEnabled: Boolean(parsed.autopilotEnabled),
      tasks: [...mergedDefaults, ...customTasks],
      decisions: Array.isArray(parsed.decisions) ? parsed.decisions.slice(0, 120) : [],
      runHistory: Array.isArray(parsed.runHistory) ? parsed.runHistory.slice(0, 60) : [],
    };
  } catch {
    return {
      autopilotEnabled: false,
      tasks: DEFAULT_AI_TASKS,
      decisions: [],
      runHistory: [],
    };
  }
}

function downloadCsv(filename: string, headers: string[], rows: Array<Array<string | number | boolean>>) {
  const escape = (val: string | number | boolean) => {
    const raw = String(val ?? '');
    const safe = /^[=+\-@]/.test(raw) ? `'${raw}` : raw;
    return `"${safe.replace(/"/g, '""')}"`;
  };
  const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function AdminDashboardPage() {
  const { authReady, firebaseUser, isAdmin, signInWithGoogle, refreshDirectory, notify } = useApp();
  const [tab, setTab] = useState<AdminTab>('overview');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');

  // Core Admin Datasets
  const [users, setUsers] = useState<UserPublic[]>([]);
  const [profiles, setProfiles] = useState<ProfileItem[]>([]);
  const [agencies, setAgencies] = useState<AgencyItem[]>([]);
  const [countries, setCountries] = useState<CountryItem[]>([]);
  const [cities, setCities] = useState<CityItem[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [verifications, setVerifications] = useState<VerificationItem[]>([]);
  const [reports, setReports] = useState<ReportItem[]>([]);
  const [cityRequests, setCityRequests] = useState<CityRequestItem[]>([]);
  const [upgradeRequests, setUpgradeRequests] = useState<UpgradeRequestItem[]>([]);
  const [inquiries, setInquiries] = useState<InquiryItem[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([]);
  const [siteSettings, setSiteSettings] = useState<SiteSettings | null>(null);

  // Filters & Selections
  const [profileStatusFilter, setProfileStatusFilter] = useState<'all' | ListingStatus>('all');
  const [selectedProfileIds, setSelectedProfileIds] = useState<string[]>([]);
  const [inspectProfile, setInspectProfile] = useState<ProfileItem | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [reviewStatusFilter, setReviewStatusFilter] = useState<'all' | ReviewItem['status']>('all');
  const [selectedReviewIds, setSelectedReviewIds] = useState<string[]>([]);

  const [reportStatusFilter, setReportStatusFilter] = useState<'all' | ReportItem['status']>('all');
  const [verifStatusFilter, setVerifStatusFilter] = useState<'all' | VerificationItem['status']>('all');
  const [verifNotes, setVerifNotes] = useState<Record<string, string>>({});
  const [catDivisionFilter, setCatDivisionFilter] = useState<'all' | ServiceDivisionGroup>('all');
  const [logFilter, setLogFilter] = useState<'all' | 'ai' | 'manual'>('all');

  // CMS Forms
  const [cName, setCName] = useState('');
  const [cRegion, setCRegion] = useState('Europe');
  const [cCode, setCCode] = useState('');
  const [cSummary, setCSummary] = useState('');

  const [cityName, setCityName] = useState('');
  const [cityCountrySlug, setCityCountrySlug] = useState('');
  const [citySummary, setCitySummary] = useState('');
  const [cityPopular, setCityPopular] = useState(true);

  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [catDivision, setCatDivision] = useState<ServiceDivisionGroup>('spa');

  // AI Engine & Autopilot State
  const initialAi = useMemo(() => loadPersistedAiState(), []);
  const [aiConfigured, setAiConfigured] = useState<boolean | null>(null);
  const [aiModel, setAiModel] = useState('gemini-4-hydrogen');
  const [aiStatusError, setAiStatusError] = useState<string | null>(null);
  const [autopilotEnabled, setAutopilotEnabled] = useState(initialAi.autopilotEnabled);
  const [aiTasks, setAiTasks] = useState<AiTaskConfig[]>(initialAi.tasks);
  const [aiDecisions, setAiDecisions] = useState<AiDecisionItem[]>(initialAi.decisions);
  const [aiRunHistory, setAiRunHistory] = useState<AiRunHistoryEntry[]>(initialAi.runHistory);
  const [runningTaskIds, setRunningTaskIds] = useState<Record<string, boolean>>({});

  // AI Copilot Drawer State
  const [copilotOpen, setCopilotOpen] = useState(false);
  const [copilotMessages, setCopilotMessages] = useState<AiChatMessage[]>([]);
  const [copilotSending, setCopilotSending] = useState(false);
  const [activeBgTheme, setActiveBgTheme] = useState(() => getSavedGreyThemeId());

  useEffect(() => {
    document.title = 'Admin Control Center — SereneSpace';
    const syncTheme = () => setActiveBgTheme(getSavedGreyThemeId());
    window.addEventListener('serenespace-bg-theme', syncTheme);
    return () => window.removeEventListener('serenespace-bg-theme', syncTheme);
  }, []);

  // Persist AI tasks, decisions, and run history
  useEffect(() => {
    try {
      const state: PersistedAiState = {
        autopilotEnabled,
        tasks: aiTasks,
        decisions: aiDecisions.slice(0, 120),
        runHistory: aiRunHistory.slice(0, 60),
      };
      localStorage.setItem(AI_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [autopilotEnabled, aiTasks, aiDecisions, aiRunHistory]);

  const loadAdminData = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    try {
      const [data, inqData] = await Promise.all([
        fetchAdminDashboardData(),
        adminFetchInquiries(),
      ]);
      setUsers(data.users);
      setProfiles(data.profiles);
      setAgencies(data.agencies);
      setCountries(data.countries);
      setCities(data.cities);
      setCategories(data.categories);
      setReviews(data.reviews);
      setVerifications(data.verifications);
      setReports(data.reports);
      setCityRequests(data.cityRequests);
      setUpgradeRequests(data.upgradeRequests);
      setAuditLogs(data.auditLogs);
      setSiteSettings(data.settings);
      setInquiries(inqData);
      if (data.countries[0]) {
        setCityCountrySlug((prev) => prev || data.countries[0].slug);
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load admin records.', 'error');
    } finally {
      setLoading(false);
    }
  }, [isAdmin, notify]);

  const checkAiEngine = useCallback(async () => {
    if (!isAdmin || !firebaseUser) return;
    try {
      const status = await fetchAiStatus();
      setAiConfigured(status.configured);
      setAiModel(status.model);
      setAiStatusError(null);
    } catch (err) {
      setAiConfigured(false);
      setAiStatusError(err instanceof Error ? err.message : 'Unable to reach AI backend.');
    }
  }, [isAdmin, firebaseUser]);

  useEffect(() => {
    if (authReady && isAdmin) {
      void loadAdminData();
      void checkAiEngine();
    }
  }, [authReady, isAdmin, loadAdminData, checkAiEngine]);

  const dataset: AdminDirectoryDataset = useMemo(
    () => ({
      users,
      profiles,
      agencies,
      countries,
      cities,
      reviews,
      verifications,
      reports,
      cityRequests,
      upgradeRequests,
      siteSettings,
    }),
    [
      users,
      profiles,
      agencies,
      countries,
      cities,
      reviews,
      verifications,
      reports,
      cityRequests,
      upgradeRequests,
      siteSettings,
    ]
  );

  // Keep refs fresh for background autopilot scheduler
  const datasetRef = useRef(dataset);
  datasetRef.current = dataset;
  const tasksRef = useRef(aiTasks);
  tasksRef.current = aiTasks;
  const runningRef = useRef(runningTaskIds);
  runningRef.current = runningTaskIds;

  const executeAiTask = useCallback(
    async (taskId: string, selectedIds?: string[]) => {
      const task = tasksRef.current.find((t) => t.id === taskId);
      if (!task || runningRef.current[taskId]) return;

      setRunningTaskIds((prev) => ({ ...prev, [taskId]: true }));
      setAiTasks((prev) =>
        prev.map((t) => (t.id === taskId ? { ...t, lastStatus: 'running', lastError: undefined } : t))
      );

      try {
        const currentDataset = datasetRef.current;
        const result = await runAdminAiTask(task, currentDataset, selectedIds);

        let autoAppliedCount = 0;
        let queuedCount = 0;
        const processedDecisions: AiDecisionItem[] = [];

        for (const dec of result.decisions) {
          if (task.mode === 'auto_safe' && dec.safeToAutoApply) {
            try {
              await applyAiDecisionToDirectory(dec, currentDataset, true);
              autoAppliedCount += 1;
              processedDecisions.push({
                ...dec,
                status: 'auto_applied',
                resolvedAt: new Date().toISOString(),
              });
            } catch (applyErr) {
              queuedCount += 1;
              processedDecisions.push({
                ...dec,
                status: 'queued',
                errorMessage: applyErr instanceof Error ? applyErr.message : 'Auto-apply failed',
              });
            }
          } else {
            queuedCount += 1;
            processedDecisions.push(dec);
          }
        }

        // Replace older queued decisions from this same task+targetId to avoid duplicates
        setAiDecisions((prev) => {
          const newTargetKeys = new Set(
            processedDecisions
              .filter((d) => d.status === 'queued')
              .map((d) => `${d.targetType}:${d.targetId}:${d.recommendedAction}`)
          );
          const kept = prev.filter(
            (existing) =>
              existing.status !== 'queued' ||
              !newTargetKeys.has(
                `${existing.targetType}:${existing.targetId}:${existing.recommendedAction}`
              )
          );
          return [...processedDecisions, ...kept].slice(0, 120);
        });

        setAiTasks((prev) =>
          prev.map((t) =>
            t.id === taskId
              ? {
                  ...t,
                  lastStatus: 'success',
                  lastRunAt: result.executedAt,
                  lastSummary: result.executiveSummary,
                  lastError: undefined,
                  totalActionsTaken: t.totalActionsTaken + autoAppliedCount,
                }
              : t
          )
        );

        const historyItem: AiRunHistoryEntry = {
          id: `run-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
          taskId: task.id,
          taskTitle: task.title,
          taskType: task.taskType,
          executedAt: result.executedAt,
          scannedCount: result.scannedCount,
          decisionsCount: processedDecisions.length,
          autoAppliedCount,
          queuedCount,
          summary: result.executiveSummary,
          status: 'success',
        };
        setAiRunHistory((prev) => [historyItem, ...prev].slice(0, 60));

        if (autoAppliedCount > 0) {
          await loadAdminData();
          await refreshDirectory();
        }

        notify(
          `${task.title}: scanned ${result.scannedCount} items (${autoAppliedCount} auto-applied, ${queuedCount} queued).`,
          'success'
        );
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'AI task failed.';
        setAiTasks((prev) =>
          prev.map((t) =>
            t.id === taskId
              ? {
                  ...t,
                  lastStatus: 'error',
                  lastRunAt: new Date().toISOString(),
                  lastError: msg,
                }
              : t
          )
        );
        const failItem: AiRunHistoryEntry = {
          id: `run-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
          taskId: task.id,
          taskTitle: task.title,
          taskType: task.taskType,
          executedAt: new Date().toISOString(),
          scannedCount: 0,
          decisionsCount: 0,
          autoAppliedCount: 0,
          queuedCount: 0,
          summary: '',
          status: 'error',
          errorMessage: msg,
        };
        setAiRunHistory((prev) => [failItem, ...prev].slice(0, 60));
        notify(`${task.title}: ${msg}`, 'error');
      } finally {
        setRunningTaskIds((prev) => ({ ...prev, [taskId]: false }));
      }
    },
    [loadAdminData, notify, refreshDirectory]
  );

  // Background Autopilot Scheduler loop (runs due tasks when enabled)
  useEffect(() => {
    if (!authReady || !isAdmin || !autopilotEnabled || aiConfigured === false) return;
    const timer = window.setInterval(() => {
      const now = Date.now();
      for (const task of tasksRef.current) {
        if (!task.enabled || task.cadenceMinutes <= 0 || runningRef.current[task.id]) continue;
        const lastMs = task.lastRunAt ? new Date(task.lastRunAt).getTime() : 0;
        const dueMs = task.cadenceMinutes * 60 * 1000;
        if (now - lastMs >= dueMs) {
          void executeAiTask(task.id);
          break; // Run one scheduled task per tick to avoid rate bursts
        }
      }
    }, 20_000);
    return () => window.clearInterval(timer);
  }, [authReady, isAdmin, autopilotEnabled, aiConfigured, executeAiTask]);

  const handleRunAllEnabled = async () => {
    const enabled = aiTasks.filter((t) => t.enabled);
    if (enabled.length === 0) {
      notify('Enable at least one AI task first.', 'info');
      return;
    }
    for (const task of enabled) {
      await executeAiTask(task.id);
    }
  };

  const handleApplyDecision = async (dec: AiDecisionItem) => {
    try {
      await applyAiDecisionToDirectory(dec, dataset, false);
      setAiDecisions((prev) =>
        prev.map((d) =>
          d.id === dec.id ? { ...d, status: 'applied', resolvedAt: new Date().toISOString() } : d
        )
      );
      setAiTasks((prev) =>
        prev.map((t) =>
          t.id === dec.taskId ? { ...t, totalActionsTaken: t.totalActionsTaken + 1 } : t
        )
      );
      await loadAdminData();
      await refreshDirectory();
      notify(`Applied AI action on ${dec.targetLabel}.`, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to apply AI decision.', 'error');
    }
  };

  const handleApplyAllSafe = async () => {
    const safeItems = aiDecisions.filter((d) => d.status === 'queued' && d.safeToAutoApply);
    let applied = 0;
    for (const item of safeItems) {
      try {
        await applyAiDecisionToDirectory(item, datasetRef.current, false);
        applied += 1;
        setAiDecisions((prev) =>
          prev.map((d) =>
            d.id === item.id ? { ...d, status: 'applied', resolvedAt: new Date().toISOString() } : d
          )
        );
      } catch (err) {
        setAiDecisions((prev) =>
          prev.map((d) =>
            d.id === item.id
              ? { ...d, errorMessage: err instanceof Error ? err.message : 'Apply failed' }
              : d
          )
        );
      }
    }
    if (applied > 0) {
      await loadAdminData();
      await refreshDirectory();
      notify(`Applied ${applied} safe AI decisions to Firestore.`, 'success');
    }
  };

  const handleSendCopilot = async (text: string) => {
    const userMsg: AiChatMessage = {
      id: `chat-u-${Date.now().toString(36)}`,
      role: 'user',
      text,
      createdAt: new Date().toISOString(),
    };
    const nextHistory = [...copilotMessages, userMsg];
    setCopilotMessages(nextHistory);
    setCopilotSending(true);
    try {
      const reply = await sendAdminCopilotMessage(
        text,
        nextHistory.map((m) => ({ role: m.role, text: m.text })),
        dataset
      );
      setCopilotMessages((prev) => [
        ...prev,
        {
          id: `chat-a-${Date.now().toString(36)}`,
          role: 'assistant',
          text: reply,
          createdAt: new Date().toISOString(),
        },
      ]);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'AI Copilot request failed.', 'error');
    } finally {
      setCopilotSending(false);
    }
  };

  // Standard Admin Actions
  const handleBootstrapCatalog = async () => {
    try {
      await publishStarterCatalogToFirestore();
      await loadAdminData();
      await refreshDirectory();
      notify('Starter countries, cities, categories, and showcase listings published.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to seed starter catalog.', 'error');
    }
  };

  const handleAddCountry = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await adminUpsertCountry({
        slug: slugify(cName),
        name: cName.trim(),
        region: cRegion.trim(),
        code: cCode.trim().toUpperCase().slice(0, 4),
        heroSummary: cSummary.trim(),
        active: true,
        listingCount: 0,
        sortOrder: countries.length + 1,
      });
      setCName('');
      setCCode('');
      setCSummary('');
      await loadAdminData();
      await refreshDirectory();
      notify('Country added to directory.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Error adding country.', 'error');
    }
  };

  const handleAddCity = async (e: React.FormEvent) => {
    e.preventDefault();
    const country = countries.find((c) => c.slug === cityCountrySlug);
    if (!country) {
      notify('Select an existing country first.', 'error');
      return;
    }
    try {
      await adminUpsertCity({
        slug: slugify(cityName),
        name: cityName.trim(),
        countrySlug: country.slug,
        countryName: country.name,
        summary: citySummary.trim(),
        active: true,
        popular: cityPopular,
        listingCount: 0,
      });
      setCityName('');
      setCitySummary('');
      await loadAdminData();
      await refreshDirectory();
      notify('City added to directory.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Error adding city.', 'error');
    }
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await adminUpsertCategory({
        slug: slugify(catName),
        name: catName.trim(),
        description: catDesc.trim(),
        division: catDivision,
        active: true,
        sortOrder: categories.length + 1,
      });
      setCatName('');
      setCatDesc('');
      await loadAdminData();
      await refreshDirectory();
      notify('Category added.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Error adding category.', 'error');
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!siteSettings) return;
    try {
      await adminSaveSiteSettings(siteSettings);
      await refreshDirectory();
      notify('Homepage and SEO settings updated.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Error saving site settings.', 'error');
    }
  };

  const searchLower = globalSearch.trim().toLowerCase();

  const filteredProfiles = useMemo(
    () =>
      profiles.filter((p) => {
        if (profileStatusFilter !== 'all' && p.status !== profileStatusFilter) return false;
        if (!searchLower) return true;
        return (
          p.displayName.toLowerCase().includes(searchLower) ||
          p.cityName.toLowerCase().includes(searchLower) ||
          p.countryName.toLowerCase().includes(searchLower) ||
          p.headline.toLowerCase().includes(searchLower)
        );
      }),
    [profiles, profileStatusFilter, searchLower]
  );

  const filteredReviews = useMemo(
    () =>
      reviews.filter((r) => {
        if (reviewStatusFilter !== 'all' && r.status !== reviewStatusFilter) return false;
        if (!searchLower) return true;
        return (
          r.profileName.toLowerCase().includes(searchLower) ||
          r.authorName.toLowerCase().includes(searchLower) ||
          r.title.toLowerCase().includes(searchLower) ||
          r.comment.toLowerCase().includes(searchLower)
        );
      }),
    [reviews, reviewStatusFilter, searchLower]
  );

  const filteredReports = useMemo(
    () =>
      reports.filter((rep) => {
        if (reportStatusFilter !== 'all' && rep.status !== reportStatusFilter) return false;
        if (!searchLower) return true;
        return (
          rep.targetLabel.toLowerCase().includes(searchLower) ||
          rep.reason.toLowerCase().includes(searchLower) ||
          rep.details.toLowerCase().includes(searchLower)
        );
      }),
    [reports, reportStatusFilter, searchLower]
  );

  const filteredVerifications = useMemo(
    () =>
      verifications.filter((v) => {
        if (verifStatusFilter !== 'all' && v.status !== verifStatusFilter) return false;
        if (!searchLower) return true;
        return (
          v.applicantName.toLowerCase().includes(searchLower) ||
          v.documentType.toLowerCase().includes(searchLower)
        );
      }),
    [verifications, verifStatusFilter, searchLower]
  );

  const filteredUsers = useMemo(
    () =>
      users.filter((u) => {
        if (!searchLower) return true;
        return (
          u.displayName.toLowerCase().includes(searchLower) ||
          u.accountType.toLowerCase().includes(searchLower) ||
          u.verificationStatus.toLowerCase().includes(searchLower)
        );
      }),
    [users, searchLower]
  );

  const filteredLogs = useMemo(
    () =>
      auditLogs.filter((l) => {
        const isAiLog = l.action.startsWith('AI_');
        if (logFilter === 'ai' && !isAiLog) return false;
        if (logFilter === 'manual' && isAiLog) return false;
        if (!searchLower) return true;
        return (
          l.action.toLowerCase().includes(searchLower) ||
          l.targetId.toLowerCase().includes(searchLower) ||
          l.details.toLowerCase().includes(searchLower)
        );
      }),
    [auditLogs, logFilter, searchLower]
  );

  const inputClass =
    'w-full h-10 px-3 bg-[#242424] border border-[#3A3A3A] text-white placeholder:text-[#737373] rounded text-sm focus:outline-none focus:border-[#F2B705]';
  const textareaClass =
    'w-full p-3 bg-[#242424] border border-[#3A3A3A] text-white placeholder:text-[#737373] rounded text-sm focus:outline-none focus:border-[#F2B705]';

  if (!authReady) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center text-sm text-[#B3B3B3]">
        Verifying admin permissions...
      </div>
    );
  }

  if (!firebaseUser) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <h1 className="font-display text-4xl font-semibold text-white">Administration Console</h1>
        <p className="mt-2 text-sm text-[#B3B3B3]">
          Sign in with an authorized administrator account to manage the directory.
        </p>
        <button
          type="button"
          onClick={() => void signInWithGoogle()}
          className="mt-6 px-6 py-3 bg-[#F2B705] hover:bg-[#DDA600] text-[#141414] rounded text-xs font-semibold cursor-pointer"
        >
          Sign In with Google
        </button>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <h1 className="font-display text-3xl font-semibold text-[#FCA5A5]">
          Administrator Access Required
        </h1>
        <p className="mt-3 text-sm text-[#B3B3B3]">
          The signed-in account ({firebaseUser.email}) does not hold administrator privileges.
        </p>
        <Link
          to="/dashboard"
          className="mt-6 inline-block px-5 py-2.5 bg-[#F2B705] text-[#141414] rounded text-xs font-semibold"
        >
          Go to Member Dashboard
        </Link>
      </div>
    );
  }

  const queuedAiCount = aiDecisions.filter((d) => d.status === 'queued').length;
  const openReportsCount = reports.filter((r) => r.status === 'open').length;
  const pendingVerifsCount = verifications.filter((v) => v.status === 'pending').length;
  const pendingReviewsCount = reviews.filter((r) => r.status === 'pending').length;
  const pendingProfilesCount = profiles.filter((p) => p.status === 'pending_review').length;

  const navGroups: Array<{
    heading: string;
    items: Array<{ id: AdminTab; label: string; icon: React.ReactNode; badge?: number; alert?: boolean }>;
  }> = [
    {
      heading: 'Command & AI',
      items: [
        { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
        {
          id: 'ai',
          label: 'AI Autopilot',
          icon: <Bot className="w-4 h-4" />,
          badge: queuedAiCount > 0 ? queuedAiCount : undefined,
        },
        {
          id: 'reports',
          label: 'Safety Reports',
          icon: <ShieldAlert className="w-4 h-4" />,
          badge: openReportsCount > 0 ? openReportsCount : undefined,
          alert: openReportsCount > 0,
        },
        {
          id: 'verifications',
          label: 'Verifications',
          icon: <ShieldCheck className="w-4 h-4" />,
          badge: pendingVerifsCount > 0 ? pendingVerifsCount : undefined,
        },
      ],
    },
    {
      heading: 'Directory',
      items: [
        {
          id: 'profiles',
          label: 'Profiles',
          icon: <FileText className="w-4 h-4" />,
          badge: pendingProfilesCount > 0 ? pendingProfilesCount : profiles.length,
        },
        {
          id: 'agencies',
          label: 'Agencies',
          icon: <Building2 className="w-4 h-4" />,
          badge: agencies.length,
        },
        {
          id: 'reviews',
          label: 'Reviews',
          icon: <MessageSquare className="w-4 h-4" />,
          badge: pendingReviewsCount > 0 ? pendingReviewsCount : undefined,
        },
        {
          id: 'inquiries',
          label: 'Inquiries',
          icon: <Mail className="w-4 h-4" />,
          badge: inquiries.length > 0 ? inquiries.length : undefined,
        },
      ],
    },
    {
      heading: 'Taxonomy & System',
      items: [
        {
          id: 'locations',
          label: 'Countries & Cities',
          icon: <Globe className="w-4 h-4" />,
        },
        {
          id: 'categories',
          label: 'Categories',
          icon: <Layers className="w-4 h-4" />,
        },
        {
          id: 'users',
          label: 'Users',
          icon: <Users className="w-4 h-4" />,
          badge: users.length,
        },
        {
          id: 'logs',
          label: 'Audit Logs',
          icon: <Activity className="w-4 h-4" />,
        },
        {
          id: 'settings',
          label: 'Site & SEO',
          icon: <Settings className="w-4 h-4" />,
        },
      ],
    },
  ];

  const handleExportCsv = () => {
    if (tab === 'profiles') {
      downloadCsv(
        'serenespace-profiles.csv',
        ['ID', 'Name', 'Country', 'City', 'Division', 'Status', 'Verified', 'Featured', 'Views'],
        filteredProfiles.map((p) => [
          p.id,
          p.displayName,
          p.countryName,
          p.cityName,
          p.primaryDivision || '',
          p.status,
          p.verified,
          p.featured,
          p.viewCount,
        ])
      );
      return;
    }
    if (tab === 'users') {
      downloadCsv(
        'serenespace-users.csv',
        ['UID', 'Display Name', 'Account Type', 'Verification', '18+ Confirmed'],
        filteredUsers.map((u) => [
          u.uid,
          u.displayName,
          u.accountType,
          u.verificationStatus,
          u.ageConfirmed18Plus,
        ])
      );
      return;
    }
    if (tab === 'reports') {
      downloadCsv(
        'serenespace-reports.csv',
        ['ID', 'Target Type', 'Target Label', 'Reason', 'Status', 'Details'],
        filteredReports.map((r) => [r.id, r.targetType, r.targetLabel, r.reason, r.status, r.details])
      );
      return;
    }
    downloadCsv(
      'serenespace-audit-logs.csv',
      ['ID', 'Action', 'Target Type', 'Target ID', 'Actor', 'Details'],
      filteredLogs.map((l) => [l.id, l.action, l.targetType, l.targetId, l.actorEmail, l.details])
    );
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
      <div className="flex flex-col lg:flex-row gap-6">
        {/* Mobile Sidebar Toggle */}
        <div className="lg:hidden flex items-center justify-between bg-[#1A1A1A] border border-[#2E2E2E] rounded-lg px-4 py-3">
          <div className="flex items-center gap-2">
            <Bot className="w-4 h-4 text-[#F2B705]" />
            <span className="text-sm font-semibold text-white">Admin Control Center</span>
          </div>
          <button
            type="button"
            onClick={() => setMobileNavOpen((v) => !v)}
            className="p-1.5 bg-[#242424] border border-[#3A3A3A] rounded text-white cursor-pointer"
          >
            {mobileNavOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>

        {/* Left Sidebar Navigation */}
        <aside
          className={`${
            mobileNavOpen ? 'block' : 'hidden'
          } lg:block w-full lg:w-64 shrink-0 space-y-5`}
        >
          <div className="bg-[#1A1A1A] border border-[#2E2E2E] rounded-lg p-4 space-y-5">
            <div className="pb-3 border-b border-[#2B2B2B]">
              <p className="text-[11px] uppercase tracking-wider text-[#F2B705] font-semibold">
                Governance Suite
              </p>
              <h1 className="font-display text-xl font-semibold text-white mt-0.5">
                SereneSpace Admin
              </h1>
              <p className="text-[11px] text-[#8E8E8E] truncate mt-0.5">{firebaseUser.email}</p>
            </div>

            {navGroups.map((group) => (
              <div key={group.heading} className="space-y-1">
                <p className="px-2.5 text-[10px] font-semibold uppercase tracking-wider text-[#737373]">
                  {group.heading}
                </p>
                {group.items.map((item) => {
                  const active = tab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setTab(item.id);
                        setMobileNavOpen(false);
                      }}
                      className={`w-full flex items-center justify-between px-2.5 py-2 rounded text-xs font-medium transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#F2B705] text-[#141414] font-semibold'
                          : 'text-[#D4D4D4] hover:bg-[#242424] hover:text-white'
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        {item.icon}
                        <span>{item.label}</span>
                      </span>
                      {item.badge !== undefined && (
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-mono-tabular ${
                            active
                              ? 'bg-[#141414] text-[#F2B705]'
                              : item.alert
                              ? 'bg-[#7F1D1D] text-[#FECACA]'
                              : 'bg-[#262626] text-[#B3B3B3]'
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </aside>

        {/* Main Workspace */}
        <section className="flex-1 min-w-0 space-y-6">
          {/* Top Action & Search Header */}
          <div className="bg-[#1A1A1A] border border-[#2E2E2E] rounded-lg p-4 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-[#737373] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Search active table (name, city, reason, log)..."
                className="w-full h-9 pl-9 pr-8 bg-[#242424] border border-[#333333] text-white placeholder:text-[#737373] rounded text-xs focus:outline-none focus:border-[#F2B705]"
              />
              {globalSearch && (
                <button
                  type="button"
                  onClick={() => setGlobalSearch('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#737373] hover:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {!siteSettings?.seeded && (
                <button
                  type="button"
                  onClick={() => void handleBootstrapCatalog()}
                  className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#F2B705] hover:bg-[#DDA600] text-[#141414] rounded text-xs font-semibold cursor-pointer"
                >
                  <Database className="w-3.5 h-3.5" />
                  Publish Starter Catalog
                </button>
              )}

              <button
                type="button"
                onClick={() => setCopilotOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#262111] border border-[#F2B705]/50 hover:border-[#F2B705] text-[#F2B705] rounded text-xs font-semibold cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Ask AI Copilot
              </button>

              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#242424] border border-[#3A3A3A] hover:border-[#F2B705] text-[#E5E5E5] rounded text-xs font-medium cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Export CSV
              </button>

              <button
                type="button"
                onClick={() => void loadAdminData()}
                className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#242424] border border-[#3A3A3A] hover:border-[#F2B705] text-white rounded text-xs font-medium cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                Refresh
              </button>
            </div>
          </div>

          {/* OVERVIEW TAB */}
          {tab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3.5">
                {[
                  { label: 'Published Profiles', val: profiles.filter((p) => p.status === 'published').length },
                  { label: 'Pending Profiles', val: pendingProfilesCount },
                  { label: 'Pending Reviews', val: pendingReviewsCount },
                  { label: 'Open Reports', val: openReportsCount },
                  { label: 'Pending Verifs', val: pendingVerifsCount },
                  { label: 'AI Action Queue', val: queuedAiCount },
                ].map((kpi) => (
                  <div
                    key={kpi.label}
                    className="bg-[#1A1A1A] border border-[#2E2E2E] rounded-lg p-4"
                  >
                    <p className="text-[11px] text-[#9E9E9E]">{kpi.label}</p>
                    <p className="mt-1.5 font-mono-tabular text-2xl font-semibold text-[#F2B705]">
                      {kpi.val}
                    </p>
                  </div>
                ))}
              </div>

              {/* Quick AI Command Strip */}
              <div className="bg-[#1A1A1A] border border-[#2E2E2E] rounded-lg p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <h2 className="text-base font-semibold text-white flex items-center gap-2">
                    <Bot className="w-4 h-4 text-[#F2B705]" /> AI Operations Shortcuts
                  </h2>
                  <p className="text-xs text-[#A3A3A3] mt-0.5">
                    Dispatch Gemini AI immediately on open queues or switch to AI Autopilot for recurring tasks.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={aiConfigured === false || Boolean(runningTaskIds['task-profile-compliance'])}
                    onClick={async () => {
                      await executeAiTask('task-profile-compliance');
                      setTab('ai');
                    }}
                    className="px-3 py-2 bg-[#242424] border border-[#3A3A3A] hover:border-[#F2B705] text-white rounded text-xs font-medium cursor-pointer"
                  >
                    Audit Profiles with AI
                  </button>
                  <button
                    type="button"
                    disabled={aiConfigured === false || Boolean(runningTaskIds['task-review-spam'])}
                    onClick={async () => {
                      await executeAiTask('task-review-spam');
                      setTab('ai');
                    }}
                    className="px-3 py-2 bg-[#242424] border border-[#3A3A3A] hover:border-[#F2B705] text-white rounded text-xs font-medium cursor-pointer"
                  >
                    Screen Reviews Spam
                  </button>
                  <button
                    type="button"
                    disabled={aiConfigured === false || Boolean(runningTaskIds['task-report-triage'])}
                    onClick={async () => {
                      await executeAiTask('task-report-triage');
                      setTab('ai');
                    }}
                    className="px-3 py-2 bg-[#242424] border border-[#3A3A3A] hover:border-[#F2B705] text-white rounded text-xs font-medium cursor-pointer"
                  >
                    Triage Safety Reports
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('ai')}
                    className="px-3.5 py-2 bg-[#F2B705] hover:bg-[#DDA600] text-[#141414] rounded text-xs font-semibold cursor-pointer"
                  >
                    Open AI Autopilot
                  </button>
                </div>
              </div>

              {/* Recent Audit Trail */}
              <div className="bg-[#1A1A1A] border border-[#2E2E2E] rounded-lg p-5">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-display text-xl font-semibold text-white">
                    Recent Security &amp; AI Audit Trail
                  </h2>
                  <button
                    type="button"
                    onClick={() => setTab('logs')}
                    className="text-xs text-[#F2B705] hover:underline cursor-pointer"
                  >
                    View all logs
                  </button>
                </div>
                {auditLogs.length === 0 ? (
                  <p className="text-xs text-[#8E8E8E]">No audit log events recorded yet.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-[#2B2B2B] text-[#9E9E9E]">
                        <tr>
                          <th className="py-2 pr-4">Action</th>
                          <th className="py-2 pr-4">Target</th>
                          <th className="py-2 pr-4">Actor</th>
                          <th className="py-2">Details</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#242424]">
                        {auditLogs.slice(0, 12).map((log) => (
                          <tr key={log.id}>
                            <td className="py-2.5 pr-4 font-mono-tabular font-medium text-[#F2B705] whitespace-nowrap">
                              {log.action}
                            </td>
                            <td className="py-2.5 pr-4 text-[#D4D4D4] whitespace-nowrap">
                              {log.targetType}: {log.targetId}
                            </td>
                            <td className="py-2.5 pr-4 text-[#9E9E9E]">{log.actorEmail}</td>
                            <td className="py-2.5 text-[#B3B3B3]">{log.details}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* AI AUTOPILOT TAB */}
          {tab === 'ai' && (
            <AiAutopilotPanel
              aiConfigured={aiConfigured}
              aiModel={aiModel}
              aiStatusError={aiStatusError}
              autopilotEnabled={autopilotEnabled}
              onToggleAutopilot={(enabled) => {
                setAutopilotEnabled(enabled);
                notify(
                  enabled ? 'AI Autopilot Worker started.' : 'AI Autopilot Worker paused.',
                  'info'
                );
              }}
              tasks={aiTasks}
              runningTaskIds={runningTaskIds}
              decisions={aiDecisions}
              runHistory={aiRunHistory}
              onRunTask={(taskId) => executeAiTask(taskId)}
              onRunAllEnabled={handleRunAllEnabled}
              onUpdateTask={(taskId, patch) =>
                setAiTasks((prev) => prev.map((t) => (t.id === taskId ? { ...t, ...patch } : t)))
              }
              onAddCustomTask={(newTask) => {
                const created: AiTaskConfig = {
                  id: `task-custom-${Date.now().toString(36)}`,
                  title: newTask.title,
                  taskType: newTask.taskType,
                  directive: newTask.directive,
                  enabled: true,
                  mode: newTask.mode,
                  cadenceMinutes: newTask.cadenceMinutes,
                  lastStatus: 'idle',
                  totalActionsTaken: 0,
                  isCustom: true,
                };
                setAiTasks((prev) => [created, ...prev]);
                notify(`Assigned new AI task: ${newTask.title}`, 'success');
              }}
              onDeleteTask={(taskId) =>
                setAiTasks((prev) => prev.filter((t) => t.id !== taskId))
              }
              onApplyDecision={handleApplyDecision}
              onDismissDecision={(decId) =>
                setAiDecisions((prev) =>
                  prev.map((d) =>
                    d.id === decId
                      ? { ...d, status: 'dismissed', resolvedAt: new Date().toISOString() }
                      : d
                  )
                )
              }
              onApplyAllSafeDecisions={handleApplyAllSafe}
              onClearResolvedHistory={() => setAiRunHistory([])}
            />
          )}

          {/* PROFILES MODERATION TAB */}
          {tab === 'profiles' && (
            <div className="space-y-5">
              {upgradeRequests.length > 0 && (
                <div className="bg-[#1A1A1A] border border-[#2E2E2E] rounded-lg p-5 space-y-3">
                  <h2 className="text-base font-semibold text-white">
                    Plan Upgrade Requests ({upgradeRequests.filter((r) => r.status === 'pending').length} pending)
                  </h2>
                  <div className="divide-y divide-[#2B2B2B]">
                    {upgradeRequests.map((req) => (
                      <div
                        key={req.id}
                        className="py-3 flex flex-wrap items-center justify-between gap-3 text-xs"
                      >
                        <div>
                          <p className="font-semibold text-white">
                            {req.profileName} ({req.cityName}) &middot;{' '}
                            <span className="uppercase text-[#F2B705]">
                              {req.tier} ({req.durationDays}d · &euro;{req.priceEur})
                            </span>
                            <span className="ml-2 uppercase text-[#9E9E9E]">[{req.status}]</span>
                          </p>
                          {(req.paymentMethod || req.note) && (
                            <p className="text-[#9E9E9E] mt-0.5">
                              {req.paymentMethod
                                ? `${req.paymentMethod}${req.paymentDetail ? ` (${req.paymentDetail})` : ''}`
                                : ''}
                              {req.paymentMethod && req.note ? ' · ' : ''}
                              {req.note}
                            </p>
                          )}
                        </div>
                        {req.status === 'pending' && (
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={async () => {
                                await adminResolveUpgradeRequest(req, 'approved');
                                await loadAdminData();
                                await refreshDirectory();
                                notify(
                                  `Activated ${req.tier.toUpperCase()} tier for ${req.profileName}.`,
                                  'success'
                                );
                              }}
                              className="px-3 py-1 bg-[#166534] text-white rounded font-medium cursor-pointer"
                            >
                              Approve &amp; Activate
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                await adminResolveUpgradeRequest(req, 'dismissed');
                                await loadAdminData();
                              }}
                              className="px-2.5 py-1 border border-[#3A3A3A] text-[#B3B3B3] rounded cursor-pointer"
                            >
                              Dismiss
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Filter + Bulk Action Controls */}
              <div className="bg-[#1A1A1A] border border-[#2E2E2E] rounded-lg p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(['all', 'published', 'pending_review', 'paused', 'suspended'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setProfileStatusFilter(st)}
                      className={`px-3 py-1.5 rounded text-xs font-medium cursor-pointer border ${
                        profileStatusFilter === st
                          ? 'bg-[#F2B705] text-[#141414] border-[#F2B705] font-semibold'
                          : 'bg-[#242424] text-[#B3B3B3] border-[#333333] hover:text-white'
                      }`}
                    >
                      {st === 'all' ? `All (${profiles.length})` : st.replace('_', ' ')}
                    </button>
                  ))}
                </div>

                {selectedProfileIds.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs text-[#F2B705] font-mono-tabular">
                      {selectedProfileIds.length} selected
                    </span>
                    <button
                      type="button"
                      onClick={async () => {
                        await adminBulkUpdateProfiles(selectedProfileIds, { status: 'published' });
                        setSelectedProfileIds([]);
                        await loadAdminData();
                        await refreshDirectory();
                        notify('Selected profiles published.', 'success');
                      }}
                      className="px-2.5 py-1 bg-[#166534] text-white rounded text-xs cursor-pointer"
                    >
                      Publish
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await adminBulkUpdateProfiles(selectedProfileIds, { verified: true });
                        setSelectedProfileIds([]);
                        await loadAdminData();
                        await refreshDirectory();
                        notify('Selected profiles verified.', 'success');
                      }}
                      className="px-2.5 py-1 bg-[#1E3A5F] text-white rounded text-xs cursor-pointer"
                    >
                      Verify
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await adminBulkUpdateProfiles(selectedProfileIds, {
                          status: 'suspended',
                          featured: false,
                        });
                        setSelectedProfileIds([]);
                        await loadAdminData();
                        await refreshDirectory();
                        notify('Selected profiles suspended.', 'info');
                      }}
                      className="px-2.5 py-1 bg-[#991B1B] text-white rounded text-xs cursor-pointer"
                    >
                      Suspend
                    </button>
                    <button
                      type="button"
                      disabled={aiConfigured === false}
                      onClick={async () => {
                        await executeAiTask('task-profile-compliance', selectedProfileIds);
                        setTab('ai');
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#262111] border border-[#F2B705]/50 text-[#F2B705] rounded text-xs font-semibold cursor-pointer"
                    >
                      <Bot className="w-3.5 h-3.5" /> AI Audit Selected
                    </button>
                  </div>
                )}
              </div>

              <div className="bg-[#1A1A1A] border border-[#2E2E2E] rounded-lg overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#2E2E2E] bg-[#222222] text-[#9E9E9E]">
                    <tr>
                      <th className="p-3.5 w-8">
                        <input
                          type="checkbox"
                          aria-label="Select all filtered profiles"
                          checked={
                            filteredProfiles.length > 0 &&
                            selectedProfileIds.length === filteredProfiles.length
                          }
                          onChange={(e) =>
                            setSelectedProfileIds(
                              e.target.checked ? filteredProfiles.map((p) => p.id) : []
                            )
                          }
                          className="accent-[#F2B705]"
                        />
                      </th>
                      <th className="p-3.5">Profile</th>
                      <th className="p-3.5">Location</th>
                      <th className="p-3.5">Status</th>
                      <th className="p-3.5">Flags</th>
                      <th className="p-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#2B2B2B]">
                    {filteredProfiles.map((p) => {
                      const checked = selectedProfileIds.includes(p.id);
                      return (
                        <tr key={p.id} className={checked ? 'bg-[#232016]' : ''}>
                          <td className="p-3.5">
                            <input
                              type="checkbox"
                              aria-label={`Select ${p.displayName}`}
                              checked={checked}
                              onChange={(e) =>
                                setSelectedProfileIds((prev) =>
                                  e.target.checked
                                    ? [...prev, p.id]
                                    : prev.filter((id) => id !== p.id)
                                )
                              }
                              className="accent-[#F2B705]"
                            />
                          </td>
                          <td className="p-3.5">
                            <p className="font-semibold text-white">{p.displayName}</p>
                            <p className="text-[#9E9E9E]">
                              {p.primaryDivision || p.accountType} &middot;{' '}
                              {p.planTier || (p.featured ? 'vip' : 'free')}
                            </p>
                          </td>
                          <td className="p-3.5 text-[#D4D4D4]">
                            {p.cityName}, {p.countryName}
                          </td>
                          <td className="p-3.5 capitalize text-[#D4D4D4]">
                            {p.status.replace('_', ' ')}
                          </td>
                          <td className="p-3.5 text-[#D4D4D4]">
                            {p.verified ? 'Verified' : 'Unverified'} &middot;{' '}
                            {p.featured ? 'Featured' : 'Standard'}
                          </td>
                          <td className="p-3.5 text-right space-x-1.5 whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => setInspectProfile(p)}
                              className="px-2 py-1 border border-[#3A3A3A] text-[#D4D4D4] hover:border-[#F2B705] rounded cursor-pointer inline-flex items-center gap-1"
                            >
                              <Eye className="w-3 h-3" /> Inspect
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                await adminUpdateProfileFlags(p.id, {
                                  status: p.status === 'published' ? 'paused' : 'published',
                                });
                                await loadAdminData();
                                await refreshDirectory();
                              }}
                              className="px-2.5 py-1 border border-[#3A3A3A] text-white hover:border-[#F2B705] rounded cursor-pointer"
                            >
                              {p.status === 'published' ? 'Pause' : 'Publish'}
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                await adminUpdateProfileFlags(p.id, { verified: !p.verified });
                                await loadAdminData();
                                await refreshDirectory();
                              }}
                              className="px-2.5 py-1 border border-[#3A3A3A] text-white hover:border-[#F2B705] rounded cursor-pointer"
                            >
                              {p.verified ? 'Unverify' : 'Verify'}
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                await adminUpdateProfileFlags(p.id, { featured: !p.featured });
                                await loadAdminData();
                                await refreshDirectory();
                              }}
                              className="px-2.5 py-1 border border-[#3A3A3A] text-white hover:border-[#F2B705] rounded cursor-pointer"
                            >
                              {p.featured ? 'Unfeature' : 'Feature'}
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                await adminUpdateProfileFlags(p.id, {
                                  status: 'suspended',
                                  featured: false,
                                });
                                await loadAdminData();
                                await refreshDirectory();
                              }}
                              className="px-2.5 py-1 bg-[#991B1B] text-white rounded cursor-pointer"
                            >
                              Suspend
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* AGENCIES TAB */}
          {tab === 'agencies' && (
            <div className="bg-[#1A1A1A] border border-[#2E2E2E] rounded-lg overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#2E2E2E] bg-[#222222] text-[#9E9E9E]">
                  <tr>
                    <th className="p-3.5">Agency</th>
                    <th className="p-3.5">Destination</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#2B2B2B]">
                  {agencies
                    .filter(
                      (ag) =>
                        !searchLower ||
                        ag.name.toLowerCase().includes(searchLower) ||
                        ag.citySlug.toLowerCase().includes(searchLower)
                    )
                    .map((ag) => (
                      <tr key={ag.id}>
                        <td className="p-3.5 font-semibold text-white">{ag.name}</td>
                        <td className="p-3.5 text-[#D4D4D4]">
                          {ag.citySlug}, {ag.countrySlug}
                        </td>
                        <td className="p-3.5 capitalize text-[#D4D4D4]">
                          {ag.status} &middot; {ag.verified ? 'Verified' : 'Unverified'}
                        </td>
                        <td className="p-3.5 text-right space-x-2 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={async () => {
                              await adminUpdateAgencyFlags(ag.id, {
                                status: ag.status === 'active' ? 'suspended' : 'active',
                              });
                              await loadAdminData();
                              await refreshDirectory();
                            }}
                            className="px-2.5 py-1 border border-[#3A3A3A] text-white hover:border-[#F2B705] rounded cursor-pointer"
                          >
                            {ag.status === 'active' ? 'Suspend' : 'Activate'}
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              await adminUpdateAgencyFlags(ag.id, { verified: !ag.verified });
                              await loadAdminData();
                              await refreshDirectory();
                            }}
                            className="px-2.5 py-1 border border-[#3A3A3A] text-white hover:border-[#F2B705] rounded cursor-pointer"
                          >
                            {ag.verified ? 'Unverify' : 'Verify'}
                          </button>
                          {confirmDeleteId === ag.id ? (
                            <button
                              type="button"
                              onClick={async () => {
                                await adminDeleteAgency(ag.id);
                                setConfirmDeleteId(null);
                                await loadAdminData();
                                await refreshDirectory();
                                notify('Agency deleted.', 'info');
                              }}
                              className="px-2.5 py-1 bg-[#991B1B] text-white rounded cursor-pointer"
                            >
                              Confirm Delete
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(ag.id)}
                              className="px-2 py-1 text-[#F87171] hover:underline cursor-pointer"
                            >
                              Delete
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          )}

          {/* VERIFICATIONS TAB */}
          {tab === 'verifications' && (
            <div className="space-y-4">
              <div className="bg-[#1A1A1A] border border-[#2E2E2E] rounded-lg p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(['all', 'pending', 'approved', 'rejected'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setVerifStatusFilter(st)}
                      className={`px-3 py-1.5 rounded text-xs font-medium cursor-pointer border capitalize ${
                        verifStatusFilter === st
                          ? 'bg-[#F2B705] text-[#141414] border-[#F2B705] font-semibold'
                          : 'bg-[#242424] text-[#B3B3B3] border-[#333333]'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  disabled={aiConfigured === false}
                  onClick={async () => {
                    await executeAiTask('task-verification-audit');
                    setTab('ai');
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#262111] border border-[#F2B705]/50 text-[#F2B705] rounded text-xs font-semibold cursor-pointer"
                >
                  <Bot className="w-3.5 h-3.5" /> Run AI Pre-Check
                </button>
              </div>

              {filteredVerifications.length === 0 ? (
                <div className="bg-[#1A1A1A] border border-[#2E2E2E] rounded-lg p-8 text-xs text-[#B3B3B3]">
                  No age or identity verification requests match this filter.
                </div>
              ) : (
                filteredVerifications.map((ver) => (
                  <div
                    key={ver.id}
                    className="bg-[#1A1A1A] border border-[#2E2E2E] rounded-lg p-5 space-y-3"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <p className="text-xs text-[#F2B705] font-medium uppercase">
                          {ver.documentType.replace('_', ' ')} &middot; {ver.status}
                        </p>
                        <h3 className="font-display text-xl font-semibold text-white">
                          {ver.applicantName} ({ver.accountType})
                        </h3>
                        <p className="mt-1 text-xs text-[#B3B3B3]">{ver.consentStatement}</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={async () => {
                            await adminResolveVerification(
                              ver,
                              'approved',
                              verifNotes[ver.id] || 'Age 18+ and ID verified'
                            );
                            await loadAdminData();
                            await refreshDirectory();
                            notify('Verification approved.', 'success');
                          }}
                          className="inline-flex items-center gap-1 px-3.5 py-2 bg-[#166534] text-white rounded text-xs font-medium cursor-pointer"
                        >
                          <ShieldCheck className="w-3.5 h-3.5" /> Approve
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await adminResolveVerification(
                              ver,
                              'rejected',
                              verifNotes[ver.id] || 'Document incomplete or unclear'
                            );
                            await loadAdminData();
                            notify('Verification rejected.', 'info');
                          }}
                          className="px-3.5 py-2 bg-[#991B1B] text-white rounded text-xs font-medium cursor-pointer"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                    <input
                      type="text"
                      value={verifNotes[ver.id] ?? ver.reviewerNote ?? ''}
                      onChange={(e) =>
                        setVerifNotes((prev) => ({ ...prev, [ver.id]: e.target.value }))
                      }
                      placeholder="Optional reviewer note saved to verification record..."
                      className="w-full h-9 px-3 bg-[#242424] border border-[#333333] text-white rounded text-xs focus:outline-none focus:border-[#F2B705]"
                    />
                  </div>
                ))
              )}
            </div>
          )}

          {/* COUNTRIES & CITIES CMS TAB */}
          {tab === 'locations' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="space-y-6">
                <form
                  onSubmit={handleAddCountry}
                  className="bg-[#1A1A1A] border border-[#2E2E2E] rounded-lg p-5 space-y-4"
                >
                  <h2 className="font-display text-xl font-semibold text-white flex items-center gap-2">
                    <Globe className="w-5 h-5 text-[#F2B705]" /> Add Country
                  </h2>
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      type="text"
                      value={cName}
                      onChange={(e) => setCName(e.target.value)}
                      placeholder="Country Name (e.g. Spain)"
                      required
                      className={inputClass}
                    />
                    <input
                      type="text"
                      value={cCode}
                      onChange={(e) => setCCode(e.target.value)}
                      placeholder="ISO Code (e.g. ES)"
                      required
                      maxLength={4}
                      className={inputClass}
                    />
                  </div>
                  <input
                    type="text"
                    value={cRegion}
                    onChange={(e) => setCRegion(e.target.value)}
                    placeholder="Region (Europe, Asia-Pacific...)"
                    required
                    className={inputClass}
                  />
                  <textarea
                    rows={2}
                    value={cSummary}
                    onChange={(e) => setCSummary(e.target.value)}
                    placeholder="Editorial summary for country landing page..."
                    required
                    className={textareaClass}
                  />
                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-[#F2B705] hover:bg-[#DDA600] text-[#141414] rounded text-xs font-semibold cursor-pointer"
                  >
                    Add Country
                  </button>
                </form>

                <div className="bg-[#1A1A1A] border border-[#2E2E2E] rounded-lg divide-y divide-[#2B2B2B] max-h-96 overflow-y-auto">
                  {countries
                    .filter(
                      (c) =>
                        !searchLower ||
                        c.name.toLowerCase().includes(searchLower) ||
                        c.region.toLowerCase().includes(searchLower)
                    )
                    .map((c) => (
                      <div key={c.id} className="p-4 flex items-center justify-between text-xs">
                        <div>
                          <p className="font-semibold text-white">
                            {c.name} ({c.code}) &middot; {c.region}
                          </p>
                          <p className="text-[#9E9E9E]">/{c.slug}</p>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            await adminDeleteCountry(c.id);
                            await loadAdminData();
                            await refreshDirectory();
                          }}
                          className="text-[#F87171] hover:underline inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Remove
                        </button>
                      </div>
                    ))}
                </div>
              </div>

              <div className="space-y-6">
                <form
                  onSubmit={handleAddCity}
                  className="bg-[#1A1A1A] border border-[#2E2E2E] rounded-lg p-5 space-y-4"
                >
                  <h2 className="font-display text-xl font-semibold text-white">
                    Add City to Country
                  </h2>
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      type="text"
                      value={cityName}
                      onChange={(e) => setCityName(e.target.value)}
                      placeholder="City Name (e.g. Madrid)"
                      required
                      className={inputClass}
                    />
                    <select
                      value={cityCountrySlug}
                      onChange={(e) => setCityCountrySlug(e.target.value)}
                      required
                      className={inputClass}
                    >
                      <option value="">Select Country</option>
                      {countries.map((c) => (
                        <option key={c.id} value={c.slug}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <textarea
                    rows={2}
                    value={citySummary}
                    onChange={(e) => setCitySummary(e.target.value)}
                    placeholder="City destination summary..."
                    required
                    className={textareaClass}
                  />
                  <label className="flex items-center gap-2 text-xs text-[#D4D4D4] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={cityPopular}
                      onChange={(e) => setCityPopular(e.target.checked)}
                      className="accent-[#F2B705]"
                    />
                    <span>Highlight in Popular Destinations</span>
                  </label>
                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-[#F2B705] hover:bg-[#DDA600] text-[#141414] rounded text-xs font-semibold cursor-pointer"
                  >
                    Add City
                  </button>
                </form>

                <div className="bg-[#1A1A1A] border border-[#2E2E2E] rounded-lg divide-y divide-[#2B2B2B] max-h-96 overflow-y-auto">
                  {cities
                    .filter(
                      (c) =>
                        !searchLower ||
                        c.name.toLowerCase().includes(searchLower) ||
                        c.countryName.toLowerCase().includes(searchLower)
                    )
                    .map((c) => (
                      <div key={c.id} className="p-4 flex items-center justify-between text-xs">
                        <div>
                          <p className="font-semibold text-white">
                            {c.name}, {c.countryName}
                          </p>
                          <p className="text-[#9E9E9E]">
                            /country/{c.countrySlug}/{c.slug}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            await adminDeleteCity(c.id);
                            await loadAdminData();
                            await refreshDirectory();
                          }}
                          className="text-[#F87171] hover:underline inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Remove
                        </button>
                      </div>
                    ))}
                </div>

                {cityRequests.length > 0 && (
                  <div className="bg-[#1A1A1A] border border-[#2E2E2E] rounded-lg p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="font-display text-lg font-semibold text-white">
                        Member City Requests ({cityRequests.filter((r) => r.status === 'open').length} open)
                      </h3>
                      <button
                        type="button"
                        disabled={aiConfigured === false}
                        onClick={async () => {
                          await executeAiTask('task-city-upgrade-eval');
                          setTab('ai');
                        }}
                        className="text-[11px] text-[#F2B705] hover:underline cursor-pointer"
                      >
                        Evaluate with AI
                      </button>
                    </div>
                    <div className="divide-y divide-[#2B2B2B]">
                      {cityRequests.map((req) => (
                        <div
                          key={req.id}
                          className="py-3 flex items-center justify-between gap-3 text-xs"
                        >
                          <div>
                            <p className="font-semibold text-white">
                              {req.cityName}, {req.countryName}{' '}
                              <span className="text-[#F2B705] uppercase ml-1">[{req.status}]</span>
                            </p>
                            <p className="text-[#9E9E9E]">
                              Requested by {req.requesterName}
                              {req.note ? ` · ${req.note}` : ''}
                            </p>
                          </div>
                          {req.status === 'open' && (
                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={async () => {
                                  await adminResolveCityRequest(req.id, 'added');
                                  await loadAdminData();
                                  notify('Marked city request as added.', 'success');
                                }}
                                className="px-2.5 py-1 bg-[#166534] text-white rounded cursor-pointer"
                              >
                                Mark Added
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  await adminResolveCityRequest(req.id, 'dismissed');
                                  await loadAdminData();
                                }}
                                className="px-2.5 py-1 bg-[#333333] text-[#D4D4D4] rounded cursor-pointer"
                              >
                                Dismiss
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* CATEGORIES TAB */}
          {tab === 'categories' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <form
                onSubmit={handleAddCategory}
                className="bg-[#1A1A1A] border border-[#2E2E2E] rounded-lg p-5 space-y-4 h-fit"
              >
                <h2 className="font-display text-xl font-semibold text-white">Add Category</h2>
                <input
                  type="text"
                  value={catName}
                  onChange={(e) => setCatName(e.target.value)}
                  placeholder="Category Title"
                  required
                  className={inputClass}
                />
                <select
                  value={catDivision}
                  onChange={(e) => setCatDivision(e.target.value as ServiceDivisionGroup)}
                  className={inputClass}
                >
                  <option value="escort">Escort Division</option>
                  <option value="dance">Dance Division</option>
                  <option value="spa">Spa / Wellness Division</option>
                </select>
                <textarea
                  rows={3}
                  value={catDesc}
                  onChange={(e) => setCatDesc(e.target.value)}
                  placeholder="Category description..."
                  required
                  className={textareaClass}
                />
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-[#F2B705] hover:bg-[#DDA600] text-[#141414] rounded text-xs font-semibold cursor-pointer"
                >
                  Save Category
                </button>
              </form>

              <div className="space-y-3">
                <div className="flex flex-wrap gap-1.5">
                  {(['all', 'escort', 'dance', 'spa'] as const).map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setCatDivisionFilter(d)}
                      className={`px-3 py-1.5 rounded text-xs uppercase cursor-pointer border ${
                        catDivisionFilter === d
                          ? 'bg-[#F2B705] text-[#141414] border-[#F2B705] font-semibold'
                          : 'bg-[#1A1A1A] text-[#B3B3B3] border-[#2E2E2E]'
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>
                <div className="bg-[#1A1A1A] border border-[#2E2E2E] rounded-lg divide-y divide-[#2B2B2B] max-h-[520px] overflow-y-auto">
                  {categories
                    .filter((cat) => {
                      if (catDivisionFilter !== 'all' && cat.division !== catDivisionFilter)
                        return false;
                      if (!searchLower) return true;
                      return cat.name.toLowerCase().includes(searchLower);
                    })
                    .map((cat) => (
                      <div key={cat.id} className="p-4 flex items-center justify-between gap-3 text-xs">
                        <div>
                          <p className="font-semibold text-white">
                            {cat.name}{' '}
                            {cat.division && (
                              <span className="text-[10px] uppercase text-[#F2B705] ml-1">
                                [{cat.division}]
                              </span>
                            )}
                          </p>
                          <p className="text-[#9E9E9E]">{cat.description}</p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={async () => {
                              await adminUpsertCategory(
                                {
                                  slug: cat.slug,
                                  name: cat.name,
                                  description: cat.description,
                                  division: cat.division,
                                  active: !cat.active,
                                  sortOrder: cat.sortOrder,
                                },
                                cat.id
                              );
                              await loadAdminData();
                              await refreshDirectory();
                            }}
                            className="px-3 py-1 border border-[#3A3A3A] text-white hover:border-[#F2B705] rounded cursor-pointer"
                          >
                            {cat.active ? 'Disable' : 'Enable'}
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              await adminDeleteCategory(cat.id);
                              await loadAdminData();
                              await refreshDirectory();
                            }}
                            className="p-1.5 text-[#F87171] hover:bg-[#2A1515] rounded cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            </div>
          )}

          {/* REVIEWS MODERATION TAB */}
          {tab === 'reviews' && (
            <div className="space-y-4">
              <div className="bg-[#1A1A1A] border border-[#2E2E2E] rounded-lg p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(['all', 'pending', 'approved', 'rejected', 'flagged'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setReviewStatusFilter(st)}
                      className={`px-3 py-1.5 rounded text-xs font-medium capitalize cursor-pointer border ${
                        reviewStatusFilter === st
                          ? 'bg-[#F2B705] text-[#141414] border-[#F2B705] font-semibold'
                          : 'bg-[#242424] text-[#B3B3B3] border-[#333333]'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {selectedReviewIds.length > 0 && (
                    <>
                      <button
                        type="button"
                        onClick={async () => {
                          await Promise.all(
                            selectedReviewIds.map((id) => adminModerateReview(id, 'approved'))
                          );
                          setSelectedReviewIds([]);
                          await loadAdminData();
                          await refreshDirectory();
                          notify('Selected reviews approved.', 'success');
                        }}
                        className="px-2.5 py-1.5 bg-[#166534] text-white rounded text-xs cursor-pointer"
                      >
                        Approve ({selectedReviewIds.length})
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await Promise.all(
                            selectedReviewIds.map((id) => adminModerateReview(id, 'rejected'))
                          );
                          setSelectedReviewIds([]);
                          await loadAdminData();
                          await refreshDirectory();
                          notify('Selected reviews rejected.', 'info');
                        }}
                        className="px-2.5 py-1.5 bg-[#991B1B] text-white rounded text-xs cursor-pointer"
                      >
                        Reject ({selectedReviewIds.length})
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    disabled={aiConfigured === false}
                    onClick={async () => {
                      await executeAiTask('task-review-spam');
                      setTab('ai');
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#262111] border border-[#F2B705]/50 text-[#F2B705] rounded text-xs font-semibold cursor-pointer"
                  >
                    <Bot className="w-3.5 h-3.5" /> Run AI Spam Scan
                  </button>
                </div>
              </div>

              {filteredReviews.map((rev) => {
                const possibleSpam = rev.comment.includes('http') || rev.comment.length < 20;
                const checked = selectedReviewIds.includes(rev.id);
                return (
                  <div
                    key={rev.id}
                    className="bg-[#1A1A1A] border border-[#2E2E2E] rounded-lg p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-start gap-3">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) =>
                          setSelectedReviewIds((prev) =>
                            e.target.checked
                              ? [...prev, rev.id]
                              : prev.filter((id) => id !== rev.id)
                          )
                        }
                        className="mt-1 accent-[#F2B705]"
                      />
                      <div>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#9E9E9E]">
                          <span className="font-semibold text-white">{rev.profileName}</span>
                          <span>&middot;</span>
                          <span>By {rev.authorName}</span>
                          <span>&middot;</span>
                          <span className="capitalize font-medium text-[#F2B705]">{rev.status}</span>
                          {possibleSpam && (
                            <span className="text-[#F87171] font-medium">
                              &middot; Spam heuristic flag
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-sm font-semibold text-white">{rev.title}</p>
                        <p className="mt-1 text-xs text-[#B3B3B3]">{rev.comment}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={async () => {
                          await adminModerateReview(rev.id, 'approved');
                          await loadAdminData();
                          await refreshDirectory();
                        }}
                        className="px-3 py-1.5 bg-[#166534] text-white rounded text-xs cursor-pointer"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await adminModerateReview(rev.id, 'rejected');
                          await loadAdminData();
                          await refreshDirectory();
                        }}
                        className="px-3 py-1.5 bg-[#991B1B] text-white rounded text-xs cursor-pointer"
                      >
                        Reject
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await adminDeleteReview(rev.id);
                          await loadAdminData();
                          await refreshDirectory();
                        }}
                        className="p-1.5 text-[#F87171] hover:bg-[#2A1515] rounded cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* REPORTS & SAFETY TAB */}
          {tab === 'reports' && (
            <div className="space-y-4">
              <div className="bg-[#1A1A1A] border border-[#2E2E2E] rounded-lg p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(['all', 'open', 'reviewing', 'resolved', 'dismissed'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setReportStatusFilter(st)}
                      className={`px-3 py-1.5 rounded text-xs font-medium capitalize cursor-pointer border ${
                        reportStatusFilter === st
                          ? 'bg-[#F2B705] text-[#141414] border-[#F2B705] font-semibold'
                          : 'bg-[#242424] text-[#B3B3B3] border-[#333333]'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  disabled={aiConfigured === false}
                  onClick={async () => {
                    await executeAiTask('task-report-triage');
                    setTab('ai');
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#262111] border border-[#F2B705]/50 text-[#F2B705] rounded text-xs font-semibold cursor-pointer"
                >
                  <Bot className="w-3.5 h-3.5" /> Run AI Report Triage
                </button>
              </div>

              {filteredReports.length === 0 ? (
                <div className="bg-[#1A1A1A] border border-[#2E2E2E] rounded-lg p-8 text-xs text-[#B3B3B3]">
                  No safety or content reports match this filter.
                </div>
              ) : (
                filteredReports.map((rep) => (
                  <div
                    key={rep.id}
                    className="bg-[#1A1A1A] border border-[#2E2E2E] rounded-lg p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div>
                      <p className="text-xs font-semibold text-[#F87171] flex items-center gap-1.5">
                        <ShieldAlert className="w-4 h-4" />
                        {rep.reason.replace('_', ' ')} &middot; {rep.status}
                      </p>
                      <h3 className="mt-1 font-display text-xl font-semibold text-white">
                        {rep.targetType}: {rep.targetLabel}
                      </h3>
                      <p className="mt-1 text-xs text-[#B3B3B3]">{rep.details}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={async () => {
                          await adminResolveReport(rep, 'resolved', true);
                          await loadAdminData();
                          await refreshDirectory();
                          notify('Target suspended and report resolved.', 'success');
                        }}
                        className="px-3.5 py-2 bg-[#991B1B] text-white rounded text-xs font-medium cursor-pointer"
                      >
                        Takedown &amp; Resolve
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await adminResolveReport(rep, 'dismissed', false);
                          await loadAdminData();
                        }}
                        className="px-3.5 py-2 border border-[#3A3A3A] text-white rounded text-xs font-medium cursor-pointer"
                      >
                        Dismiss
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* USERS TAB */}
          {tab === 'users' && (
            <div className="bg-[#1A1A1A] border border-[#2E2E2E] rounded-lg overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#2E2E2E] bg-[#222222] text-[#9E9E9E]">
                  <tr>
                    <th className="p-3.5">Display Name</th>
                    <th className="p-3.5">Account Type</th>
                    <th className="p-3.5">Verification</th>
                    <th className="p-3.5">18+ Consent</th>
                    <th className="p-3.5 text-right">Override</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#2B2B2B]">
                  {filteredUsers.map((u) => (
                    <tr key={u.uid}>
                      <td className="p-3.5 font-semibold text-white">{u.displayName}</td>
                      <td className="p-3.5 capitalize text-[#D4D4D4]">{u.accountType}</td>
                      <td className="p-3.5 capitalize text-[#F2B705]">{u.verificationStatus}</td>
                      <td className="p-3.5">
                        {u.ageConfirmed18Plus && u.consentConfirmed ? (
                          <span className="inline-flex items-center gap-1 text-[#86EFAC]">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Confirmed
                          </span>
                        ) : (
                          <span className="text-[#F87171]">Missing</span>
                        )}
                      </td>
                      <td className="p-3.5 text-right space-x-2">
                        {u.verificationStatus !== 'verified' && (
                          <button
                            type="button"
                            onClick={async () => {
                              await adminUpdateUserVerification(u.uid, 'verified');
                              await loadAdminData();
                              notify(`Verified ${u.displayName}.`, 'success');
                            }}
                            className="px-2.5 py-1 bg-[#166534] text-white rounded cursor-pointer"
                          >
                            Verify
                          </button>
                        )}
                        {u.verificationStatus !== 'rejected' && (
                          <button
                            type="button"
                            onClick={async () => {
                              await adminUpdateUserVerification(u.uid, 'rejected');
                              await loadAdminData();
                            }}
                            className="px-2.5 py-1 border border-[#3A3A3A] text-[#D4D4D4] rounded cursor-pointer"
                          >
                            Reject
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* INQUIRIES TAB */}
          {tab === 'inquiries' && (
            <div className="bg-[#1A1A1A] border border-[#2E2E2E] rounded-lg overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#2E2E2E] bg-[#222222] text-[#9E9E9E]">
                  <tr>
                    <th className="p-3.5">Target Profile</th>
                    <th className="p-3.5">Sender</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5">Message</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#2B2B2B]">
                  {inquiries.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="p-6 text-center text-[#8E8E8E]">
                        No inquiries found.
                      </td>
                    </tr>
                  ) : (
                    inquiries
                      .filter(
                        (i) =>
                          !searchLower ||
                          i.profileName.toLowerCase().includes(searchLower) ||
                          i.senderName.toLowerCase().includes(searchLower) ||
                          i.message.toLowerCase().includes(searchLower)
                      )
                      .map((inq) => (
                        <tr key={inq.id}>
                          <td className="p-3.5 font-semibold text-white">{inq.profileName}</td>
                          <td className="p-3.5 text-[#D4D4D4]">
                            {inq.senderName} ({inq.senderContact})
                          </td>
                          <td className="p-3.5 capitalize text-[#F2B705]">{inq.status}</td>
                          <td className="p-3.5 text-[#B3B3B3] max-w-md">{inq.message}</td>
                        </tr>
                      ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* AUDIT LOGS TAB */}
          {tab === 'logs' && (
            <div className="space-y-4">
              <div className="bg-[#1A1A1A] border border-[#2E2E2E] rounded-lg p-4 flex flex-wrap gap-1.5">
                {(['all', 'ai', 'manual'] as const).map((lf) => (
                  <button
                    key={lf}
                    type="button"
                    onClick={() => setLogFilter(lf)}
                    className={`px-3 py-1.5 rounded text-xs font-medium uppercase cursor-pointer border ${
                      logFilter === lf
                        ? 'bg-[#F2B705] text-[#141414] border-[#F2B705] font-semibold'
                        : 'bg-[#242424] text-[#B3B3B3] border-[#333333]'
                    }`}
                  >
                    {lf === 'all' ? 'All Logs' : lf === 'ai' ? 'AI Actions' : 'Admin Manual'}
                  </button>
                ))}
              </div>
              <div className="bg-[#1A1A1A] border border-[#2E2E2E] rounded-lg overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#2E2E2E] bg-[#222222] text-[#9E9E9E]">
                    <tr>
                      <th className="p-3.5">Action</th>
                      <th className="p-3.5">Target</th>
                      <th className="p-3.5">Actor</th>
                      <th className="p-3.5">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#2B2B2B]">
                    {filteredLogs.map((log) => (
                      <tr key={log.id}>
                        <td className="p-3.5 font-mono-tabular font-medium text-[#F2B705] whitespace-nowrap">
                          {log.action}
                        </td>
                        <td className="p-3.5 text-[#D4D4D4] whitespace-nowrap">
                          {log.targetType}: {log.targetId}
                        </td>
                        <td className="p-3.5 text-[#9E9E9E]">{log.actorEmail}</td>
                        <td className="p-3.5 text-[#B3B3B3]">{log.details}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* SITE & SEO SETTINGS TAB */}
          {tab === 'settings' && siteSettings && (
            <div className="space-y-6">
              {/* 10 Textured Grey Background Presets */}
              <div className="bg-[#1A1A1A] border border-[#2E2E2E] rounded-lg p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-2xl font-semibold text-white flex items-center gap-2">
                      <Palette className="w-5 h-5 text-[#F2B705]" /> Website Grey Texture Options (10 Presets)
                    </h2>
                    <p className="text-xs text-[#A3A3A3] mt-0.5">
                      Click any textured grey swatch below to switch the live website background immediately.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                  {GREY_TEXTURE_THEMES.map((theme) => {
                    const selected = activeBgTheme === theme.id;
                    return (
                      <button
                        key={theme.id}
                        type="button"
                        onClick={() => {
                          const applied = applyGreyTheme(theme.id);
                          setActiveBgTheme(applied);
                          window.dispatchEvent(new Event('serenespace-bg-theme'));
                          notify(`Applied background texture: ${theme.name}`, 'success');
                        }}
                        className={`text-left rounded-lg overflow-hidden border transition-all cursor-pointer ${
                          selected
                            ? 'border-[#F2B705] ring-1 ring-[#F2B705]'
                            : 'border-[#333333] hover:border-[#666666]'
                        }`}
                      >
                        <div className={`h-20 w-full bg-tex-${theme.id} flex items-end justify-between p-2.5`}>
                          <span className="px-1.5 py-0.5 rounded bg-black/55 text-[10px] font-mono-tabular text-[#E5E5E5]">
                            {theme.baseHex}
                          </span>
                          {selected && (
                            <span className="px-2 py-0.5 rounded bg-[#F2B705] text-[#141414] text-[10px] font-bold">
                              Active
                            </span>
                          )}
                        </div>
                        <div className="p-3 bg-[#222222] space-y-1">
                          <p className="text-xs font-semibold text-white">{theme.name}</p>
                          <p className="text-[11px] text-[#F2B705]">{theme.styleLabel}</p>
                          <p className="text-[10px] text-[#9E9E9E] leading-snug">{theme.description}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <form
                onSubmit={handleSaveSettings}
                className="bg-[#1A1A1A] border border-[#2E2E2E] rounded-lg p-6 max-w-3xl space-y-5"
              >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-2xl font-semibold text-white">
                  Homepage Copy &amp; SEO Configuration
                </h2>
                <button
                  type="button"
                  disabled={aiConfigured === false}
                  onClick={async () => {
                    await executeAiTask('task-seo-optimizer');
                    setTab('ai');
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#262111] border border-[#F2B705]/50 text-[#F2B705] rounded text-xs font-semibold cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" /> Generate AI SEO Copy
                </button>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#D4D4D4] mb-1">
                  Homepage Hero Headline
                </label>
                <input
                  type="text"
                  value={siteSettings.heroTitle}
                  onChange={(e) => setSiteSettings({ ...siteSettings, heroTitle: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#D4D4D4] mb-1">
                  Homepage Hero Subtitle
                </label>
                <textarea
                  rows={3}
                  value={siteSettings.heroSubtitle}
                  onChange={(e) =>
                    setSiteSettings({ ...siteSettings, heroSubtitle: e.target.value })
                  }
                  className={textareaClass}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#D4D4D4] mb-1">SEO Title</label>
                <input
                  type="text"
                  value={siteSettings.seoTitle}
                  onChange={(e) => setSiteSettings({ ...siteSettings, seoTitle: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#D4D4D4] mb-1">
                  SEO Meta Description
                </label>
                <textarea
                  rows={2}
                  value={siteSettings.seoDescription}
                  onChange={(e) =>
                    setSiteSettings({ ...siteSettings, seoDescription: e.target.value })
                  }
                  className={textareaClass}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#D4D4D4] mb-1">
                  Safety Notice Text
                </label>
                <textarea
                  rows={2}
                  value={siteSettings.safetyNotice}
                  onChange={(e) =>
                    setSiteSettings({ ...siteSettings, safetyNotice: e.target.value })
                  }
                  className={textareaClass}
                />
              </div>
              <button
                type="submit"
                className="px-6 py-2.5 bg-[#F2B705] hover:bg-[#DDA600] text-[#141414] rounded text-xs font-semibold cursor-pointer"
              >
                Save Site &amp; SEO Settings
              </button>
              </form>
            </div>
          )}
        </section>
      </div>

      {/* Profile Inspector Modal */}
      {inspectProfile && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-2xl bg-[#1A1A1A] border border-[#333333] rounded-lg p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#2B2B2B]">
              <div>
                <p className="text-[11px] uppercase tracking-wider text-[#F2B705]">
                  {inspectProfile.primaryDivision || inspectProfile.accountType} &middot;{' '}
                  {inspectProfile.cityName}, {inspectProfile.countryName}
                </p>
                <h3 className="font-display text-2xl font-semibold text-white">
                  {inspectProfile.displayName}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setInspectProfile(null);
                  setConfirmDeleteId(null);
                }}
                className="p-1.5 text-[#9E9E9E] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs text-[#D4D4D4]">
              <p>
                <strong className="text-white">Headline:</strong> {inspectProfile.headline}
              </p>
              <p className="whitespace-pre-wrap leading-relaxed">
                <strong className="text-white">Bio:</strong> {inspectProfile.description}
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-2 text-[11px]">
                <div className="bg-[#242424] p-2.5 rounded">
                  Status: <strong className="text-[#F2B705]">{inspectProfile.status}</strong>
                </div>
                <div className="bg-[#242424] p-2.5 rounded">
                  Verified:{' '}
                  <strong>{inspectProfile.verified ? 'Yes' : 'No'}</strong>
                </div>
                <div className="bg-[#242424] p-2.5 rounded">
                  18+ &amp; Consent:{' '}
                  <strong>
                    {inspectProfile.ageConfirmed18Plus && inspectProfile.consentConfirmed
                      ? 'Confirmed'
                      : 'Incomplete'}
                  </strong>
                </div>
                <div className="bg-[#242424] p-2.5 rounded">
                  Photos: <strong>{inspectProfile.photos.length}</strong>
                </div>
                <div className="bg-[#242424] p-2.5 rounded">
                  Rate: <strong>{inspectProfile.hourlyRateLabel || 'N/A'}</strong>
                </div>
                <div className="bg-[#242424] p-2.5 rounded">
                  Views: <strong className="font-mono-tabular">{inspectProfile.viewCount}</strong>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-[#2B2B2B] flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Link
                  to={`/profile/${inspectProfile.slug}`}
                  className="px-3 py-2 bg-[#242424] border border-[#3A3A3A] hover:border-[#F2B705] text-white rounded text-xs"
                >
                  Open Public Page
                </Link>
                <button
                  type="button"
                  disabled={aiConfigured === false}
                  onClick={async () => {
                    const pid = inspectProfile.id;
                    setInspectProfile(null);
                    await executeAiTask('task-profile-compliance', [pid]);
                    setTab('ai');
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#262111] border border-[#F2B705]/50 text-[#F2B705] rounded text-xs font-semibold cursor-pointer"
                >
                  <Bot className="w-3.5 h-3.5" /> Audit with AI
                </button>
              </div>

              {confirmDeleteId === inspectProfile.id ? (
                <button
                  type="button"
                  onClick={async () => {
                    await adminDeleteProfile(inspectProfile.id);
                    setInspectProfile(null);
                    setConfirmDeleteId(null);
                    await loadAdminData();
                    await refreshDirectory();
                    notify('Profile permanently deleted.', 'info');
                  }}
                  className="px-3.5 py-2 bg-[#991B1B] text-white rounded text-xs font-semibold cursor-pointer"
                >
                  Confirm Permanent Delete
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteId(inspectProfile.id)}
                  className="px-3 py-2 text-[#F87171] hover:bg-[#2A1515] rounded text-xs cursor-pointer"
                >
                  Delete Profile
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* AI Copilot Drawer */}
      <AiCopilotDrawer
        open={copilotOpen}
        onClose={() => setCopilotOpen(false)}
        messages={copilotMessages}
        sending={copilotSending}
        aiConfigured={aiConfigured}
        onSendMessage={handleSendCopilot}
      />
    </div>
  );
}
