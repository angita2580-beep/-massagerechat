import type { ProfileItem } from '../types/directory';

export interface CityAreaOption {
  slug: string;
  name: string;
  keywords: string[];
}

export const CITY_AREAS: Record<string, CityAreaOption[]> = {
  dubai: [
    { slug: 'dubai-marina', name: 'Dubai Marina', keywords: ['dubai marina', 'marina'] },
    { slug: 'jbr', name: 'JBR', keywords: ['jbr', 'jumeirah beach residence', 'jumeirah beach'] },
    { slug: 'downtown-dubai', name: 'Downtown Dubai', keywords: ['downtown dubai', 'downtown', 'burj'] },
    { slug: 'difc', name: 'DIFC', keywords: ['difc', 'financial centre', 'gate village'] },
    { slug: 'business-bay', name: 'Business Bay', keywords: ['business bay'] },
    { slug: 'palm-jumeirah', name: 'Palm Jumeirah', keywords: ['palm jumeirah', 'the palm'] },
  ],
  'abu-dhabi': [
    { slug: 'corniche', name: 'Corniche', keywords: ['corniche'] },
    { slug: 'al-maryah-island', name: 'Al Maryah Island', keywords: ['maryah', 'al maryah'] },
    { slug: 'saadiyat-island', name: 'Saadiyat Island', keywords: ['saadiyat'] },
    { slug: 'yas-island', name: 'Yas Island', keywords: ['yas island', 'yas'] },
  ],
  sydney: [
    { slug: 'cbd-harbour', name: 'Sydney CBD & Harbour', keywords: ['cbd', 'harbour', 'circular quay'] },
    { slug: 'double-bay', name: 'Double Bay', keywords: ['double bay'] },
    { slug: 'surry-hills', name: 'Surry Hills', keywords: ['surry hills'] },
    { slug: 'bondi', name: 'Bondi', keywords: ['bondi'] },
  ],
  melbourne: [
    { slug: 'southbank', name: 'Southbank', keywords: ['southbank'] },
    { slug: 'melbourne-cbd', name: 'Melbourne CBD', keywords: ['cbd', 'collins'] },
    { slug: 'south-yarra', name: 'South Yarra', keywords: ['south yarra'] },
  ],
  brisbane: [
    { slug: 'brisbane-cbd', name: 'Brisbane CBD', keywords: ['cbd', 'eagle street'] },
    { slug: 'new-farm', name: 'New Farm', keywords: ['new farm'] },
    { slug: 'south-bank-brisbane', name: 'South Bank', keywords: ['south bank'] },
  ],
  'al-manama': [
    { slug: 'seef', name: 'Seef District', keywords: ['seef'] },
    { slug: 'diplomatic-area', name: 'Diplomatic Area', keywords: ['diplomatic'] },
    { slug: 'juffair', name: 'Al Juffair', keywords: ['juffair'] },
  ],
  toronto: [
    { slug: 'yorkville', name: 'Yorkville', keywords: ['yorkville'] },
    { slug: 'financial-district', name: 'Financial District', keywords: ['financial district', 'king west'] },
    { slug: 'harbourfront', name: 'Harbourfront', keywords: ['harbourfront'] },
  ],
  vancouver: [
    { slug: 'coal-harbour', name: 'Coal Harbour', keywords: ['coal harbour'] },
    { slug: 'yaletown', name: 'Yaletown', keywords: ['yaletown'] },
    { slug: 'downtown-vancouver', name: 'Downtown Vancouver', keywords: ['downtown'] },
  ],
  montreal: [
    { slug: 'old-montreal', name: 'Old Montreal', keywords: ['old montreal', 'vieux-montreal'] },
    { slug: 'golden-square-mile', name: 'Golden Square Mile', keywords: ['golden square', 'downtown'] },
    { slug: 'plateau', name: 'Le Plateau', keywords: ['plateau'] },
  ],
  paris: [
    { slug: 'champs-elysees', name: '8th Arr. / Champs-Élysées', keywords: ['8th', 'champs', 'triomphe', 'parisian'] },
    { slug: 'le-marais', name: 'Le Marais', keywords: ['marais'] },
    { slug: 'saint-germain', name: 'Saint-Germain-des-Prés', keywords: ['saint-germain', '6th'] },
    { slug: 'opera-vendome', name: 'Opéra & Place Vendôme', keywords: ['opera', 'vendome', 'louvre'] },
  ],
  berlin: [
    { slug: 'mitte', name: 'Mitte', keywords: ['mitte'] },
    { slug: 'charlottenburg', name: 'Charlottenburg', keywords: ['charlottenburg', 'kurfurstendamm'] },
    { slug: 'potsdamer-platz', name: 'Potsdamer Platz', keywords: ['potsdamer'] },
  ],
  munich: [
    { slug: 'maximilianstrasse', name: 'Maximilianstraße', keywords: ['maximilian'] },
    { slug: 'schwabing', name: 'Schwabing', keywords: ['schwabing'] },
    { slug: 'altstadt', name: 'Altstadt-Lehel', keywords: ['altstadt', 'lehel'] },
  ],
  frankfurt: [
    { slug: 'bankenviertel', name: 'Bankenviertel', keywords: ['bankenviertel', 'financial'] },
    { slug: 'westend', name: 'Westend', keywords: ['westend'] },
    { slug: 'sachsenhausen', name: 'Sachsenhausen', keywords: ['sachsenhausen'] },
  ],
  athens: [
    { slug: 'kolonaki', name: 'Kolonaki', keywords: ['kolonaki'] },
    { slug: 'syntagma', name: 'Syntagma', keywords: ['syntagma'] },
    { slug: 'glyfada', name: 'Glyfada Riviera', keywords: ['glyfada', 'vouliagmeni'] },
  ],
  mykonos: [
    { slug: 'mykonos-town', name: 'Mykonos Town (Chora)', keywords: ['chora', 'town'] },
    { slug: 'ornos', name: 'Ornos Bay', keywords: ['ornos'] },
    { slug: 'psarou', name: 'Psarou & Nammos', keywords: ['psarou'] },
  ],
  bangalore: [
    { slug: 'indiranagar', name: 'Indiranagar', keywords: ['indiranagar'] },
    { slug: 'ub-city', name: 'UB City / Lavelle Road', keywords: ['ub city', 'lavelle'] },
    { slug: 'koramangala', name: 'Koramangala', keywords: ['koramangala'] },
  ],
  mumbai: [
    { slug: 'bandra', name: 'Bandra West', keywords: ['bandra'] },
    { slug: 'south-mumbai', name: 'South Mumbai / Colaba', keywords: ['colaba', 'south mumbai', 'nariman'] },
    { slug: 'bkc', name: 'BKC (Bandra Kurla Complex)', keywords: ['bkc'] },
    { slug: 'juhu', name: 'Juhu', keywords: ['juhu'] },
  ],
  'new-delhi': [
    { slug: 'chanakyapuri', name: 'Chanakyapuri', keywords: ['chanakyapuri'] },
    { slug: 'aerocity', name: 'AeroCity', keywords: ['aerocity'] },
    { slug: 'connaught-place', name: 'Connaught Place', keywords: ['connaught'] },
  ],
  hyderabad: [
    { slug: 'jubilee-hills', name: 'Jubilee Hills', keywords: ['jubilee hills'] },
    { slug: 'banjara-hills', name: 'Banjara Hills', keywords: ['banjara hills'] },
    { slug: 'hitec-city', name: 'HITEC City', keywords: ['hitec'] },
  ],
  chennai: [
    { slug: 'nungambakkam', name: 'Nungambakkam', keywords: ['nungambakkam'] },
    { slug: 'adyar', name: 'Adyar', keywords: ['adyar'] },
    { slug: 'ecr', name: 'East Coast Road', keywords: ['ecr', 'east coast'] },
  ],
  pune: [
    { slug: 'koregaon-park', name: 'Koregaon Park', keywords: ['koregaon'] },
    { slug: 'kalyani-nagar', name: 'Kalyani Nagar', keywords: ['kalyani'] },
    { slug: 'viman-nagar', name: 'Viman Nagar', keywords: ['viman'] },
  ],
  milan: [
    { slug: 'brera', name: 'Brera', keywords: ['brera'] },
    { slug: 'porta-venezia', name: 'Porta Venezia', keywords: ['porta venezia', 'venezia'] },
    { slug: 'quadrilatero', name: 'Quadrilatero della Moda', keywords: ['quadrilatero', 'montenapoleone'] },
    { slug: 'navigli', name: 'Navigli', keywords: ['navigli'] },
  ],
  rome: [
    { slug: 'centro-storico', name: 'Centro Storico', keywords: ['centro', 'spanish steps', 'via veneto'] },
    { slug: 'parioli', name: 'Parioli', keywords: ['parioli'] },
    { slug: 'prati', name: 'Prati', keywords: ['prati'] },
  ],
  tokyo: [
    { slug: 'minato-ku', name: 'Minato-ku', keywords: ['minato-ku', 'minato'] },
    { slug: 'ginza', name: 'Ginza', keywords: ['ginza'] },
    { slug: 'roppongi', name: 'Roppongi', keywords: ['roppongi'] },
    { slug: 'shibuya', name: 'Shibuya', keywords: ['shibuya'] },
  ],
  singapore: [
    { slug: 'orchard', name: 'Orchard Road', keywords: ['orchard'] },
    { slug: 'marina-bay', name: 'Marina Bay', keywords: ['marina bay'] },
    { slug: 'sentosa', name: 'Sentosa Cove', keywords: ['sentosa'] },
  ],
  zurich: [
    { slug: 'bahnhofstrasse', name: 'Bahnhofstrasse', keywords: ['bahnhofstrasse', 'lakefront'] },
    { slug: 'seefeld', name: 'Seefeld', keywords: ['seefeld'] },
    { slug: 'enge', name: 'Enge', keywords: ['enge'] },
    { slug: 'niederdorf', name: 'Niederdorf / Old Town', keywords: ['niederdorf', 'old town'] },
  ],
  geneva: [
    { slug: 'rue-du-rhone', name: 'Rue du Rhône', keywords: ['rhone', 'lakefront'] },
    { slug: 'diplomatic-quarter', name: 'Diplomatic Quarter', keywords: ['diplomatic'] },
    { slug: 'carouge', name: 'Carouge', keywords: ['carouge'] },
  ],
  bangkok: [
    { slug: 'sukhumvit', name: 'Sukhumvit & Thonglor', keywords: ['sukhumvit', 'thonglor'] },
    { slug: 'silom', name: 'Silom & Sathorn', keywords: ['silom', 'sathorn'] },
    { slug: 'riverside', name: 'Chao Phraya Riverside', keywords: ['riverside'] },
  ],
  london: [
    { slug: 'mayfair', name: 'Mayfair', keywords: ['mayfair'] },
    { slug: 'knightsbridge', name: 'Knightsbridge', keywords: ['knightsbridge'] },
    { slug: 'marylebone', name: 'Marylebone', keywords: ['marylebone'] },
    { slug: 'soho', name: 'Soho & West End', keywords: ['soho', 'west end'] },
  ],
  'new-york': [
    { slug: 'upper-east-side', name: 'Upper East Side', keywords: ['upper east side', 'ues'] },
    { slug: 'tribeca', name: 'Tribeca', keywords: ['tribeca'] },
    { slug: 'midtown', name: 'Midtown Manhattan', keywords: ['midtown', 'manhattan'] },
    { slug: 'soho-ny', name: 'SoHo', keywords: ['soho'] },
  ],
  miami: [
    { slug: 'brickell', name: 'Brickell', keywords: ['brickell'] },
    { slug: 'south-beach', name: 'South Beach', keywords: ['south beach', 'miami beach'] },
    { slug: 'design-district', name: 'Design District', keywords: ['design district'] },
  ],
  sharjah: [
    { slug: 'al-majaz', name: 'Al Majaz Waterfront', keywords: ['majaz'] },
    { slug: 'al-khan', name: 'Al Khan', keywords: ['al khan'] },
    { slug: 'corniche-sharjah', name: 'Sharjah Corniche', keywords: ['corniche'] },
  ],
  'ras-al-khaimah': [
    { slug: 'al-marjan-island', name: 'Al Marjan Island', keywords: ['marjan'] },
    { slug: 'al-hamra', name: 'Al Hamra Village', keywords: ['hamra'] },
  ],
  perth: [
    { slug: 'elizabeth-quay', name: 'Elizabeth Quay / CBD', keywords: ['elizabeth quay', 'cbd'] },
    { slug: 'subiaco', name: 'Subiaco', keywords: ['subiaco'] },
    { slug: 'south-perth', name: 'South Perth', keywords: ['south perth'] },
  ],
  'gold-coast': [
    { slug: 'broadbeach', name: 'Broadbeach', keywords: ['broadbeach'] },
    { slug: 'surfers-paradise', name: 'Surfers Paradise', keywords: ['surfers paradise'] },
    { slug: 'main-beach', name: 'Main Beach', keywords: ['main beach'] },
  ],
  adelaide: [
    { slug: 'north-terrace', name: 'North Terrace / CBD', keywords: ['north terrace', 'cbd'] },
    { slug: 'glenelg', name: 'Glenelg', keywords: ['glenelg'] },
  ],
  vienna: [
    { slug: 'innere-stadt', name: 'Innere Stadt (1st District)', keywords: ['innere stadt', '1st', 'stephansplatz'] },
    { slug: 'neubau', name: 'Neubau / MuseumsQuartier', keywords: ['neubau', 'museumsquartier'] },
    { slug: 'leopoldstadt', name: 'Leopoldstadt', keywords: ['leopoldstadt'] },
  ],
  salzburg: [
    { slug: 'altstadt-salzburg', name: 'Altstadt', keywords: ['altstadt'] },
    { slug: 'neustadt-salzburg', name: 'Neustadt', keywords: ['neustadt'] },
  ],
  innsbruck: [
    { slug: 'maria-theresien', name: 'Maria-Theresien-Straße', keywords: ['theresien', 'altstadt'] },
    { slug: 'saggen', name: 'Saggen', keywords: ['saggen'] },
  ],
  'al-juffair': [
    { slug: 'juffair-avenue', name: 'Al Juffair Hotel District', keywords: ['juffair', 'shabab'] },
    { slug: 'al-fateh', name: 'Al Fateh Corniche', keywords: ['fateh', 'corniche'] },
  ],
  seef: [
    { slug: 'seef-mall-district', name: 'Seef Business District', keywords: ['seef'] },
    { slug: 'karbabad', name: 'Karbabad Coast', keywords: ['karbabad'] },
  ],
  brussels: [
    { slug: 'avenue-louise', name: 'Avenue Louise', keywords: ['louise'] },
    { slug: 'eu-quarter', name: 'European Quarter', keywords: ['european quarter', 'schuman'] },
    { slug: 'ixelles', name: 'Ixelles', keywords: ['ixelles'] },
  ],
  antwerp: [
    { slug: 'het-zuid', name: 'Het Zuid', keywords: ['zuid'] },
    { slug: 'diamond-quarter', name: 'Diamond Quarter', keywords: ['diamond', 'centrum'] },
  ],
  calgary: [
    { slug: 'downtown-calgary', name: 'Downtown Core', keywords: ['downtown'] },
    { slug: 'beltline', name: 'Beltline / 17th Ave', keywords: ['beltline', '17th'] },
  ],
  ottawa: [
    { slug: 'byward-market', name: 'ByWard Market', keywords: ['byward'] },
    { slug: 'centretown', name: 'Centretown', keywords: ['centretown'] },
  ],
  nice: [
    { slug: 'promenade-des-anglais', name: 'Promenade des Anglais', keywords: ['promenade', 'anglais'] },
    { slug: 'carre-dor', name: 'Carré d’Or', keywords: ['carre'] },
  ],
  cannes: [
    { slug: 'la-croisette', name: 'La Croisette', keywords: ['croisette'] },
    { slug: 'suquet', name: 'Le Suquet & Port', keywords: ['suquet', 'port'] },
  ],
  lyon: [
    { slug: 'presquile', name: 'Presqu’île', keywords: ['presqu'] },
    { slug: 'brotteaux', name: 'Les Brotteaux', keywords: ['brotteaux'] },
  ],
  hamburg: [
    { slug: 'alster', name: 'Alster / Eppendorf', keywords: ['alster', 'eppendorf'] },
    { slug: 'hafencity', name: 'HafenCity', keywords: ['hafencity'] },
    { slug: 'st-georg', name: 'St. Georg', keywords: ['st. georg'] },
  ],
  dusseldorf: [
    { slug: 'koenigsallee', name: 'Königsallee', keywords: ['konigsallee', 'ko'] },
    { slug: 'medienhafen', name: 'MedienHafen', keywords: ['medienhafen'] },
  ],
  cologne: [
    { slug: 'belgisches-viertel', name: 'Belgisches Viertel', keywords: ['belgisches'] },
    { slug: 'altstadt-cologne', name: 'Altstadt & Rheinauhafen', keywords: ['rheinauhafen', 'altstadt'] },
  ],
  santorini: [
    { slug: 'oia', name: 'Oia', keywords: ['oia'] },
    { slug: 'fira', name: 'Fira & Imerovigli', keywords: ['fira', 'imerovigli'] },
  ],
  thessaloniki: [
    { slug: 'aristotelous', name: 'Aristotelous & Waterfront', keywords: ['aristotelous', 'waterfront'] },
    { slug: 'kalamaria', name: 'Kalamaria', keywords: ['kalamaria'] },
  ],
  dublin: [
    { slug: 'ballsbridge', name: 'Ballsbridge', keywords: ['ballsbridge'] },
    { slug: 'st-stephens-green', name: 'St Stephen’s Green', keywords: ['stephen'] },
    { slug: 'temple-bar-ifsc', name: 'IFSC & Docklands', keywords: ['ifsc', 'docklands'] },
  ],
  cork: [
    { slug: 'cork-city-centre', name: 'Cork City Centre', keywords: ['centre', 'patrick'] },
    { slug: 'montenotte', name: 'Montenotte', keywords: ['montenotte'] },
  ],
  florence: [
    { slug: 'centro-storico-florence', name: 'Centro Storico', keywords: ['centro', 'duomo'] },
    { slug: 'oltrarno', name: 'Oltrarno', keywords: ['oltrarno'] },
  ],
  venice: [
    { slug: 'san-marco', name: 'San Marco', keywords: ['san marco'] },
    { slug: 'lido', name: 'Venice Lido', keywords: ['lido'] },
  ],
  turin: [
    { slug: 'crocetta', name: 'Crocetta', keywords: ['crocetta'] },
    { slug: 'centro-turin', name: 'Centro / Via Roma', keywords: ['roma', 'centro'] },
  ],
  'kuwait-city': [
    { slug: 'sharq', name: 'Sharq & Gulf Road', keywords: ['sharq', 'gulf road'] },
    { slug: 'dasman', name: 'Dasman', keywords: ['dasman'] },
  ],
  salmiya: [
    { slug: 'marina-crescent', name: 'Marina Crescent', keywords: ['marina'] },
    { slug: 'blajat-street', name: 'Al Blajat Street', keywords: ['blajat'] },
  ],
  'luxembourg-city': [
    { slug: 'kirchberg', name: 'Kirchberg', keywords: ['kirchberg'] },
    { slug: 'ville-haute', name: 'Ville Haute', keywords: ['ville haute'] },
  ],
  amsterdam: [
    { slug: 'canal-ring', name: 'Canal Ring (Grachtengordel)', keywords: ['canal', 'grachtengordel', 'keizersgracht'] },
    { slug: 'oud-zuid', name: 'Oud-Zuid', keywords: ['oud-zuid', 'zuid'] },
    { slug: 'zuidas', name: 'Zuidas Business District', keywords: ['zuidas'] },
  ],
  rotterdam: [
    { slug: 'centrum-rotterdam', name: 'Centrum / Coolsingel', keywords: ['centrum', 'coolsingel'] },
    { slug: 'kop-van-zuid', name: 'Kop van Zuid', keywords: ['kop van zuid'] },
  ],
  'the-hague': [
    { slug: 'lange-voorhout', name: 'Centrum & Lange Voorhout', keywords: ['voorhout', 'centrum'] },
    { slug: 'scheveningen', name: 'Scheveningen', keywords: ['scheveningen'] },
  ],
  auckland: [
    { slug: 'viaduct-harbour', name: 'Viaduct Harbour & CBD', keywords: ['viaduct', 'cbd'] },
    { slug: 'parnell', name: 'Parnell', keywords: ['parnell'] },
    { slug: 'newmarket', name: 'Newmarket', keywords: ['newmarket'] },
  ],
  wellington: [
    { slug: 'lambton-quay', name: 'Lambton Quay', keywords: ['lambton'] },
    { slug: 'te-aro', name: 'Te Aro Waterfront', keywords: ['te aro'] },
  ],
  queenstown: [
    { slug: 'queenstown-bay', name: 'Queenstown Bay', keywords: ['bay', 'center'] },
    { slug: 'kelvin-heights', name: 'Kelvin Heights', keywords: ['kelvin'] },
  ],
  muscat: [
    { slug: 'shatti-al-qurum', name: 'Shatti Al Qurum', keywords: ['qurum', 'shatti'] },
    { slug: 'al-mouj', name: 'Al Mouj (The Wave)', keywords: ['mouj'] },
  ],
  salalah: [
    { slug: 'hawana-salalah', name: 'Hawana Salalah', keywords: ['hawana'] },
    { slug: 'al-haffa', name: 'Al Haffa Coast', keywords: ['haffa'] },
  ],
  lisbon: [
    { slug: 'avenida-da-liberdade', name: 'Avenida da Liberdade', keywords: ['liberdade'] },
    { slug: 'chiado', name: 'Chiado & Príncipe Real', keywords: ['chiado', 'principe'] },
    { slug: 'parque-das-nacoes', name: 'Parque das Nações', keywords: ['nacoes'] },
  ],
  porto: [
    { slug: 'foz-do-douro', name: 'Foz do Douro', keywords: ['foz', 'douro'] },
    { slug: 'boavista', name: 'Boavista', keywords: ['boavista'] },
  ],
  'faro-algarve': [
    { slug: 'vilamoura', name: 'Vilamoura Marina', keywords: ['vilamoura'] },
    { slug: 'quinta-do-lago', name: 'Quinta do Lago', keywords: ['quinta'] },
  ],
  doha: [
    { slug: 'west-bay', name: 'West Bay', keywords: ['west bay'] },
    { slug: 'the-pearl', name: 'The Pearl-Qatar', keywords: ['pearl'] },
    { slug: 'msheireb', name: 'Msheireb Downtown', keywords: ['msheireb'] },
  ],
  lusail: [
    { slug: 'lusail-marina', name: 'Lusail Marina', keywords: ['marina'] },
    { slug: 'qetaifan-island', name: 'Qetaifan Island', keywords: ['qetaifan'] },
  ],
  riyadh: [
    { slug: 'al-olaya', name: 'Al Olaya', keywords: ['olaya'] },
    { slug: 'kafd', name: 'KAFD (King Abdullah Financial District)', keywords: ['kafd'] },
    { slug: 'diplomatic-quarter-riyadh', name: 'Diplomatic Quarter', keywords: ['diplomatic'] },
  ],
  jeddah: [
    { slug: 'jeddah-corniche', name: 'Al Shati & Corniche', keywords: ['corniche', 'shati'] },
    { slug: 'al-rawdah', name: 'Al Rawdah', keywords: ['rawdah'] },
  ],
  'al-khobar': [
    { slug: 'khobar-corniche', name: 'Al Khobar Corniche', keywords: ['corniche'] },
    { slug: 'half-moon-bay', name: 'Half Moon Bay', keywords: ['half moon'] },
  ],
  madrid: [
    { slug: 'salamanca', name: 'Barrio de Salamanca', keywords: ['salamanca'] },
    { slug: 'castellana', name: 'Paseo de la Castellana', keywords: ['castellana'] },
    { slug: 'chamberi', name: 'Chamberí', keywords: ['chamberi'] },
  ],
  barcelona: [
    { slug: 'eixample', name: 'Eixample', keywords: ['eixample'] },
    { slug: 'diagonal-mar', name: 'Avinguda Diagonal', keywords: ['diagonal'] },
    { slug: 'sarria-sant-gervasi', name: 'Sarrià-Sant Gervasi', keywords: ['sarria'] },
  ],
  marbella: [
    { slug: 'puerto-banus', name: 'Puerto Banús', keywords: ['banus'] },
    { slug: 'golden-mile', name: 'Golden Mile', keywords: ['golden mile'] },
  ],
  ibiza: [
    { slug: 'marina-botafoch', name: 'Marina Botafoch', keywords: ['botafoch'] },
    { slug: 'playa-den-bossa', name: 'Playa d’en Bossa', keywords: ['bossa'] },
  ],
  valencia: [
    { slug: 'ciutat-vella', name: 'Ciutat Vella', keywords: ['ciutat vella'] },
    { slug: 'el-pla-del-remei', name: 'El Pla del Remei', keywords: ['remei'] },
  ],
  basel: [
    { slug: 'st-alban', name: 'St. Alban', keywords: ['alban'] },
    { slug: 'altstadt-grossbasel', name: 'Grossbasel Old Town', keywords: ['grossbasel', 'old town'] },
  ],
  lugano: [
    { slug: 'via-nassa', name: 'Via Nassa & Lakefront', keywords: ['nassa', 'lakefront'] },
    { slug: 'paradiso', name: 'Paradiso', keywords: ['paradiso'] },
  ],
  lucerne: [
    { slug: 'seefeld-lucerne', name: 'Seefeld Lakefront', keywords: ['seefeld', 'lakefront'] },
    { slug: 'altstadt-lucerne', name: 'Old Town Lucerne', keywords: ['old town'] },
  ],
  manchester: [
    { slug: 'deansgate', name: 'Deansgate & Spinningfields', keywords: ['deansgate', 'spinningfields'] },
    { slug: 'northern-quarter', name: 'Northern Quarter', keywords: ['northern quarter'] },
  ],
  birmingham: [
    { slug: 'brindleyplace', name: 'Brindleyplace', keywords: ['brindleyplace'] },
    { slug: 'edgbaston', name: 'Edgbaston', keywords: ['edgbaston'] },
  ],
  edinburgh: [
    { slug: 'new-town-edinburgh', name: 'New Town & George Street', keywords: ['new town', 'george'] },
    { slug: 'west-end-edinburgh', name: 'West End', keywords: ['west end'] },
  ],
  glasgow: [
    { slug: 'merchant-city', name: 'Merchant City', keywords: ['merchant city'] },
    { slug: 'west-end-glasgow', name: 'West End', keywords: ['west end'] },
  ],
  'los-angeles': [
    { slug: 'beverly-hills', name: 'Beverly Hills', keywords: ['beverly hills'] },
    { slug: 'west-hollywood', name: 'West Hollywood', keywords: ['west hollywood', 'weho'] },
    { slug: 'santa-monica', name: 'Santa Monica', keywords: ['santa monica'] },
    { slug: 'century-city', name: 'Century City', keywords: ['century city'] },
  ],
  'las-vegas': [
    { slug: 'the-strip', name: 'The Strip', keywords: ['strip', 'boulevard'] },
    { slug: 'summerlin', name: 'Summerlin', keywords: ['summerlin'] },
    { slug: 'arts-district-lv', name: 'Downtown / Arts District', keywords: ['downtown', 'arts'] },
  ],
  chicago: [
    { slug: 'gold-coast-chicago', name: 'Gold Coast', keywords: ['gold coast'] },
    { slug: 'river-north', name: 'River North', keywords: ['river north'] },
    { slug: 'streeterville', name: 'Streeterville', keywords: ['streeterville'] },
  ],
  'san-francisco': [
    { slug: 'nob-hill', name: 'Nob Hill', keywords: ['nob hill'] },
    { slug: 'union-square', name: 'Union Square', keywords: ['union square'] },
    { slug: 'embarcadero', name: 'Embarcadero / SoMa', keywords: ['embarcadero', 'soma'] },
  ],
  dallas: [
    { slug: 'uptown-dallas', name: 'Uptown Dallas', keywords: ['uptown'] },
    { slug: 'highland-park', name: 'Highland Park', keywords: ['highland park'] },
  ],
  houston: [
    { slug: 'galleria-houston', name: 'Galleria / Uptown', keywords: ['galleria'] },
    { slug: 'river-oaks', name: 'River Oaks', keywords: ['river oaks'] },
  ],
  'washington-dc': [
    { slug: 'georgetown', name: 'Georgetown', keywords: ['georgetown'] },
    { slug: 'dupont-circle', name: 'Dupont Circle', keywords: ['dupont'] },
  ],
  'al-ain': [
    { slug: 'al-jimi', name: 'Al Jimi & Oasis District', keywords: ['jimi', 'oasis'] },
    { slug: 'al-muwaiji', name: 'Al Muwaiji', keywords: ['muwaiji'] },
  ],
  edmonton: [
    { slug: 'ice-district', name: 'Ice District / Downtown', keywords: ['ice district', 'downtown'] },
    { slug: 'whyte-ave', name: 'Old Strathcona / Whyte Ave', keywords: ['whyte', 'strathcona'] },
  ],
  zagreb: [
    { slug: 'donji-grad', name: 'Donji Grad (Lower Town)', keywords: ['donji grad', 'ban jelacic'] },
    { slug: 'gornji-grad', name: 'Gornji Grad', keywords: ['gornji grad'] },
  ],
  dubrovnik: [
    { slug: 'old-town-dubrovnik', name: 'Old Town / Pile', keywords: ['old town', 'pile'] },
    { slug: 'lapad-babin-kuk', name: 'Lapad & Babin Kuk', keywords: ['lapad', 'babin kuk'] },
  ],
  split: [
    { slug: 'riva-split', name: 'Riva & Diocletian Center', keywords: ['riva', 'diocletian'] },
    { slug: 'marjan-split', name: 'Marjan & Bacvice', keywords: ['marjan', 'bacvice'] },
  ],
  limassol: [
    { slug: 'limassol-marina', name: 'Limassol Marina', keywords: ['marina'] },
    { slug: 'germasogeia', name: 'Germasogeia Tourist Area', keywords: ['germasogeia', 'tourist'] },
  ],
  nicosia: [
    { slug: 'engomi', name: 'Engomi', keywords: ['engomi'] },
    { slug: 'makariou', name: 'Makariou Avenue', keywords: ['makariou'] },
  ],
  'ayia-napa': [
    { slug: 'nissi-bay', name: 'Nissi Bay', keywords: ['nissi'] },
    { slug: 'ayia-napa-harbour', name: 'Ayia Napa Harbour', keywords: ['harbour'] },
  ],
  helsinki: [
    { slug: 'kamppi-esplanadi', name: 'Kamppi & Esplanadi', keywords: ['kamppi', 'esplanadi'] },
    { slug: 'punavuori', name: 'Punavuori / Design District', keywords: ['punavuori', 'design'] },
  ],
  marseille: [
    { slug: 'vieux-port', name: 'Vieux-Port', keywords: ['vieux-port', 'port'] },
    { slug: 'prado-marseille', name: 'Prado & Corniche', keywords: ['prado', 'corniche'] },
  ],
  bordeaux: [
    { slug: 'triangle-dor-bordeaux', name: 'Triangle d’Or', keywords: ['triangle', 'chartrons'] },
    { slug: 'chartrons', name: 'Chartrons', keywords: ['chartrons'] },
  ],
  stuttgart: [
    { slug: 'stuttgart-mitte', name: 'Mitte & Königstraße', keywords: ['mitte', 'konig'] },
    { slug: 'killesberg', name: 'Killesberg', keywords: ['killesberg'] },
  ],
  bologna: [
    { slug: 'santo-stefano', name: 'Centro & Santo Stefano', keywords: ['santo stefano', 'centro'] },
    { slug: 'fiera-bologna', name: 'Fiera District', keywords: ['fiera'] },
  ],
  naples: [
    { slug: 'chiaia', name: 'Chiaia', keywords: ['chiaia'] },
    { slug: 'posillipo', name: 'Posillipo', keywords: ['posillipo'] },
  ],
  amman: [
    { slug: 'abdoun', name: 'Abdoun', keywords: ['abdoun'] },
    { slug: 'al-abdali', name: 'Al-Abdali Boulevard', keywords: ['abdali'] },
    { slug: 'sweifieh', name: 'Sweifieh', keywords: ['sweifieh'] },
  ],
  aqaba: [
    { slug: 'ayla-oasis', name: 'Ayla Oasis', keywords: ['ayla'] },
    { slug: 'tala-bay', name: 'Tala Bay', keywords: ['tala bay'] },
  ],
  valletta: [
    { slug: 'valletta-center', name: 'Valletta Historic Center', keywords: ['valletta', 'republic'] },
    { slug: 'sliema', name: 'Sliema Waterfront', keywords: ['sliema'] },
  ],
  'st-julians': [
    { slug: 'portomaso', name: 'Portomaso Marina', keywords: ['portomaso'] },
    { slug: 'paceville', name: 'Spinola Bay / St. George’s', keywords: ['spinola', 'george'] },
  ],
  'monte-carlo': [
    { slug: 'carre-dor-monaco', name: 'Carré d’Or (Casino Square)', keywords: ['carre', 'casino'] },
    { slug: 'port-hercule', name: 'Port Hercule', keywords: ['hercule', 'port'] },
    { slug: 'larvotto', name: 'Larvotto Beachfront', keywords: ['larvotto'] },
  ],
  'palma-de-mallorca': [
    { slug: 'paseo-maritimo', name: 'Paseo Marítimo', keywords: ['maritimo'] },
    { slug: 'santa-catalina', name: 'Santa Catalina & Old Town', keywords: ['catalina', 'old town'] },
  ],
  seville: [
    { slug: 'santa-cruz-seville', name: 'Santa Cruz', keywords: ['santa cruz'] },
    { slug: 'nervion', name: 'Nervión', keywords: ['nervion'] },
  ],
  leeds: [
    { slug: 'victoria-quarter', name: 'City Square & Victoria Quarter', keywords: ['victoria', 'city square'] },
    { slug: 'headingley', name: 'Headingley & Chapel Allerton', keywords: ['headingley'] },
  ],
  liverpool: [
    { slug: 'albert-dock', name: 'Royal Albert Dock', keywords: ['albert dock', 'dock'] },
    { slug: 'baltic-triangle', name: 'Baltic Triangle & Ropewalks', keywords: ['baltic', 'ropewalks'] },
  ],
  bristol: [
    { slug: 'clifton', name: 'Clifton Village', keywords: ['clifton'] },
    { slug: 'bristol-harbourside', name: 'Harbourside', keywords: ['harbourside'] },
  ],
  atlanta: [
    { slug: 'buckhead', name: 'Buckhead', keywords: ['buckhead'] },
    { slug: 'midtown-atlanta', name: 'Midtown Atlanta', keywords: ['midtown'] },
  ],
  boston: [
    { slug: 'back-bay', name: 'Back Bay', keywords: ['back bay'] },
    { slug: 'seaport-boston', name: 'Seaport District', keywords: ['seaport'] },
  ],
  seattle: [
    { slug: 'downtown-seattle', name: 'Downtown / Belltown', keywords: ['downtown', 'belltown'] },
    { slug: 'bellevue', name: 'Bellevue', keywords: ['bellevue'] },
  ],
  'san-diego': [
    { slug: 'gaslamp-quarter', name: 'Gaslamp Quarter', keywords: ['gaslamp'] },
    { slug: 'la-jolla', name: 'La Jolla', keywords: ['la jolla'] },
  ],
  austin: [
    { slug: 'downtown-austin', name: 'Downtown Austin', keywords: ['downtown'] },
    { slug: 'the-domain', name: 'The Domain / North Austin', keywords: ['domain'] },
  ],
  'singapore-city': [
    { slug: 'orchard', name: 'Orchard Road', keywords: ['orchard'] },
    { slug: 'marina-bay', name: 'Marina Bay', keywords: ['marina bay'] },
    { slug: 'sentosa', name: 'Sentosa Cove', keywords: ['sentosa'] },
  ],
  baku: [
    { slug: 'port-baku', name: 'Port Baku & Nizami', keywords: ['port baku', 'nizami'] },
    { slug: 'flame-towers', name: 'Flame Towers & Highland Park', keywords: ['flame', 'fountain'] },
  ],
  nassau: [
    { slug: 'paradise-island', name: 'Paradise Island', keywords: ['paradise'] },
    { slug: 'cable-beach', name: 'Cable Beach / Baha Mar', keywords: ['cable beach', 'baha mar'] },
  ],
  sofia: [
    { slug: 'vitosha-blvd', name: 'Vitosha Boulevard & Center', keywords: ['vitosha', 'center'] },
    { slug: 'lozenets', name: 'Lozenets', keywords: ['lozenets'] },
  ],
  varna: [
    { slug: 'golden-sands', name: 'Golden Sands Resort', keywords: ['golden sands'] },
    { slug: 'sea-garden', name: 'Sea Garden & Center', keywords: ['sea garden', 'center'] },
  ],
  plovdiv: [
    { slug: 'kapana', name: 'Kapana & Old Town', keywords: ['kapana', 'old town'] },
    { slug: 'plovdiv-center', name: 'Plovdiv City Center', keywords: ['center'] },
  ],
  'george-town': [
    { slug: 'seven-mile-beach', name: 'Seven Mile Beach', keywords: ['seven mile'] },
    { slug: 'camana-bay', name: 'Camana Bay', keywords: ['camana'] },
  ],
  tallinn: [
    { slug: 'rotermann', name: 'Rotermann Quarter', keywords: ['rotermann'] },
    { slug: 'old-town-tallinn', name: 'Tallinn Old Town', keywords: ['old town'] },
  ],
  'saint-tropez': [
    { slug: 'port-saint-tropez', name: 'Port de Saint-Tropez', keywords: ['port'] },
    { slug: 'pampelonne', name: 'Pampelonne Beach', keywords: ['pampelonne'] },
  ],
  strasbourg: [
    { slug: 'petite-france', name: 'La Petite France', keywords: ['petite france'] },
    { slug: 'orangerie-strasbourg', name: 'Orangerie / European Quarter', keywords: ['orangerie', 'european'] },
  ],
  tbilisi: [
    { slug: 'vake', name: 'Vake', keywords: ['vake'] },
    { slug: 'rustaveli', name: 'Rustaveli & Sololaki', keywords: ['rustaveli', 'sololaki'] },
  ],
  batumi: [
    { slug: 'batumi-boulevard', name: 'Black Sea Boulevard', keywords: ['boulevard', 'sea'] },
    { slug: 'old-batumi', name: 'Old Batumi', keywords: ['old batumi'] },
  ],
  nuremberg: [
    { slug: 'altstadt-nuremberg', name: 'Altstadt / Lorenzer Seite', keywords: ['altstadt', 'lorenz'] },
    { slug: 'erlenstegen', name: 'Erlenstegen', keywords: ['erlenstegen'] },
  ],
  hannover: [
    { slug: 'mitte-hannover', name: 'Mitte & Kröpcke', keywords: ['mitte', 'kropcke'] },
    { slug: 'list-hannover', name: 'List / Eilenriede', keywords: ['list'] },
  ],
  'tel-aviv': [
    { slug: 'rothschild-blvd', name: 'Rothschild Boulevard', keywords: ['rothschild'] },
    { slug: 'herzliya-marina', name: 'Herzliya Marina / Tayelet', keywords: ['herzliya', 'marina', 'tayelet'] },
  ],
  eilat: [
    { slug: 'north-beach-eilat', name: 'North Beach Lagoon', keywords: ['north beach', 'lagoon'] },
    { slug: 'coral-beach', name: 'Coral Beach Resorts', keywords: ['coral'] },
  ],
  verona: [
    { slug: 'piazza-bra', name: 'Piazza Bra & Centro', keywords: ['piazza bra', 'centro'] },
    { slug: 'borgo-trento', name: 'Borgo Trento', keywords: ['borgo trento'] },
  ],
  riga: [
    { slug: 'quiet-centre-riga', name: 'Quiet Centre (Centrs)', keywords: ['quiet centre', 'centrs'] },
    { slug: 'old-riga', name: 'Old Riga (Vecrīga)', keywords: ['old riga', 'vecriga'] },
  ],
  jurmala: [
    { slug: 'majori', name: 'Majori & Jomas Street', keywords: ['majori', 'jomas'] },
    { slug: 'dzintari', name: 'Dzintari Beachfront', keywords: ['dzintari'] },
  ],
  vilnius: [
    { slug: 'senamiestis', name: 'Senamiestis (Old Town)', keywords: ['senamiestis', 'old town'] },
    { slug: 'konstitucijos', name: 'Konstitucijos Business District', keywords: ['konstitucijos'] },
  ],
  kaunas: [
    { slug: 'laisves-aleja', name: 'Laisvės Alėja', keywords: ['laisves'] },
    { slug: 'senamiestis-kaunas', name: 'Kaunas Old Town', keywords: ['old town'] },
  ],
  budva: [
    { slug: 'budva-riviera', name: 'Budva Riviera & Old Town', keywords: ['riviera', 'old town'] },
    { slug: 'becici', name: 'Bečići Resort Strip', keywords: ['becici'] },
  ],
  tivat: [
    { slug: 'porto-montenegro', name: 'Porto Montenegro Marina', keywords: ['porto montenegro', 'marina'] },
    { slug: 'donja-lastva', name: 'Donja Lastva', keywords: ['lastva'] },
  ],
  podgorica: [
    { slug: 'capital-plaza', name: 'Capital Plaza / Preko Morače', keywords: ['capital plaza', 'morace'] },
    { slug: 'city-kvart', name: 'City Kvart', keywords: ['city kvart'] },
  ],
  utrecht: [
    { slug: 'oudegracht', name: 'Oudegracht & Centrum', keywords: ['oudegracht', 'centrum'] },
    { slug: 'maliebaan', name: 'Maliebaan', keywords: ['maliebaan'] },
  ],
  eindhoven: [
    { slug: 'strijp-s', name: 'Strijp-S', keywords: ['strijp'] },
    { slug: 'centrum-eindhoven', name: 'Centrum / Bergen', keywords: ['centrum', 'bergen'] },
  ],
  'panama-city': [
    { slug: 'punta-pacifica', name: 'Punta Pacifica & Avenida Balboa', keywords: ['pacifica', 'balboa'] },
    { slug: 'casco-viejo', name: 'Casco Viejo', keywords: ['casco'] },
  ],
  warsaw: [
    { slug: 'srodmiescie-warsaw', name: 'Śródmieście (City Center)', keywords: ['srodmiescie', 'center'] },
    { slug: 'mokotow', name: 'Mokotów', keywords: ['mokotow'] },
    { slug: 'wola-warsaw', name: 'Wola Business Hub', keywords: ['wola'] },
  ],
  krakow: [
    { slug: 'stare-miasto-krakow', name: 'Stare Miasto (Old Town)', keywords: ['stare miasto', 'old town'] },
    { slug: 'kazimierz', name: 'Kazimierz', keywords: ['kazimierz'] },
  ],
  wroclaw: [
    { slug: 'rynek-wroclaw', name: 'Rynek & Stare Miasto', keywords: ['rynek'] },
    { slug: 'krzyki', name: 'Krzyki', keywords: ['krzyki'] },
  ],
  gdansk: [
    { slug: 'sopot-gdansk', name: 'Sopot Marina & Oliwa', keywords: ['sopot', 'oliwa'] },
    { slug: 'main-town-gdansk', name: 'Gdańsk Main Town', keywords: ['main town'] },
  ],
  bucharest: [
    { slug: 'dorobanti', name: 'Dorobanți & Primăverii', keywords: ['dorobanti', 'primaverii'] },
    { slug: 'herastrau', name: 'Herăstrău / Nordului', keywords: ['herastrau', 'nordului'] },
    { slug: 'piata-unirii', name: 'Piața Unirii / Victoriei', keywords: ['unirii', 'victoriei'] },
  ],
  'cluj-napoca': [
    { slug: 'piata-unirii-cluj', name: 'City Center / Piața Unirii', keywords: ['unirii', 'center'] },
    { slug: 'buna-ziua', name: 'Bună Ziua & Andrei Mureșanu', keywords: ['buna ziua'] },
  ],
  constanta: [
    { slug: 'mamaia-nord', name: 'Mamaia Beach Resort', keywords: ['mamaia'] },
    { slug: 'tomis-marina', name: 'Tomis Marina & Center', keywords: ['tomis', 'marina'] },
  ],
  dammam: [
    { slug: 'al-shati-dammam', name: 'Al Shati Corniche', keywords: ['shati', 'corniche'] },
    { slug: 'al-faisaliyah-dammam', name: 'Al Faisaliyah', keywords: ['faisaliyah'] },
  ],
  bratislava: [
    { slug: 'stare-mesto-bratislava', name: 'Staré Mesto (Old Town)', keywords: ['stare mesto', 'old town'] },
    { slug: 'eurovea', name: 'Eurovea / Danube Riverfront', keywords: ['eurovea', 'danube'] },
  ],
  kosice: [
    { slug: 'hlavna-kosice', name: 'Hlavná Ulica (Center)', keywords: ['hlavna', 'center'] },
    { slug: 'sever-kosice', name: 'Sever', keywords: ['sever'] },
  ],
  ljubljana: [
    { slug: 'ljubljana-center', name: 'Ljubljana Center & Triple Bridge', keywords: ['center', 'bridge'] },
    { slug: 'rozna-dolina', name: 'Rožna Dolina', keywords: ['rozna'] },
  ],
  portoroz: [
    { slug: 'portoroz-promenade', name: 'Obala Promenade & Marina', keywords: ['obala', 'marina'] },
    { slug: 'piran', name: 'Piran & Bernardin', keywords: ['piran', 'bernardin'] },
  ],
  malaga: [
    { slug: 'la-malagueta', name: 'La Malagueta & Muelle Uno', keywords: ['malagueta', 'muelle'] },
    { slug: 'centro-malaga', name: 'Centro Histórico', keywords: ['centro'] },
  ],
  bilbao: [
    { slug: 'abando-bilbao', name: 'Abando & Gran Vía', keywords: ['abando', 'gran via'] },
    { slug: 'indautxu', name: 'Indautxu', keywords: ['indautxu'] },
  ],
  bern: [
    { slug: 'altstadt-bern', name: 'Altstadt (Old City)', keywords: ['altstadt', 'old city'] },
    { slug: 'kirchenfeld', name: 'Kirchenfeld Embassy Quarter', keywords: ['kirchenfeld', 'embassy'] },
  ],
  'st-moritz': [
    { slug: 'st-moritz-dorf', name: 'St. Moritz Dorf', keywords: ['dorf'] },
    { slug: 'suvretta', name: 'Suvretta / Champfèr', keywords: ['suvretta'] },
  ],
  brighton: [
    { slug: 'brighton-marina', name: 'Brighton Marina', keywords: ['marina'] },
    { slug: 'hove-lanes', name: 'Hove & The Lanes', keywords: ['hove', 'lanes'] },
  ],
  newcastle: [
    { slug: 'quayside-newcastle', name: 'Quayside', keywords: ['quayside'] },
    { slug: 'jesmond', name: 'Jesmond', keywords: ['jesmond'] },
  ],
  cardiff: [
    { slug: 'cardiff-bay', name: 'Cardiff Bay', keywords: ['bay'] },
    { slug: 'pontcanna', name: 'Pontcanna & City Centre', keywords: ['pontcanna', 'centre'] },
  ],
  philadelphia: [
    { slug: 'rittenhouse-square', name: 'Rittenhouse Square', keywords: ['rittenhouse'] },
    { slug: 'center-city-philly', name: 'Center City / Old City', keywords: ['center city', 'old city'] },
  ],
  phoenix: [
    { slug: 'old-town-scottsdale', name: 'Old Town Scottsdale', keywords: ['scottsdale'] },
    { slug: 'biltmore-phoenix', name: 'Biltmore & Camelback Corridor', keywords: ['biltmore', 'camelback'] },
  ],
  orlando: [
    { slug: 'winter-park', name: 'Winter Park & Downtown', keywords: ['winter park', 'downtown'] },
    { slug: 'international-drive', name: 'International Drive / Bay Hill', keywords: ['international drive', 'bay hill'] },
  ],
  denver: [
    { slug: 'cherry-creek', name: 'Cherry Creek', keywords: ['cherry creek'] },
    { slug: 'lodo-denver', name: 'LoDo / Downtown Denver', keywords: ['lodo', 'downtown'] },
  ],
  nashville: [
    { slug: 'the-gulch', name: 'The Gulch & Downtown', keywords: ['gulch', 'downtown'] },
    { slug: 'green-hills', name: 'Green Hills & Music Row', keywords: ['green hills', 'music row'] },
  ],
  'kuala-lumpur': [
    { slug: 'klcc', name: 'KLCC / Golden Triangle', keywords: ['klcc', 'golden triangle'] },
    { slug: 'bukit-bintang', name: 'Bukit Bintang', keywords: ['bukit bintang'] },
    { slug: 'bangsar', name: 'Bangsar & Mont Kiara', keywords: ['bangsar', 'mont kiara'] },
  ],
  penang: [
    { slug: 'george-town-penang', name: 'George Town Heritage Hub', keywords: ['george town'] },
    { slug: 'batu-ferringhi', name: 'Batu Ferringhi Beachfront', keywords: ['ferringhi'] },
  ],
  'johor-bahru': [
    { slug: 'medini-iskandar', name: 'Medini & Puteri Harbour', keywords: ['medini', 'puteri'] },
    { slug: 'jb-waterfront', name: 'Johor Waterfront / Danga Bay', keywords: ['danga', 'waterfront'] },
  ],
  prague: [
    { slug: 'old-town-prague', name: 'Staré Město (Old Town)', keywords: ['old town', 'stare mesto'] },
    { slug: 'vinohrady', name: 'Vinohrady & New Town', keywords: ['vinohrady', 'wenceslas'] },
  ],
  brno: [
    { slug: 'brno-center', name: 'Brno-střed', keywords: ['stred', 'center'] },
    { slug: 'masarykova', name: 'Masarykova & Spielberk', keywords: ['masarykova'] },
  ],
  budapest: [
    { slug: 'district-v', name: 'District V (Belváros)', keywords: ['district v', 'belvaros'] },
    { slug: 'andrassy', name: 'Andrássy Ave & Thermal Quarter', keywords: ['andrassy', 'thermal'] },
  ],
  istanbul: [
    { slug: 'nisantasi', name: 'Nişantaşı', keywords: ['nisantasi'] },
    { slug: 'bebek-bosphorus', name: 'Bebek & Bosphorus', keywords: ['bebek', 'bosphorus'] },
    { slug: 'taksim-beyoglu', name: 'Taksim & Beyoğlu', keywords: ['taksim', 'beyoglu'] },
  ],
  antalya: [
    { slug: 'lara-beach', name: 'Lara Beach & Kundu', keywords: ['lara', 'kundu'] },
    { slug: 'belek', name: 'Belek Resort Zone', keywords: ['belek'] },
  ],
  bodrum: [
    { slug: 'yalikavak-marina', name: 'Yalıkavak Marina', keywords: ['yalikavak', 'marina'] },
    { slug: 'turkbuku', name: 'Göltürkbükü', keywords: ['turkbuku'] },
  ],
  ankara: [
    { slug: 'cankaya', name: 'Çankaya & Kavaklıdere', keywords: ['cankaya', 'kavaklidere'] },
    { slug: 'gaziosmanpasa-ankara', name: 'Gaziosmanpaşa (GOP)', keywords: ['gop', 'gaziosmanpasa'] },
  ],
  bali: [
    { slug: 'seminyak', name: 'Seminyak & Petitenget', keywords: ['seminyak', 'petitenget'] },
    { slug: 'canggu', name: 'Canggu & Berawa', keywords: ['canggu', 'berawa'] },
    { slug: 'ubud', name: 'Ubud Wellness Sanctuary', keywords: ['ubud'] },
  ],
  jakarta: [
    { slug: 'scbd', name: 'SCBD & Sudirman', keywords: ['scbd', 'sudirman'] },
    { slug: 'senopati-kemang', name: 'Senopati & Kemang', keywords: ['senopati', 'kemang'] },
  ],
  manila: [
    { slug: 'bgc', name: 'Bonifacio Global City (BGC)', keywords: ['bgc', 'bonifacio'] },
    { slug: 'makati', name: 'Makati CBD & Rockwell', keywords: ['makati', 'rockwell'] },
  ],
  cebu: [
    { slug: 'cebu-it-park', name: 'Cebu IT Park & Ayala', keywords: ['it park', 'ayala'] },
    { slug: 'mactan-island', name: 'Mactan Island Resorts', keywords: ['mactan'] },
  ],
  seoul: [
    { slug: 'gangnam', name: 'Gangnam & Cheongdam', keywords: ['gangnam', 'cheongdam'] },
    { slug: 'itaewon', name: 'Itaewon & Hannam-dong', keywords: ['itaewon', 'hannam'] },
    { slug: 'hongdae', name: 'Hongdae & Mapo', keywords: ['hongdae', 'mapo'] },
  ],
  busan: [
    { slug: 'haeundae', name: 'Haeundae Beachfront', keywords: ['haeundae'] },
    { slug: 'seomyeon', name: 'Seomyeon', keywords: ['seomyeon'] },
  ],
  'hong-kong-city': [
    { slug: 'central-hk', name: 'Central & Lan Kwai Fong', keywords: ['central', 'lan kwai'] },
    { slug: 'tsim-sha-tsui', name: 'Tsim Sha Tsui & West Kowloon', keywords: ['tsim sha tsui', 'kowloon'] },
  ],
  'ho-chi-minh-city': [
    { slug: 'district-1-hcmc', name: 'District 1 (Bến Nghé)', keywords: ['district 1', 'ben nghe'] },
    { slug: 'thao-dien', name: 'Thảo Điền (District 2)', keywords: ['thao dien'] },
  ],
  hanoi: [
    { slug: 'hoan-kiem', name: 'Hoàn Kiếm & French Quarter', keywords: ['hoan kiem', 'french'] },
    { slug: 'tay-ho', name: 'Tây Hồ (West Lake)', keywords: ['tay ho', 'west lake'] },
  ],
  stockholm: [
    { slug: 'ostermalm', name: 'Östermalm & Stureplan', keywords: ['ostermalm', 'stureplan'] },
    { slug: 'norrmalm', name: 'Norrmalm / City Center', keywords: ['norrmalm', 'center'] },
  ],
  gothenburg: [
    { slug: 'avenyn', name: 'Kungsportsavenyn (Avenyn)', keywords: ['avenyn'] },
    { slug: 'linnestaden', name: 'Linnéstaden', keywords: ['linne'] },
  ],
  oslo: [
    { slug: 'aker-brygge', name: 'Aker Brygge & Tjuvholmen', keywords: ['aker brygge', 'tjuvholmen'] },
    { slug: 'frogner', name: 'Frogner & Majorstuen', keywords: ['frogner', 'majorstuen'] },
  ],
  bergen: [
    { slug: 'bryggen', name: 'Bryggen & Sentrum', keywords: ['bryggen', 'sentrum'] },
    { slug: 'nordnes', name: 'Nordnes', keywords: ['nordnes'] },
  ],
  copenhagen: [
    { slug: 'nyhavn-indre-by', name: 'Indre By & Nyhavn', keywords: ['nyhavn', 'indre by'] },
    { slug: 'frederiksberg', name: 'Frederiksberg', keywords: ['frederiksberg'] },
  ],
  moscow: [
    { slug: 'patriarch-ponds', name: 'Patriarch Ponds & Tverskaya', keywords: ['patriarch', 'tverskaya'] },
    { slug: 'moscow-city', name: 'Moscow City & Kutuzovsky', keywords: ['moscow city', 'kutuzovsky'] },
  ],
  'st-petersburg': [
    { slug: 'nevsky-prospekt', name: 'Nevsky Prospekt & Golden Triangle', keywords: ['nevsky', 'golden'] },
    { slug: 'petrogradsky', name: 'Petrogradsky Island', keywords: ['petrograd'] },
  ],
  sochi: [
    { slug: 'krasnaya-polyana', name: 'Krasnaya Polyana Resorts', keywords: ['krasnaya', 'polyana'] },
    { slug: 'sochi-marina', name: 'Sochi Grand Marina', keywords: ['marina'] },
  ],
  kyiv: [
    { slug: 'pechersk', name: 'Pechersk & Khreshchatyk', keywords: ['pechersk', 'khreshchatyk'] },
    { slug: 'podil-kyiv', name: 'Podil', keywords: ['podil'] },
  ],
  odesa: [
    { slug: 'arcadia-odesa', name: 'Arcadia Coastal Strip', keywords: ['arcadia'] },
    { slug: 'deribasovskaya', name: 'Deribasovskaya Center', keywords: ['deribasovskaya'] },
  ],
  'sao-paulo': [
    { slug: 'jardins', name: 'Jardins & Paulista', keywords: ['jardins', 'paulista'] },
    { slug: 'itaim-bibi', name: 'Itaim Bibi & Vila Olímpia', keywords: ['itaim', 'olimpia'] },
  ],
  'rio-de-janeiro': [
    { slug: 'ipanema-leblon', name: 'Ipanema & Leblon', keywords: ['ipanema', 'leblon'] },
    { slug: 'copacabana', name: 'Copacabana & Barra da Tijuca', keywords: ['copacabana', 'barra'] },
  ],
  medellin: [
    { slug: 'el-poblado', name: 'El Poblado & Provenza', keywords: ['poblado', 'provenza'] },
    { slug: 'laureles', name: 'Laureles', keywords: ['laureles'] },
  ],
  bogota: [
    { slug: 'zona-t', name: 'Zona T / Zona Rosa', keywords: ['zona t', 'zona rosa'] },
    { slug: 'parque-93', name: 'Parque de la 93 & Chicó', keywords: ['93', 'chico'] },
  ],
  cartagena: [
    { slug: 'walled-city-cartagena', name: 'Centro Histórico (Walled City)', keywords: ['walled', 'centro'] },
    { slug: 'bocagrande', name: 'Bocagrande & Castillogrande', keywords: ['bocagrande'] },
  ],
  'mexico-city': [
    { slug: 'polanco', name: 'Polanco', keywords: ['polanco'] },
    { slug: 'roma-condesa', name: 'Roma Norte & Condesa', keywords: ['roma', 'condesa'] },
  ],
  cancun: [
    { slug: 'hotel-zone-cancun', name: 'Zona Hotelera (Hotel Zone)', keywords: ['hotelera', 'hotel zone'] },
    { slug: 'puerto-cancun', name: 'Puerto Cancún', keywords: ['puerto'] },
  ],
  tulum: [
    { slug: 'tulum-beach-road', name: 'Zona Hotelera Beach Road', keywords: ['beach'] },
    { slug: 'aldea-zama', name: 'Aldea Zama', keywords: ['aldea zama'] },
  ],
  guadalajara: [
    { slug: 'puerta-de-hierro', name: 'Puerta de Hierro / Andares', keywords: ['hierro', 'andares'] },
    { slug: 'providencia-gdl', name: 'Providencia', keywords: ['providencia'] },
  ],
  marrakech: [
    { slug: 'hivernage', name: 'Hivernage', keywords: ['hivernage'] },
    { slug: 'palmeraie', name: 'Palmeraie & Gueliz', keywords: ['palmeraie', 'gueliz'] },
  ],
  casablanca: [
    { slug: 'anfa-ain-diab', name: 'Anfa & Corniche Ain Diab', keywords: ['anfa', 'diab'] },
    { slug: 'maarif', name: 'Maarif & Twin Center', keywords: ['maarif'] },
  ],
  tangier: [
    { slug: 'tangier-marina-bay', name: 'Tangier Marina Bay', keywords: ['marina'] },
    { slug: 'malabata', name: 'Malabata Coast', keywords: ['malabata'] },
  ],
  'cape-town': [
    { slug: 'camps-bay', name: 'Camps Bay & Clifton', keywords: ['camps bay', 'clifton'] },
    { slug: 'va-waterfront', name: 'V&A Waterfront & Sea Point', keywords: ['waterfront', 'sea point'] },
  ],
  johannesburg: [
    { slug: 'sandton', name: 'Sandton City', keywords: ['sandton'] },
    { slug: 'rosebank-melrose', name: 'Rosebank & Melrose Arch', keywords: ['rosebank', 'melrose'] },
  ],
  nairobi: [
    { slug: 'westlands', name: 'Westlands', keywords: ['westlands'] },
    { slug: 'kilimani-karen', name: 'Kilimani & Karen', keywords: ['kilimani', 'karen'] },
  ],
  mombasa: [
    { slug: 'nyali', name: 'Nyali Beachfront', keywords: ['nyali'] },
    { slug: 'diani-beach', name: 'Diani Beach', keywords: ['diani'] },
  ],
  goa: [
    { slug: 'calangute-baga', name: 'Calangute, Baga & Candolim', keywords: ['calangute', 'baga', 'candolim'] },
    { slug: 'anjuna-vagator', name: 'Anjuna & Vagator', keywords: ['anjuna', 'vagator'] },
    { slug: 'south-goa', name: 'South Goa Luxury Resorts', keywords: ['south goa', 'colva'] },
  ],
  kolkata: [
    { slug: 'park-street-kolkata', name: 'Park Street & Ballygunge', keywords: ['park street', 'ballygunge'] },
    { slug: 'salt-lake-new-town', name: 'Salt Lake & New Town', keywords: ['salt lake', 'new town'] },
  ],
  jaipur: [
    { slug: 'c-scheme', name: 'C-Scheme & MI Road', keywords: ['c-scheme', 'mi road'] },
    { slug: 'malviya-nagar-jaipur', name: 'Malviya Nagar & Vaishali', keywords: ['malviya', 'vaishali'] },
  ],
  gurugram: [
    { slug: 'cyberhub-dlf', name: 'DLF CyberHub & Phase 5', keywords: ['cyberhub', 'dlf'] },
    { slug: 'golf-course-road', name: 'Golf Course Road & Sohna', keywords: ['golf course', 'sohna'] },
  ],
  chandigarh: [
    { slug: 'sector-17-chandigarh', name: 'Sector 17 & Sector 26', keywords: ['sector 17', 'sector 26'] },
    { slug: 'it-park-chandigarh', name: 'IT Park & Mohali', keywords: ['it park', 'mohali'] },
  ],
  ahmedabad: [
    { slug: 'sg-highway', name: 'SG Highway & Prahlad Nagar', keywords: ['sg highway', 'prahlad'] },
    { slug: 'sindhu-bhavan', name: 'Sindhu Bhavan Road', keywords: ['sindhu bhavan'] },
  ],
  udaipur: [
    { slug: 'lake-pichola', name: 'Lake Pichola & Fateh Sagar', keywords: ['pichola', 'fateh'] },
    { slug: 'shobhagpura', name: 'Shobhagpura & City Center', keywords: ['shobhagpura', 'center'] },
  ],
  phuket: [
    { slug: 'patong', name: 'Patong & Bangla Road', keywords: ['patong', 'bangla'] },
    { slug: 'kamala-bang-tao', name: 'Kamala & Bang Tao Laguna', keywords: ['kamala', 'bang tao', 'laguna'] },
  ],
  pattaya: [
    { slug: 'central-pattaya', name: 'Central Pattaya & Walking Street', keywords: ['central', 'walking'] },
    { slug: 'jomtien-pratumnak', name: 'Pratumnak Hill & Jomtien', keywords: ['pratumnak', 'jomtien'] },
  ],
  'chiang-mai': [
    { slug: 'nimman', name: 'Nimmanhaemin (Nimman)', keywords: ['nimman'] },
    { slug: 'old-city-chiang-mai', name: 'Old City & Riverside', keywords: ['old city', 'riverside'] },
  ],
  osaka: [
    { slug: 'namba-shinsaibashi', name: 'Namba & Shinsaibashi', keywords: ['namba', 'shinsaibashi'] },
    { slug: 'umeda-kita', name: 'Umeda / Kita', keywords: ['umeda', 'kita'] },
  ],
  kyoto: [
    { slug: 'gion-higashiyama', name: 'Gion & Higashiyama', keywords: ['gion', 'higashiyama'] },
    { slug: 'kawaramachi', name: 'Kawaramachi / Karasuma', keywords: ['kawaramachi', 'karasuma'] },
  ],
};

