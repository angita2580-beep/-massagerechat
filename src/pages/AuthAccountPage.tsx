import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { isSignInWithEmailLink } from 'firebase/auth';
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Heart,
  LogOut,
  Mail,
  RefreshCw,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { SafeImage } from '../components/SafeImage';
import { useApp } from '../context/AppContext';
import { auth } from '../lib/firebase';
import {
  deleteOwnAccountDocs,
  ensureUserDocs,
  submitVerificationRequest,
} from '../services/directoryService';
import type { AccountType } from '../types/directory';

type AuthPanelMode = 'signin' | 'register' | 'forgot' | 'resend';
type RegisterTrack = 'visitor' | 'advertiser';

const PENDING_REG_KEY = 'serenespace_pending_registration_v1';

interface PendingRegistration {
  email: string;
  displayName: string;
  accountType: AccountType;
  ageConfirmed18Plus: boolean;
  consentConfirmed: boolean;
}

function readPendingRegistration(): PendingRegistration | null {
  try {
    const raw = window.localStorage.getItem(PENDING_REG_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as PendingRegistration;
  } catch {
    return null;
  }
}

function writePendingRegistration(data: PendingRegistration | null) {
  try {
    if (!data) {
      window.localStorage.removeItem(PENDING_REG_KEY);
    } else {
      window.localStorage.setItem(PENDING_REG_KEY, JSON.stringify(data));
    }
  } catch {
    // ignore storage errors
  }
}

function UserGoldSilhouette() {
  return (
    <svg
      viewBox="0 0 120 140"
      className="w-28 h-32 mx-auto"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="userGoldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FDE047" />
          <stop offset="55%" stopColor="#F2B705" />
          <stop offset="100%" stopColor="#CA8A04" />
        </linearGradient>
      </defs>
      {/* Head & Hairline */}
      <path
        fill="url(#userGoldGrad)"
        d="M60 12c-9.5 0-16.5 7-16.5 17.5 0 8.8 5.2 17 16.5 17s16.5-8.2 16.5-17C76.5 19 69.5 12 60 12z"
      />
      {/* Neck & Tailored Jacket */}
      <path
        fill="url(#userGoldGrad)"
        d="M52 46h16l4 10c14.5 3.5 24 12.5 24 27v29c0 8-14 14-36 14s-36-6-36-14V83c0-14.5 9.5-23.5 24-27l4-10z"
      />
      {/* Lapel & Clasped Hands Accent */}
      <path
        fill="#1E1E1E"
        d="M52 52l8 16 8-16-4 22-4 3-4-3-4-22z"
      />
      <path
        fill="#FDE68A"
        opacity="0.45"
        d="M51 86c0-4 4-7 9-7s9 3 9 7v11c0 4-4 7-9 7s-9-3-9-7V86z"
      />
    </svg>
  );
}

function AdvertiserGoldSilhouette() {
  return (
    <svg
      viewBox="0 0 140 140"
      className="w-32 h-32 mx-auto"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="advGoldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FDE047" />
          <stop offset="55%" stopColor="#F2B705" />
          <stop offset="100%" stopColor="#CA8A04" />
        </linearGradient>
      </defs>
      {/* Graceful seated studio artist silhouette */}
      <path
        fill="url(#advGoldGrad)"
        d="M67 16c6.5 0 12 5.2 12 12.2 0 4.8-2.3 9-5.8 11.4 3.4 2.4 7.8 4.4 9.2 10.6 1.5 6.8-3.4 17-7.2 24.4l15.8-8.2c3.8-1.8 8.3.2 9.4 4.2l8.5 36.2c.9 3.6-1.4 7.2-5 8l-9.2 2c-2.6.6-5.2-1-5.8-3.6l-4.2-19.6-19 11.8c-4.5 2.7-10.2 2.4-14.5-.8L37 97.6l-11 21.8c-1.8 3.4-6 4.8-9.5 3l-6.4-3.3c-2.8-1.4-3.9-4.9-2.4-7.7l15.5-29.8c2.6-4.8 7.8-7.5 13.2-6.8l9.8 1.2 8.2-26.2c1.6-5.2 5.4-8.8 10.2-10.4-3.1-2.2-5.1-6-5.1-10.4C59.5 21.2 61.5 16 67 16z"
      />
      {/* Supporting studio arm line */}
      <path
        fill="url(#advGoldGrad)"
        d="M84 56l26 56c1.2 2.6-.7 5.6-3.6 5.6h-5.8c-2 0-3.8-1.2-4.6-3L76 70l8-14z"
      />
    </svg>
  );
}

export function AuthAccountPage() {
  const {
    authReady,
    firebaseUser,
    publicUser,
    privateUser,
    isAdmin,
    signInWithGoogle,
    signInWithEmail,
    registerWithEmail,
    sendPasswordReset,
    sendEmailSignInLink,
    completeEmailSignInLink,
    resendEmailConfirmation,
    logout,
    refreshUserProfile,
    profiles,
    favoriteIds,
    toggleFavorite,
    notify,
  } = useApp();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectPath = searchParams.get('redirect') || '';

  const formPanelRef = useRef<HTMLDivElement>(null);

  // Panel State for Unauthenticated View
  const [panelMode, setPanelMode] = useState<AuthPanelMode>(() => {
    const m = searchParams.get('mode');
    if (m === 'register' || m === 'forgot' || m === 'resend') return m;
    return 'signin';
  });
  const [registerTrack, setRegisterTrack] = useState<RegisterTrack>(() =>
    searchParams.get('role') === 'visitor' ? 'visitor' : 'advertiser'
  );
  const [advertiserKind, setAdvertiserKind] = useState<'individual' | 'agency'>('individual');

  // Sign In Inputs
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [authFeedback, setAuthFeedback] = useState<{
    tone: 'error' | 'success' | 'info' | 'provider_setup';
    text: string;
  } | null>(null);

  // Registration Inputs
  const [regDisplayName, setRegDisplayName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [regAge18Plus, setRegAge18Plus] = useState(false);
  const [regConsent, setRegConsent] = useState(false);

  // Email 2FA / Passwordless Link Completion
  const [checkingEmailLink, setCheckingEmailLink] = useState(false);
  const [needsEmailForLink, setNeedsEmailForLink] = useState(false);
  const [emailForLink, setEmailForLink] = useState('');

  // Account Settings State (Authenticated View)
  const [displayName, setDisplayName] = useState('');
  const [accountType, setAccountType] = useState<AccountType>('individual');
  const [phone, setPhone] = useState('');
  const [legalName, setLegalName] = useState('');
  const [age18Plus, setAge18Plus] = useState(false);
  const [consentConfirmed, setConsentConfirmed] = useState(false);
  const [savingAccount, setSavingAccount] = useState(false);

  const [docType, setDocType] = useState<'passport' | 'national_id' | 'agency_license'>('passport');
  const [consentStatement, setConsentStatement] = useState(
    'I confirm I am at least 18 years of age, voluntarily creating or managing my own authorized listing.'
  );
  const [submittingVerif, setSubmittingVerif] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [checkingVerifRefresh, setCheckingVerifRefresh] = useState(false);

  useEffect(() => {
    const titles: Record<AuthPanelMode, string> = {
      signin: 'Sign in — SereneSpace',
      register: 'Register — SereneSpace',
      forgot: 'Forgot your password — SereneSpace',
      resend: 'Confirmation email — SereneSpace',
    };
    document.title = firebaseUser
      ? 'Account, Verification & Registration — SereneSpace'
      : titles[panelMode];
  }, [firebaseUser, panelMode]);

  // Complete passwordless email 2FA link if user arrived via link
  useEffect(() => {
    if (!authReady) return;
    if (!isSignInWithEmailLink(auth, window.location.href)) return;

    let savedEmail = '';
    try {
      savedEmail = window.localStorage.getItem('serenespace_email_link_address') || '';
    } catch {
      savedEmail = '';
    }

    if (!savedEmail) {
      setNeedsEmailForLink(true);
      return;
    }

    setCheckingEmailLink(true);
    completeEmailSignInLink(savedEmail, window.location.href)
      .then((res) => {
        if (!res.user) {
          setAuthFeedback({
            tone: 'error',
            text: res.errorMessage || 'Could not verify the email sign-in link.',
          });
        }
      })
      .finally(() => setCheckingEmailLink(false));
  }, [authReady, completeEmailSignInLink]);

  // Sync authenticated profile & auto-apply pending registration once email is verified
  useEffect(() => {
    if (!firebaseUser) return;

    const pending = readPendingRegistration();
    if (
      firebaseUser.emailVerified &&
      !publicUser &&
      pending &&
      firebaseUser.email &&
      pending.email.toLowerCase() === firebaseUser.email.toLowerCase() &&
      pending.ageConfirmed18Plus &&
      pending.consentConfirmed
    ) {
      ensureUserDocs(firebaseUser.uid, {
        displayName: pending.displayName || firebaseUser.displayName || 'Member',
        email: firebaseUser.email,
        accountType: pending.accountType,
        ageConfirmed18Plus: true,
        consentConfirmed: true,
      })
        .then(async () => {
          writePendingRegistration(null);
          await refreshUserProfile();
          notify('Account verified and registration completed.', 'success');
          if (redirectPath) {
            navigate(redirectPath, { replace: true });
          } else if (pending.accountType === 'individual' || pending.accountType === 'agency') {
            navigate('/add-profile', { replace: true });
          }
        })
        .catch(() => {
          // fallback to manual settings form
        });
      return;
    }

    setDisplayName(publicUser?.displayName || firebaseUser.displayName || '');
    const preferredFromQuery =
      searchParams.get('role') === 'visitor'
        ? 'visitor'
        : searchParams.get('role') === 'advertiser'
        ? advertiserKind
        : undefined;
    setAccountType(
      publicUser?.accountType || pending?.accountType || preferredFromQuery || 'individual'
    );
    setPhone(privateUser?.phone || '');
    setLegalName(privateUser?.legalName || firebaseUser.displayName || '');
    if (publicUser) {
      setAge18Plus(publicUser.ageConfirmed18Plus);
      setConsentConfirmed(publicUser.consentConfirmed);
    }
  }, [
    firebaseUser,
    publicUser,
    privateUser,
    advertiserKind,
    navigate,
    notify,
    redirectPath,
    refreshUserProfile,
    searchParams,
  ]);

  const switchMode = (nextMode: AuthPanelMode, track?: RegisterTrack) => {
    setAuthFeedback(null);
    setPanelMode(nextMode);
    if (track) {
      setRegisterTrack(track);
    }
    if (nextMode === 'register' && emailInput && !regEmail) {
      setRegEmail(emailInput);
    }
    if ((nextMode === 'forgot' || nextMode === 'resend') && regEmail && !emailInput) {
      setEmailInput(regEmail);
    }
    formPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleAuthErrorFeedback = (code?: string, fallback?: string) => {
    if (code === 'auth/operation-not-allowed') {
      setAuthFeedback({
        tone: 'provider_setup',
        text: 'Email/Password sign-in is not yet enabled in Firebase Console for this project. Enable it under Authentication -> Sign-in method -> Email/Password, or use Continue with Google below.',
      });
      return;
    }
    if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
      setAuthFeedback({
        tone: 'error',
        text: 'Invalid email or password. Please check your credentials or reset your password.',
      });
      return;
    }
    if (code === 'auth/email-already-in-use') {
      setAuthFeedback({
        tone: 'error',
        text: 'An account with this email already exists. Try signing in or resetting your password.',
      });
      return;
    }
    if (code === 'auth/weak-password') {
      setAuthFeedback({
        tone: 'error',
        text: 'Password must be at least 6 characters.',
      });
      return;
    }
    if (code === 'auth/too-many-requests') {
      setAuthFeedback({
        tone: 'error',
        text: 'Too many attempts. Please wait a moment before trying again.',
      });
      return;
    }
    setAuthFeedback({
      tone: 'error',
      text: fallback || 'Unable to complete authentication request.',
    });
  };

  const handleEmailSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthFeedback(null);
    setAuthSubmitting(true);
    try {
      const res = await signInWithEmail(emailInput, passwordInput, rememberMe);
      if (!res.user) {
        handleAuthErrorFeedback(res.errorCode, res.errorMessage);
        return;
      }
      if (res.user.emailVerified && redirectPath) {
        navigate(redirectPath, { replace: true });
      }
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleSend2faEmailLink = async () => {
    if (!emailInput.trim()) {
      setAuthFeedback({
        tone: 'error',
        text: 'Enter your email address first to receive a 2FA sign-in link.',
      });
      return;
    }
    setAuthFeedback(null);
    setAuthSubmitting(true);
    try {
      const res = await sendEmailSignInLink(emailInput);
      if (!res.ok) {
        handleAuthErrorFeedback(res.errorCode, res.errorMessage);
        return;
      }
      setAuthFeedback({
        tone: 'success',
        text: `A sign-in verification link has been sent to ${emailInput.trim()}. Open it on this browser to log in.`,
      });
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleCompleteEmailLinkManual = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthSubmitting(true);
    try {
      const res = await completeEmailSignInLink(emailForLink, window.location.href);
      if (!res.user) {
        handleAuthErrorFeedback(res.errorCode, res.errorMessage);
      } else {
        setNeedsEmailForLink(false);
      }
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthFeedback(null);
    if (!regAge18Plus || !regConsent) {
      setAuthFeedback({
        tone: 'error',
        text: 'Please confirm that you are 18+ and registering voluntarily.',
      });
      return;
    }
    if (regPassword.length < 6) {
      setAuthFeedback({
        tone: 'error',
        text: 'Password must be at least 6 characters long.',
      });
      return;
    }
    if (regPassword !== regConfirmPassword) {
      setAuthFeedback({
        tone: 'error',
        text: 'Passwords do not match.',
      });
      return;
    }

    const chosenRole: AccountType =
      registerTrack === 'visitor' ? 'visitor' : advertiserKind;

    setAuthSubmitting(true);
    try {
      writePendingRegistration({
        email: regEmail.trim(),
        displayName: regDisplayName.trim(),
        accountType: chosenRole,
        ageConfirmed18Plus: true,
        consentConfirmed: true,
      });

      const res = await registerWithEmail(regEmail, regPassword, regDisplayName);
      if (!res.user) {
        writePendingRegistration(null);
        handleAuthErrorFeedback(res.errorCode, res.errorMessage);
      }
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthFeedback(null);
    setAuthSubmitting(true);
    try {
      const res = await sendPasswordReset(emailInput);
      if (!res.ok) {
        handleAuthErrorFeedback(res.errorCode, res.errorMessage);
        return;
      }
      setAuthFeedback({
        tone: 'success',
        text: `Password reset email sent to ${emailInput.trim()}. Please check your inbox.`,
      });
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleResendSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthFeedback(null);
    setAuthSubmitting(true);
    try {
      const res = await resendEmailConfirmation(emailInput, passwordInput);
      if (!res.ok) {
        handleAuthErrorFeedback(res.errorCode, res.errorMessage);
        return;
      }
      if (res.alreadyVerified) {
        setAuthFeedback({
          tone: 'success',
          text: 'Your email is already verified! You are signed in.',
        });
      } else {
        setAuthFeedback({
          tone: 'success',
          text: `Confirmation email sent to ${emailInput.trim()}. Please check your inbox and spam folder.`,
        });
      }
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleGoogleSignIn = async (intendedTrack?: RegisterTrack) => {
    if (intendedTrack) {
      const chosenRole: AccountType =
        intendedTrack === 'visitor' ? 'visitor' : advertiserKind;
      setAccountType(chosenRole);
    }
    const user = await signInWithGoogle();
    if (user && redirectPath) {
      navigate(redirectPath);
    }
  };

  const handleCheckVerificationStatus = async () => {
    if (!auth.currentUser) return;
    setCheckingVerifRefresh(true);
    try {
      await auth.currentUser.reload();
      await auth.currentUser.getIdToken(true);
      await refreshUserProfile();
      if (auth.currentUser.emailVerified) {
        notify('Email verified! Welcome to SereneSpace.', 'success');
      } else {
        notify('Email is not verified yet. Please click the link in your inbox.', 'info');
      }
    } catch {
      notify('Unable to refresh verification status.', 'error');
    } finally {
      setCheckingVerifRefresh(false);
    }
  };

  const handleSaveAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    if (!age18Plus || !consentConfirmed) {
      notify('You must confirm 18+ adulthood and voluntary consent to continue.', 'error');
      return;
    }
    setSavingAccount(true);
    try {
      await ensureUserDocs(firebaseUser.uid, {
        displayName: displayName.trim(),
        email: firebaseUser.email || '',
        accountType,
        phone: phone.trim(),
        legalName: legalName.trim(),
        ageConfirmed18Plus: true,
        consentConfirmed: true,
      });
      await refreshUserProfile();
      notify('Account profile and private contact settings saved.', 'success');
      if (redirectPath) {
        navigate(redirectPath);
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to save account settings.', 'error');
    } finally {
      setSavingAccount(false);
    }
  };

  const handleVerificationSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    setSubmittingVerif(true);
    try {
      await submitVerificationRequest({
        uid: firebaseUser.uid,
        profileId: '',
        applicantName:
          legalName.trim() || displayName.trim() || firebaseUser.displayName || 'Applicant',
        accountType: accountType === 'agency' ? 'agency' : 'individual',
        documentType: docType,
        consentStatement: consentStatement.trim(),
      });
      notify('Verification request submitted for compliance review.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to submit verification.', 'error');
    } finally {
      setSubmittingVerif(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (!firebaseUser) return;
    try {
      await deleteOwnAccountDocs(firebaseUser.uid);
      await logout();
      navigate('/');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to delete account data.', 'error');
    }
  };

  const inputClass =
    'w-full h-10 px-3 bg-[#262626] border border-[#3A3A3A] text-white placeholder:text-[#737373] rounded text-sm focus:outline-none focus:border-[#F2B705]';
  const whiteAuthInputClass =
    'w-full h-11 px-3.5 bg-white border border-[#D4D4D4] text-[#141414] placeholder:text-[#737373] rounded-[3px] text-sm focus:outline-none focus:ring-2 focus:ring-[#F2B705]';

  const subBarTitle = firebaseUser
    ? !firebaseUser.emailVerified
      ? 'Verify email'
      : 'Account'
    : panelMode === 'register'
    ? registerTrack === 'visitor'
      ? 'Register (User)'
      : 'Register (Advertiser)'
    : panelMode === 'forgot'
    ? 'Forgot your password?'
    : panelMode === 'resend'
    ? 'Confirmation email'
    : 'Sign in';

  const handleSubBarBack = () => {
    if (!firebaseUser && panelMode !== 'signin') {
      switchMode('signin');
      return;
    }
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate('/');
    }
  };

  if (!authReady || checkingEmailLink) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center text-sm text-[#B3B3B3]">
        {checkingEmailLink ? 'Verifying email sign-in link...' : 'Loading authentication session...'}
      </div>
    );
  }

  // Unauthenticated View — Exact two-column Sign In & Register layout matching screenshot
  if (!firebaseUser) {
    return (
      <div className="min-h-[calc(100vh-4rem)] bg-[#1D1D1D]">
        {/* Top Context Sub-Bar (< Back | Sign in) */}
        <div className="bg-[#242424] border-b border-[#323232]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-11 flex items-center justify-between">
            <button
              type="button"
              onClick={handleSubBarBack}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#F2B705] hover:underline cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              Back
            </button>
            <span className="text-sm font-medium text-white">{subBarTitle}</span>
            <span className="w-12" aria-hidden="true" />
          </div>
        </div>

        {/* Main Two-Column Auth Workspace */}
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
          {needsEmailForLink && (
            <form
              onSubmit={handleCompleteEmailLinkManual}
              className="mb-8 p-5 bg-[#252525] border border-[#F2B705]/60 rounded max-w-xl"
            >
              <p className="text-sm font-medium text-white mb-2">
                Confirm your email address to complete 2FA sign-in
              </p>
              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  type="email"
                  required
                  value={emailForLink}
                  onChange={(e) => setEmailForLink(e.target.value)}
                  placeholder="Enter the email you used"
                  className={whiteAuthInputClass}
                />
                <button
                  type="submit"
                  disabled={authSubmitting}
                  className="px-5 py-2.5 bg-[#E5A910] hover:bg-[#F2B705] text-[#141414] rounded-[3px] text-sm font-semibold whitespace-nowrap cursor-pointer"
                >
                  Verify &amp; Sign in
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
            {/* LEFT COLUMN: Sign in / Register / Forgot Password / Resend Confirmation */}
            <div ref={formPanelRef} className="lg:col-span-5">
              {authFeedback && (
                <div
                  className={`mb-5 p-3.5 rounded border text-xs leading-relaxed flex items-start gap-2.5 ${
                    authFeedback.tone === 'success'
                      ? 'bg-[#122618] border-[#166534] text-[#86EFAC]'
                      : authFeedback.tone === 'provider_setup'
                      ? 'bg-[#2A220D] border-[#CA8A04] text-[#FDE68A]'
                      : 'bg-[#2C1515] border-[#7F1D1D] text-[#FCA5A5]'
                  }`}
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <div className="space-y-2">
                    <p>{authFeedback.text}</p>
                    {authFeedback.tone === 'provider_setup' && (
                      <button
                        type="button"
                        onClick={() => void handleGoogleSignIn()}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#F2B705] hover:bg-[#DDA600] text-[#141414] rounded-[3px] font-semibold cursor-pointer"
                      >
                        Continue with Google instead
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* MODE: SIGN IN (Default Screenshot Match) */}
              {panelMode === 'signin' && (
                <div>
                  <h1 className="text-3xl sm:text-4xl font-normal text-white tracking-tight mb-6">
                    Sign in
                  </h1>

                  <form onSubmit={handleEmailSignIn} className="space-y-4">
                    <div>
                      <label
                        htmlFor="signin-email"
                        className="block text-xs font-semibold text-[#F5F5F4] mb-1.5"
                      >
                        Email
                      </label>
                      <input
                        id="signin-email"
                        type="email"
                        required
                        autoComplete="email"
                        value={emailInput}
                        onChange={(e) => setEmailInput(e.target.value)}
                        placeholder="Email"
                        className={whiteAuthInputClass}
                      />
                      <p className="mt-1.5 text-xs italic text-[#E5A910]">
                        Code sent to email will be required to log in (2FA)
                      </p>
                    </div>

                    <div>
                      <label
                        htmlFor="signin-password"
                        className="block text-xs font-semibold text-[#F5F5F4] mb-1.5"
                      >
                        Password
                      </label>
                      <div className="relative">
                        <input
                          id="signin-password"
                          type={showPassword ? 'text' : 'password'}
                          required
                          autoComplete="current-password"
                          value={passwordInput}
                          onChange={(e) => setPasswordInput(e.target.value)}
                          placeholder="Password"
                          className={`${whiteAuthInputClass} pr-10`}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((v) => !v)}
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#525252] hover:text-[#141414] cursor-pointer"
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-white cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        className="w-4 h-4 rounded-[2px] accent-[#E5A910] bg-white"
                      />
                      <span>Remember me</span>
                    </label>

                    <div className="pt-1 flex flex-wrap items-center gap-3">
                      <button
                        type="submit"
                        disabled={authSubmitting}
                        className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#E5A910] hover:bg-[#F2B705] text-[#141414] rounded-[3px] text-sm font-semibold transition-colors disabled:opacity-60 cursor-pointer"
                      >
                        <span>{authSubmitting ? 'Signing in...' : 'Sign in'}</span>
                        <ChevronRight className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => void handleGoogleSignIn()}
                        className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#2A2A2A] hover:bg-[#333333] border border-[#3E3E3E] hover:border-[#F2B705] text-white rounded-[3px] text-xs font-medium transition-colors cursor-pointer"
                      >
                        <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                          <path
                            fill="#EA4335"
                            d="M12 10.2v3.9h5.4c-.2 1.3-1.5 3.9-5.4 3.9-3.2 0-5.9-2.7-5.9-6s2.7-6 5.9-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.4 14.6 2.5 12 2.5 6.8 2.5 2.5 6.8 2.5 12s4.3 9.5 9.5 9.5c5.5 0 9.1-3.8 9.1-9.2 0-.6-.1-1.1-.2-1.6H12z"
                          />
                        </svg>
                        <span>Continue with Google</span>
                      </button>
                    </div>

                    <div className="pt-1">
                      <button
                        type="button"
                        disabled={authSubmitting}
                        onClick={() => void handleSend2faEmailLink()}
                        className="inline-flex items-center gap-1.5 text-xs text-[#B3B3B3] hover:text-[#F2B705] transition-colors cursor-pointer"
                      >
                        <Mail className="w-3.5 h-3.5" />
                        <span>Send one-time 2FA sign-in link to email</span>
                      </button>
                    </div>
                  </form>

                  {/* Stacked Action Menu directly below Sign in button (exact match) */}
                  <div className="mt-5 border border-[#3B3B3B] bg-[#282828] divide-y divide-[#3B3B3B] rounded-[2px]">
                    <button
                      type="button"
                      onClick={() => switchMode('register', 'advertiser')}
                      className="w-full px-4 py-3 text-left text-xs font-medium text-[#E5A910] hover:bg-[#303030] hover:text-[#F2B705] transition-colors cursor-pointer"
                    >
                      Register
                    </button>
                    <button
                      type="button"
                      onClick={() => switchMode('forgot')}
                      className="w-full px-4 py-3 text-left text-xs font-medium text-[#E5A910] hover:bg-[#303030] hover:text-[#F2B705] transition-colors cursor-pointer"
                    >
                      Forgot your password?
                    </button>
                    <button
                      type="button"
                      onClick={() => switchMode('resend')}
                      className="w-full px-4 py-3 text-left text-xs font-medium text-[#E5A910] hover:bg-[#303030] hover:text-[#F2B705] transition-colors cursor-pointer"
                    >
                      Didn&apos;t receive confirmation email?
                    </button>
                  </div>
                </div>
              )}

              {/* MODE: REGISTER (User or Advertiser) */}
              {panelMode === 'register' && (
                <div>
                  <h1 className="text-3xl sm:text-4xl font-normal text-white tracking-tight mb-2">
                    Register as {registerTrack === 'visitor' ? 'User' : 'Advertiser'}
                  </h1>
                  <p className="text-xs text-[#B3B3B3] mb-5">
                    {registerTrack === 'visitor'
                      ? 'Save favorites, leave verified reviews, and keep updated on your city.'
                      : 'Publish your individual or agency profile with direct client inquiries.'}
                  </p>

                  {/* Track Switcher */}
                  <div className="grid grid-cols-2 gap-2 mb-5">
                    <button
                      type="button"
                      onClick={() => setRegisterTrack('visitor')}
                      className={`py-2 px-3 rounded-[3px] text-xs font-semibold border transition-colors cursor-pointer ${
                        registerTrack === 'visitor'
                          ? 'bg-[#E5A910] border-[#E5A910] text-[#141414]'
                          : 'bg-[#262626] border-[#3A3A3A] text-[#D4D4D4] hover:border-[#F2B705]'
                      }`}
                    >
                      User Account
                    </button>
                    <button
                      type="button"
                      onClick={() => setRegisterTrack('advertiser')}
                      className={`py-2 px-3 rounded-[3px] text-xs font-semibold border transition-colors cursor-pointer ${
                        registerTrack === 'advertiser'
                          ? 'bg-[#E5A910] border-[#E5A910] text-[#141414]'
                          : 'bg-[#262626] border-[#3A3A3A] text-[#D4D4D4] hover:border-[#F2B705]'
                      }`}
                    >
                      Advertiser Account
                    </button>
                  </div>

                  {registerTrack === 'advertiser' && (
                    <div className="grid grid-cols-2 gap-2 mb-4">
                      <button
                        type="button"
                        onClick={() => setAdvertiserKind('individual')}
                        className={`py-2 px-3 rounded-[3px] text-xs font-medium border cursor-pointer ${
                          advertiserKind === 'individual'
                            ? 'border-[#F2B705] bg-[#2D2614] text-[#F2B705]'
                            : 'border-[#3A3A3A] bg-[#242424] text-[#B3B3B3]'
                        }`}
                      >
                        Independent Specialist
                      </button>
                      <button
                        type="button"
                        onClick={() => setAdvertiserKind('agency')}
                        className={`py-2 px-3 rounded-[3px] text-xs font-medium border cursor-pointer ${
                          advertiserKind === 'agency'
                            ? 'border-[#F2B705] bg-[#2D2614] text-[#F2B705]'
                            : 'border-[#3A3A3A] bg-[#242424] text-[#B3B3B3]'
                        }`}
                      >
                        Agency / Collective
                      </button>
                    </div>
                  )}

                  <form onSubmit={handleRegisterSubmit} className="space-y-3.5">
                    <div>
                      <label htmlFor="reg-name" className="block text-xs font-semibold text-white mb-1">
                        Display Name
                      </label>
                      <input
                        id="reg-name"
                        type="text"
                        required
                        minLength={2}
                        maxLength={80}
                        value={regDisplayName}
                        onChange={(e) => setRegDisplayName(e.target.value)}
                        placeholder={registerTrack === 'visitor' ? 'Your name' : 'Stage or agency name'}
                        className={whiteAuthInputClass}
                      />
                    </div>

                    <div>
                      <label htmlFor="reg-email" className="block text-xs font-semibold text-white mb-1">
                        Email
                      </label>
                      <input
                        id="reg-email"
                        type="email"
                        required
                        value={regEmail}
                        onChange={(e) => setRegEmail(e.target.value)}
                        placeholder="Email"
                        className={whiteAuthInputClass}
                      />
                      <p className="mt-1 text-[11px] italic text-[#E5A910]">
                        A confirmation email will be sent to activate your account
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label htmlFor="reg-pass" className="block text-xs font-semibold text-white mb-1">
                          Password
                        </label>
                        <input
                          id="reg-pass"
                          type="password"
                          required
                          minLength={6}
                          value={regPassword}
                          onChange={(e) => setRegPassword(e.target.value)}
                          placeholder="Min 6 chars"
                          className={whiteAuthInputClass}
                        />
                      </div>
                      <div>
                        <label htmlFor="reg-pass2" className="block text-xs font-semibold text-white mb-1">
                          Confirm Password
                        </label>
                        <input
                          id="reg-pass2"
                          type="password"
                          required
                          minLength={6}
                          value={regConfirmPassword}
                          onChange={(e) => setRegConfirmPassword(e.target.value)}
                          placeholder="Repeat password"
                          className={whiteAuthInputClass}
                        />
                      </div>
                    </div>

                    <div className="space-y-2 pt-1 text-xs text-[#D4D4D4]">
                      <label className="flex items-start gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={regAge18Plus}
                          onChange={(e) => setRegAge18Plus(e.target.checked)}
                          required
                          className="mt-0.5 w-4 h-4 accent-[#E5A910]"
                        />
                        <span>I confirm I am at least 18 years of age (or age of majority).</span>
                      </label>
                      <label className="flex items-start gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={regConsent}
                          onChange={(e) => setRegConsent(e.target.checked)}
                          required
                          className="mt-0.5 w-4 h-4 accent-[#E5A910]"
                        />
                        <span>I register voluntarily and agree to anti-exploitation &amp; terms of use.</span>
                      </label>
                    </div>

                    <div className="pt-2 flex flex-wrap items-center gap-3">
                      <button
                        type="submit"
                        disabled={authSubmitting}
                        className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#E5A910] hover:bg-[#F2B705] text-[#141414] rounded-[3px] text-sm font-semibold transition-colors disabled:opacity-60 cursor-pointer"
                      >
                        <span>{authSubmitting ? 'Creating...' : 'Register'}</span>
                        <ChevronRight className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => void handleGoogleSignIn(registerTrack)}
                        className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#2A2A2A] hover:bg-[#333333] border border-[#3E3E3E] hover:border-[#F2B705] text-white rounded-[3px] text-xs font-medium transition-colors cursor-pointer"
                      >
                        <span>Quick Register with Google</span>
                      </button>
                    </div>
                  </form>

                  <button
                    type="button"
                    onClick={() => switchMode('signin')}
                    className="mt-5 text-xs font-medium text-[#E5A910] hover:underline cursor-pointer"
                  >
                    Already have an account? Sign in
                  </button>
                </div>
              )}

              {/* MODE: FORGOT PASSWORD */}
              {panelMode === 'forgot' && (
                <div>
                  <h1 className="text-3xl font-normal text-white tracking-tight mb-3">
                    Forgot your password?
                  </h1>
                  <p className="text-xs text-[#B3B3B3] leading-relaxed mb-5">
                    Enter your registered email address and we will send instructions to reset your password.
                  </p>
                  <form onSubmit={handleForgotSubmit} className="space-y-4">
                    <div>
                      <label htmlFor="forgot-email" className="block text-xs font-semibold text-white mb-1.5">
                        Email
                      </label>
                      <input
                        id="forgot-email"
                        type="email"
                        required
                        value={emailInput}
                        onChange={(e) => setEmailInput(e.target.value)}
                        placeholder="Email"
                        className={whiteAuthInputClass}
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={authSubmitting}
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#E5A910] hover:bg-[#F2B705] text-[#141414] rounded-[3px] text-sm font-semibold cursor-pointer"
                    >
                      <span>{authSubmitting ? 'Sending...' : 'Send reset instructions'}</span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </form>
                  <button
                    type="button"
                    onClick={() => switchMode('signin')}
                    className="mt-5 block text-xs font-medium text-[#E5A910] hover:underline cursor-pointer"
                  >
                    Back to Sign in
                  </button>
                </div>
              )}

              {/* MODE: RESEND CONFIRMATION EMAIL */}
              {panelMode === 'resend' && (
                <div>
                  <h1 className="text-3xl font-normal text-white tracking-tight mb-3">
                    Confirmation email
                  </h1>
                  <p className="text-xs text-[#B3B3B3] leading-relaxed mb-5">
                    Enter your email and password to resend your email confirmation link.
                  </p>
                  <form onSubmit={handleResendSubmit} className="space-y-4">
                    <div>
                      <label htmlFor="resend-email" className="block text-xs font-semibold text-white mb-1.5">
                        Email
                      </label>
                      <input
                        id="resend-email"
                        type="email"
                        required
                        value={emailInput}
                        onChange={(e) => setEmailInput(e.target.value)}
                        placeholder="Email"
                        className={whiteAuthInputClass}
                      />
                    </div>
                    <div>
                      <label htmlFor="resend-pass" className="block text-xs font-semibold text-white mb-1.5">
                        Password
                      </label>
                      <input
                        id="resend-pass"
                        type="password"
                        required
                        value={passwordInput}
                        onChange={(e) => setPasswordInput(e.target.value)}
                        placeholder="Password"
                        className={whiteAuthInputClass}
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={authSubmitting}
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#E5A910] hover:bg-[#F2B705] text-[#141414] rounded-[3px] text-sm font-semibold cursor-pointer"
                    >
                      <span>{authSubmitting ? 'Sending...' : 'Resend confirmation email'}</span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </form>
                  <button
                    type="button"
                    onClick={() => switchMode('signin')}
                    className="mt-5 block text-xs font-medium text-[#E5A910] hover:underline cursor-pointer"
                  >
                    Back to Sign in
                  </button>
                </div>
              )}
            </div>

            {/* RIGHT COLUMN: Don't have an account yet? Register now - it's free! */}
            <div className="lg:col-span-7 text-center">
              <h2 className="text-2xl sm:text-3xl font-normal text-white leading-snug">
                Don&apos;t have an account yet?
                <br />
                Register now - it&apos;s free!
              </h2>

              <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-[#343434]">
                {/* User Track */}
                <div className="px-6 py-6 sm:py-4 flex flex-col items-center justify-between gap-4">
                  <h3 className="text-2xl sm:text-3xl font-normal text-white">User</h3>
                  <UserGoldSilhouette />
                  <p className="text-xs text-[#D4D4D4] leading-relaxed max-w-[180px]">
                    Keep updated on activity in your area!
                  </p>
                  <button
                    type="button"
                    onClick={() => switchMode('register', 'visitor')}
                    className="px-6 py-2.5 bg-[#E5A910] hover:bg-[#F2B705] text-[#141414] rounded-[3px] text-sm font-semibold transition-colors cursor-pointer"
                  >
                    Register
                  </button>
                </div>

                {/* Advertiser Track */}
                <div className="px-6 py-6 sm:py-4 flex flex-col items-center justify-between gap-4">
                  <h3 className="text-2xl sm:text-3xl font-normal text-white">Advertiser</h3>
                  <AdvertiserGoldSilhouette />
                  <p className="text-xs text-[#D4D4D4] leading-relaxed max-w-[180px]">
                    Get listed for free today!
                  </p>
                  <button
                    type="button"
                    onClick={() => switchMode('register', 'advertiser')}
                    className="px-6 py-2.5 bg-[#E5A910] hover:bg-[#F2B705] text-[#141414] rounded-[3px] text-sm font-semibold transition-colors cursor-pointer"
                  >
                    Register
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Signed in via Email/Password but email confirmation pending
  if (!firebaseUser.emailVerified) {
    return (
      <div className="min-h-[calc(100vh-4rem)] bg-[#1D1D1D]">
        <div className="bg-[#242424] border-b border-[#323232]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-11 flex items-center justify-between">
            <Link
              to="/"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#F2B705] hover:underline"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              Back
            </Link>
            <span className="text-sm font-medium text-white">Verify email</span>
            <span className="w-12" aria-hidden="true" />
          </div>
        </div>

        <div className="max-w-xl mx-auto px-4 py-16">
          <div className="bg-[#242424] border border-[#343434] rounded p-8 space-y-5">
            <div className="flex items-center gap-3">
              <Mail className="w-6 h-6 text-[#F2B705]" />
              <h1 className="font-display text-2xl font-semibold text-white">
                Confirm your email address
              </h1>
            </div>
            <p className="text-sm text-[#D4D4D4] leading-relaxed">
              We sent a confirmation link to{' '}
              <span className="text-white font-semibold">{firebaseUser.email}</span>. Open your
              inbox and click the link to activate your account before publishing profiles or sending
              inquiries.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                disabled={checkingVerifRefresh}
                onClick={() => void handleCheckVerificationStatus()}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#E5A910] hover:bg-[#F2B705] text-[#141414] rounded-[3px] text-xs font-semibold cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${checkingVerifRefresh ? 'animate-spin' : ''}`} />
                I&apos;ve confirmed my email
              </button>
              <button
                type="button"
                onClick={() => void resendEmailConfirmation()}
                className="px-4 py-2.5 border border-[#3E3E3E] hover:border-[#F2B705] text-white rounded-[3px] text-xs font-medium cursor-pointer"
              >
                Resend confirmation email
              </button>
              <button
                type="button"
                onClick={() => void logout()}
                className="px-4 py-2.5 text-xs text-[#B3B3B3] hover:text-white cursor-pointer"
              >
                Sign out
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-10">
      <div className="pb-6 border-b border-[#2B2B2B] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-wider text-[#F2B705] mb-1">
            Authenticated Session &middot; {firebaseUser.email}
          </p>
          <h1 className="font-display text-4xl font-semibold text-white">
            Account &amp; Verification Settings
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {publicUser && (
            <>
              <Link
                to="/add-profile"
                className="px-4 py-2 bg-[#F2B705] hover:bg-[#DDA600] text-[#141414] rounded text-xs font-semibold"
              >
                Add your profile &gt;
              </Link>
              <Link
                to={isAdmin ? '/admin' : '/dashboard'}
                className="px-4 py-2 border border-[#F2B705] text-[#F2B705] hover:bg-[#F2B705] hover:text-[#141414] rounded text-xs font-semibold transition-colors"
              >
                {isAdmin ? 'Admin Console' : 'Member Dashboard'}
              </Link>
            </>
          )}
          <button
            type="button"
            onClick={() => void logout()}
            className="inline-flex items-center gap-1.5 px-4 py-2 border border-[#3A3A3A] bg-[#1E1E1E] hover:border-[#F2B705] rounded text-xs font-medium text-white cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Account & Role Onboarding */}
        <form
          onSubmit={handleSaveAccount}
          className="lg:col-span-7 bg-[#1E1E1E] border border-[#2E2E2E] rounded p-6 sm:p-8 space-y-5"
        >
          <div className="flex items-center justify-between border-b border-[#2B2B2B] pb-3">
            <h2 className="font-display text-2xl font-semibold text-white">
              Profile &amp; Account Role
            </h2>
            {firebaseUser.emailVerified && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-[#86EFAC]">
                <CheckCircle2 className="w-3.5 h-3.5" /> Email Verified
              </span>
            )}
          </div>

          <div>
            <label htmlFor="acc-type" className="block text-xs font-medium text-[#D4D4D4] mb-1.5">
              Account Type
            </label>
            <select
              id="acc-type"
              value={accountType}
              onChange={(e) => setAccountType(e.target.value as AccountType)}
              className={inputClass}
            >
              <option value="visitor">Regular Visitor (Browse &amp; Review)</option>
              <option value="individual">Individual Specialist Profile</option>
              <option value="agency">Agency / Concierge Collective</option>
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="acc-display"
                className="block text-xs font-medium text-[#D4D4D4] mb-1.5"
              >
                Public Display Name
              </label>
              <input
                id="acc-display"
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                required
                minLength={2}
                maxLength={80}
                className={inputClass}
              />
            </div>

            <div>
              <label
                htmlFor="acc-legal"
                className="block text-xs font-medium text-[#D4D4D4] mb-1.5"
              >
                Private Legal Name (Isolated PII)
              </label>
              <input
                id="acc-legal"
                type="text"
                value={legalName}
                onChange={(e) => setLegalName(e.target.value)}
                maxLength={120}
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label htmlFor="acc-phone" className="block text-xs font-medium text-[#D4D4D4] mb-1.5">
              Private Verification Phone (Never shown publicly)
            </label>
            <input
              id="acc-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+41 ..."
              maxLength={40}
              className={inputClass}
            />
          </div>

          <div className="space-y-3 pt-2 border-t border-[#2B2B2B]">
            <label className="flex items-start gap-2.5 text-xs text-[#D4D4D4] cursor-pointer">
              <input
                type="checkbox"
                checked={age18Plus}
                onChange={(e) => setAge18Plus(e.target.checked)}
                className="mt-0.5 w-4 h-4 accent-[#F2B705]"
                required
              />
              <span>
                I confirm that I am at least 18 years of age (or the legal age of majority in my jurisdiction).
              </span>
            </label>
            <label className="flex items-start gap-2.5 text-xs text-[#D4D4D4] cursor-pointer">
              <input
                type="checkbox"
                checked={consentConfirmed}
                onChange={(e) => setConsentConfirmed(e.target.checked)}
                className="mt-0.5 w-4 h-4 accent-[#F2B705]"
                required
              />
              <span>
                I confirm voluntary personal consent, ownership of all submitted media, and strict adherence to anti-exploitation and legal compliance policies.
              </span>
            </label>
          </div>

          <button
            type="submit"
            disabled={savingAccount}
            className="px-6 py-2.5 bg-[#F2B705] hover:bg-[#DDA600] text-[#141414] rounded text-xs font-semibold disabled:opacity-50 cursor-pointer"
          >
            {savingAccount ? 'Saving...' : publicUser ? 'Update Account Settings' : 'Complete Registration'}
          </button>
        </form>

        {/* Right: Age/Identity Verification & Account Deletion */}
        <div className="lg:col-span-5 space-y-6">
          <form
            onSubmit={handleVerificationSubmit}
            className="bg-[#1E1E1E] border border-[#2E2E2E] rounded p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-semibold text-white">
                Identity Verification
              </h2>
              <span className="inline-flex items-center gap-1 text-xs font-medium text-[#F2B705] capitalize">
                <ShieldCheck className="w-4 h-4" />
                {publicUser?.verificationStatus ?? 'unverified'}
              </span>
            </div>
            <p className="text-xs text-[#B3B3B3] leading-relaxed">
              Required before listings receive the public Verified badge and appear in featured search.
            </p>

            <div>
              <label htmlFor="ver-doc" className="block text-xs font-medium text-[#D4D4D4] mb-1.5">
                Verification Document Type
              </label>
              <select
                id="ver-doc"
                value={docType}
                onChange={(e) =>
                  setDocType(e.target.value as 'passport' | 'national_id' | 'agency_license')
                }
                className={inputClass}
              >
                <option value="passport">Government Passport (18+ Check)</option>
                <option value="national_id">National Identity Card</option>
                <option value="agency_license">Registered Agency Business License</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="ver-consent"
                className="block text-xs font-medium text-[#D4D4D4] mb-1.5"
              >
                Attestation Statement
              </label>
              <textarea
                id="ver-consent"
                rows={3}
                value={consentStatement}
                onChange={(e) => setConsentStatement(e.target.value)}
                required
                minLength={10}
                maxLength={300}
                className="w-full p-3 bg-[#262626] border border-[#3A3A3A] text-white rounded text-xs focus:outline-none focus:border-[#F2B705]"
              />
            </div>

            <button
              type="submit"
              disabled={submittingVerif || !publicUser}
              className="w-full py-2.5 bg-[#F2B705] hover:bg-[#DDA600] text-[#141414] rounded text-xs font-semibold disabled:opacity-50 cursor-pointer"
            >
              {submittingVerif ? 'Submitting...' : 'Request Identity Verification'}
            </button>
          </form>

          <div className="bg-[#1E1E1E] border border-[#2E2E2E] rounded p-6">
            <h3 className="text-sm font-semibold text-white">Delete Account Data</h3>
            <p className="mt-1.5 text-xs text-[#B3B3B3] leading-relaxed">
              Permanently remove your public user record and private PII profile from Firestore.
            </p>
            {!confirmDelete ? (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-[#F87171] hover:underline cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete My Account Record
              </button>
            ) : (
              <div className="mt-4 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => void handleDeleteAccount()}
                  className="px-4 py-2 bg-[#991B1B] hover:bg-[#7F1D1D] text-white rounded text-xs font-medium cursor-pointer"
                >
                  Confirm Permanent Deletion
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="px-3 py-2 border border-[#3A3A3A] text-[#D4D4D4] rounded text-xs cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Saved Favorites Section */}
      <section className="bg-[#1E1E1E] border border-[#2E2E2E] rounded p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#2B2B2B] pb-4">
          <div className="flex items-center gap-2">
            <Heart className="w-5 h-5 text-[#F2B705] fill-[#F2B705]" />
            <h2 className="font-display text-2xl font-semibold text-white">
              Saved Favorites ({favoriteIds.length})
            </h2>
          </div>
          <Link to="/search" className="text-xs font-medium text-[#F2B705] hover:underline">
            Browse Directory &rarr;
          </Link>
        </div>

        {favoriteIds.length === 0 ? (
          <p className="text-sm text-[#B3B3B3]">
            You haven&apos;t saved any profiles yet. Tap the heart icon on any listing card or profile page to keep track of favorites.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {favoriteIds.map((favId) => {
              const p = profiles.find((item) => item.id === favId);
              if (!p) return null;
              return (
                <div
                  key={p.id}
                  className="bg-[#262626] border border-[#343434] rounded p-3 flex items-center justify-between gap-3"
                >
                  <Link
                    to={`/profile/${p.slug}`}
                    className="flex items-center gap-3 min-w-0 flex-1"
                  >
                    <div className="w-12 h-14 bg-[#141414] rounded overflow-hidden shrink-0">
                      <SafeImage
                        src={p.photos[0]}
                        alt={p.displayName}
                        fallbackTitle={p.displayName}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-white truncate hover:text-[#F2B705]">
                        {p.displayName}
                      </p>
                      <p className="text-xs text-[#B3B3B3] truncate">
                        {p.cityName}, {p.countryName}
                      </p>
                      <p className="text-xs text-[#F2B705] font-mono-tabular mt-0.5">
                        {p.hourlyRateLabel}
                      </p>
                    </div>
                  </Link>
                  <button
                    type="button"
                    aria-label={`Remove ${p.displayName} from favorites`}
                    onClick={() => toggleFavorite(p.id, p.displayName)}
                    className="p-2 text-[#F2B705] hover:text-white cursor-pointer shrink-0"
                  >
                    <Heart className="w-4 h-4 fill-[#F2B705]" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
