import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Copy, CreditCard, LifeBuoy, Mail, Send, ShieldAlert } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { submitSafetyReport } from '../services/directoryService';
import type { ReportReason } from '../types/directory';

type SupportTopic = 'billing' | 'account' | 'takedown' | 'general';

const TOPIC_META: Record<
  SupportTopic,
  { label: string; reason: ReportReason; targetId: string; hint: string }
> = {
  billing: {
    label: 'Billing & Payment Support',
    reason: 'other',
    targetId: 'billing-support',
    hint: 'Include your upgrade request ID, payment method (Crypto/Card/Local), and approximate timestamp.',
  },
  account: {
    label: 'Account & Identity Verification',
    reason: 'other',
    targetId: 'account-support',
    hint: 'Mention whether your issue relates to 18+ verification, 2FA sign-in, or listing moderation.',
  },
  takedown: {
    label: 'Content Removal & Consent Takedown',
    reason: 'non_consensual',
    targetId: 'takedown-desk',
    hint: 'Provide the profile slug or URL and specify the authorization, copyright, or safety concern.',
  },
  general: {
    label: 'General Directory & City Request',
    reason: 'other',
    targetId: 'general-support',
    hint: 'Ask about city availability, agency roster onboarding, or directory partnerships.',
  },
};

export function ContactPage() {
  const { firebaseUser, publicUser, signInWithGoogle, notify } = useApp();

  const [topic, setTopic] = useState<SupportTopic>('billing');
  const [subject, setSubject] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [referenceId, setReferenceId] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [ticketRef, setTicketRef] = useState<string | null>(null);

  useEffect(() => {
    document.title = 'Contact, Billing Support & Takedown Desk — SereneSpace';
  }, []);

  useEffect(() => {
    if (firebaseUser?.email) {
      setContactEmail((prev) => prev || firebaseUser.email || '');
    }
  }, [firebaseUser]);

  const activeMeta = TOPIC_META[topic];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!firebaseUser) {
      notify('Please sign in so we can log your verified support ticket in our desk.', 'info');
      await signInWithGoogle();
      return;
    }
    if (!firebaseUser.emailVerified) {
      notify('Please verify your email address in Account Settings before submitting.', 'error');
      return;
    }
    if (message.trim().length < 10) {
      notify('Please provide at least 10 characters describing your inquiry.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const cleanRef = referenceId.trim().replace(/[^a-zA-Z0-9_-]/g, '');
      const targetId = cleanRef.length >= 2 && cleanRef.length <= 128 ? cleanRef : activeMeta.targetId;
      const targetLabel = `${activeMeta.label}: ${subject.trim() || 'Direct Desk Inquiry'}`.slice(0, 120);
      const composedDetails = [
        `Topic: ${activeMeta.label}`,
        `From: ${publicUser?.displayName || firebaseUser.displayName || 'Member'} (${contactEmail.trim() || firebaseUser.email || 'no-email'})`,
        referenceId.trim() ? `Reference: ${referenceId.trim()}` : '',
        `Message: ${message.trim()}`,
      ]
        .filter(Boolean)
        .join('\n')
        .slice(0, 1000);

      const id = await submitSafetyReport({
        reporterUid: firebaseUser.uid,
        targetType: 'profile',
        targetId,
        targetLabel,
        reason: activeMeta.reason,
        details: composedDetails,
      });

      setTicketRef(id);
      setSubject('');
      setReferenceId('');
      setMessage('');
      notify(`Support ticket ${id} submitted to our desk.`, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to send support message.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyDeskEmail = async () => {
    try {
      await navigator.clipboard.writeText('support@serenespace.directory');
      notify('Support email copied to clipboard.', 'success');
    } catch {
      notify('Support desk: support@serenespace.directory', 'info');
    }
  };

  const inputClass =
    'w-full h-11 px-3.5 bg-[#262626] border border-[#3A3A3A] text-white placeholder:text-[#737373] rounded text-sm focus:outline-none focus:border-[#F2B705]';

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-10">
      <div className="pb-8 border-b border-[#2B2B2B]">
        <p className="text-xs uppercase tracking-wider text-[#F2B705] mb-2">
          Direct Support &amp; Trust Desk
        </p>
        <h1 className="font-display text-4xl sm:text-5xl font-semibold text-white">
          Contact Us &amp; Takedown Support
        </h1>
        <p className="mt-3 text-sm sm:text-base text-[#B3B3B3] max-w-3xl leading-relaxed">
          Reach our moderation, billing, and verification specialists for payment troubleshooting,
          identity verification questions, or urgent content removal requests.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="bg-[#1E1E1E] border border-[#2E2E2E] rounded p-5 space-y-2">
          <CreditCard className="w-5 h-5 text-[#F2B705]" />
          <h2 className="text-base font-semibold text-white">Billing &amp; Crypto Help</h2>
          <p className="text-xs text-[#B3B3B3] leading-relaxed">
            Assistance with Bitcoin, Lightning, Tron USDT, Card gateways, and wallet top-up orders.
          </p>
          <Link to="/upgrade" className="inline-block text-xs text-[#F2B705] hover:underline pt-1">
            Return to Upgrade Checkout &rarr;
          </Link>
        </div>

        <div className="bg-[#1E1E1E] border border-[#2E2E2E] rounded p-5 space-y-2">
          <ShieldAlert className="w-5 h-5 text-[#F2B705]" />
          <h2 className="text-base font-semibold text-white">Urgent Takedowns</h2>
          <p className="text-xs text-[#B3B3B3] leading-relaxed">
            Non-consensual imagery, impersonation, or safety reports are prioritized immediately.
          </p>
          <Link
            to="/legal#takedown"
            className="inline-block text-xs text-[#F2B705] hover:underline pt-1"
          >
            Read Takedown Policy &rarr;
          </Link>
        </div>

        <div className="bg-[#1E1E1E] border border-[#2E2E2E] rounded p-5 space-y-2">
          <Mail className="w-5 h-5 text-[#F2B705]" />
          <h2 className="text-base font-semibold text-white">Direct Desk Address</h2>
          <p className="text-xs text-[#B3B3B3] leading-relaxed">
            Prefer offline email? Copy our compliance and billing desk address below.
          </p>
          <button
            type="button"
            onClick={() => void handleCopyDeskEmail()}
            className="inline-flex items-center gap-1.5 text-xs text-[#F2B705] hover:underline pt-1 cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>support@serenespace.directory</span>
          </button>
        </div>
      </div>

      <div className="bg-[#1E1E1E] border border-[#2E2E2E] rounded p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#2B2B2B] pb-4">
          <div className="flex items-center gap-2.5">
            <LifeBuoy className="w-5 h-5 text-[#F2B705]" />
            <h2 className="font-display text-2xl font-semibold text-white">
              Submit a Support Inquiry
            </h2>
          </div>
          {!firebaseUser && (
            <Link
              to="/auth?redirect=/contact"
              className="text-xs font-medium text-[#F2B705] hover:underline"
            >
              Sign in with Email or Google &rarr;
            </Link>
          )}
        </div>

        {ticketRef && (
          <div className="bg-[#142619] border border-[#1E562E] rounded p-4 flex items-start gap-3 text-xs text-[#A7F3D0]">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#4ADE80]" />
            <div>
              <p className="font-semibold text-white">
                Inquiry Logged &middot; Ticket Reference: <span className="font-mono-tabular text-[#F2B705]">{ticketRef}</span>
              </p>
              <p className="mt-1">
                Our support and moderation administrators have received your message in the priority review queue.
              </p>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="contact-topic" className="block text-xs font-medium text-[#D4D4D4] mb-1.5">
                Department / Topic
              </label>
              <select
                id="contact-topic"
                value={topic}
                onChange={(e) => setTopic(e.target.value as SupportTopic)}
                className={inputClass}
              >
                <option value="billing">Billing &amp; Payment Support</option>
                <option value="account">Account &amp; Verification Help</option>
                <option value="takedown">Consent / Content Takedown</option>
                <option value="general">General &amp; City Request</option>
              </select>
            </div>

            <div>
              <label htmlFor="contact-email" className="block text-xs font-medium text-[#D4D4D4] mb-1.5">
                Reply Email Address
              </label>
              <input
                id="contact-email"
                type="email"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                placeholder="you@example.com"
                required
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="contact-subject" className="block text-xs font-medium text-[#D4D4D4] mb-1.5">
                Subject
              </label>
              <input
                id="contact-subject"
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Short summary of your request"
                maxLength={80}
                required
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="contact-ref" className="block text-xs font-medium text-[#D4D4D4] mb-1.5">
                Order / Profile ID (Optional)
              </label>
              <input
                id="contact-ref"
                type="text"
                value={referenceId}
                onChange={(e) => setReferenceId(e.target.value)}
                placeholder="e.g. upg-12345 or profile slug"
                maxLength={80}
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label htmlFor="contact-message" className="block text-xs font-medium text-[#D4D4D4] mb-1.5">
              Details
            </label>
            <textarea
              id="contact-message"
              rows={5}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={activeMeta.hint}
              minLength={10}
              maxLength={850}
              required
              className="w-full p-3.5 bg-[#262626] border border-[#3A3A3A] text-white placeholder:text-[#737373] rounded text-sm focus:outline-none focus:border-[#F2B705]"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
            <span className="text-xs text-[#9E9E9E]">
              {firebaseUser
                ? `Signed in as ${firebaseUser.email}`
                : 'Sign in required to file an authenticated desk ticket'}
            </span>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-6 py-3 bg-[#F2B705] hover:bg-[#DDA600] text-[#141414] rounded text-xs font-semibold disabled:opacity-50 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>
                {submitting
                  ? 'Sending...'
                  : firebaseUser
                  ? 'Send Support Inquiry'
                  : 'Sign In & Submit'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
