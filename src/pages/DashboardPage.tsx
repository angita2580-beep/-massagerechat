import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  ChevronLeft,
  Copy,
  Edit3,
  Eye,
  HelpCircle,
  Info,
  LifeBuoy,
  Mail,
  MoreHorizontal,
  Pause,
  Play,
  Plus,
  Rocket,
  Share2,
  ShieldCheck,
  Star,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CURATED_STUDIO_PORTRAITS } from '../data/catalogSeed';
import {
  deleteProfileListing,
  fetchOwnerListings,
  saveAgencyRecord,
  slugify,
  submitVerificationRequest,
  toggleProfileVisibility,
  updateInquiryStatus,
} from '../services/directoryService';
import type {
  AgencyItem,
  InquiryItem,
  ProfileItem,
  ReviewItem,
  VerificationItem,
} from '../types/directory';
import { SafeImage } from '../components/SafeImage';

export function DashboardPage() {
  const {
    authReady,
    firebaseUser,
    publicUser,
    privateUser,
    countries,
    cities,
    signInWithGoogle,
    refreshDirectory,
    notify,
  } = useApp();

  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const submittedFlag = searchParams.get('submitted') === '1';
  const updatedFlag = searchParams.get('updated') === '1';
  const queryProfileId = searchParams.get('profile') || '';

  const [loading, setLoading] = useState(false);
  const [myProfiles, setMyProfiles] = useState<ProfileItem[]>([]);
  const [myAgencies, setMyAgencies] = useState<AgencyItem[]>([]);
  const [myVerifications, setMyVerifications] = useState<VerificationItem[]>([]);
  const [myReviews, setMyReviews] = useState<ReviewItem[]>([]);
  const [myInquiries, setMyInquiries] = useState<InquiryItem[]>([]);
  const [selectedProfileId, setSelectedProfileId] = useState<string>('');
  const [activeTab, setActiveTab] = useState<'listings' | 'inquiries' | 'agency' | 'reviews'>(
    'listings'
  );

  // Dismissible banners & popovers
  const [showSubmittedBanner, setShowSubmittedBanner] = useState(true);
  const [showPhotoTipBanner, setShowPhotoTipBanner] = useState(true);
  const [showPauseHelp, setShowPauseHelp] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [togglingPause, setTogglingPause] = useState(false);

  // Modals
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [deletingProfile, setDeletingProfile] = useState(false);
  const [verifyModalOpen, setVerifyModalOpen] = useState(false);
  const [verifyDocType, setVerifyDocType] = useState<'passport' | 'national_id' | 'agency_license'>('passport');
  const [verifyStatement, setVerifyStatement] = useState(
    'I confirm I am at least 18 years old and all uploaded photos accurately represent me.'
  );
  const [submittingVerify, setSubmittingVerify] = useState(false);

  const [statsModalOpen, setStatsModalOpen] = useState(false);
  const [auctionsModalOpen, setAuctionsModalOpen] = useState(false);
  const [linkToUsModalOpen, setLinkToUsModalOpen] = useState(false);
  const [helpModalOpen, setHelpModalOpen] = useState(false);
  const [copiedKey, setCopiedKey] = useState('');

  // Agency editor state
  const [agName, setAgName] = useState('');
  const [agCountrySlug, setAgCountrySlug] = useState('switzerland');
  const [agCitySlug, setAgCitySlug] = useState('zurich');
  const [agDesc, setAgDesc] = useState('');
  const [agCover, setAgCover] = useState(CURATED_STUDIO_PORTRAITS[4].url);
  const [agLanguages, setAgLanguages] = useState('English, German, French');
  const [agContact, setAgContact] = useState('concierge@agency.example · Verified Desk');
  const [savingAgency, setSavingAgency] = useState(false);

  useEffect(() => {
    document.title = 'Listings Panel & Dashboard — SereneSpace';
  }, []);

  const loadData = useCallback(async () => {
    if (!firebaseUser) return;
    setLoading(true);
    try {
      const data = await fetchOwnerListings(firebaseUser.uid);
      setMyProfiles(data.profiles);
      setMyAgencies(data.agencies);
      setMyVerifications(data.verifications);
      setMyReviews(data.reviews);
      setMyInquiries(data.inquiries);

      if (data.profiles.length > 0) {
        if (queryProfileId && data.profiles.some((p) => p.id === queryProfileId)) {
          setSelectedProfileId(queryProfileId);
        } else {
          setSelectedProfileId((prev) =>
            prev && data.profiles.some((p) => p.id === prev) ? prev : data.profiles[0].id
          );
        }
      } else {
        setSelectedProfileId('');
      }

      if (data.agencies[0]) {
        const ag = data.agencies[0];
        setAgName(ag.name);
        setAgCountrySlug(ag.countrySlug);
        setAgCitySlug(ag.citySlug);
        setAgDesc(ag.description);
        setAgCover(ag.coverImage);
        setAgLanguages(ag.languages.join(', '));
        setAgContact(ag.contactChannel);
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to load dashboard.', 'error');
    } finally {
      setLoading(false);
    }
  }, [firebaseUser, notify, queryProfileId]);

  useEffect(() => {
    if (authReady && firebaseUser) {
      void loadData();
    }
  }, [authReady, firebaseUser, loadData]);

  const activeProfile = useMemo(
    () => myProfiles.find((p) => p.id === selectedProfileId) || myProfiles[0] || null,
    [myProfiles, selectedProfileId]
  );

  const activeProfileInquiries = useMemo(
    () => (activeProfile ? myInquiries.filter((i) => i.profileId === activeProfile.id) : []),
    [myInquiries, activeProfile]
  );

  const activeProfileVerification = useMemo(() => {
    if (!activeProfile) return null;
    return (
      myVerifications.find((v) => v.profileId === activeProfile.id) ||
      myVerifications[0] ||
      null
    );
  }, [myVerifications, activeProfile]);

  const agFilteredCities = useMemo(
    () => cities.filter((c) => c.countrySlug === agCountrySlug),
    [cities, agCountrySlug]
  );

  const copyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(label);
      notify(`${label} copied to clipboard.`, 'success');
      setTimeout(() => setCopiedKey(''), 2000);
    } catch {
      notify('Could not copy automatically. Please copy the link manually.', 'info');
    }
  };

  const handleTogglePause = async () => {
    if (!activeProfile) return;
    if (activeProfile.status === 'suspended') {
      notify('Suspended listings require compliance review before resuming.', 'error');
      return;
    }
    setTogglingPause(true);
    try {
      const nextStatus = await toggleProfileVisibility(
        activeProfile,
        activeProfile.status !== 'paused'
      );
      await loadData();
      await refreshDirectory();
      notify(
        nextStatus === 'paused'
          ? 'Profile paused and hidden from public search.'
          : nextStatus === 'published'
          ? 'Profile is live again in the directory.'
          : 'Profile resumed in the moderation queue.',
        'success'
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not update listing status.', 'error');
    } finally {
      setTogglingPause(false);
    }
  };

  const handleDeleteActiveProfile = async () => {
    if (!activeProfile) return;
    setDeletingProfile(true);
    try {
      await deleteProfileListing(activeProfile.id);
      setDeleteConfirmOpen(false);
      await loadData();
      await refreshDirectory();
      notify(`Profile "${activeProfile.displayName}" has been permanently deleted.`, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to delete profile.', 'error');
    } finally {
      setDeletingProfile(false);
    }
  };

  const handleSubmitPhotoVerification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !activeProfile) return;
    setSubmittingVerify(true);
    try {
      await submitVerificationRequest({
        uid: firebaseUser.uid,
        profileId: activeProfile.id,
        applicantName: activeProfile.displayName,
        accountType: activeProfile.accountType,
        documentType: verifyDocType,
        consentStatement: verifyStatement.trim(),
      });
      setVerifyModalOpen(false);
      await loadData();
      notify('Verification request submitted for compliance review.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to submit verification.', 'error');
    } finally {
      setSubmittingVerify(false);
    }
  };

  const handleSaveAgency = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    setSavingAgency(true);
    try {
      await saveAgencyRecord(
        {
          ownerUid: firebaseUser.uid,
          name: agName.trim(),
          slug: slugify(agName),
          countrySlug: agCountrySlug,
          citySlug: agCitySlug,
          description: agDesc.trim(),
          coverImage: agCover.trim(),
          languages: agLanguages
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
            .slice(0, 8),
          contactChannel: agContact.trim(),
        },
        myAgencies[0]
      );
      await loadData();
      await refreshDirectory();
      notify('Agency profile saved.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to save agency.', 'error');
    } finally {
      setSavingAgency(false);
    }
  };

  const inputClass =
    'w-full h-10 px-3 bg-[#262626] border border-[#3A3A3A] text-white placeholder:text-[#737373] rounded text-sm focus:outline-none focus:border-[#F2B705]';

  if (!authReady) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center text-sm text-[#B3B3B3]">
        Loading listings panel...
      </div>
    );
  }

  if (!firebaseUser) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <h1 className="font-display text-4xl font-semibold text-white">
          Listings Panel &amp; Dashboard
        </h1>
        <p className="mt-3 text-sm text-[#B3B3B3]">
          Sign in to create or manage your verified individual profile or agency roster.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link
            to="/auth?redirect=/dashboard"
            className="px-6 py-3 bg-[#F2B705] hover:bg-[#DDA600] text-[#141414] rounded text-xs font-semibold"
          >
            Sign in or Register
          </Link>
          <button
            type="button"
            onClick={() => void signInWithGoogle()}
            className="px-5 py-3 border border-[#3A3A3A] hover:border-[#F2B705] bg-[#1E1E1E] text-white rounded text-xs font-medium cursor-pointer"
          >
            Continue with Google
          </button>
        </div>
      </div>
    );
  }

  const profileShareUrl = activeProfile
    ? `${window.location.origin}/profile/${activeProfile.slug}`
    : window.location.origin;

  const divisionBackLabel = activeProfile
    ? `${activeProfile.primaryDivision || 'Escort'}s in ${activeProfile.cityName}`
    : 'Directory';
  const divisionBackUrl = activeProfile
    ? `/country/${activeProfile.countrySlug}/${activeProfile.citySlug}`
    : '/search';

  const unreadInboxCount = myInquiries.filter((i) => i.status === 'unread').length;
  const totalViews = myProfiles.reduce((acc, p) => acc + (p.viewCount || 0), 0);

  const shouldShowConfirmationBanner =
    showSubmittedBanner &&
    (submittedFlag || updatedFlag || activeProfile?.status === 'pending_review');

  const partnerLinkHtml = `<a href="${profileShareUrl}" target="_blank" rel="noopener noreferrer">Find me on SereneSpace</a>`;

  return (
    <div className="bg-[#1B1B1B] min-h-screen pb-16">
      {/* Top Contextual Bar matching screenshot */}
      <div className="bg-[#232323] border-b border-[#333333]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-11 flex items-center justify-between gap-4">
          <Link
            to={divisionBackUrl}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#E5A910] hover:underline whitespace-nowrap shrink-0"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span>{divisionBackLabel}</span>
          </Link>

          <div className="flex items-center gap-2 truncate">
            <span className="text-sm font-semibold text-white truncate">
              {activeProfile
                ? `${activeProfile.displayName}'s ${activeProfile.cityName} profile`
                : 'Listings Panel'}
            </span>
            {activeProfile && (
              <span className="px-2 py-0.5 bg-[#E5E5E5] text-[#141414] rounded-[3px] text-[11px] font-semibold shrink-0 capitalize">
                {activeProfile.planTier || (activeProfile.featured ? 'VIP' : 'Free')}
              </span>
            )}
          </div>

          <Link
            to="/auth"
            className="text-xs text-[#B3B3B3] hover:text-[#F2B705] whitespace-nowrap shrink-0 hidden sm:inline"
          >
            Account
          </Link>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 space-y-5">
        {!publicUser && (
          <div className="bg-[#2A220D] border border-[#CA8A04] rounded px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-[#FDE68A]">
            <span>Complete your 18+ compliance onboarding so verification &amp; settings stay synced.</span>
            <Link
              to="/auth"
              className="px-3 py-1.5 bg-[#F2B705] text-[#141414] rounded font-semibold"
            >
              Complete 18+ Onboarding
            </Link>
          </div>
        )}

        {/* Green Moderation Confirmation Banner */}
        {shouldShowConfirmationBanner && activeProfile && (
          <div className="bg-[#D8EAD2] border border-[#B5D6AA] text-[#2F6B2F] rounded px-4 py-3 flex items-center justify-between gap-4 text-xs sm:text-sm">
            <span>
              {updatedFlag
                ? 'Your profile changes have been saved.'
                : 'Thanks for listing your profile! Once we review the profile we will send you an email when it is live on the site'}
            </span>
            <button
              type="button"
              onClick={() => setShowSubmittedBanner(false)}
              aria-label="Dismiss notification"
              className="text-[#4F8A4F] hover:text-[#1F4B1F] cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Profile Selector + Add Profile + Secondary Tabs */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            {myProfiles.length > 0 && activeProfile && (
              <select
                aria-label="Select profile listing"
                value={activeProfile.id}
                onChange={(e) => {
                  setSelectedProfileId(e.target.value);
                  setActiveTab('listings');
                }}
                className="h-9 px-3 bg-[#2B2B2B] border border-[#444444] text-[#E5A910] rounded-[3px] text-xs font-medium focus:outline-none focus:border-[#F2B705] cursor-pointer"
              >
                {myProfiles.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.displayName} in {p.cityName}
                  </option>
                ))}
              </select>
            )}

            <Link
              to="/add-profile"
              className="h-9 inline-flex items-center gap-1.5 px-4 bg-[#E5A910] hover:bg-[#F2B705] text-[#141414] rounded-[3px] text-xs font-semibold transition-colors"
            >
              <span>Add Profile</span>
              <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
            </Link>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 border-b border-[#2E2E2E] md:border-b-0">
            <button
              type="button"
              onClick={() => setActiveTab('listings')}
              className={`px-3 py-2 text-xs font-medium rounded-[3px] transition-colors cursor-pointer ${
                activeTab === 'listings'
                  ? 'bg-[#2C2C2C] text-[#F2B705] border border-[#444444]'
                  : 'text-[#A3A3A3] hover:text-white'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5 inline mr-1.5" />
              Listing Panel ({myProfiles.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('inquiries')}
              className={`px-3 py-2 text-xs font-medium rounded-[3px] transition-colors cursor-pointer ${
                activeTab === 'inquiries'
                  ? 'bg-[#2C2C2C] text-[#F2B705] border border-[#444444]'
                  : 'text-[#A3A3A3] hover:text-white'
              }`}
            >
              <Mail className="w-3.5 h-3.5 inline mr-1.5" />
              Inbox ({unreadInboxCount})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('agency')}
              className={`px-3 py-2 text-xs font-medium rounded-[3px] transition-colors cursor-pointer ${
                activeTab === 'agency'
                  ? 'bg-[#2C2C2C] text-[#F2B705] border border-[#444444]'
                  : 'text-[#A3A3A3] hover:text-white'
              }`}
            >
              <Building2 className="w-3.5 h-3.5 inline mr-1.5" />
              Agency
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('reviews')}
              className={`px-3 py-2 text-xs font-medium rounded-[3px] transition-colors cursor-pointer ${
                activeTab === 'reviews'
                  ? 'bg-[#2C2C2C] text-[#F2B705] border border-[#444444]'
                  : 'text-[#A3A3A3] hover:text-white'
              }`}
            >
              <Star className="w-3.5 h-3.5 inline mr-1.5" />
              Reviews ({myReviews.length})
            </button>
          </div>
        </div>

        {/* TAB 1: LISTINGS PANEL (Exact Screenshot Structure) */}
        {activeTab === 'listings' && (
          <>
            {loading ? (
              <div className="bg-[#232323] border border-[#343434] rounded p-10 text-center text-sm text-[#B3B3B3]">
                Loading your listing panel...
              </div>
            ) : !activeProfile ? (
              <div className="bg-[#232323] border border-[#343434] rounded p-12 text-center space-y-4">
                <h1 className="font-display text-3xl font-semibold text-white">No Listings Yet</h1>
                <p className="text-sm text-[#B3B3B3] max-w-md mx-auto">
                  Create your first individual or agency listing to unlock your Advertiser Panel,
                  photo verification, direct inquiries, and analytics.
                </p>
                <Link
                  to="/add-profile"
                  className="inline-flex items-center gap-1.5 px-6 py-3 bg-[#E5A910] hover:bg-[#F2B705] text-[#141414] rounded-[3px] text-sm font-semibold"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add your profile</span>
                </Link>
              </div>
            ) : (
              <div className="space-y-5">
                {/* Warm Cream Photo Tip Banner ("More photos = More leads") */}
                {showPhotoTipBanner && activeProfile.photos.length < 12 && (
                  <div className="bg-[#ECE8D9] border border-[#D4CEB8] text-[#5E4E2D] rounded px-5 py-4 flex items-start justify-between gap-4">
                    <div className="space-y-1">
                      <h2 className="text-base sm:text-lg font-medium text-[#6B5730]">
                        More photos = More leads
                      </h2>
                      <p className="text-xs sm:text-sm text-[#7A6842]">
                        Increasing the number of photos on your listing will produce more enquiries -
                        you can add up to 12 -{' '}
                        <Link
                          to={`/add-profile?edit=${encodeURIComponent(activeProfile.id)}`}
                          className="font-semibold text-[#B97B04] hover:underline"
                        >
                          Add more photos
                        </Link>
                        .
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowPhotoTipBanner(false)}
                      aria-label="Dismiss photo tip"
                      className="text-[#8E7D58] hover:text-[#4A3C20] cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}

                {/* Main Split Profile Card + Promotion Column */}
                <div className="bg-[#232323] border border-[#343434] rounded p-5 sm:p-6">
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    {/* LEFT COLUMN: Profile Overview, Edit/Pause, Share, Promo Banner, Delete */}
                    <div className="lg:col-span-7 space-y-6">
                      {/* Profile Summary Row */}
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-5">
                        <div className="flex items-start gap-4 flex-1 min-w-0">
                          <div className="w-20 h-20 rounded bg-[#1A1A1A] border border-[#3C3C3C] overflow-hidden shrink-0">
                            <SafeImage
                              src={activeProfile.photos[0]}
                              alt={activeProfile.displayName}
                              fallbackTitle={activeProfile.displayName}
                              className="w-full h-full object-cover"
                            />
                          </div>

                          <div className="min-w-0 flex-1 space-y-1.5">
                            <div className="flex items-center gap-2 relative">
                              <h1 className="text-2xl font-normal text-white truncate">
                                {activeProfile.displayName}
                              </h1>
                              <button
                                type="button"
                                onClick={() => setShowMoreMenu((v) => !v)}
                                aria-label="More profile options"
                                className="w-6 h-5 rounded-full bg-[#353535] hover:bg-[#464646] text-[#B3B3B3] inline-flex items-center justify-center cursor-pointer"
                              >
                                <MoreHorizontal className="w-3.5 h-3.5" />
                              </button>

                              {showMoreMenu && (
                                <div className="absolute left-0 top-8 z-30 w-48 bg-[#2B2B2B] border border-[#444444] rounded shadow-xl py-1 text-xs">
                                  <Link
                                    to={`/add-profile?edit=${encodeURIComponent(activeProfile.id)}`}
                                    onClick={() => setShowMoreMenu(false)}
                                    className="block px-3.5 py-2 text-[#E5E5E5] hover:bg-[#383838] hover:text-[#F2B705]"
                                  >
                                    Edit listing details
                                  </Link>
                                  {activeProfile.status === 'published' && (
                                    <Link
                                      to={`/profile/${activeProfile.slug}`}
                                      onClick={() => setShowMoreMenu(false)}
                                      className="block px-3.5 py-2 text-[#E5E5E5] hover:bg-[#383838] hover:text-[#F2B705]"
                                    >
                                      View public listing
                                    </Link>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setShowMoreMenu(false);
                                      void copyText(profileShareUrl, 'Profile link');
                                    }}
                                    className="w-full text-left px-3.5 py-2 text-[#E5E5E5] hover:bg-[#383838] hover:text-[#F2B705] cursor-pointer"
                                  >
                                    Copy profile link
                                  </button>
                                </div>
                              )}
                            </div>

                            {/* Status Notice */}
                            {activeProfile.status === 'pending_review' && (
                              <p className="text-xs font-medium text-[#E5A910] flex items-center gap-1.5">
                                <Info className="w-3.5 h-3.5 shrink-0" />
                                <span>Your profile is pending moderation - this can take 48 hours.</span>
                              </p>
                            )}
                            {activeProfile.status === 'published' && (
                              <p className="text-xs font-medium text-[#86EFAC] flex items-center gap-1.5">
                                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                                <span>
                                  Live and visible in {activeProfile.cityName},{' '}
                                  {activeProfile.countryName}.
                                </span>
                              </p>
                            )}
                            {activeProfile.status === 'paused' && (
                              <p className="text-xs font-medium text-[#A3A3A3] flex items-center gap-1.5">
                                <Pause className="w-3.5 h-3.5 shrink-0" />
                                <span>Your profile is paused and hidden from directory search.</span>
                              </p>
                            )}
                            {activeProfile.status === 'suspended' && (
                              <p className="text-xs font-medium text-[#FCA5A5] flex items-center gap-1.5">
                                <Info className="w-3.5 h-3.5 shrink-0" />
                                <span>Profile paused by safety compliance moderation.</span>
                              </p>
                            )}

                            <p className="text-xs sm:text-sm text-[#D4D4D4] leading-relaxed line-clamp-3 pt-1">
                              {activeProfile.description}
                            </p>
                          </div>
                        </div>

                        {/* Edit / Pause Buttons */}
                        <div className="flex sm:flex-col gap-2 shrink-0 relative">
                          <Link
                            to={`/add-profile?edit=${encodeURIComponent(activeProfile.id)}`}
                            className="inline-flex items-center justify-center gap-1.5 px-5 py-2 bg-[#E5A910] hover:bg-[#F2B705] text-[#141414] rounded-[3px] text-xs font-semibold transition-colors"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </Link>

                          <div className="inline-flex items-stretch">
                            <button
                              type="button"
                              disabled={togglingPause || activeProfile.status === 'suspended'}
                              onClick={() => void handleTogglePause()}
                              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 bg-[#E5A910] hover:bg-[#F2B705] text-[#141414] rounded-l-[3px] text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer"
                            >
                              {activeProfile.status === 'paused' ? (
                                <>
                                  <Play className="w-3.5 h-3.5" />
                                  <span>Resume</span>
                                </>
                              ) : (
                                <>
                                  <Pause className="w-3.5 h-3.5" />
                                  <span>Pause</span>
                                </>
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => setShowPauseHelp((v) => !v)}
                              aria-label="About Pause button"
                              className="px-2.5 py-2 bg-[#3A3A3A] hover:bg-[#4A4A4A] text-white rounded-r-[3px] text-xs font-bold cursor-pointer"
                            >
                              <HelpCircle className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          {showPauseHelp && (
                            <div className="absolute right-0 top-24 z-30 w-60 p-3 bg-[#171717] border border-[#444444] rounded shadow-xl text-xs text-[#D4D4D4] leading-relaxed">
                              Pausing temporarily hides your listing from search without losing your
                              photos, settings, or reviews. Resume anytime.
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Share profile + Need help? row */}
                      <div className="pt-2 flex flex-wrap items-center justify-between gap-4 border-t border-[#2E2E2E]">
                        <div className="flex items-center gap-3">
                          <span className="text-xs sm:text-sm text-[#E5E5E5]">
                            Share profile on:
                          </span>
                          <a
                            href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
                              profileShareUrl
                            )}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label="Share on Facebook"
                            className="w-8 h-8 rounded-full bg-[#E5A910] hover:bg-[#F2B705] text-[#141414] inline-flex items-center justify-center font-bold text-sm transition-colors"
                          >
                            f
                          </a>
                          <a
                            href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(
                              `View ${activeProfile.displayName} in ${activeProfile.cityName} on SereneSpace`
                            )}&url=${encodeURIComponent(profileShareUrl)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label="Share on X"
                            className="w-8 h-8 rounded-full bg-[#E5A910] hover:bg-[#F2B705] text-[#141414] inline-flex items-center justify-center font-bold text-sm transition-colors"
                          >
                            &#120143;
                          </a>
                        </div>

                        <button
                          type="button"
                          onClick={() => setHelpModalOpen(true)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white hover:bg-[#F3F4F6] text-[#141414] rounded-[3px] text-xs font-semibold shadow-sm cursor-pointer"
                        >
                          <span>Need help?</span>
                          <LifeBuoy className="w-4 h-4" />
                        </button>
                      </div>

                      {/* Studio Website Promo Banner (Clean editorial version matching screenshot placement) */}
                      <div className="pt-2">
                        <p className="text-[10px] uppercase tracking-wider text-[#9E9E9E] text-right mb-1">
                          PROMOTED FEATURE
                        </p>
                        <div className="rounded overflow-hidden border border-[#2D4F38] grid grid-cols-1 sm:grid-cols-12 bg-[#161616]">
                          <div className="sm:col-span-5 h-44 sm:h-auto bg-[#1D1D1D] overflow-hidden">
                            <SafeImage
                              src={CURATED_STUDIO_PORTRAITS[0].url}
                              alt="Personal Studio Portfolio"
                              fallbackTitle="Personal Website"
                              className="w-full h-full object-cover object-top"
                            />
                          </div>
                          <div className="sm:col-span-7 bg-gradient-to-br from-[#069C46] to-[#047333] p-6 flex flex-col items-center justify-center text-center space-y-3">
                            <div>
                              <p className="text-lg font-extrabold tracking-wide text-white uppercase">
                                BE SMART!
                              </p>
                              <p className="text-2xl font-light text-white leading-tight mt-0.5">
                                Get your own
                                <br />
                                website!
                              </p>
                            </div>
                            <Link
                              to={`/add-profile?edit=${encodeURIComponent(activeProfile.id)}`}
                              className="px-7 py-2.5 bg-white hover:bg-[#F3F4F6] text-[#141414] rounded text-sm font-extrabold tracking-wide shadow transition-colors"
                            >
                              START NOW
                            </Link>
                          </div>
                        </div>
                      </div>

                      {/* Delete Profile Action */}
                      <div className="pt-1">
                        <button
                          type="button"
                          onClick={() => setDeleteConfirmOpen(true)}
                          className="inline-flex items-center gap-1 text-xs text-[#A3A3A3] hover:text-[#F87171] cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>Delete profile</span>
                        </button>
                      </div>
                    </div>

                    {/* RIGHT COLUMN: Get to the top! & Free Listing / VIP Tier */}
                    <div className="lg:col-span-5 space-y-5">
                      {/* Gold Card: Get to the top! */}
                      <div className="bg-[#F2B705] text-[#141414] rounded-md p-5 space-y-4">
                        <h2 className="text-xl font-medium flex items-center gap-2">
                          <Rocket className="w-5 h-5" />
                          <span>Get to the top!</span>
                        </h2>

                        <div className="border-t border-[#D6A104] pt-3 space-y-2.5">
                          <p className="text-xs font-medium">Move to a Top Spot for a week:</p>
                          <button
                            type="button"
                            onClick={() => setAuctionsModalOpen(true)}
                            className="w-full py-3 px-4 bg-[#0D0D0D] hover:bg-[#1E1E1E] text-white rounded flex items-center justify-between text-sm font-medium transition-colors cursor-pointer"
                          >
                            <span>See auctions</span>
                            <ArrowRight className="w-4 h-4" />
                          </button>
                        </div>

                        <div className="relative flex items-center justify-center py-1">
                          <div className="w-full border-t border-[#D6A104]" />
                          <span className="px-3 bg-[#F2B705] text-xs font-semibold">OR</span>
                        </div>

                        <div className="space-y-2.5">
                          <p className="text-xs font-medium">
                            Reach the top for <strong>1 hour</strong>, below the Top Spots:
                          </p>
                          {activeProfile.status === 'published' ? (
                            <button
                              type="button"
                              onClick={() => setAuctionsModalOpen(true)}
                              className="px-4 py-2.5 bg-[#166534] hover:bg-[#14532D] text-white rounded text-xs font-semibold cursor-pointer"
                            >
                              Boost for 1 hour
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                notify(
                                  '1-hour boost becomes available once your profile is approved and visible.',
                                  'info'
                                )
                              }
                              className="px-4 py-2.5 bg-[#76A844] text-white/95 rounded text-xs font-medium cursor-not-allowed"
                            >
                              Not available - Profile not visible
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Dark Card: Free Listing / Upgrade to VIP */}
                      <div className="bg-[#1B1B1B] border border-[#323232] rounded p-5 space-y-4">
                        <div className="border-b border-[#2D2D2D] pb-2.5">
                          <h3 className="text-xl font-normal text-white capitalize">
                            {activeProfile.planTier === 'vip' || activeProfile.featured
                              ? 'VIP Listing'
                              : activeProfile.planTier === 'featured'
                              ? 'Featured Listing'
                              : activeProfile.planTier === 'basic'
                              ? 'Basic Listing'
                              : 'Free Listing'}
                          </h3>
                        </div>
                        <p className="text-xs sm:text-sm text-[#D4D4D4]">
                          {activeProfile.planTier === 'vip' || activeProfile.featured
                            ? 'Your profile has priority placement across city pages.'
                            : 'Upgrade to VIP and get more enquiries!'}
                        </p>
                        <div>
                          <Link
                            to={`/upgrade/${encodeURIComponent(activeProfile.id)}`}
                            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#E5A910] hover:bg-[#F2B705] text-[#141414] rounded-[3px] text-sm font-semibold transition-colors"
                          >
                            <span>Upgrade now</span>
                            <ArrowRight className="w-4 h-4" />
                          </Link>
                        </div>
                        <p className="text-xs text-[#D4D4D4] font-mono-tabular">
                          <strong className="text-white">Credits:</strong> &euro;0
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Bottom 3-Card Row: Contacts, Verify photos, Link to us */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  {/* Card 1: Contacts (last 30 days) */}
                  <div className="bg-[#232323] border border-[#343434] rounded p-5 flex flex-col justify-between gap-4">
                    <div>
                      <div className="border-b border-[#343434] pb-2.5">
                        <h3 className="text-lg font-normal text-white">
                          Contacts{' '}
                          <span className="text-xs text-[#A3A3A3]">(last 30 days)</span>
                        </h3>
                      </div>
                      <div className="mt-4 flex items-center gap-2 text-lg font-semibold text-white font-mono-tabular">
                        <Mail className="w-4 h-4 text-[#D4D4D4]" />
                        <span>{activeProfileInquiries.length}</span>
                      </div>
                    </div>
                    <div>
                      <button
                        type="button"
                        onClick={() => setStatsModalOpen(true)}
                        className="px-4 py-2 bg-[#E5A910] hover:bg-[#F2B705] text-[#141414] rounded-[3px] text-xs font-semibold cursor-pointer"
                      >
                        View statistics
                      </button>
                    </div>
                  </div>

                  {/* Card 2: Verify photos */}
                  <div className="bg-[#232323] border border-[#343434] rounded p-5 flex flex-col justify-between gap-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-3 flex-1">
                        <div className="border-b border-[#343434] pb-2.5">
                          <h3 className="text-lg font-normal text-white">Verify photos</h3>
                        </div>
                        <p className="text-xs sm:text-sm text-[#D4D4D4]">
                          {activeProfile.verified
                            ? 'Your photos and identity are verified.'
                            : activeProfileVerification?.status === 'pending'
                            ? 'Your verification request is under compliance review.'
                            : 'Verified profiles get more enquiries.'}
                        </p>
                      </div>

                      <div className="text-center shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            if (activeProfile.status === 'published') {
                              navigate(`/profile/${activeProfile.slug}`);
                            } else {
                              setStatsModalOpen(true);
                            }
                          }}
                          className="relative w-14 h-14 rounded overflow-hidden border border-[#444444] block cursor-pointer"
                        >
                          <SafeImage
                            src={activeProfile.photos[0]}
                            alt="Verification preview"
                            fallbackTitle={activeProfile.displayName}
                            className="w-full h-full object-cover"
                          />
                          <span className="absolute left-0.5 bottom-0.5 w-4 h-4 rounded-sm bg-[#F2B705] text-[#141414] inline-flex items-center justify-center">
                            <Check className="w-3 h-3 stroke-[3]" />
                          </span>
                        </button>
                        <span className="block text-[11px] text-[#A3A3A3] mt-1">Preview</span>
                      </div>
                    </div>

                    <div className="space-y-2.5">
                      {activeProfile.verified ? (
                        <span className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#122618] border border-[#166534] text-[#86EFAC] rounded-[3px] text-xs font-semibold">
                          <ShieldCheck className="w-4 h-4" />
                          Photos Verified
                        </span>
                      ) : activeProfileVerification?.status === 'pending' ? (
                        <span className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#2D2614] border border-[#CA8A04] text-[#FDE68A] rounded-[3px] text-xs font-semibold">
                          <ShieldCheck className="w-4 h-4" />
                          Verification Pending
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setVerifyModalOpen(true)}
                          className="px-4 py-2 bg-[#E5A910] hover:bg-[#F2B705] text-[#141414] rounded-[3px] text-xs font-semibold cursor-pointer"
                        >
                          Verify now
                        </button>
                      )}

                      <div>
                        <button
                          type="button"
                          onClick={() =>
                            void copyText(
                              `${window.location.origin}/auth`,
                              'Verification link'
                            )
                          }
                          className="inline-flex items-center gap-1.5 text-xs text-[#E5A910] hover:underline cursor-pointer"
                        >
                          <Share2 className="w-3.5 h-3.5" />
                          <span>Share verification link</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Card 3: Link to us */}
                  <div className="bg-[#232323] border border-[#343434] rounded p-5 flex flex-col justify-between gap-4">
                    <div>
                      <div className="border-b border-[#343434] pb-2.5">
                        <h3 className="text-lg font-normal text-white">Link to us</h3>
                      </div>
                      <p className="mt-4 text-xs sm:text-sm text-[#D4D4D4] leading-relaxed">
                        Link to us from your site and get free credits.
                      </p>
                    </div>
                    <div>
                      <button
                        type="button"
                        onClick={() => setLinkToUsModalOpen(true)}
                        className="px-4 py-2 bg-[#E5A910] hover:bg-[#F2B705] text-[#141414] rounded-[3px] text-xs font-semibold cursor-pointer"
                      >
                        Find out more
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        {/* TAB 2: INQUIRIES INBOX */}
        {activeTab === 'inquiries' && (
          <div className="space-y-4">
            <div className="bg-[#232323] border border-[#343434] rounded p-4 text-xs text-[#B3B3B3]">
              Contact form messages sent to your listings arrive privately here (delivery email:{' '}
              <strong className="text-white">{privateUser?.email || firebaseUser.email}</strong>).
            </div>
            {myInquiries.length === 0 ? (
              <div className="bg-[#232323] border border-[#343434] rounded p-8 text-sm text-[#B3B3B3]">
                No inquiries received yet. Ensure &ldquo;Show contact form&rdquo; is enabled on your
                profile.
              </div>
            ) : (
              myInquiries.map((inq) => (
                <div
                  key={inq.id}
                  className="bg-[#232323] border border-[#343434] rounded p-5 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-white">{inq.senderName}</span>
                      <span className="text-[#9E9E9E]">&middot; for {inq.profileName}</span>
                      <span
                        className={`px-2 py-0.5 rounded uppercase text-[10px] font-semibold ${
                          inq.status === 'unread'
                            ? 'bg-[#F2B705] text-[#141414]'
                            : 'bg-[#2B2B2B] text-[#B3B3B3]'
                        }`}
                      >
                        {inq.status}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      {inq.status === 'unread' && (
                        <button
                          type="button"
                          onClick={async () => {
                            await updateInquiryStatus(inq.id, 'read');
                            await loadData();
                          }}
                          className="px-2.5 py-1 bg-[#2A2A2A] hover:bg-[#3A3A3A] text-[#F2B705] rounded cursor-pointer"
                        >
                          Mark Read
                        </button>
                      )}
                      {inq.status !== 'archived' && (
                        <button
                          type="button"
                          onClick={async () => {
                            await updateInquiryStatus(inq.id, 'archived');
                            await loadData();
                          }}
                          className="px-2.5 py-1 border border-[#3A3A3A] text-[#B3B3B3] hover:text-white rounded cursor-pointer"
                        >
                          Archive
                        </button>
                      )}
                    </div>
                  </div>
                  <p className="text-xs text-[#F2B705]">
                    Contact: {inq.senderContact}
                    {inq.preferredTime ? ` · Preferred Time: ${inq.preferredTime}` : ''}
                  </p>
                  <p className="text-sm text-[#E5E5E5] leading-relaxed">{inq.message}</p>
                </div>
              ))
            )}
          </div>
        )}

        {/* TAB 3: AGENCY PROFILE */}
        {activeTab === 'agency' && (
          <form
            onSubmit={handleSaveAgency}
            className="bg-[#232323] border border-[#343434] rounded p-6 sm:p-8 max-w-3xl space-y-5"
          >
            <h2 className="font-display text-2xl font-semibold text-white">
              {myAgencies[0] ? 'Update Agency Profile' : 'Register an Agency'}
            </h2>
            <p className="text-xs text-[#B3B3B3]">
              Agencies can represent multiple verified profiles under one authorized concierge desk.
            </p>

            <div>
              <label className="block text-xs font-medium text-[#D4D4D4] mb-1">Agency Name</label>
              <input
                type="text"
                value={agName}
                onChange={(e) => setAgName(e.target.value)}
                required
                minLength={2}
                maxLength={100}
                className={inputClass}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#D4D4D4] mb-1">Country</label>
                <select
                  value={agCountrySlug}
                  onChange={(e) => setAgCountrySlug(e.target.value)}
                  className={inputClass}
                >
                  {countries.map((c) => (
                    <option key={c.id} value={c.slug}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#D4D4D4] mb-1">City</label>
                <select
                  value={agCitySlug}
                  onChange={(e) => setAgCitySlug(e.target.value)}
                  className={inputClass}
                >
                  {agFilteredCities.map((c) => (
                    <option key={c.id} value={c.slug}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#D4D4D4] mb-1">Description</label>
              <textarea
                rows={4}
                value={agDesc}
                onChange={(e) => setAgDesc(e.target.value)}
                required
                minLength={20}
                maxLength={1500}
                className="w-full p-3 bg-[#262626] border border-[#3A3A3A] text-white rounded text-sm focus:outline-none focus:border-[#F2B705]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#D4D4D4] mb-1">
                  Languages (comma separated)
                </label>
                <input
                  type="text"
                  value={agLanguages}
                  onChange={(e) => setAgLanguages(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#D4D4D4] mb-1">
                  Concierge Desk Contact
                </label>
                <input
                  type="text"
                  value={agContact}
                  onChange={(e) => setAgContact(e.target.value)}
                  maxLength={160}
                  className={inputClass}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={savingAgency}
              className="px-6 py-2.5 bg-[#E5A910] hover:bg-[#F2B705] text-[#141414] rounded text-xs font-semibold disabled:opacity-50 cursor-pointer"
            >
              {savingAgency ? 'Saving Agency...' : 'Save Agency Record'}
            </button>
          </form>
        )}

        {/* TAB 4: RECEIVED REVIEWS */}
        {activeTab === 'reviews' && (
          <div className="space-y-4">
            {myReviews.length === 0 ? (
              <div className="bg-[#232323] border border-[#343434] rounded p-8 text-sm text-[#B3B3B3]">
                No approved reviews received yet on your listings.
              </div>
            ) : (
              myReviews.map((rev) => (
                <div key={rev.id} className="bg-[#232323] border border-[#343434] rounded p-5">
                  <div className="flex items-center justify-between text-xs text-[#9E9E9E]">
                    <span>
                      For <strong className="text-white">{rev.profileName}</strong> by{' '}
                      {rev.authorName}
                    </span>
                    <span className="font-mono-tabular font-semibold text-[#F2B705]">
                      {rev.rating.toFixed(1)} / 5.0
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm font-semibold text-white">{rev.title}</p>
                  <p className="mt-1 text-sm text-[#D4D4D4]">{rev.comment}</p>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* MODAL: Delete Profile Confirmation */}
      {deleteConfirmOpen && activeProfile && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md bg-[#232323] border border-[#3F3F3F] rounded-md p-6 space-y-4">
            <h3 className="text-lg font-semibold text-white">Delete profile permanently?</h3>
            <p className="text-sm text-[#D4D4D4]">
              Are you sure you want to delete{' '}
              <strong className="text-white">{activeProfile.displayName}</strong> in{' '}
              {activeProfile.cityName}? This cannot be undone.
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeleteConfirmOpen(false)}
                className="px-4 py-2 border border-[#444444] text-[#D4D4D4] rounded text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deletingProfile}
                onClick={() => void handleDeleteActiveProfile()}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#991B1B] hover:bg-[#7F1D1D] text-white rounded text-xs font-semibold cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {deletingProfile ? 'Deleting...' : 'Delete profile'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Verify Photos / Identity */}
      {verifyModalOpen && activeProfile && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md bg-[#232323] border border-[#3F3F3F] rounded-md p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#343434] pb-3">
              <h3 className="text-lg font-medium text-white">Verify Photos &amp; Identity</h3>
              <button
                type="button"
                onClick={() => setVerifyModalOpen(false)}
                className="text-[#9E9E9E] hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmitPhotoVerification} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#D4D4D4] mb-1">
                  Verification Document Type
                </label>
                <select
                  value={verifyDocType}
                  onChange={(e) =>
                    setVerifyDocType(
                      e.target.value as 'passport' | 'national_id' | 'agency_license'
                    )
                  }
                  className={inputClass}
                >
                  <option value="passport">Government Passport (18+ Check)</option>
                  <option value="national_id">National Identity Card</option>
                  <option value="agency_license">Registered Agency Business License</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#D4D4D4] mb-1">
                  Consent &amp; Photo Ownership Attestation
                </label>
                <textarea
                  rows={3}
                  required
                  minLength={10}
                  maxLength={300}
                  value={verifyStatement}
                  onChange={(e) => setVerifyStatement(e.target.value)}
                  className="w-full p-3 bg-[#262626] border border-[#3A3A3A] text-white rounded text-xs focus:outline-none focus:border-[#F2B705]"
                />
              </div>
              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setVerifyModalOpen(false)}
                  className="px-4 py-2 border border-[#444444] text-[#D4D4D4] rounded text-xs cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingVerify}
                  className="px-5 py-2 bg-[#E5A910] hover:bg-[#F2B705] text-[#141414] rounded text-xs font-semibold cursor-pointer"
                >
                  {submittingVerify ? 'Submitting...' : 'Submit Verification'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Profile Statistics & Contacts */}
      {statsModalOpen && activeProfile && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md bg-[#232323] border border-[#3F3F3F] rounded-md p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#343434] pb-3">
              <h3 className="text-lg font-medium text-white">
                Statistics · {activeProfile.displayName}
              </h3>
              <button
                type="button"
                onClick={() => setStatsModalOpen(false)}
                className="text-[#9E9E9E] hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-[#1B1B1B] border border-[#343434] rounded p-3.5">
                <p className="text-xs text-[#9E9E9E]">Profile Views</p>
                <p className="mt-1 text-xl font-semibold text-white font-mono-tabular flex items-center gap-1.5">
                  <Eye className="w-4 h-4 text-[#F2B705]" />
                  {activeProfile.viewCount || 0}
                </p>
              </div>
              <div className="bg-[#1B1B1B] border border-[#343434] rounded p-3.5">
                <p className="text-xs text-[#9E9E9E]">Inquiries Received</p>
                <p className="mt-1 text-xl font-semibold text-white font-mono-tabular flex items-center gap-1.5">
                  <Mail className="w-4 h-4 text-[#F2B705]" />
                  {activeProfileInquiries.length}
                </p>
              </div>
              <div className="bg-[#1B1B1B] border border-[#343434] rounded p-3.5">
                <p className="text-xs text-[#9E9E9E]">Approved Reviews</p>
                <p className="mt-1 text-xl font-semibold text-white font-mono-tabular">
                  {activeProfile.reviewCount || 0}
                </p>
              </div>
              <div className="bg-[#1B1B1B] border border-[#343434] rounded p-3.5">
                <p className="text-xs text-[#9E9E9E]">All Listings Views</p>
                <p className="mt-1 text-xl font-semibold text-white font-mono-tabular">
                  {totalViews}
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-3 pt-1">
              <button
                type="button"
                onClick={() => {
                  setStatsModalOpen(false);
                  setActiveTab('inquiries');
                }}
                className="px-4 py-2 bg-[#E5A910] hover:bg-[#F2B705] text-[#141414] rounded text-xs font-semibold cursor-pointer"
              >
                Open Inquiries Inbox
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Top Spot Auctions / Boost */}
      {auctionsModalOpen && activeProfile && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md bg-[#232323] border border-[#3F3F3F] rounded-md p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#343434] pb-3">
              <h3 className="text-lg font-medium text-white">
                Top Spots · {activeProfile.cityName}
              </h3>
              <button
                type="button"
                onClick={() => setAuctionsModalOpen(false)}
                className="text-[#9E9E9E] hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-sm text-[#D4D4D4] leading-relaxed">
              Top Spots showcase verified profiles at the very top of{' '}
              <strong className="text-white">{activeProfile.cityName}</strong> search results.
              {activeProfile.status !== 'published'
                ? ' Your profile must finish moderation and become visible before activating a Top Spot.'
                : ' Complete photo verification to qualify for featured placement.'}
            </p>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setAuctionsModalOpen(false)}
                className="px-4 py-2 border border-[#444444] text-[#D4D4D4] rounded text-xs cursor-pointer"
              >
                Close
              </button>
              {!activeProfile.verified && (
                <button
                  type="button"
                  onClick={() => {
                    setAuctionsModalOpen(false);
                    setVerifyModalOpen(true);
                  }}
                  className="px-4 py-2 bg-[#E5A910] text-[#141414] rounded text-xs font-semibold cursor-pointer"
                >
                  Verify Photos First
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Link to us */}
      {linkToUsModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md bg-[#232323] border border-[#3F3F3F] rounded-md p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#343434] pb-3">
              <h3 className="text-lg font-medium text-white">Link to Us</h3>
              <button
                type="button"
                onClick={() => setLinkToUsModalOpen(false)}
                className="text-[#9E9E9E] hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-[#D4D4D4] leading-relaxed">
              Add a verified backlink to your personal website to help visitors confirm your authentic
              SereneSpace profile.
            </p>
            <pre className="p-3 bg-[#171717] border border-[#333333] rounded text-[11px] text-[#F2B705] overflow-x-auto whitespace-pre-wrap break-all">
              {partnerLinkHtml}
            </pre>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => void copyText(partnerLinkHtml, 'HTML embed code')}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#E5A910] text-[#141414] rounded text-xs font-semibold cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                {copiedKey === 'HTML embed code' ? 'Copied' : 'Copy HTML Code'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Need Help? */}
      {helpModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md bg-[#232323] border border-[#3F3F3F] rounded-md p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#343434] pb-3">
              <h3 className="text-lg font-medium text-white">Advertiser Help &amp; Moderation</h3>
              <button
                type="button"
                onClick={() => setHelpModalOpen(false)}
                className="text-[#9E9E9E] hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="text-xs text-[#D4D4D4] space-y-2.5 leading-relaxed">
              <p>
                <strong className="text-white">How long does moderation take?</strong> New profiles
                are typically reviewed within 48 hours for 18+ compliance and non-explicit photo
                standards.
              </p>
              <p>
                <strong className="text-white">Want faster visibility?</strong> Submit your
                identity/photo verification from the &ldquo;Verify photos&rdquo; card and add at
                least 3–4 clear studio portraits.
              </p>
            </div>
            <div className="flex justify-between items-center pt-2">
              <Link to="/safety" className="text-xs text-[#E5A910] hover:underline">
                Read Safety &amp; Policies
              </Link>
              <button
                type="button"
                onClick={() => setHelpModalOpen(false)}
                className="px-4 py-2 bg-[#E5A910] text-[#141414] rounded text-xs font-semibold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
