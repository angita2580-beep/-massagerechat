import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronLeft,
  Clock,
  Copy,
  CreditCard,
  Gift,
  HelpCircle,
  X,
  Zap,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CURATED_STUDIO_PORTRAITS } from '../data/catalogSeed';
import {
  fetchOwnerListings,
  fetchOwnerUpgradeRequests,
  submitSafetyReport,
  submitUpgradeRequest,
} from '../services/directoryService';
import type { PlanTier, ProfileItem, UpgradeRequestItem } from '../types/directory';
import { SafeImage } from '../components/SafeImage';

type PaidTier = 'vip' | 'featured' | 'basic';

type PaymentSelection =
  | { group: 'balance' }
  | { group: 'crypto_btc'; addressType: 'default' | 'legacy' }
  | { group: 'crypto_lightning' }
  | { group: 'crypto_tron' }
  | { group: 'card'; gateway: 'Primary gateway' | 'Secondary gateway' }
  | { group: 'local'; provider: LocalProviderId };

type LocalProviderId = 'Zalopay' | 'MTN' | 'Vodafone' | 'at' | 'OPay' | 'palmpay';

interface PlanConfig {
  id: PaidTier;
  title: string;
  tagline: string;
  startingPriceEur: number;
  sideThumbs: number;
  durations: { days: 10 | 20 | 30; priceEur: number; label: string }[];
  highlights: string[];
}

const PLAN_CONFIGS: PlanConfig[] = [
  {
    id: 'vip',
    title: 'VIP',
    tagline: 'The best exposure!',
    startingPriceEur: 100,
    sideThumbs: 3,
    durations: [
      { days: 10, priceEur: 100, label: '10 days for €100' },
      { days: 20, priceEur: 199, label: '20 days for €199' },
      { days: 30, priceEur: 299, label: '30 days for €299' },
    ],
    highlights: [
      'Top priority placement across city and country searches',
      'Expanded preview card with main photo + 3 side thumbnails',
      'VIP badge & priority moderation handling',
    ],
  },
  {
    id: 'featured',
    title: 'Featured',
    tagline: 'Promoted more',
    startingPriceEur: 60,
    sideThumbs: 2,
    durations: [
      { days: 10, priceEur: 60, label: '10 days for €60' },
      { days: 20, priceEur: 119, label: '20 days for €119' },
      { days: 30, priceEur: 179, label: '30 days for €179' },
    ],
    highlights: [
      'Featured card spotlight above standard listings',
      'Multi-photo search card with main photo + 2 thumbnails',
      'Unlimited client enquiries',
    ],
  },
  {
    id: 'basic',
    title: 'Basic',
    tagline: 'Unlimited enquiries',
    startingPriceEur: 33,
    sideThumbs: 0,
    durations: [
      { days: 10, priceEur: 33, label: '10 days for €33' },
      { days: 20, priceEur: 65, label: '20 days for €65' },
      { days: 30, priceEur: 95, label: '30 days for €95' },
    ],
    highlights: [
      'Removes free-tier rotation limits',
      'Unlimited direct contact form enquiries',
      'Clean full-contrast search card',
    ],
  },
];

const TIER_LABELS: Record<PlanTier, string> = {
  free: 'Free',
  basic: 'Basic',
  featured: 'Featured',
  vip: 'VIP',
};

const LOCAL_PROVIDERS: LocalProviderId[] = [
  'Zalopay',
  'MTN',
  'Vodafone',
  'at',
  'OPay',
  'palmpay',
];

function RadioDot({ checked, ringColor = 'border-[#9E9E9E]' }: { checked: boolean; ringColor?: string }) {
  return (
    <span
      className={`w-5 h-5 rounded-full border-2 inline-flex items-center justify-center shrink-0 transition-colors ${
        checked ? 'border-white' : ringColor
      }`}
    >
      {checked && <span className="w-2.5 h-2.5 rounded-full bg-white" />}
    </span>
  );
}

function LocalProviderLogo({ id }: { id: LocalProviderId }) {
  switch (id) {
    case 'Zalopay':
      return (
        <span className="text-lg sm:text-xl font-bold tracking-tight">
          <span className="text-[#1D7FF2]">Zalo</span>
          <span className="text-[#00B87C]">pay</span>
        </span>
      );
    case 'MTN':
      return (
        <span className="inline-flex items-center justify-center bg-[#D4A70A] px-3 py-1.5 rounded-[2px]">
          <span className="px-2 py-0.5 rounded-full border border-[#141414] text-[#141414] text-[10px] font-black tracking-wider">
            MTN
          </span>
        </span>
      );
    case 'Vodafone':
      return (
        <span className="w-8 h-8 rounded-full bg-[#C81E1E] inline-flex items-center justify-center">
          <span className="w-3.5 h-3.5 rounded-full bg-[#D1D5DB] translate-x-0.5" />
        </span>
      );
    case 'at':
      return (
        <span className="inline-flex flex-col items-center leading-none">
          <span className="text-xl font-extrabold text-[#9CA3AF] tracking-tight">at</span>
          <span className="text-[9px] italic text-[#737373] mt-0.5">life is simple</span>
        </span>
      );
    case 'OPay':
      return (
        <span className="inline-flex items-center gap-1 text-base font-bold">
          <span className="w-4 h-4 rounded-full border-[3px] border-[#0EA5A0] inline-block" />
          <span className="text-[#3B82F6]">Pay</span>
        </span>
      );
    case 'palmpay':
      return (
        <span className="inline-flex flex-col items-center leading-tight">
          <span className="w-5 h-5 rounded bg-[#582C83] text-white text-[10px] font-bold inline-flex items-center justify-center">
            P
          </span>
          <span className="text-[11px] font-semibold text-[#7E7E7E]">palmpay</span>
        </span>
      );
  }
}