export function getAreasForCity(citySlug: string, cityName?: string): CityAreaOption[] {
  const mapped = CITY_AREAS[citySlug];
  if (mapped && mapped.length > 0) return mapped;
  const label = cityName || citySlug;
  return [
    { slug: `${citySlug}-center`, name: `${label} Center`, keywords: ['center', 'central', 'downtown'] },
    { slug: `${citySlug}-financial`, name: 'Financial & Hotel District', keywords: ['financial', 'hotel', 'five-star'] },
  ];
}

export function findAreaOption(
  citySlug: string,
  areaSlug: string,
  cityName?: string
): CityAreaOption | undefined {
  if (!areaSlug) return undefined;
  return getAreasForCity(citySlug, cityName).find((a) => a.slug === areaSlug);
}

export function matchesProfileArea(
  profile: ProfileItem,
  areaSlug: string,
  cityName?: string
): boolean {
  if (!areaSlug) return true;
  const areas = getAreasForCity(profile.citySlug, cityName || profile.cityName);
  const target = areas.find((a) => a.slug === areaSlug);
  const hay = `${profile.headline} ${profile.description} ${profile.contactPreference}`.toLowerCase();
  if (!target) {
    return hay.includes(areaSlug.replace(/-/g, ' '));
  }
  return target.keywords.some((kw) => hay.includes(kw.toLowerCase()));
}
