import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  ExternalLink,
  EyeOff,
  Flag,
  Globe,
  HelpCircle,
  Maximize2,
  MessageSquare,
  Pencil,
  Phone,
  Send,
  ShieldCheck,
  Star,
  Video,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getEffectiveGender } from '../lib/filters';
import { submitProfileInquiry, submitReview } from '../services/directoryService';
import { ProfileCard } from '../components/ProfileCard';
import { ReportModal } from '../components/ReportModal';
import { SafeImage } from '../components/SafeImage';

interface ProfileQuestion {
  id: string;
  authorName: string;
  question: string;
  answer?: string;
  createdAt: string;
}

const USD_RATES: Record<string, number> = {
  USD: 1,
  AED: 0.2723,
  QAR: 0.2747,
  SAR: 0.2666,
  JOD: 1.41,
  KWD: 3.25,
  BHD: 2.65,
  OMR: 2.6,
  EUR: 1.08,
  CHF: 1.13,
  GBP: 1.27,
  PLN: 0.244,
  RON: 0.217,
  GEL: 0.37,
  AZN: 0.588,
  ILS: 0.295,
  BSD: 1,
  KYD: 1.2,
  MYR: 0.23,
  CZK: 0.043,
  HUF: 0.0028,
  TRY: 0.029,
  IDR: 0.000063,
  PHP: 0.017,
  KRW: 0.00072,
  HKD: 0.128,
  VND: 0.000039,
  SEK: 0.095,
  NOK: 0.093,
  DKK: 0.145,
  RUB: 0.0103,
  UAH: 0.024,
  BRL: 0.175,
  COP: 0.00023,
  MXN: 0.05,
  MAD: 0.1,
  ZAR: 0.055,
  KES: 0.0077,
  JPY: 0.0067,
  AUD: 0.65,
  NZD: 0.59,
  CAD: 0.73,
  INR: 0.012,
  THB: 0.029,
  SGD: 0.74,
};

function formatHourlyWithUsd(rateLabel: string): { main: string; usd: string | null } {
  const cleaned = rateLabel.replace(/\/\s*hr/i, '').trim();
  const num = Number(cleaned.replace(/[^0-9]/g, ''));
  if (!num || Number.isNaN(num)) {
    return { main: rateLabel, usd: null };
  }
  const upper = cleaned.toUpperCase();
  let code = 'USD';
  if (upper.includes('AED')) code = 'AED';
  else if (upper.includes('QAR')) code = 'QAR';
  else if (upper.includes('SAR')) code = 'SAR';
  else if (upper.includes('JOD')) code = 'JOD';
  else if (upper.includes('KWD')) code = 'KWD';
  else if (upper.includes('BHD')) code = 'BHD';
  else if (upper.includes('OMR')) code = 'OMR';
  else if (upper.includes('CHF')) code = 'CHF';
  else if (upper.includes('GBP') || upper.includes('£')) code = 'GBP';
  else if (upper.includes('EUR') || upper.includes('€')) code = 'EUR';
  else if (upper.includes('JPY') || upper.includes('¥')) code = 'JPY';
  else if (upper.includes('AUD')) code = 'AUD';
  else if (upper.includes('NZD')) code = 'NZD';
  else if (upper.includes('CAD')) code = 'CAD';
  else if (upper.includes('INR') || upper.includes('₹')) code = 'INR';
  else if (upper.includes('THB')) code = 'THB';
  else if (upper.includes('SGD')) code = 'SGD';
  else if (upper.includes('PLN')) code = 'PLN';
  else if (upper.includes('RON')) code = 'RON';
  else if (upper.includes('CZK')) code = 'CZK';
  else if (upper.includes('HUF')) code = 'HUF';
  else if (upper.includes('TRY')) code = 'TRY';
  else if (upper.includes('HKD')) code = 'HKD';
  else if (upper.includes('MYR')) code = 'MYR';

  const formattedMain = `${num.toLocaleString('en-US')} ${code}`;
  if (code === 'USD') {
    return { main: formattedMain, usd: null };
  }
  const mult = USD_RATES[code] ?? 1;
  const usdAmount = Math.round(num * mult);
  return {
    main: formattedMain,
    usd: usdAmount > 0 ? `(US$${usdAmount.toLocaleString('en-US')})` : null,
  };
}

function toEmbedUrl(raw: string): string | null {
  try {
    const parsed = new URL(raw);
    const host = parsed.hostname.toLowerCase();
    if (host.includes('vimeo.com')) {
      const id = parsed.pathname.split('/').filter(Boolean).pop();
      if (id && /^\d+$/.test(id)) return `https://player.vimeo.com/video/${id}`;
    }
    if (host.includes('dailymotion.com') || host.includes('dai.ly')) {
      const match = parsed.pathname.match(/\/video\/([a-zA-Z0-9]+)/);
      const id = match?.[1] || parsed.pathname.split('/').filter(Boolean).pop();
      if (id) return `https://www.dailymotion.com/embed/video/${id}`;
    }
  } catch {
    return null;
  }
  return null;
}