export function UpgradePage() {
  const { authReady, firebaseUser, signInWithGoogle, notify } = useApp();
  const { profileId: paramProfileId } = useParams<{ profileId?: string }>();
  const [searchParams] = useSearchParams();
  const queryProfileId = searchParams.get('profile') || '';

  const [loading, setLoading] = useState(true);
  const [myProfiles, setMyProfiles] = useState<ProfileItem[]>([]);
  const [requests, setRequests] = useState<UpgradeRequestItem[]>([]);

  // Selection vs Checkout state
  const [selectedPlan, setSelectedPlan] = useState<PlanConfig | null>(null);
  const [selectedDuration, setSelectedDuration] = useState<10 | 20 | 30>(10);
  const [paymentSelection, setPaymentSelection] = useState<PaymentSelection>({
    group: 'crypto_btc',
    addressType: 'default',
  });
  const [submitting, setSubmitting] = useState(false);
  const [generatedInvoice, setGeneratedInvoice] = useState<{
    requestId: string;
    methodLabel: string;
    amountEur: number;
    durationDays: number;
    tierTitle: string;
  } | null>(null);

  // Help & Secondary Modals
  const [comparisonOpen, setComparisonOpen] = useState(false);
  const [lightningInfoOpen, setLightningInfoOpen] = useState(false);
  const [topupModalOpen, setTopupModalOpen] = useState(false);
  const [topupAmount, setTopupAmount] = useState<number>(100);
  const [problemModalOpen, setProblemModalOpen] = useState(false);
  const [problemNote, setProblemNote] = useState('');

  const availableBalanceEur = 0;

  const loadUpgradeData = useCallback(async () => {
    if (!firebaseUser) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [ownerData, reqData] = await Promise.all([
        fetchOwnerListings(firebaseUser.uid),
        fetchOwnerUpgradeRequests(firebaseUser.uid),
      ]);
      setMyProfiles(ownerData.profiles);
      setRequests(reqData);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to load upgrade options.', 'error');
    } finally {
      setLoading(false);
    }
  }, [firebaseUser, notify]);

  useEffect(() => {
    if (authReady) {
      void loadUpgradeData();
    }
  }, [authReady, loadUpgradeData]);

  const activeProfile = useMemo(() => {
    const targetId = paramProfileId || queryProfileId;
    if (targetId) {
      const match = myProfiles.find((p) => p.id === targetId);
      if (match) return match;
    }
    return myProfiles[0] || null;
  }, [myProfiles, paramProfileId, queryProfileId]);

  useEffect(() => {
    document.title = activeProfile
      ? `Upgrade for ${activeProfile.displayName} in ${activeProfile.cityName} — SereneSpace`
      : 'Upgrade Listing Plan — SereneSpace';
  }, [activeProfile]);

  const currentTier: PlanTier =
    activeProfile?.planTier || (activeProfile?.featured ? 'vip' : 'free');

  const previewPhotos = useMemo(() => {
    const owned = activeProfile?.photos || [];
    const fallbacks = CURATED_STUDIO_PORTRAITS.map((p) => p.url);
    const merged = [...owned];
    for (const f of fallbacks) {
      if (merged.length >= 4) break;
      if (!merged.includes(f)) merged.push(f);
    }
    return merged.slice(0, 4);
  }, [activeProfile]);

  const openCheckoutScreen = (plan: PlanConfig) => {
    setSelectedPlan(plan);
    setSelectedDuration(plan.durations[0].days);
    setPaymentSelection({ group: 'crypto_btc', addressType: 'default' });
    setGeneratedInvoice(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const getPaymentDescriptor = (sel: PaymentSelection): { method: string; detail: string } => {
    switch (sel.group) {
      case 'balance':
        return { method: 'Account Balance', detail: `Available balance €${availableBalanceEur}` };
      case 'crypto_btc':
        return {
          method: 'Crypto · Bitcoin',
          detail: sel.addressType === 'legacy' ? 'legacy (3xxxx...) · 10% bonus' : 'default (bc1xxxx...) · 10% bonus',
        };
      case 'crypto_lightning':
        return { method: 'Crypto · Lightning Network', detail: 'Instant BTC Lightning · 10% bonus' };
      case 'crypto_tron':
        return { method: 'Crypto · Tron USDT', detail: 'TRC-20 USDT · 10% bonus' };
      case 'card':
        return { method: 'Credit/Debit Card', detail: sel.gateway };
      case 'local':
        return { method: 'Local Payment', detail: sel.provider };
    }
  };

  const handleCheckoutSubmit = async (overrideSel?: PaymentSelection) => {
    if (!firebaseUser || !activeProfile || !selectedPlan) return;
    const chosenDur =
      selectedPlan.durations.find((d) => d.days === selectedDuration) || selectedPlan.durations[0];
    const activeSel = overrideSel || paymentSelection;
    const descriptor = getPaymentDescriptor(activeSel);

    if (activeSel.group === 'balance' && availableBalanceEur < chosenDur.priceEur) {
      setTopupModalOpen(true);
      notify('Available account balance is lower than the selected plan total. Please purchase account balance or choose another method.', 'info');
      return;
    }

    setSubmitting(true);
    try {
      const reqId = await submitUpgradeRequest({
        requesterUid: firebaseUser.uid,
        profileId: activeProfile.id,
        profileName: activeProfile.displayName,
        cityName: activeProfile.cityName,
        tier: selectedPlan.id,
        durationDays: chosenDur.days,
        priceEur: chosenDur.priceEur,
        paymentMethod: descriptor.method,
        paymentDetail: descriptor.detail,
        note: `${descriptor.method} (${descriptor.detail})`,
      });
      setGeneratedInvoice({
        requestId: reqId,
        methodLabel: `${descriptor.method} · ${descriptor.detail}`,
        amountEur: chosenDur.priceEur,
        durationDays: chosenDur.days,
        tierTitle: selectedPlan.title,
      });
      await loadUpgradeData();
      notify(
        `${selectedPlan.title} checkout order (${reqId}) created for €${chosenDur.priceEur}.`,
        'success'
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to submit upgrade checkout.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (!authReady || loading) {
    return (
      <div className="bg-[#1B1B1B] min-h-[70vh] py-20 text-center text-sm text-[#B3B3B3]">
        Loading upgrade options...
      </div>
    );
  }

  if (!firebaseUser) {
    return (
      <div className="bg-[#1B1B1B] min-h-[70vh] py-16 px-4">
        <div className="max-w-xl mx-auto bg-[#232323] border border-[#343434] rounded p-8 text-center space-y-4">
          <h1 className="font-display text-3xl font-semibold text-white">Upgrade Listing Plan</h1>
          <p className="text-sm text-[#B3B3B3]">
            Sign in to view upgrade tiers and promote your profile.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link
              to="/auth?redirect=/upgrade"
              className="px-5 py-2.5 bg-[#E5A910] hover:bg-[#F2B705] text-[#141414] rounded text-xs font-semibold"
            >
              Sign in or Register
            </Link>
            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              className="px-5 py-2.5 border border-[#3A3A3A] text-white rounded text-xs cursor-pointer"
            >
              Continue with Google
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!activeProfile) {
    return (
      <div className="bg-[#1B1B1B] min-h-[70vh] py-16 px-4">
        <div className="max-w-xl mx-auto bg-[#232323] border border-[#343434] rounded p-8 text-center space-y-4">
          <h1 className="font-display text-3xl font-semibold text-white">No Profile Found</h1>
          <p className="text-sm text-[#B3B3B3]">
            Create a profile listing first before selecting a promotion tier.
          </p>
          <Link
            to="/add-profile"
            className="inline-block px-5 py-2.5 bg-[#E5A910] hover:bg-[#F2B705] text-[#141414] rounded text-xs font-semibold"
          >
            Add your profile
          </Link>
        </div>
      </div>
    );
  }

  const pendingForProfile = requests.filter(
    (r) => r.profileId === activeProfile.id && r.status === 'pending'
  );

  const chosenDurationObj = selectedPlan
    ? selectedPlan.durations.find((d) => d.days === selectedDuration) || selectedPlan.durations[0]
    : null;

  return (
    <div className="bg-[#1B1B1B] min-h-screen pb-16">
      {/* Top Contextual Sub-Bar (< | Upgrade for Name in City | Free) */}
      <div className="bg-[#232323] border-b border-[#333333]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-12 flex items-center justify-between gap-4">
          {selectedPlan ? (
            <button
              type="button"
              onClick={() => {
                setSelectedPlan(null);
                setGeneratedInvoice(null);
              }}
              aria-label="Back to upgrade plan selection"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#E5A910] hover:underline shrink-0 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Back</span>
            </button>
          ) : (
            <Link
              to={`/dashboard?profile=${encodeURIComponent(activeProfile.id)}`}
              aria-label="Back to listings panel"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#E5A910] hover:underline shrink-0"
            >
              <ChevronLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Back</span>
            </Link>
          )}

          <div className="flex items-center gap-2.5 truncate">
            <h1 className="text-sm sm:text-base font-semibold text-white truncate">
              Upgrade for {activeProfile.displayName} in {activeProfile.cityName}
            </h1>
            <span className="px-2 py-0.5 bg-[#E5E5E5] text-[#141414] rounded-[3px] text-[11px] font-semibold shrink-0">
              {TIER_LABELS[currentTier]}
            </span>
          </div>

          <span className="w-8 sm:w-12" aria-hidden="true" />
        </div>
      </div>

      {/* VIEW A: 3-TIER PLAN SELECTION */}
      {!selectedPlan && (
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-7 space-y-8">
          <div className="max-w-2xl mx-auto lg:mx-0 space-y-2.5">
            <p className="text-base sm:text-lg font-semibold text-white leading-snug">
              You are currently using{' '}
              <span className="inline-block px-2 py-0.5 bg-[#E5E5E5] text-[#141414] rounded-[3px] text-xs font-bold align-middle mx-0.5">
                {TIER_LABELS[currentTier]}
              </span>{' '}
              plan. Upgrade to get more enquiries!
            </p>
            <p className="text-sm text-[#D4D4D4] leading-relaxed">
              Free listings may have limited visibility to ensure the fairest distribution of
              enquiries between free profiles.
            </p>
          </div>

          {pendingForProfile.length > 0 && (
            <div className="bg-[#2A220D] border border-[#CA8A04] rounded p-4 flex flex-wrap items-center justify-between gap-3 text-xs text-[#FDE68A]">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 shrink-0 text-[#F2B705]" />
                <span>
                  Pending upgrade request:{' '}
                  <strong className="uppercase">{pendingForProfile[0].tier}</strong> (
                  {pendingForProfile[0].durationDays} days · &euro;{pendingForProfile[0].priceEur}
                  {pendingForProfile[0].paymentMethod
                    ? ` · ${pendingForProfile[0].paymentMethod}`
                    : ''}
                  ) awaiting activation.
                </span>
              </div>
              <span className="font-semibold text-[#F2B705]">Pending Review</span>
            </div>
          )}

          {/* 3 Upgrade Plan Cards (VIP -> Featured -> Basic) */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
            {PLAN_CONFIGS.map((plan) => {
              const isCurrent = currentTier === plan.id;
              const hasPending = pendingForProfile.some((r) => r.tier === plan.id);

              return (
                <div
                  key={plan.id}
                  className={`bg-[#232323] border rounded-lg p-6 sm:p-7 flex flex-col items-center justify-between text-center gap-5 ${
                    plan.id === 'vip' ? 'border-[#524318]' : 'border-[#343434]'
                  }`}
                >
                  <div className="w-full space-y-4">
                    <h2 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
                      {plan.title}
                    </h2>

                    <div className="bg-[#080808] border border-[#2C2C2C] rounded p-4">
                      <p className="text-xs font-medium text-white mb-2.5 truncate">
                        {activeProfile.displayName}
                      </p>

                      {plan.sideThumbs > 0 ? (
                        <div className="flex items-start justify-center gap-2">
                          <div className="w-32 h-32 sm:w-36 sm:h-36 bg-[#171717] border border-[#2E2E2E] overflow-hidden shrink-0">
                            <SafeImage
                              src={previewPhotos[0]}
                              alt={`${activeProfile.displayName} ${plan.title} preview`}
                              fallbackTitle={activeProfile.displayName}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="flex flex-col gap-1.5 shrink-0">
                            {Array.from({ length: plan.sideThumbs }).map((_, idx) => (
                              <div
                                key={idx}
                                className="w-10 h-10 bg-[#171717] border border-[#2E2E2E] overflow-hidden"
                              >
                                <SafeImage
                                  src={previewPhotos[idx + 1] || previewPhotos[0]}
                                  alt={`Thumbnail ${idx + 1}`}
                                  fallbackTitle={activeProfile.displayName}
                                  className="w-full h-full object-cover"
                                />
                              </div>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <div className="flex justify-center">
                          <div className="w-32 h-32 sm:w-36 sm:h-36 bg-[#171717] border border-[#2E2E2E] overflow-hidden">
                            <SafeImage
                              src={previewPhotos[0]}
                              alt={`${activeProfile.displayName} Basic preview`}
                              fallbackTitle={activeProfile.displayName}
                              className="w-full h-full object-cover"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <p className="text-base sm:text-lg text-[#E5E5E5]">{plan.tagline}</p>
                    <p className="text-xl sm:text-2xl font-bold text-white font-mono-tabular">
                      from &euro;{plan.startingPriceEur}
                    </p>
                  </div>

                  <div className="pt-1">
                    {isCurrent ? (
                      <span className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#122618] border border-[#166534] text-[#86EFAC] rounded text-sm font-semibold">
                        <CheckCircle2 className="w-4 h-4" />
                        Active Plan
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => openCheckoutScreen(plan)}
                        className="inline-flex items-center gap-1.5 px-6 py-2.5 bg-[#E5A910] hover:bg-[#F2B705] text-[#141414] rounded text-sm sm:text-base font-semibold transition-colors cursor-pointer"
                      >
                        <span>{hasPending ? 'Update Request' : 'Upgrade'}</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <p className="text-center text-sm text-[#D4D4D4] pt-2">
            To find out more about the different upgrade options{' '}
            <button
              type="button"
              onClick={() => setComparisonOpen(true)}
              className="text-[#E5A910] hover:underline font-medium cursor-pointer"
            >
              click here
            </button>
            .
          </p>
        </div>
      )}

      {/* VIEW B: PLAN CHECKOUT & PAYMENT SCREEN (matching user screenshots) */}
      {selectedPlan && chosenDurationObj && (
        <div className="max-w-lg mx-auto px-4 pt-6 space-y-6">
          {/* Generated Invoice / Request Confirmation Box */}
          {generatedInvoice && (
            <div className="bg-[#122618] border border-[#22C55E] rounded p-5 space-y-3 text-xs text-[#DCFCE7]">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2 text-sm font-bold text-white">
                  <CheckCircle2 className="w-5 h-5 text-[#22C55E] shrink-0" />
                  <span>
                    {generatedInvoice.tierTitle} Upgrade Checkout Submitted
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setGeneratedInvoice(null)}
                  className="text-[#86EFAC] hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-[#BBF7D0] leading-relaxed">
                Order reference{' '}
                <strong className="text-white font-mono">{generatedInvoice.requestId}</strong> has
                been logged for{' '}
                <strong>
                  {generatedInvoice.durationDays} days (&euro;{generatedInvoice.amountEur})
                </strong>{' '}
                via <strong>{generatedInvoice.methodLabel}</strong>. Moderation &amp; billing
                verification will activate your tier shortly.
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard?.writeText(generatedInvoice.requestId);
                    notify('Order reference copied.', 'success');
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#1B3A24] border border-[#22C55E]/50 text-white rounded cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Reference</span>
                </button>
                <Link
                  to={`/dashboard?profile=${encodeURIComponent(activeProfile.id)}`}
                  className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#E5A910] text-[#141414] font-semibold rounded"
                >
                  <span>Return to Listings Panel</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          )}

          {/* CARD 1: Plan Duration Selection */}
          <div className="bg-[#232323] border border-[#343434] rounded p-5 space-y-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-xl font-bold text-white">{selectedPlan.title} profile</h2>
              <button
                type="button"
                onClick={() => {
                  setSelectedPlan(null);
                  setGeneratedInvoice(null);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#E5A910] hover:bg-[#F2B705] text-[#141414] rounded text-xs sm:text-sm font-semibold cursor-pointer shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to selection</span>
              </button>
            </div>

            <div className="space-y-3.5">
              {selectedPlan.durations.map((dur) => {
                const isSelected = selectedDuration === dur.days;
                return (
                  <button
                    key={dur.days}
                    type="button"
                    onClick={() => setSelectedDuration(dur.days)}
                    className="w-full flex items-center gap-3 text-left cursor-pointer group"
                  >
                    <RadioDot checked={isSelected} />
                    <span className="text-base text-white group-hover:text-[#F2B705] transition-colors">
                      {dur.label}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex justify-end pt-1">
              <p className="text-base font-medium text-[#D4D4D4]">
                Total:{' '}
                <span className="text-lg font-bold text-white font-mono-tabular">
                  &euro; {chosenDurationObj.priceEur}
                </span>
              </p>
            </div>
          </div>

          {/* CARD 2: Account Balance */}
          <div className="bg-[#232323] border border-[#343434] rounded p-5 space-y-4">
            <h2 className="text-xl font-bold text-white">Account Balance</h2>
            <div
              onClick={() => setPaymentSelection({ group: 'balance' })}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setPaymentSelection({ group: 'balance' });
                }
              }}
              className={`border rounded p-4 space-y-2.5 cursor-pointer transition-colors ${
                paymentSelection.group === 'balance'
                  ? 'border-[#F2B705] bg-[#29261E]'
                  : 'border-[#3D3D3D] bg-[#262626] hover:border-[#555555]'
              }`}
            >
              <div className="flex items-center gap-3">
                <RadioDot checked={paymentSelection.group === 'balance'} />
                <span className="text-base font-semibold text-white">
                  Available balance &euro;{availableBalanceEur}
                </span>
              </div>
              <div className="pl-8">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setTopupModalOpen(true);
                  }}
                  className="text-sm sm:text-base font-semibold text-[#E5A910] hover:underline cursor-pointer"
                >
                  Purchase account balance
                </button>
              </div>
              {paymentSelection.group === 'balance' && (
                <div className="pl-8 pt-2">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      void handleCheckoutSubmit({ group: 'balance' });
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#E5A910] hover:bg-[#F2B705] text-[#141414] rounded text-xs font-semibold cursor-pointer"
                  >
                    <span>
                      {availableBalanceEur >= chosenDurationObj.priceEur
                        ? `Pay €${chosenDurationObj.priceEur} from Balance`
                        : 'Top Up Account Balance'}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* CARD 3: Crypto (Purple/Indigo Gradient Card) */}
          <div className="rounded p-5 space-y-4 bg-gradient-to-br from-[#5E4EE8] via-[#5142D6] to-[#4334C2] shadow-xl">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-2xl font-bold text-white">Crypto</h2>
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full border border-[#F2B705] text-[#F2B705] text-xs sm:text-sm font-semibold">
                <span>Get 10% bonus!</span>
                <Gift className="w-4 h-4" />
              </span>
            </div>

            {/* Bitcoin Option */}
            <div
              onClick={() =>
                setPaymentSelection({
                  group: 'crypto_btc',
                  addressType:
                    paymentSelection.group === 'crypto_btc'
                      ? paymentSelection.addressType
                      : 'default',
                })
              }
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setPaymentSelection({ group: 'crypto_btc', addressType: 'default' });
                }
              }}
              className={`rounded border p-4 space-y-3 cursor-pointer transition-colors ${
                paymentSelection.group === 'crypto_btc'
                  ? 'border-[#F2B705] bg-white/5'
                  : 'border-white/25 bg-white/[0.03] hover:border-white/50'
              }`}
            >
              <div className="flex items-center gap-3">
                <RadioDot
                  checked={paymentSelection.group === 'crypto_btc'}
                  ringColor="border-white/75"
                />
                <span className="text-lg font-bold text-white">Bitcoin</span>
                <span className="w-6 h-6 rounded-full bg-[#F7931A] text-white text-xs font-extrabold inline-flex items-center justify-center">
                  &#8383;
                </span>
              </div>

              <div className="pl-2 space-y-2.5 text-sm text-white/95">
                <p className="text-xs sm:text-sm text-white/90 leading-snug">
                  If the address is not accepted by your wallet, select &quot;legacy&quot; below
                </p>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setPaymentSelection({ group: 'crypto_btc', addressType: 'default' });
                  }}
                  className="flex items-center gap-2.5 cursor-pointer"
                >
                  <RadioDot
                    checked={
                      paymentSelection.group === 'crypto_btc' &&
                      paymentSelection.addressType === 'default'
                    }
                    ringColor="border-white/75"
                  />
                  <span className="text-sm sm:text-base font-medium text-white">
                    default <span className="text-white/80 font-mono text-xs sm:text-sm">(bc1xxxx...)</span>
                  </span>
                </button>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setPaymentSelection({ group: 'crypto_btc', addressType: 'legacy' });
                  }}
                  className="flex items-center gap-2.5 cursor-pointer"
                >
                  <RadioDot
                    checked={
                      paymentSelection.group === 'crypto_btc' &&
                      paymentSelection.addressType === 'legacy'
                    }
                    ringColor="border-white/75"
                  />
                  <span className="text-sm sm:text-base font-medium text-white">
                    legacy <span className="text-white/80 font-mono text-xs sm:text-sm">(3xxxx...)</span>
                  </span>
                </button>
              </div>
            </div>

            {/* Lightning Network Option */}
            <div
              onClick={() => setPaymentSelection({ group: 'crypto_lightning' })}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setPaymentSelection({ group: 'crypto_lightning' });
                }
              }}
              className={`rounded border p-4 space-y-2 cursor-pointer transition-colors ${
                paymentSelection.group === 'crypto_lightning'
                  ? 'border-[#F2B705] bg-white/5'
                  : 'border-white/25 bg-white/[0.03] hover:border-white/50'
              }`}
            >
              <div className="flex items-center gap-2.5 flex-wrap">
                <RadioDot
                  checked={paymentSelection.group === 'crypto_lightning'}
                  ringColor="border-white/75"
                />
                <span className="text-lg font-bold text-white">Lightning Network</span>
                <span className="inline-flex items-center -space-x-1">
                  <span className="w-6 h-6 rounded-full bg-[#F7931A] text-white text-xs font-extrabold inline-flex items-center justify-center">
                    &#8383;
                  </span>
                  <span className="w-6 h-6 rounded-full bg-white text-[#5B4CE6] inline-flex items-center justify-center">
                    <Zap className="w-3.5 h-3.5 fill-current" />
                  </span>
                </span>
              </div>

              <p className="text-xs sm:text-sm text-white/90 leading-snug">
                The Lightning Network is a cheaper and faster method for Bitcoin payments.
              </p>

              <div className="flex flex-col items-start gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setLightningInfoOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#F2B705] hover:underline cursor-pointer"
                >
                  <span>How does it work</span>
                  <HelpCircle className="w-4 h-4 fill-[#F2B705] text-[#4A3BC9]" />
                </button>

                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-[#22C55E] text-white text-[11px] font-bold tracking-wide">
                  <Check className="w-3 h-3 stroke-[3]" />
                  <span>RECENTLY FIXED</span>
                </span>
              </div>
            </div>

            {/* Tron USDT Option */}
            <div
              onClick={() => setPaymentSelection({ group: 'crypto_tron' })}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setPaymentSelection({ group: 'crypto_tron' });
                }
              }}
              className={`rounded border p-4 cursor-pointer transition-colors ${
                paymentSelection.group === 'crypto_tron'
                  ? 'border-[#F2B705] bg-white/5'
                  : 'border-white/25 bg-white/[0.03] hover:border-white/50'
              }`}
            >
              <div className="flex items-center gap-3">
                <RadioDot
                  checked={paymentSelection.group === 'crypto_tron'}
                  ringColor="border-white/75"
                />
                <span className="text-lg font-bold text-white">Tron USDT</span>
                <span className="relative w-6 h-6 rounded-full bg-[#26A17B] text-white text-xs font-extrabold inline-flex items-center justify-center">
                  &#8366;
                  <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-[#EF4444] border border-[#5142D6]" />
                </span>
              </div>
            </div>

            {/* Generate address CTA */}
            <div className="pt-2 flex flex-col items-center gap-2.5">
              <button
                type="button"
                disabled={submitting}
                onClick={() => {
                  const cryptoSel =
                    paymentSelection.group.startsWith('crypto_')
                      ? paymentSelection
                      : ({ group: 'crypto_btc', addressType: 'default' } as PaymentSelection);
                  setPaymentSelection(cryptoSel);
                  void handleCheckoutSubmit(cryptoSel);
                }}
                className="px-6 py-3 bg-[#E5A910] hover:bg-[#F2B705] text-[#141414] font-semibold rounded text-sm sm:text-base shadow disabled:opacity-60 cursor-pointer"
              >
                {submitting && paymentSelection.group.startsWith('crypto_')
                  ? 'Generating address...'
                  : `Generate address for €${chosenDurationObj.priceEur}`}
              </button>
              <p className="text-xs text-white/80">
                Powered by <span className="text-[#F2B705] font-medium">Coinvert.org</span>
              </p>
            </div>
          </div>

          {/* CARD 4: Credit/Debit Card */}
          <div className="bg-[#232323] border border-[#343434] rounded p-5 space-y-4">
            <div className="flex items-center gap-2.5">
              <h2 className="text-xl font-bold text-white">Credit/Debit Card</h2>
              <CreditCard className="w-6 h-6 text-white" />
            </div>

            {(['Primary gateway', 'Secondary gateway'] as const).map((gateway) => {
              const isSelected =
                paymentSelection.group === 'card' && paymentSelection.gateway === gateway;
              return (
                <button
                  key={gateway}
                  type="button"
                  onClick={() => setPaymentSelection({ group: 'card', gateway })}
                  className={`w-full border rounded p-4 flex items-center justify-between gap-3 text-left cursor-pointer transition-colors ${
                    isSelected
                      ? 'border-[#F2B705] bg-[#29261E]'
                      : 'border-[#3D3D3D] bg-[#262626] hover:border-[#555555]'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <RadioDot checked={isSelected} />
                    <span className="text-base font-semibold text-white">{gateway}</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="inline-flex items-center -space-x-2">
                      <span className="w-4 h-4 rounded-full bg-[#EB001B]" />
                      <span className="w-4 h-4 rounded-full bg-[#F79E1B]/90" />
                    </span>
                    <span className="text-xs font-extrabold italic tracking-tight text-white">
                      VISA
                    </span>
                  </div>
                </button>
              );
            })}

            {paymentSelection.group === 'card' && (
              <div className="pt-1 flex justify-center">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void handleCheckoutSubmit()}
                  className="inline-flex items-center gap-1.5 px-6 py-2.5 bg-[#E5A910] hover:bg-[#F2B705] text-[#141414] rounded text-sm font-semibold disabled:opacity-60 cursor-pointer"
                >
                  <span>
                    {submitting
                      ? 'Submitting...'
                      : `Pay €${chosenDurationObj.priceEur} (${paymentSelection.gateway})`}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          {/* CARD 5: Local payment methods */}
          <div className="bg-[#232323] border border-[#343434] rounded p-5 space-y-4">
            <h2 className="text-xl font-bold text-white">Local payment methods</h2>

            <div className="grid grid-cols-2 gap-3">
              {LOCAL_PROVIDERS.map((provider) => {
                const isSelected =
                  paymentSelection.group === 'local' && paymentSelection.provider === provider;
                return (
                  <button
                    key={provider}
                    type="button"
                    onClick={() => setPaymentSelection({ group: 'local', provider })}
                    className={`border rounded p-3.5 min-h-[76px] flex items-center gap-3 cursor-pointer transition-colors ${
                      isSelected
                        ? 'border-[#F2B705] bg-[#29261E]'
                        : 'border-[#3D3D3D] bg-[#262626] hover:border-[#555555]'
                    }`}
                  >
                    <RadioDot checked={isSelected} />
                    <div className="flex-1 flex items-center justify-center">
                      <LocalProviderLogo id={provider} />
                    </div>
                  </button>
                );
              })}
            </div>

            {paymentSelection.group === 'local' && (
              <div className="pt-1 flex justify-center">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void handleCheckoutSubmit()}
                  className="inline-flex items-center gap-1.5 px-6 py-2.5 bg-[#E5A910] hover:bg-[#F2B705] text-[#141414] rounded text-sm font-semibold disabled:opacity-60 cursor-pointer"
                >
                  <span>
                    {submitting
                      ? 'Submitting...'
                      : `Continue with ${paymentSelection.provider} (€${chosenDurationObj.priceEur})`}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          {/* Bottom Help & Account Balance Links */}
          <div className="pt-2 space-y-5">
            <div className="space-y-1">
              <h3 className="text-lg font-bold text-white">Problems paying?</h3>
              <button
                type="button"
                onClick={() => setProblemModalOpen(true)}
                className="text-sm sm:text-base text-[#E5A910] hover:underline font-medium cursor-pointer"
              >
                Please let us know
              </button>
            </div>

            <div className="space-y-1">
              <h3 className="text-lg font-bold text-white">See also</h3>
              <button
                type="button"
                onClick={() => setTopupModalOpen(true)}
                className="text-sm sm:text-base text-[#E5A910] hover:underline font-medium cursor-pointer"
              >
                Purchase account balance
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Compare Upgrade Options */}
      {comparisonOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-2xl bg-[#232323] border border-[#3F3F3F] rounded-md p-6 space-y-4 shadow-2xl max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#343434] pb-3">
              <h3 className="text-lg font-semibold text-white">Compare Upgrade Plans</h3>
              <button
                type="button"
                onClick={() => setComparisonOpen(false)}
                className="text-[#9E9E9E] hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-[#383838] text-[#B3B3B3]">
                    <th className="py-2.5 pr-4">Feature</th>
                    <th className="py-2.5 px-3">Free</th>
                    <th className="py-2.5 px-3">Basic (&euro;33+)</th>
                    <th className="py-2.5 px-3">Featured (&euro;60+)</th>
                    <th className="py-2.5 pl-3 text-[#F2B705]">VIP (&euro;100+)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#2E2E2E] text-[#E5E5E5]">
                  <tr>
                    <td className="py-2.5 pr-4 text-[#B3B3B3]">Search Card Photos</td>
                    <td className="py-2.5 px-3">1 photo</td>
                    <td className="py-2.5 px-3">1 photo</td>
                    <td className="py-2.5 px-3">1 + 2 thumbs</td>
                    <td className="py-2.5 pl-3 text-[#F2B705] font-semibold">1 + 3 thumbs</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 text-[#B3B3B3]">Enquiry Distribution</td>
                    <td className="py-2.5 px-3">Shared rotation</td>
                    <td className="py-2.5 px-3">Unlimited</td>
                    <td className="py-2.5 px-3">Unlimited</td>
                    <td className="py-2.5 pl-3 text-[#F2B705] font-semibold">Unlimited</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 text-[#B3B3B3]">Directory Ranking</td>
                    <td className="py-2.5 px-3">Standard</td>
                    <td className="py-2.5 px-3">Standard+</td>
                    <td className="py-2.5 px-3">Promoted</td>
                    <td className="py-2.5 pl-3 text-[#F2B705] font-semibold">Top Exposure</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setComparisonOpen(false)}
                className="px-5 py-2 bg-[#E5A910] text-[#141414] rounded text-xs font-semibold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Lightning Network Explainer */}
      {lightningInfoOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md bg-[#232323] border border-[#3F3F3F] rounded-md p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#343434] pb-3">
              <h3 className="text-base font-semibold text-white flex items-center gap-2">
                <Zap className="w-4 h-4 text-[#F2B705]" />
                <span>How Bitcoin Lightning Works</span>
              </h3>
              <button
                type="button"
                onClick={() => setLightningInfoOpen(false)}
                className="text-[#9E9E9E] hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-[#D4D4D4] leading-relaxed">
              The Bitcoin Lightning Network settles transactions in seconds with minimal network
              fees using a BOLT11 invoice. Crypto payments also receive an automatic 10% promotional
              credit bonus on checkout.
            </p>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setLightningInfoOpen(false)}
                className="px-4 py-2 bg-[#E5A910] text-[#141414] rounded text-xs font-semibold cursor-pointer"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Purchase Account Balance */}
      {topupModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md bg-[#232323] border border-[#3F3F3F] rounded-md p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#343434] pb-3">
              <h3 className="text-base font-semibold text-white">Purchase Account Balance</h3>
              <button
                type="button"
                onClick={() => setTopupModalOpen(false)}
                className="text-[#9E9E9E] hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-[#B3B3B3]">
              Pre-load EUR credit into your advertiser wallet to pay instantly for upgrades, Top
              Spots, and 1-hour boosts.
            </p>
            <div className="grid grid-cols-4 gap-2">
              {[50, 100, 200, 500].map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => setTopupAmount(amt)}
                  className={`py-2.5 rounded border text-xs font-bold cursor-pointer ${
                    topupAmount === amt
                      ? 'border-[#F2B705] bg-[#2D2614] text-white'
                      : 'border-[#3A3A3A] bg-[#1B1B1B] text-[#B3B3B3]'
                  }`}
                >
                  &euro;{amt}
                </button>
              ))}
            </div>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setTopupModalOpen(false)}
                className="px-4 py-2 border border-[#444444] text-[#D4D4D4] rounded text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setTopupModalOpen(false);
                  notify(`Selected €${topupAmount} account balance top-up. Choose Crypto, Card, or Local payment below to fund your wallet.`, 'info');
                }}
                className="px-4 py-2 bg-[#E5A910] text-[#141414] rounded text-xs font-semibold cursor-pointer"
              >
                Continue (&euro;{topupAmount})
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Problems Paying */}
      {problemModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md bg-[#232323] border border-[#3F3F3F] rounded-md p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#343434] pb-3">
              <h3 className="text-base font-semibold text-white">Problems Paying?</h3>
              <button
                type="button"
                onClick={() => setProblemModalOpen(false)}
                className="text-[#9E9E9E] hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-[#B3B3B3]">
              Describe any issue with Crypto, Card gateways, or Local mobile payments so our billing
              support desk can assist you.
            </p>
            <textarea
              rows={3}
              maxLength={300}
              value={problemNote}
              onChange={(e) => setProblemNote(e.target.value)}
              placeholder="Gateway name, country, or transaction issue..."
              className="w-full p-2.5 bg-[#1B1B1B] border border-[#3A3A3A] text-white rounded text-xs focus:outline-none focus:border-[#F2B705]"
            />
            <div className="flex items-center justify-between gap-3">
              <Link
                to="/contact"
                onClick={() => setProblemModalOpen(false)}
                className="text-xs text-[#E5A910] hover:underline"
              >
                Open Billing Support Page
              </Link>
              <button
                type="button"
                onClick={async () => {
                  const clean = problemNote.trim();
                  if (clean.length < 10) {
                    notify('Please enter at least 10 characters describing the payment issue.', 'error');
                    return;
                  }
                  try {
                    if (firebaseUser && firebaseUser.emailVerified && activeProfile) {
                      await submitSafetyReport({
                        reporterUid: firebaseUser.uid,
                        targetType: 'profile',
                        targetId: activeProfile.id,
                        targetLabel: `Billing Support: ${activeProfile.displayName}`.slice(0, 120),
                        reason: 'other',
                        details: `Checkout issue (${selectedPlan?.title || 'plan'}): ${clean}`.slice(0, 1000),
                      });
                    }
                    setProblemModalOpen(false);
                    setProblemNote('');
                    notify('Billing support note sent to our admin desk.', 'success');
                  } catch (err) {
                    notify(
                      err instanceof Error ? err.message : 'Unable to send billing support note.',
                      'error'
                    );
                  }
                }}
                className="px-4 py-2 bg-[#E5A910] text-[#141414] rounded text-xs font-semibold cursor-pointer"
              >
                Send Note
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
