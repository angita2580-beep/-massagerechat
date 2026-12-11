import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { submitSafetyReport } from '../services/directoryService';
import type { ReportReason } from '../types/directory';

interface ReportModalProps {
  open: boolean;
  onClose: () => void;
  targetType: 'profile' | 'review';
  targetId: string;
  targetLabel: string;
}

export function ReportModal({
  open,
  onClose,
  targetType,
  targetId,
  targetLabel,
}: ReportModalProps) {
  const { firebaseUser, signInWithGoogle, notify } = useApp();
  const [reason, setReason] = useState<ReportReason>('policy_violation');
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) {
      await signInWithGoogle();
      return;
    }
    if (details.trim().length < 10) {
      notify('Please provide at least 10 characters explaining the issue.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await submitSafetyReport({
        reporterUid: firebaseUser.uid,
        targetType,
        targetId,
        targetLabel,
        reason,
        details: details.trim(),
      });
      notify('Safety report submitted to our moderation team for urgent review.', 'success');
      setDetails('');
      onClose();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to submit report.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-modal-title"
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
    >
      <div className="bg-[#1E1E1E] border border-[#333333] text-white max-w-lg w-full p-6 sm:p-8 rounded">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#2E2E2E]">
          <div>
            <p className="text-xs font-medium text-[#F2B705] flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5" />
              Safety &amp; Takedown Report
            </p>
            <h2 id="report-modal-title" className="font-display text-2xl font-semibold mt-1">
              Report {targetType === 'profile' ? 'Listing' : 'Review'}: {targetLabel}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close report modal"
            className="w-9 h-9 inline-flex items-center justify-center border border-[#333333] text-[#A3A3A3] hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="report-reason" className="block text-xs font-medium text-[#D4D4D4] mb-1.5">
              Reason for Report
            </label>
            <select
              id="report-reason"
              value={reason}
              onChange={(e) => setReason(e.target.value as ReportReason)}
              className="w-full h-11 px-3 bg-[#262626] border border-[#3A3A3A] text-sm text-white rounded"
            >
              <option value="non_consensual">Non-consensual imagery or listing</option>
              <option value="underage_concern">Age verification or minor safety concern</option>
              <option value="impersonation">Identity theft or impersonation</option>
              <option value="spam">Spam or fabricated review</option>
              <option value="policy_violation">Unlawful activity or terms violation</option>
              <option value="other">Other concern</option>
            </select>
          </div>

          <div>
            <label htmlFor="report-details" className="block text-xs font-medium text-[#D4D4D4] mb-1.5">
              Details for Moderation Review
            </label>
            <textarea
              id="report-details"
              rows={4}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Describe the concern with specific details so our compliance team can act quickly..."
              className="w-full p-3 bg-[#262626] border border-[#3A3A3A] text-sm text-white rounded"
              required
              minLength={10}
              maxLength={1000}
            />
          </div>

          {!firebaseUser && (
            <p className="text-xs text-[#D4D4D4] bg-[#262626] border border-[#3A3A3A] p-3 rounded">
              You will be asked to sign in with Google to submit a verified safety report, or{' '}
              <Link to="/auth" onClick={onClose} className="text-[#F2B705] hover:underline">
                sign in with email &amp; password
              </Link>
              .
            </p>
          )}

          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-sm text-[#D4D4D4] border border-[#3A3A3A] hover:text-white rounded"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 text-sm font-semibold bg-[#DC2626] text-white hover:bg-[#B91C1C] disabled:opacity-50 rounded"
            >
              {submitting ? 'Submitting...' : firebaseUser ? 'Submit Report' : 'Sign In & Report'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
