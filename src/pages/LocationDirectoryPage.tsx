import { useParams } from 'react-router-dom';
import { LocationDirectoryView } from '../components/LocationDirectoryView';

export function LocationDirectoryPage() {
  const { countrySlug = '', citySlug = '' } = useParams<{
    countrySlug: string;
    citySlug?: string;
  }>();

  return <LocationDirectoryView countrySlug={countrySlug} citySlug={citySlug} />;
}
