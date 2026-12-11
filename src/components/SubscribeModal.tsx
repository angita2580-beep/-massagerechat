import React, { useEffect, useState } from 'react';
import { BellRing, CheckCircle2, Newspaper, X } from 'lucide-react';
import { useApp } from '../context/AppContext';

const SUBS_STORAGE_KEY = 'serenespace_city_subscriptions_v1';

export interface SavedSubscription {
  key: string;
  label: string;
  email: string;
  frequency: 'daily' | 'weekly';
  createdAt: string;
}

export function getSavedSubscriptions(): SavedSubscription[] {
  try {
    const raw = window.localStorage.getItem(SUBS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

interface SubscribeModalProps {
  open: boolean;
  onClose: () => void;
  locationKey: string;
  locationLabel: string;
  onSubscribedChange?: (subscribed: boolean) => void;
}

export function SubscribeModal({
  open,
  onClose,
  locationKey,
  locationLabel,
  onSubscribedChange,
}: SubscribeModalProps) {
  const { firebaseUser, notify } = useApp();
  const [email, setEmail] = useState('');
  const [frequency, setFrequency] = useState<'daily' | 'weekly'>('daily');
  const [existingSub, setExistingSub] = useState<SavedSubscription | null>(null);

  useEffect(() => {
    if (!open) return;
    const all = getSavedSubscriptions();
    const match = all.find((s) => s.key === locationKey) || null;
    setExistingSub(match);
    setEmail(match?.email || firebaseUser?.email || '');
    setFrequency(match?.frequency || 'daily');
  }, [open, locationKey, firebaseUser]);

  if (!open) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      notify('Please enter a valid email address.', 'error');
      return;
    }

    const all = getSavedSubscriptions().filter((s) => s.key !== locationKey);
    const entry: SavedSubscription = {
      key: locationKey,
      label: locationLabel,
      email: cleanEmail,
      frequency,
      createdAt: new Date().toISOString(),
    };
    const next = [entry, ...all];
    try {
      window.localStorage.setItem(SUBS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage issue
    }
    setExistingSub(entry);
    onSubscribedChange?.(true);
    notify(`Subscribed to ${locationLabel} updates (${frequency}).`, 'success');
    onClose();
  };

  const handleUnsubscribe = () => {
    const next = getSavedSubscriptions().filter((s) => s.key !== locationKey);
    try {
      window.localStorage.setItem(SUBS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage issue
    }
    setExistingSub(null);
    onSubscribedChange?.(false);
    notify(`Unsubscribed from ${locationLabel} updates.`, 'info');
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="subscribe-modal-title"
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
    >
      <div className="bg-[#232323] border border-[#3E3E3E] rounded-md w-full max-w-md p-6 space-y-5 shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-[#343434] pb-3.5">
          <div>
            <p className="text-xs font-medium text-[#F2B705] flex items-center gap-1.5">
              <Newspaper className="w-3.5 h-3.5" />
              New Listing Alerts
            </p>
            <h2 id="subscribe-modal-title" className="text-lg font-semibold text-white mt-0.5">
              Subscribe to {locationLabel}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close subscribe modal"
            className="w-8 h-8 rounded-full bg-[#323232] text-[#B3B3B3] hover:text-white inline-flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {existingSub && (
          <div className="bg-[#16271B] border border-[#1E562E] rounded p-3 flex items-center gap-2.5 text-xs text-[#86EFAC]">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>
              Active {existingSub.frequency} alerts for <strong>{existingSub.email}</strong>
            </span>
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-4">
          <p className="text-xs text-[#CCCCCC] leading-relaxed">
            Receive alerts whenever newly verified specialists or updated availability appear in{' '}
            <span className="text-white font-medium">{locationLabel}</span>.
          </p>

          <div>
            <label htmlFor="sub-email" className="block text-xs font-medium text-[#D4D4D4] mb-1.5">
              Email Address
            </label>
            <input
              id="sub-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full h-10 px-3 bg-[#1A1A1A] border border-[#3E3E3E] rounded text-sm text-white placeholder:text-[#737373] focus:outline-none focus:border-[#F2B705]"
            />
          </div>

          <div>
            <span className="block text-xs font-medium text-[#D4D4D4] mb-1.5">Alert Frequency</span>
            <div className="grid grid-cols-2 gap-2">
              {(['daily', 'weekly'] as const).map((freq) => (
                <button
                  key={freq}
                  type="button"
                  onClick={() => setFrequency(freq)}
                  className={`py-2 px-3 rounded border text-xs font-medium capitalize cursor-pointer ${
                    frequency === freq
                      ? 'bg-[#2D2614] border-[#F2B705] text-[#F2B705]'
                      : 'bg-[#1A1A1A] border-[#3A3A3A] text-[#B3B3B3]'
                  }`}
                >
                  {freq} Digest
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            {existingSub ? (
              <button
                type="button"
                onClick={handleUnsubscribe}
                className="text-xs text-[#F87171] hover:underline cursor-pointer"
              >
                Unsubscribe
              </button>
            ) : (
              <span />
            )}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 border border-[#3E3E3E] text-[#D4D4D4] rounded text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#E5A910] hover:bg-[#F2B705] text-[#141414] rounded text-xs font-semibold cursor-pointer"
              >
                <BellRing className="w-3.5 h-3.5" />
                <span>{existingSub ? 'Update Alert' : 'Subscribe'}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
