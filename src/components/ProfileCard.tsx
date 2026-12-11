import { Link } from 'react-router-dom';
import { EyeOff, Heart, ShieldCheck, Star } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SafeImage } from './SafeImage';
import type { ProfileItem } from '../types/directory';

const AVAILABILITY_LABELS: Record<ProfileItem['availability'], string> = {
  available_now: 'Available today',
  by_appointment: 'By appointment',
  traveling: 'Traveling',
  offline: 'Currently away',
};

export function ProfileCard({ profile }: { profile: ProfileItem }) {
  const { countries, selectedLocation, isFavorite, toggleFavorite } = useApp();
  const visitorCountryCode = selectedLocation?.countrySlug
    ? countries.find((c) => c.slug === selectedLocation.countrySlug)?.code
    : undefined;
  const isPhotosHiddenForVisitor = Boolean(
    visitorCountryCode && profile.hiddenCountries?.includes(visitorCountryCode)
  );
  const favorited = isFavorite(profile.id);

  return (
    <Link
      to={`/profile/${profile.slug}`}
      className="group block bg-[#1E1E1E] border border-[#2E2E2E] hover:border-[#F2B705] transition-colors overflow-hidden rounded"
    >
      <div className="aspect-[3/4] w-full overflow-hidden bg-[#262626] relative">
        <SafeImage
          src={profile.photos[0]}
          alt={`${profile.displayName} in ${profile.cityName}, ${profile.countryName}`}
          fallbackTitle={profile.displayName}
          className={`w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03] ${
            isPhotosHiddenForVisitor ? 'blur-xl scale-110 opacity-40' : ''
          }`}
        />
        <button
          type="button"
          aria-label={favorited ? `Remove ${profile.displayName} from favorites` : `Save ${profile.displayName} to favorites`}
          aria-pressed={favorited}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            toggleFavorite(profile.id, profile.displayName);
          }}
          className={`absolute top-3 right-3 z-10 w-9 h-9 rounded-full inline-flex items-center justify-center border transition-colors cursor-pointer ${
            favorited
              ? 'bg-[#141414]/90 border-[#F2B705] text-[#F2B705]'
              : 'bg-black/65 border-white/20 text-white hover:border-[#F2B705] hover:text-[#F2B705]'
          }`}
        >
          <Heart className={`w-4 h-4 ${favorited ? 'fill-[#F2B705]' : ''}`} />
        </button>
        {isPhotosHiddenForVisitor && (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-4 text-center bg-black/55">
            <EyeOff className="w-6 h-6 text-[#F2B705] mb-1.5" />
            <span className="text-xs font-medium text-white">
              Photos hidden in your selected country
            </span>
          </div>
        )}
        <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/85 via-black/40 to-transparent pointer-events-none" />
        <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-xs text-white/95">
          <span>{AVAILABILITY_LABELS[profile.availability]}</span>
          <span className="font-mono-tabular text-[#F2B705] font-medium">
            {profile.hourlyRateLabel}
          </span>
        </div>
      </div>

      <div className="p-5">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-display text-2xl font-semibold text-white leading-tight group-hover:text-[#F2B705] transition-colors">
            {profile.displayName}
          </h3>
          {profile.verified && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-[#F2B705] shrink-0 pt-1">
              <ShieldCheck className="w-4 h-4" strokeWidth={1.75} />
              Verified
            </span>
          )}
        </div>

        <p className="mt-1.5 text-sm text-[#B3B3B3] line-clamp-2 leading-relaxed">
          {profile.headline}
        </p>

        <div className="mt-4 pt-3 border-t border-[#2B2B2B] flex items-center justify-between text-xs text-[#9E9E9E]">
          <div className="flex items-center gap-1.5 truncate">
            <span className="text-[#D4D4D4]">{profile.cityName}, {profile.countryName}</span>
            <span aria-hidden="true">&middot;</span>
            <span>{profile.accountType === 'agency' ? 'Agency' : 'Independent'}</span>
          </div>

          <div className="inline-flex items-center gap-1 font-mono-tabular text-white shrink-0">
            <Star className="w-3.5 h-3.5 fill-[#F2B705] text-[#F2B705]" />
            <span>{profile.ratingAvg > 0 ? profile.ratingAvg.toFixed(1) : 'New'}</span>
          </div>
        </div>
      </div>
    </Link>
  );
}
