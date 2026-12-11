import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { FileCheck2, Lock, Scale, ShieldAlert, ShieldCheck } from 'lucide-react';

export function SafetyPage() {
  useEffect(() => {
    document.title = 'Safety, Consent & Verification Standards — SereneSpace';
  }, []);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <div className="pb-8 border-b border-[#2B2B2B]">
        <p className="text-xs uppercase tracking-wider text-[#F2B705] mb-2">
          Trust &amp; Compliance Framework
        </p>
        <h1 className="font-display text-4xl sm:text-5xl font-semibold text-white">
          Safety, Age Verification &amp; Consent Standards
        </h1>
        <p className="mt-4 text-base text-[#B3B3B3] leading-relaxed max-w-3xl">
          SereneSpace operates strictly as a consenting-adult luxury wellness, dance, and companionship directory. Zero tolerance is enforced against exploitation, trafficking, coercion, underage representation, or unlawful activity.
        </p>
      </div>

      <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-6">
        <section
          id="verification"
          className="scroll-mt-20 bg-[#1E1E1E] border border-[#2E2E2E] rounded p-7"
        >
          <ShieldCheck className="w-6 h-6 text-[#F2B705] mb-3" />
          <h2 className="font-display text-2xl font-semibold text-white">
            18+ Mandatory Age Verification &amp; Booking Guide
          </h2>
          <p className="mt-2 text-sm text-[#B3B3B3] leading-relaxed">
            Every specialist and agency representative must attest to adulthood (18+ or higher local majority) and submit identity documentation for compliance review before receiving a Verified badge. Look for the Verified Photo badge, read moderated community reviews, and communicate clearly using direct inquiry channels.
          </p>
        </section>

        <section className="bg-[#1E1E1E] border border-[#2E2E2E] rounded p-7">
          <FileCheck2 className="w-6 h-6 text-[#F2B705] mb-3" />
          <h2 className="font-display text-2xl font-semibold text-white">
            Direct Consent &amp; Agency Authorization
          </h2>
          <p className="mt-2 text-sm text-[#B3B3B3] leading-relaxed">
            Listings may only be published by the consenting individual or an accredited agency holding documented authorization and licensing for every photo and profile on its roster.
          </p>
        </section>

        <section className="bg-[#1E1E1E] border border-[#2E2E2E] rounded p-7">
          <Lock className="w-6 h-6 text-[#F2B705] mb-3" />
          <h2 className="font-display text-2xl font-semibold text-white">
            Isolated Private Data Architecture
          </h2>
          <p className="mt-2 text-sm text-[#B3B3B3] leading-relaxed">
            Personal identity records, email addresses, and verification phones are stored in strict owner-and-admin-only private subcollections separated from public directory listings.
          </p>
        </section>

        <section
          id="anti-trafficking"
          className="scroll-mt-20 bg-[#1E1E1E] border border-[#2E2E2E] rounded p-7"
        >
          <ShieldAlert className="w-6 h-6 text-[#F2B705] mb-3" />
          <h2 className="font-display text-2xl font-semibold text-white">
            Stop Human Trafficking &amp; Rapid Takedown
          </h2>
          <p className="mt-2 text-sm text-[#B3B3B3] leading-relaxed">
            We enforce zero tolerance against human trafficking, coercion, underage representation, or non-consensual content. Every profile and review includes a direct safety report action, or you can file an urgent takedown via our{' '}
            <Link to="/contact" className="text-[#F2B705] hover:underline">
              Contact &amp; Takedown Desk
            </Link>
            .
          </p>
        </section>
      </div>

      <div className="mt-10 bg-[#1E1E1E] border border-[#3A3A3A] rounded p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div>
          <h2 className="font-display text-2xl font-semibold text-white">Review Full Legal Policies</h2>
          <p className="mt-1 text-sm text-[#B3B3B3]">
            Inspect our Terms &amp; Conditions, Privacy Policy, Cookie Policy, and Moderation Guidelines.
          </p>
        </div>
        <Link
          to="/legal"
          className="px-5 py-2.5 bg-[#F2B705] hover:bg-[#DDA600] text-[#141414] rounded text-xs font-semibold whitespace-nowrap"
        >
          Open Legal Center
        </Link>
      </div>
    </div>
  );
}

export function LegalPage() {
  useEffect(() => {
    document.title = 'Terms, Privacy, Cookies & Moderation Policy — SereneSpace';
  }, []);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-12">
      <div className="pb-8 border-b border-[#2B2B2B]">
        <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-[#F2B705] mb-2">
          <Scale className="w-4 h-4" />
          <span>Legal &amp; Governance</span>
        </div>
        <h1 className="font-display text-4xl sm:text-5xl font-semibold text-white">
          Terms, Privacy &amp; Moderation Policies
        </h1>
        <p className="mt-3 text-sm text-[#B3B3B3]">
          Effective across all jurisdictions where lawful adult wellness, dance, and social companionship directory services are permitted. Jurisdictional legal counsel review is required prior to regional launch.
        </p>
      </div>

      <section id="terms" className="scroll-mt-20 space-y-3">
        <h2 className="font-display text-3xl font-semibold text-white">1. Terms &amp; Conditions</h2>
        <p className="text-sm text-[#D4D4D4] leading-relaxed">
          By accessing SereneSpace, you affirm that you are at least 18 years of age (or the legal age of majority in your jurisdiction). SereneSpace acts solely as an informational directory for consenting adults offering lawful wellness, dance, therapeutic massage, and social companionship. The platform does not arrange, broker, or facilitate unlawful services or financial transactions.
        </p>
      </section>

      <section id="privacy" className="scroll-mt-20 space-y-3 pt-6 border-t border-[#2B2B2B]">
        <h2 className="font-display text-3xl font-semibold text-white">2. Privacy Policy</h2>
        <p className="text-sm text-[#D4D4D4] leading-relaxed">
          We isolate personally identifiable information (email, private phone, legal name) in encrypted, access-controlled private subcollections accessible only to the account owner and authorized compliance administrators. You may export, update, or permanently delete your account record at any time from Account Settings.
        </p>
      </section>

      <section id="cookies" className="scroll-mt-20 space-y-3 pt-6 border-t border-[#2B2B2B]">
        <h2 className="font-display text-3xl font-semibold text-white">3. Cookie Policy</h2>
        <p className="text-sm text-[#D4D4D4] leading-relaxed">
          SereneSpace uses strictly necessary authentication session tokens (Firebase Authentication) and local preference storage to preserve session integrity and prevent unauthorized access. No third-party ad-tracking cookies are deployed.
        </p>
      </section>

      <section id="takedown" className="scroll-mt-20 space-y-3 pt-6 border-t border-[#2B2B2B]">
        <h2 className="font-display text-3xl font-semibold text-white">4. Moderation &amp; Takedown Policy</h2>
        <p className="text-sm text-[#D4D4D4] leading-relaxed">
          All reviews undergo moderation before publication to prevent spam, harassment, or fabricated claims. Any profile reported for non-consensual imagery, impersonation, underage ambiguity, or policy violations is reviewed immediately by administrators, logged in the immutable audit trail, and suspended upon confirmation. Need to contact us directly?{' '}
          <Link to="/contact" className="text-[#F2B705] hover:underline font-medium">
            Open Support &amp; Takedown Desk
          </Link>
          .
        </p>
      </section>
    </div>
  );
}
