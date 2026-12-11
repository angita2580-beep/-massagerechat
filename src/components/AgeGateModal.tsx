import { useEffect, useState } from 'react';
import { ShieldCheck } from 'lucide-react';

const STORAGE_KEY = 'serenespace_age_confirmed_v1';

export function AgeGateModal() {
  const [confirmed, setConfirmed] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const [declined, setDeclined] = useState(false);

  useEffect(() => {
    if (!confirmed) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [confirmed]);

  if (confirmed) return null;

  const handleEnter = () => {
    try {
      window.localStorage.setItem(STORAGE_KEY, 'true');
    } catch {
      // Ignore storage errors in restricted iframes
    }
    setConfirmed(true);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="age-gate-title"
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="max-w-lg w-full bg-[#242424] border border-[#3A3A3A] p-7 sm:p-9 text-center shadow-2xl">
        <div className="inline-flex items-center gap-2 text-[#F2B705] mb-4">
          <ShieldCheck className="w-7 h-7" strokeWidth={1.6} />
          <span className="font-display text-3xl font-semibold tracking-tight text-white">
            Serene<span className="text-[#F2B705]">Space</span>
          </span>
        </div>

        <h2 id="age-gate-title" className="text-base font-bold text-white tracking-wide">
          WARNING: This website contains adult directory listings (18+).
        </h2>

        <p className="mt-4 text-sm text-[#D4D4D4] leading-relaxed">
          You may only enter this website if you are at least 18 years old (or the age of majority in the country you live in). If you are accessing this website from a jurisdiction that restricts adult directories, you do so at your own responsibility.
        </p>

        {declined ? (
          <div className="mt-6 p-4 bg-[#181818] border border-[#333333] text-xs text-[#D4D4D4]">
            Access declined. Please close this tab if you do not meet the 18+ age requirement.
          </div>
        ) : (
          <div className="mt-7 flex flex-wrap items-center justify-center gap-5">
            <button
              type="button"
              onClick={handleEnter}
              className="px-7 py-3 bg-[#F2B705] hover:bg-[#DDA600] text-[#141414] font-semibold text-sm rounded transition-colors cursor-pointer"
            >
              YES - Enter
            </button>
            <button
              type="button"
              onClick={() => setDeclined(true)}
              className="text-sm text-[#F2B705] hover:underline underline-offset-4"
            >
              NO - Exit Directory
            </button>
          </div>
        )}

        <p className="mt-7 pt-5 border-t border-[#363636] text-[11px] text-[#A3A3A3] leading-relaxed">
          This website only provides an informational directory allowing consenting adults to list their time, dance, wellness, and companionship services. It does not broker arrangements or process payments. By continuing to browse, you agree to our Terms, Privacy, and Cookie Policy.
        </p>
      </div>
    </div>
  );
}
