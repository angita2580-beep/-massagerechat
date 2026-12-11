import { getAreasForCity } from '../data/cityAreas';
import type { CityItem, CountryItem } from '../types/directory';

function triggerFileDownload(content: string, filename: string, mimeType: string) {
  const blob = new Blob(['\uFEFF' + content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function escapeCsv(value: string): string {
  const safe = value.replace(/"/g, '""');
  return `"${safe}"`;
}

export function downloadLocationsCsv(countries: CountryItem[], cities: CityItem[]) {
  const sortedCountries = [...countries].sort((a, b) => a.name.localeCompare(b.name));
  const rows: string[] = [
    ['No.', 'Region', 'Country', 'Country Code', 'City', 'Local Areas'].map(escapeCsv).join(','),
  ];

  let index = 1;
  for (const country of sortedCountries) {
    const countryCities = cities
      .filter((c) => c.countrySlug === country.slug)
      .sort((a, b) => a.name.localeCompare(b.name));

    if (countryCities.length === 0) {
      rows.push(
        [String(index++), country.region, country.name, country.code, '', '']
          .map(escapeCsv)
          .join(',')
      );
      continue;
    }

    for (const city of countryCities) {
      const areas = getAreasForCity(city.slug, city.name)
        .map((a) => a.name)
        .join(' | ');
      rows.push(
        [
          String(index++),
          country.region,
          country.name,
          country.code,
          city.name,
          areas,
        ]
          .map(escapeCsv)
          .join(',')
      );
    }
  }

  triggerFileDownload(
    rows.join('\r\n'),
    'serenespace-countries-cities.csv',
    'text/csv;charset=utf-8;'
  );
}

export function downloadLocationsTxt(countries: CountryItem[], cities: CityItem[]) {
  const sortedCountries = [...countries].sort((a, b) => a.name.localeCompare(b.name));
  const lines: string[] = [
    'SereneSpace — Complete Countries & Cities List',
    `Total Countries: ${sortedCountries.length} | Total Cities: ${cities.length}`,
    '============================================================',
    '',
  ];

  sortedCountries.forEach((country, idx) => {
    const countryCities = cities
      .filter((c) => c.countrySlug === country.slug)
      .sort((a, b) => a.name.localeCompare(b.name));
    lines.push(
      `${idx + 1}. ${country.name} (${country.code}) — ${country.region} [${countryCities.length} cities]`
    );
    lines.push(`   Cities: ${countryCities.map((c) => c.name).join(', ')}`);
    lines.push('');
  });

  triggerFileDownload(
    lines.join('\n'),
    'serenespace-countries-cities.txt',
    'text/plain;charset=utf-8;'
  );
}
