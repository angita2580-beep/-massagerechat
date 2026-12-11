import { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ProfileCard } from '../components/ProfileCard';
import { SafeImage } from '../components/SafeImage';

export function AgenciesPage() {
  const { agencies, profiles, countries, cities } = useApp();

  useEffect(() => {
    document.title = 'Verified Agencies & Concierge Houses — SereneSpace';
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <div className="pb-8 border-b border-[#2B2B2B] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-wider text-[#F2B705] mb-1.5">
            Accredited Hospitality Houses
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold text-white">
            Verified Agencies
          </h1>
          <p className="mt-3 text-sm sm:text-base text-[#B3B3B3] max-w-2xl">
            Licensed agencies and boutique concierge desks maintaining authorized, age-verified rosters across global destinations.
          </p>
        </div>
        <Link
          to="/auth"
          className="px-5 py-2.5 bg-[#F2B705] hover:bg-[#DDA600] text-[#141414] rounded text-xs font-semibold whitespace-nowrap"
        >
          Register an Agency
        </Link>
      </div>

      <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-8">
        {agencies.map((ag) => {
          const city = cities.find((c) => c.slug === ag.citySlug);
          const country = countries.find((c) => c.slug === ag.countrySlug);
          const roster = profiles.filter((p) => p.agencyId === ag.id || p.agencyId === ag.slug);
          return (
            <Link
              key={ag.id}
              to={`/agency/${ag.slug}`}
              className="group bg-[#1E1E1E] border border-[#2E2E2E] hover:border-[#F2B705] rounded transition-colors overflow-hidden flex flex-col"
            >
              <div className="aspect-[16/9] bg-[#262626] overflow-hidden">
                <SafeImage
                  src={ag.coverImage}
                  alt={ag.name}
                  fallbackTitle={ag.name}
                  className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500"
                />
              </div>
              <div className="p-6 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-display text-2xl font-semibold text-white group-hover:text-[#F2B705]">
                      {ag.name}
                    </h2>
                    {ag.verified && (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-[#F2B705]">
                        <ShieldCheck className="w-4 h-4" />
                        Verified
                      </span>
                    )}
                  </div>
                  <p className="mt-2 text-sm text-[#B3B3B3] leading-relaxed">{ag.description}</p>
                </div>
                <div className="mt-5 pt-4 border-t border-[#2B2B2B] flex items-center justify-between text-xs text-[#9E9E9E]">
                  <span>
                    {city?.name ?? ag.citySlug}, {country?.name ?? ag.countrySlug}
                  </span>
                  <span className="font-mono-tabular text-[#F2B705]">
                    {Math.max(roster.length, ag.rosterCount)} specialists
                  </span>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

export function AgencyDetailPage() {
  const { slug = '' } = useParams<{ slug: string }>();
  const { agencies, profiles, cities, countries } = useApp();

  const agency = agencies.find((a) => a.slug === slug || a.id === slug);
  const roster = agency
    ? profiles.filter((p) => p.agencyId === agency.id || p.agencyId === agency.slug)
    : [];
  const city = agency ? cities.find((c) => c.slug === agency.citySlug) : undefined;
  const country = agency ? countries.find((c) => c.slug === agency.countrySlug) : undefined;

  useEffect(() => {
    if (agency) {
      document.title = `${agency.name} — Verified Agency | SereneSpace`;
    }
  }, [agency]);

  if (!agency) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center">
        <h1 className="font-display text-3xl font-semibold text-white">Agency Not Found</h1>
        <Link
          to="/agencies"
          className="mt-5 inline-block px-5 py-2.5 bg-[#F2B705] text-[#141414] rounded text-xs font-semibold"
        >
          Back to Agencies
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <Link
        to="/agencies"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B3B3B3] hover:text-[#F2B705] mb-6"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> All Agencies
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 bg-[#1E1E1E] border border-[#2E2E2E] rounded overflow-hidden">
        <div className="lg:col-span-6 min-h-[280px] bg-[#262626]">
          <SafeImage
            src={agency.coverImage}
            alt={agency.name}
            fallbackTitle={agency.name}
            className="w-full h-full object-cover"
          />
        </div>
        <div className="lg:col-span-6 p-8 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-3 text-xs text-[#F2B705] mb-2">
              <span>
                {city?.name ?? agency.citySlug}, {country?.name ?? agency.countrySlug}
              </span>
              {agency.verified && (
                <>
                  <span>&middot;</span>
                  <span className="inline-flex items-center gap-1 font-medium">
                    <ShieldCheck className="w-4 h-4" /> Verified Agency
                  </span>
                </>
              )}
            </div>
            <h1 className="font-display text-4xl font-semibold text-white">{agency.name}</h1>
            <p className="mt-4 text-sm sm:text-base text-[#D4D4D4] leading-relaxed">
              {agency.description}
            </p>
          </div>

          <div className="mt-8 pt-5 border-t border-[#2B2B2B] space-y-2 text-sm">
            <p>
              <span className="text-[#9E9E9E]">Languages:</span>{' '}
              <span className="text-white">{agency.languages.join(', ')}</span>
            </p>
            <p>
              <span className="text-[#9E9E9E]">Concierge Desk:</span>{' '}
              <span className="text-[#F2B705] font-medium">{agency.contactChannel}</span>
            </p>
          </div>
        </div>
      </div>

      <div className="mt-12">
        <h2 className="font-display text-3xl font-semibold text-white mb-6">
          Authorized Roster ({roster.length})
        </h2>
        {roster.length === 0 ? (
          <p className="text-sm text-[#B3B3B3]">No published roster listings currently shown.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
            {roster.map((p) => (
              <ProfileCard key={p.id} profile={p} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