export function ProfileDetailPage() {
  const { slug = '' } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const {
    profiles,
    reviews,
    agencies,
    countries,
    selectedLocation,
    firebaseUser,
    publicUser,
    isFavorite,
    toggleFavorite,
    signInWithGoogle,
    notify,
  } = useApp();

  const profile = useMemo(
    () => profiles.find((p) => p.slug === slug || p.id === slug),
    [profiles, slug]
  );

  const profileReviews = useMemo(
    () =>
      profile
        ? reviews.filter((r) => r.profileId === profile.id || r.profileId === profile.slug)
        : [],
    [reviews, profile]
  );

  const parentAgency = useMemo(
    () =>
      profile && profile.agencyId
        ? agencies.find((a) => a.id === profile.agencyId || a.slug === profile.agencyId)
        : undefined,
    [agencies, profile]
  );

  // Determine Next profile in same city first, otherwise global directory
  const nextProfile = useMemo(() => {
    if (!profile || profiles.length <= 1) return null;
    const sameCity = profiles.filter((p) => p.citySlug === profile.citySlug);
    const pool = sameCity.length > 1 ? sameCity : profiles;
    const idx = pool.findIndex((p) => p.id === profile.id);
    if (idx === -1) return pool[0] ?? null;
    return pool[(idx + 1) % pool.length] ?? null;
  }, [profiles, profile]);

  const similarProfiles = useMemo(() => {
    if (!profile) return [];
    return profiles
      .filter(
        (p) =>
          p.id !== profile.id &&
          (p.citySlug === profile.citySlug ||
            p.categories.some((c) => profile.categories.includes(c)))
      )
      .slice(0, 3);
  }, [profiles, profile]);

  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [copiedContact, setCopiedContact] = useState(false);
  const [messageModalOpen, setMessageModalOpen] = useState(false);
  const [phoneModalOpen, setPhoneModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'reviews' | 'questions'>('reviews');
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [showQuestionForm, setShowQuestionForm] = useState(false);

  const [reportTarget, setReportTarget] = useState<{
    type: 'profile' | 'review';
    id: string;
    label: string;
  } | null>(null);

  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const [questionAuthor, setQuestionAuthor] = useState('');
  const [questionText, setQuestionText] = useState('');
  const [questionsList, setQuestionsList] = useState<ProfileQuestion[]>([]);

  const [inqSenderName, setInqSenderName] = useState('');
  const [inqContact, setInqContact] = useState('');
  const [inqTime, setInqTime] = useState('');
  const [inqMessage, setInqMessage] = useState('');
  const [submittingInquiry, setSubmittingInquiry] = useState(false);

  const tabsSectionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setActivePhotoIndex(0);
    setShowReviewForm(false);
    setShowQuestionForm(false);
    if (profile) {
      document.title = `${profile.displayName} in ${profile.cityName}, ${profile.countryName} — SereneSpace`;
      try {
        const raw = window.localStorage.getItem(`serenespace_questions_v1_${profile.id}`);
        if (raw) {
          const parsed = JSON.parse(raw);
          setQuestionsList(Array.isArray(parsed) ? parsed : []);
        } else {
          setQuestionsList([]);
        }
      } catch {
        setQuestionsList([]);
      }
    }
  }, [profile]);

  useEffect(() => {
    if (firebaseUser) {
      const name = publicUser?.displayName || firebaseUser.displayName || '';
      setInqSenderName((prev) => prev || name);
      setQuestionAuthor((prev) => prev || name);
      setInqContact((prev) => prev || firebaseUser.email || '');
    }
  }, [firebaseUser, publicUser]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxOpen(false);
        setMessageModalOpen(false);
        setPhoneModalOpen(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);

  if (!profile) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center">
        <h1 className="font-display text-3xl font-semibold text-white">Listing Not Found</h1>
        <p className="mt-2 text-sm text-[#B3B3B3]">
          This profile may be paused, under moderation review, or no longer listed.
        </p>
        <Link
          to="/search"
          className="mt-6 inline-block px-5 py-2.5 bg-[#F2B705] text-[#141414] rounded text-xs font-semibold"
        >
          Return to Directory
        </Link>
      </div>
    );
  }

  const effectiveGender = getEffectiveGender(profile);
  const backLinkLabel = (() => {
    if (profile.primaryDivision === 'Dance') {
      if (effectiveGender === 'Male') return `Male dancers in ${profile.cityName}`;
      if (effectiveGender === 'Transgender') return `Shemale dancers in ${profile.cityName}`;
      return `Female dancers in ${profile.cityName}`;
    }
    if (profile.primaryDivision === 'Wellness') {
      if (effectiveGender === 'Male') return `Male spa in ${profile.cityName}`;
      if (effectiveGender === 'Transgender') return `Shemale spa in ${profile.cityName}`;
      return `Spa service in ${profile.cityName}`;
    }
    if (effectiveGender === 'Male') return `Male escorts in ${profile.cityName}`;
    if (effectiveGender === 'Transgender') return `Shemale escorts in ${profile.cityName}`;
    return `Female escorts in ${profile.cityName}`;
  })();

  const nextButtonLabel =
    profile.primaryDivision === 'Dance'
      ? 'Next dancer'
      : profile.primaryDivision === 'Wellness'
      ? 'Next spa'
      : 'Next escort';

  const visitorCountryCode = selectedLocation?.countrySlug
    ? countries.find((c) => c.slug === selectedLocation.countrySlug)?.code
    : undefined;
  const isPhotosHiddenForVisitor = Boolean(
    visitorCountryCode && profile.hiddenCountries?.includes(visitorCountryCode)
  );

  const photos = profile.photos.length > 0 ? profile.photos : [''];
  const activePhoto = photos[activePhotoIndex] ?? photos[0];

  const rateDisplay = formatHourlyWithUsd(profile.hourlyRateLabel);
  const externalWebsite = profile.websiteUrl || profile.creatorUrl || '';

  const availabilityLabel =
    profile.availability === 'available_now'
      ? 'Available today'
      : profile.availability === 'by_appointment'
      ? 'By appointment'
      : profile.availability === 'traveling'
      ? 'Traveling'
      : 'Offline';

  const languagesFormatted =
    profile.languageLevels && profile.languageLevels.length > 0
      ? profile.languageLevels.map((l) => `${l.language} (${l.level})`).join(', ')
      : profile.languages.join(', ');

  const handleCopyContact = async () => {
    try {
      await navigator.clipboard.writeText(profile.contactPreference);
      setCopiedContact(true);
      notify('Contact details copied to clipboard.', 'success');
      setTimeout(() => setCopiedContact(false), 2500);
    } catch {
      notify(profile.contactPreference, 'info');
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) {
      await signInWithGoogle();
      return;
    }
    if (reviewTitle.trim().length < 3 || reviewComment.trim().length < 10) {
      notify('Please include a concise headline and at least 10 characters of feedback.', 'error');
      return;
    }
    setSubmittingReview(true);
    try {
      await submitReview({
        profileId: profile.id,
        profileName: profile.displayName,
        authorUid: firebaseUser.uid,
        authorName: publicUser?.displayName || firebaseUser.displayName || 'Verified Member',
        rating: reviewRating,
        title: reviewTitle.trim(),
        comment: reviewComment.trim(),
      });
      setReviewTitle('');
      setReviewComment('');
      setReviewRating(5);
      setShowReviewForm(false);
      notify('Review submitted to moderation queue. It will publish once approved.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to submit review.', 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleQuestionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = questionText.trim();
    if (cleaned.length < 5) {
      notify('Please enter at least 5 characters for your question.', 'error');
      return;
    }
    const nextItem: ProfileQuestion = {
      id: `q-${Date.now()}`,
      authorName: questionAuthor.trim() || 'Guest Visitor',
      question: cleaned,
      createdAt: new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }),
    };
    const nextList = [nextItem, ...questionsList];
    setQuestionsList(nextList);
    try {
      window.localStorage.setItem(
        `serenespace_questions_v1_${profile.id}`,
        JSON.stringify(nextList)
      );
    } catch {
      // ignore storage failure
    }
    setQuestionText('');
    setShowQuestionForm(false);
    notify(`Question posted on ${profile.displayName}'s profile.`, 'success');
  };

  const scrollToTabs = (tab: 'reviews' | 'questions', openForm: boolean) => {
    setActiveTab(tab);
    if (tab === 'reviews' && openForm) setShowReviewForm(true);
    if (tab === 'questions' && openForm) setShowQuestionForm(true);
    setTimeout(() => {
      tabsSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 40);
  };

  const saved = isFavorite(profile.id);

  // Build left and right spec rows matching the classic 2-column hairline divider layout
  const leftSpecRows: { label: string; value: React.ReactNode }[] = [
    {
      label: 'Languages',
      value: languagesFormatted || 'English',
    },
    {
      label: 'Client Focus',
      value: profile.details?.clientFocus || 'All Adults',
    },
    ...(profile.details?.bodyStyle
      ? [{ label: 'Body style', value: profile.details.bodyStyle }]
      : profile.details?.attireStyle
      ? [{ label: 'Style', value: profile.details.attireStyle }]
      : []),
    ...(profile.details?.heightCm
      ? [{ label: 'Height', value: `${profile.details.heightCm} cm` }]
      : []),
    {
      label: 'Nationality',
      value: profile.details?.nationality || 'International',
    },
    {
      label: 'City',
      value: (
        <div className="flex flex-col leading-snug">
          <Link
            to={`/country/${profile.countrySlug}/${profile.citySlug}`}
            className="text-white hover:text-[#F2B705]"
          >
            {profile.cityName}
          </Link>
          <Link
            to={`/country/${profile.countrySlug}`}
            className="text-[#D4D4D4] hover:text-[#F2B705]"
          >
            {profile.countryName}
          </Link>
        </div>
      ),
    },
  ];

  const rightSpecRows: { label: string; value: React.ReactNode }[] = [
    {
      label: 'Ethnicity',
      value: profile.details?.ethnicity || 'Cosmopolitan',
    },
    ...(profile.details?.hairColor
      ? [{ label: 'Hair color', value: profile.details.hairColor }]
      : []),
    ...(profile.details?.age
      ? [{ label: 'Age', value: String(profile.details.age) }]
      : []),
    {
      label: 'Smokes?',
      value: profile.details?.smoker ? 'Yes' : 'No',
    },
    {
      label: 'Gender',
      value: effectiveGender,
    },
    {
      label: 'Availability',
      value: availabilityLabel,
    },
    ...(parentAgency
      ? [
          {
            label: 'Agency',
            value: (
              <Link to={`/agency/${parentAgency.slug}`} className="text-[#F2B705] hover:underline">
                {parentAgency.name}
              </Link>
            ),
          },
        ]
      : []),
  ];

  return (
    <div className="bg-[#222222] text-[#F5F5F4] min-h-screen">
      {/* 1. Top Profile Sub-Header Bar: < Back | Bookmark + Title | Next > */}
      <div className="bg-[#282828] border-b border-[#3A3A3A]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <Link
            to={`/country/${profile.countrySlug}/${profile.citySlug}`}
            className="inline-flex items-center gap-1 text-xs sm:text-sm font-normal text-[#F2B705] hover:underline whitespace-nowrap shrink-0"
          >
            <ChevronLeft className="w-4 h-4 shrink-0" />
            <span>{backLinkLabel}</span>
          </Link>

          <div className="flex items-center justify-center gap-2.5 min-w-0 flex-1 px-2">
            <button
              type="button"
              onClick={() => toggleFavorite(profile.id, profile.displayName)}
              aria-pressed={saved}
              aria-label={saved ? 'Remove from saved favorites' : 'Bookmark profile'}
              title={saved ? 'Saved to favorites' : 'Bookmark profile'}
              className={`w-8 h-8 rounded-full border inline-flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                saved
                  ? 'bg-[#3C3419] border-[#F2B705] text-[#F2B705]'
                  : 'bg-[#363636] border-[#525252] text-white hover:border-[#F2B705]'
              }`}
            >
              <Bookmark className={`w-4 h-4 ${saved ? 'fill-[#F2B705]' : ''}`} />
            </button>

            <h1 className="text-base sm:text-xl font-normal text-white truncate">
              {profile.displayName}
              {profile.headline ? ` — ${profile.headline}` : ''}
            </h1>
          </div>

          {nextProfile ? (
            <button
              type="button"
              onClick={() => navigate(`/profile/${nextProfile.slug}`)}
              className="px-3 py-1.5 bg-[#3A3A3A] hover:bg-[#4A4A4A] border border-[#525252] rounded text-xs sm:text-sm font-normal text-[#F2B705] inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              <span>{nextButtonLabel}</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <div className="w-24 hidden sm:block" />
          )}
        </div>
      </div>

      {/* 2. Action Toolbar Strip: Message | Phone | Website | Ask a question | Add a review */}
      <div className="bg-[#313131] border-b border-[#404040] shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 flex flex-wrap items-center justify-center gap-3 sm:gap-6">
          <button
            type="button"
            onClick={() => setMessageModalOpen(true)}
            className="px-4 py-1.5 bg-[#4B4B4B] hover:bg-[#5A5A5A] border border-[#626262] rounded text-xs sm:text-sm font-semibold text-white inline-flex items-center gap-2 whitespace-nowrap cursor-pointer transition-colors"
          >
            <MessageSquare className="w-3.5 h-3.5 fill-white text-white" />
            <span>Message</span>
          </button>

          <button
            type="button"
            onClick={() => setPhoneModalOpen(true)}
            className="px-4 py-1.5 bg-[#4B4B4B] hover:bg-[#5A5A5A] border border-[#626262] rounded text-xs sm:text-sm font-semibold text-white inline-flex items-center gap-2 whitespace-nowrap cursor-pointer transition-colors"
          >
            <Phone className="w-3.5 h-3.5 fill-white text-white" />
            <span>Phone</span>
          </button>

          {externalWebsite ? (
            <a
              href={externalWebsite}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs sm:text-sm font-normal text-[#F2B705] hover:underline inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Globe className="w-4 h-4 text-[#D4D4D4]" />
              <span>Website</span>
            </a>
          ) : (
            <button
              type="button"
              onClick={() => setPhoneModalOpen(true)}
              className="text-xs sm:text-sm font-normal text-[#F2B705] hover:underline inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Globe className="w-4 h-4 text-[#D4D4D4]" />
              <span>Website</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => scrollToTabs('questions', true)}
            className="text-xs sm:text-sm font-normal text-[#F2B705] hover:underline inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <HelpCircle className="w-4 h-4 text-[#D4D4D4]" />
            <span>Ask a question</span>
          </button>

          <button
            type="button"
            onClick={() => scrollToTabs('reviews', true)}
            className="text-xs sm:text-sm font-normal text-[#F2B705] hover:underline inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Pencil className="w-3.5 h-3.5 text-[#D4D4D4]" />
            <span>Add a review</span>
          </button>
        </div>
      </div>

      {/* 3. Main Two-Column Profile Content */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* Left Column: Main Photo + Gallery Thumbnails */}
          <div className="md:col-span-5 lg:col-span-4 space-y-3">
            <div className="relative bg-[#181818] border border-[#A3A3A3]/70 overflow-hidden group">
              <div className="aspect-[3/4]">
                <SafeImage
                  src={activePhoto}
                  alt={`${profile.displayName} portrait`}
                  fallbackTitle={profile.displayName}
                  priority
                  className={`w-full h-full object-cover ${
                    isPhotosHiddenForVisitor ? 'blur-2xl scale-110 opacity-35' : ''
                  }`}
                />
              </div>
              {isPhotosHiddenForVisitor ? (
                <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-black/55">
                  <EyeOff className="w-8 h-8 text-[#F2B705] mb-2" />
                  <p className="text-sm font-semibold text-white">
                    Photos hidden in your selected region
                  </p>
                  <p className="mt-1 text-xs text-[#B3B3B3] max-w-xs">
                    This member restricts photo display for visitors browsing from{' '}
                    {selectedLocation?.countrySlug?.replace(/-/g, ' ')}.
                  </p>
                </div>
              ) : (
                <button
                  type="button"
                  aria-label="Open full-size gallery"
                  onClick={() => setLightboxOpen(true)}
                  className="absolute bottom-3 right-3 w-9 h-9 bg-black/75 border border-[#525252] text-[#F2B705] rounded inline-flex items-center justify-center hover:bg-black transition-colors cursor-pointer"
                >
                  <Maximize2 className="w-4 h-4" />
                </button>
              )}
            </div>

            {!isPhotosHiddenForVisitor && photos.length > 1 && (
              <div className="grid grid-cols-4 gap-2">
                {photos.map((photo, idx) => (
                  <button
                    key={`${photo}-${idx}`}
                    type="button"
                    onClick={() => setActivePhotoIndex(idx)}
                    className={`aspect-square border overflow-hidden cursor-pointer transition-opacity ${
                      idx === activePhotoIndex
                        ? 'border-[#F2B705] opacity-100'
                        : 'border-[#444444] opacity-70 hover:opacity-100'
                    }`}
                  >
                    <SafeImage
                      src={photo}
                      alt={`${profile.displayName} gallery ${idx + 1}`}
                      fallbackTitle={profile.displayName}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}

            {!isPhotosHiddenForVisitor && profile.videoUrls && profile.videoUrls.length > 0 && (
              <div className="pt-3 space-y-2.5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#F2B705] flex items-center gap-1.5">
                  <Video className="w-4 h-4" />
                  Video Showcase ({profile.videoUrls.length})
                </h3>
                {profile.videoUrls.map((vUrl, idx) => {
                  const embed = toEmbedUrl(vUrl);
                  return embed ? (
                    <div
                      key={`${vUrl}-${idx}`}
                      className="aspect-video bg-black border border-[#383838] overflow-hidden"
                    >
                      <iframe
                        src={embed}
                        title={`${profile.displayName} showcase video ${idx + 1}`}
                        className="w-full h-full"
                        allowFullScreen
                      />
                    </div>
                  ) : (
                    <a
                      key={`${vUrl}-${idx}`}
                      href={vUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between p-2.5 bg-[#1B1B1B] border border-[#383838] hover:border-[#F2B705] text-xs text-[#F2B705]"
                    >
                      <span className="truncate">{vUrl}</span>
                      <ExternalLink className="w-3.5 h-3.5 shrink-0 ml-2" />
                    </a>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right Column: Bio, Rate, Spec Table, Reviews/Questions Tabs, Report */}
          <div className="md:col-span-7 lg:col-span-8 space-y-6">
            {/* Verification + Bio Intro */}
            <div className="space-y-4">
              {profile.verified && (
                <div className="inline-flex items-center gap-1.5 text-xs text-[#F2B705] font-medium">
                  <ShieldCheck className="w-4 h-4" />
                  <span>Age &amp; Identity Verified (18+)</span>
                  {profile.accountType === 'agency' && (
                    <>
                      <span className="text-[#666666]">&middot;</span>
                      <span className="text-[#D4D4D4]">Agency Roster</span>
                    </>
                  )}
                </div>
              )}

              <p className="text-sm sm:text-[15px] text-[#F5F5F4] leading-relaxed whitespace-pre-line max-w-2xl">
                {profile.description}
              </p>
            </div>

            {/* Per hour from block */}
            <div className="space-y-1">
              <p className="text-sm text-[#D4D4D4]">Per hour from</p>
              <p className="text-base sm:text-lg font-medium text-white tabular-nums">
                {rateDisplay.main}
                {rateDisplay.usd && (
                  <span className="text-[#9E9E9E] font-normal ml-1.5">{rateDisplay.usd}</span>
                )}
              </p>
              {(profile.incallsAvailable && profile.incallRate) ||
              (profile.outcallsAvailable && profile.outcallRate) ? (
                <p className="text-xs text-[#B3B3B3] tabular-nums pt-0.5">
                  {profile.incallsAvailable && profile.incallRate && (
                    <span>
                      Incall: {profile.incallCurrency || ''} {profile.incallRate}
                    </span>
                  )}
                  {profile.incallsAvailable &&
                    profile.incallRate &&
                    profile.outcallsAvailable &&
                    profile.outcallRate && <span className="mx-2">&middot;</span>}
                  {profile.outcallsAvailable && profile.outcallRate && (
                    <span>
                      Outcall: {profile.outcallCurrency || ''} {profile.outcallRate}
                    </span>
                  )}
                </p>
              ) : null}
            </div>

            {/* 2-Column Details Table with Hairline Dividers */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-10 text-sm">
              <dl className="divide-y divide-[#363636] border-b border-[#363636]">
                {leftSpecRows.map((row) => (
                  <div key={row.label} className="py-2.5 grid grid-cols-12 gap-3 items-start">
                    <dt className="col-span-5 text-[#9E9E9E] font-normal">{row.label}</dt>
                    <dd className="col-span-7 text-white font-normal">{row.value}</dd>
                  </div>
                ))}
              </dl>

              <dl className="divide-y divide-[#363636] border-b border-[#363636]">
                {rightSpecRows.map((row) => (
                  <div key={row.label} className="py-2.5 grid grid-cols-12 gap-3 items-start">
                    <dt className="col-span-5 text-[#9E9E9E] font-normal">{row.label}</dt>
                    <dd className="col-span-7 text-white font-normal">{row.value}</dd>
                  </div>
                ))}
              </dl>
            </div>

            {/* Services Inline List */}
            {profile.categories.length > 0 && (
              <div className="text-xs sm:text-sm text-[#9E9E9E] leading-relaxed">
                <span className="mr-2">Services:</span>
                {profile.categories.map((cat, idx, arr) => (
                  <React.Fragment key={cat}>
                    <Link
                      to={`/search?category=${encodeURIComponent(cat)}`}
                      className="text-[#F2B705] hover:underline"
                    >
                      {cat}
                    </Link>
                    {idx < arr.length - 1 && ', '}
                  </React.Fragment>
                ))}
              </div>
            )}

            {/* Reviews & Questions Tabs */}
            <div ref={tabsSectionRef} className="pt-2 scroll-mt-6">
              <div role="tablist" className="flex items-end border-b border-[#444444]">
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'reviews'}
                  onClick={() => setActiveTab('reviews')}
                  className={`px-5 py-2.5 text-base sm:text-lg transition-colors cursor-pointer whitespace-nowrap ${
                    activeTab === 'reviews'
                      ? 'bg-[#2C2C2C] text-white font-medium border border-[#444444] border-b-[#2C2C2C] -mb-px rounded-t'
                      : 'text-[#F2B705] hover:text-white font-normal'
                  }`}
                >
                  Reviews{profileReviews.length > 0 ? ` (${profileReviews.length})` : ''}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'questions'}
                  onClick={() => setActiveTab('questions')}
                  className={`px-5 py-2.5 text-base sm:text-lg transition-colors cursor-pointer whitespace-nowrap ${
                    activeTab === 'questions'
                      ? 'bg-[#2C2C2C] text-white font-medium border border-[#444444] border-b-[#2C2C2C] -mb-px rounded-t'
                      : 'text-[#F2B705] hover:text-white font-normal'
                  }`}
                >
                  Questions{questionsList.length > 0 ? ` (${questionsList.length})` : ''}
                </button>
              </div>

              {/* Reviews Panel */}
              {activeTab === 'reviews' && (
                <div className="pt-5 space-y-5">
                  {profileReviews.length === 0 ? (
                    <p className="text-sm text-[#E5E5E5] flex flex-wrap items-center gap-2">
                      <span>There are no reviews yet.</span>
                      <button
                        type="button"
                        onClick={() => setShowReviewForm((v) => !v)}
                        className="inline-flex items-center gap-1 text-[#F2B705] hover:underline cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>Add a review</span>
                      </button>
                    </p>
                  ) : (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs text-[#B3B3B3] tabular-nums">
                          Average rating: {profile.ratingAvg > 0 ? profile.ratingAvg.toFixed(1) : 'New'} ★ ({profileReviews.length}{' '}
                          {profileReviews.length === 1 ? 'review' : 'reviews'})
                        </span>
                        <button
                          type="button"
                          onClick={() => setShowReviewForm((v) => !v)}
                          className="inline-flex items-center gap-1 text-xs sm:text-sm text-[#F2B705] hover:underline cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>{showReviewForm ? 'Hide review form' : 'Add a review'}</span>
                        </button>
                      </div>

                      {profileReviews.map((rev) => (
                        <article
                          key={rev.id}
                          className="bg-[#292929] border border-[#3B3B3B] rounded p-4 sm:p-5"
                        >
                          <div className="flex items-start justify-between gap-4">
                            <div>
                              <div className="flex items-center gap-2 text-xs text-[#A3A3A3]">
                                <span className="font-semibold text-white">{rev.authorName}</span>
                                {rev.authorVerified && (
                                  <>
                                    <span aria-hidden="true">&middot;</span>
                                    <span className="text-[#F2B705]">Verified Member</span>
                                  </>
                                )}
                              </div>
                              <h3 className="mt-1 text-sm sm:text-base font-semibold text-white">
                                {rev.title}
                              </h3>
                            </div>
                            <div className="flex items-center gap-3 shrink-0">
                              <span className="inline-flex items-center gap-1 tabular-nums text-sm font-semibold text-white">
                                <Star className="w-4 h-4 fill-[#F2B705] text-[#F2B705]" />
                                {rev.rating.toFixed(1)}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  setReportTarget({
                                    type: 'review',
                                    id: rev.id,
                                    label: `Review by ${rev.authorName}`,
                                  })
                                }
                                aria-label="Report review"
                                className="text-xs text-[#9E9E9E] hover:text-[#F87171] cursor-pointer"
                              >
                                <Flag className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                          <p className="mt-2.5 text-sm text-[#D4D4D4] leading-relaxed">
                            {rev.comment}
                          </p>
                        </article>
                      ))}
                    </div>
                  )}

                  {showReviewForm && (
                    <form
                      onSubmit={handleReviewSubmit}
                      className="bg-[#292929] border border-[#424242] rounded p-5 space-y-4 max-w-xl"
                    >
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-semibold text-white">
                          Add a review for {profile.displayName}
                        </h3>
                        <button
                          type="button"
                          onClick={() => setShowReviewForm(false)}
                          className="text-xs text-[#A3A3A3] hover:text-white cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>

                      <div>
                        <label
                          htmlFor="rev-rating"
                          className="block text-xs font-medium text-[#D4D4D4] mb-1"
                        >
                          Rating
                        </label>
                        <select
                          id="rev-rating"
                          value={reviewRating}
                          onChange={(e) => setReviewRating(Number(e.target.value))}
                          className="w-full h-9 px-3 bg-[#1E1E1E] border border-[#3E3E3E] text-white rounded text-xs sm:text-sm focus:outline-none focus:border-[#F2B705]"
                        >
                          <option value={5}>5 Stars — Exceptional</option>
                          <option value={4}>4 Stars — Very Good</option>
                          <option value={3}>3 Stars — Satisfactory</option>
                          <option value={2}>2 Stars — Below Expectations</option>
                          <option value={1}>1 Star — Poor</option>
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor="rev-title"
                          className="block text-xs font-medium text-[#D4D4D4] mb-1"
                        >
                          Review Headline
                        </label>
                        <input
                          id="rev-title"
                          type="text"
                          value={reviewTitle}
                          onChange={(e) => setReviewTitle(e.target.value)}
                          placeholder="Summarize your experience"
                          maxLength={100}
                          required
                          className="w-full h-9 px-3 bg-[#1E1E1E] border border-[#3E3E3E] text-white placeholder:text-[#737373] rounded text-xs sm:text-sm focus:outline-none focus:border-[#F2B705]"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="rev-comment"
                          className="block text-xs font-medium text-[#D4D4D4] mb-1"
                        >
                          Feedback
                        </label>
                        <textarea
                          id="rev-comment"
                          rows={3}
                          value={reviewComment}
                          onChange={(e) => setReviewComment(e.target.value)}
                          placeholder="Share honest, respectful feedback..."
                          maxLength={1000}
                          required
                          className="w-full p-3 bg-[#1E1E1E] border border-[#3E3E3E] text-white placeholder:text-[#737373] rounded text-xs sm:text-sm focus:outline-none focus:border-[#F2B705]"
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={submittingReview}
                        className="px-5 py-2 bg-[#F2B705] hover:bg-[#DDA600] text-[#141414] rounded text-xs font-semibold disabled:opacity-50 cursor-pointer"
                      >
                        {submittingReview
                          ? 'Submitting...'
                          : firebaseUser
                          ? 'Submit Review'
                          : 'Sign In with Google to Review'}
                      </button>
                    </form>
                  )}
                </div>
              )}

              {/* Questions Panel */}
              {activeTab === 'questions' && (
                <div className="pt-5 space-y-5">
                  {questionsList.length === 0 ? (
                    <p className="text-sm text-[#E5E5E5] flex flex-wrap items-center gap-2">
                      <span>There are no questions yet.</span>
                      <button
                        type="button"
                        onClick={() => setShowQuestionForm((v) => !v)}
                        className="inline-flex items-center gap-1 text-[#F2B705] hover:underline cursor-pointer"
                      >
                        <HelpCircle className="w-3.5 h-3.5" />
                        <span>Ask a question</span>
                      </button>
                    </p>
                  ) : (
                    <div className="space-y-3">
                      <div className="flex items-center justify-end">
                        <button
                          type="button"
                          onClick={() => setShowQuestionForm((v) => !v)}
                          className="inline-flex items-center gap-1 text-xs sm:text-sm text-[#F2B705] hover:underline cursor-pointer"
                        >
                          <HelpCircle className="w-3.5 h-3.5" />
                          <span>{showQuestionForm ? 'Hide question form' : 'Ask a question'}</span>
                        </button>
                      </div>
                      {questionsList.map((q) => (
                        <article
                          key={q.id}
                          className="bg-[#292929] border border-[#3B3B3B] rounded p-4 space-y-1.5"
                        >
                          <div className="flex items-center justify-between text-xs text-[#A3A3A3]">
                            <span className="font-semibold text-white">{q.authorName}</span>
                            <span>{q.createdAt}</span>
                          </div>
                          <p className="text-sm text-[#E5E5E5]">{q.question}</p>
                        </article>
                      ))}
                    </div>
                  )}

                  {showQuestionForm && (
                    <form
                      onSubmit={handleQuestionSubmit}
                      className="bg-[#292929] border border-[#424242] rounded p-5 space-y-3 max-w-xl"
                    >
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-semibold text-white">
                          Ask a public question about {profile.displayName}
                        </h3>
                        <button
                          type="button"
                          onClick={() => setShowQuestionForm(false)}
                          className="text-xs text-[#A3A3A3] hover:text-white cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                      <input
                        type="text"
                        value={questionAuthor}
                        onChange={(e) => setQuestionAuthor(e.target.value)}
                        placeholder="Your name (optional)"
                        maxLength={60}
                        className="w-full h-9 px-3 bg-[#1E1E1E] border border-[#3E3E3E] text-white placeholder:text-[#737373] rounded text-xs sm:text-sm focus:outline-none focus:border-[#F2B705]"
                      />
                      <textarea
                        rows={3}
                        value={questionText}
                        onChange={(e) => setQuestionText(e.target.value)}
                        placeholder="Ask about availability, travel, or services..."
                        maxLength={500}
                        required
                        className="w-full p-3 bg-[#1E1E1E] border border-[#3E3E3E] text-white placeholder:text-[#737373] rounded text-xs sm:text-sm focus:outline-none focus:border-[#F2B705]"
                      />
                      <button
                        type="submit"
                        className="px-5 py-2 bg-[#F2B705] hover:bg-[#DDA600] text-[#141414] rounded text-xs font-semibold cursor-pointer"
                      >
                        Post Question
                      </button>
                    </form>
                  )}
                </div>
              )}
            </div>

            {/* Bottom Report This Profile Row */}
            <div className="pt-4 border-t border-[#3A3A3A]">
              <button
                type="button"
                onClick={() =>
                  setReportTarget({ type: 'profile', id: profile.id, label: profile.displayName })
                }
                className="inline-flex items-center gap-2.5 text-sm text-[#B3B3B3] hover:text-white cursor-pointer transition-colors"
              >
                <span className="w-7 h-7 rounded-full bg-[#4A4A4A] inline-flex items-center justify-center text-[#E5E5E5]">
                  <Flag className="w-3.5 h-3.5" />
                </span>
                <span>Report this profile</span>
              </button>
            </div>
          </div>
        </div>

        {/* Similar Verified Profiles */}
        {similarProfiles.length > 0 && (
          <section className="mt-14 pt-10 border-t border-[#343434]">
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-white mb-6">
              Similar Verified Profiles
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {similarProfiles.map((p) => (
                <ProfileCard key={p.id} profile={p} />
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Direct Message Modal */}
      {messageModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="msg-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMessageModalOpen(false);
          }}
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-lg bg-[#242424] border border-[#424242] rounded shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 id="msg-modal-title" className="text-lg font-semibold text-white">
                Message {profile.displayName}
              </h2>
              <button
                type="button"
                onClick={() => setMessageModalOpen(false)}
                aria-label="Close message dialog"
                className="w-8 h-8 rounded-full bg-[#3A3A3A] hover:bg-[#525252] text-white inline-flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-[#A3A3A3]">
              All arrangements are strictly between consenting adults in compliance with local regulations.
            </p>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!firebaseUser) {
                  await signInWithGoogle();
                  return;
                }
                if (inqMessage.trim().length < 10) {
                  notify('Please enter at least 10 characters in your message.', 'error');
                  return;
                }
                setSubmittingInquiry(true);
                try {
                  await submitProfileInquiry({
                    profileId: profile.id,
                    profileName: profile.displayName,
                    recipientUid: profile.ownerUid,
                    senderUid: firebaseUser.uid,
                    senderName:
                      inqSenderName.trim() || publicUser?.displayName || 'Verified Member',
                    senderContact: inqContact.trim() || firebaseUser.email || '',
                    preferredTime: inqTime.trim(),
                    message: inqMessage.trim(),
                  });
                  setInqMessage('');
                  setInqTime('');
                  setMessageModalOpen(false);
                  notify(`Private message sent to ${profile.displayName}.`, 'success');
                } catch (err) {
                  notify(
                    err instanceof Error ? err.message : 'Unable to send inquiry.',
                    'error'
                  );
                } finally {
                  setSubmittingInquiry(false);
                }
              }}
              className="space-y-3"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={inqSenderName}
                  onChange={(e) => setInqSenderName(e.target.value)}
                  placeholder="Your Name"
                  required
                  minLength={2}
                  maxLength={80}
                  className="h-9 px-3 bg-[#1B1B1B] border border-[#3E3E3E] text-white placeholder:text-[#737373] rounded text-xs sm:text-sm focus:outline-none focus:border-[#F2B705]"
                />
                <input
                  type="text"
                  value={inqContact}
                  onChange={(e) => setInqContact(e.target.value)}
                  placeholder="Reply email or handle"
                  required
                  minLength={3}
                  maxLength={160}
                  className="h-9 px-3 bg-[#1B1B1B] border border-[#3E3E3E] text-white placeholder:text-[#737373] rounded text-xs sm:text-sm focus:outline-none focus:border-[#F2B705]"
                />
              </div>
              <input
                type="text"
                value={inqTime}
                onChange={(e) => setInqTime(e.target.value)}
                placeholder="Preferred date / time window (optional)"
                maxLength={100}
                className="w-full h-9 px-3 bg-[#1B1B1B] border border-[#3E3E3E] text-white placeholder:text-[#737373] rounded text-xs sm:text-sm focus:outline-none focus:border-[#F2B705]"
              />
              <textarea
                rows={4}
                value={inqMessage}
                onChange={(e) => setInqMessage(e.target.value)}
                placeholder={`Introduce yourself politely to ${profile.displayName}...`}
                required
                minLength={10}
                maxLength={1000}
                className="w-full p-3 bg-[#1B1B1B] border border-[#3E3E3E] text-white placeholder:text-[#737373] rounded text-xs sm:text-sm focus:outline-none focus:border-[#F2B705]"
              />
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <button
                  type="submit"
                  disabled={submittingInquiry}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#F2B705] hover:bg-[#DDA600] text-[#141414] rounded text-xs sm:text-sm font-semibold disabled:opacity-50 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>
                    {submittingInquiry
                      ? 'Sending...'
                      : firebaseUser
                      ? 'Send Private Inquiry'
                      : 'Sign In to Send Message'}
                  </span>
                </button>
                {!firebaseUser && (
                  <Link
                    to={`/auth?redirect=${encodeURIComponent(`/profile/${profile.slug}`)}`}
                    className="text-xs text-[#F2B705] hover:underline"
                  >
                    Or sign in with email
                  </Link>
                )}
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Phone & Contact Desk Modal */}
      {phoneModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="phone-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPhoneModalOpen(false);
          }}
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md bg-[#242424] border border-[#424242] rounded shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 id="phone-modal-title" className="text-lg font-semibold text-white">
                Contact {profile.displayName}
              </h2>
              <button
                type="button"
                onClick={() => setPhoneModalOpen(false)}
                aria-label="Close contact dialog"
                className="w-8 h-8 rounded-full bg-[#3A3A3A] hover:bg-[#525252] text-white inline-flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {profile.hasVerifiedPhone && (
              <p className="text-xs text-[#86EFAC] inline-flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5" />
                <span>Phone number verified on account</span>
              </p>
            )}

            <div className="p-3.5 bg-[#1B1B1B] border border-[#3E3E3E] rounded flex items-center justify-between gap-3">
              <span className="text-sm font-medium text-white break-all">
                {profile.contactPreference}
              </span>
              <button
                type="button"
                onClick={handleCopyContact}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#F2B705] hover:bg-[#DDA600] text-[#141414] rounded text-xs font-semibold shrink-0 cursor-pointer"
              >
                {copiedContact ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedContact ? 'Copied' : 'Copy'}</span>
              </button>
            </div>

            {profile.showContactForm !== false && (
              <button
                type="button"
                onClick={() => {
                  setPhoneModalOpen(false);
                  setMessageModalOpen(true);
                }}
                className="w-full py-2.5 bg-[#3A3A3A] hover:bg-[#4A4A4A] border border-[#525252] text-white rounded text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <MessageSquare className="w-4 h-4 text-[#F2B705]" />
                <span>Send Private Message Instead</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Lightbox Modal */}
      {lightboxOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4"
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            aria-label="Close lightbox"
            className="absolute top-5 right-5 w-11 h-11 bg-[#1E1E1E] border border-[#3A3A3A] text-[#F2B705] rounded inline-flex items-center justify-center hover:bg-black cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="max-w-3xl max-h-[85vh] overflow-hidden">
            <SafeImage
              src={activePhoto}
              alt={`${profile.displayName} full view`}
              fallbackTitle={profile.displayName}
              className="max-h-[85vh] w-auto object-contain mx-auto"
            />
          </div>
        </div>
      )}

      <ReportModal
        open={Boolean(reportTarget)}
        onClose={() => setReportTarget(null)}
        targetType={reportTarget?.type ?? 'profile'}
        targetId={reportTarget?.id ?? profile.id}
        targetLabel={reportTarget?.label ?? profile.displayName}
      />
    </div>
  );
}
