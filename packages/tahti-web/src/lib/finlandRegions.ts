export const FINLAND_REGIONS = [
  'uusimaa',
  'varsinais-suomi',
  'satakunta',
  'kanta-hame',
  'pirkanmaa',
  'paijat-hame',
  'kymenlaakso',
  'etela-karjala',
  'etela-savo',
  'pohjois-savo',
  'pohjois-karjala',
  'keski-suomi',
  'etela-pohjanmaa',
  'pohjanmaa',
  'keski-pohjanmaa',
  'pohjois-pohjanmaa',
  'kainuu',
  'lappi',
  'ahvenanmaa',
] as const;

export type FinlandRegion = (typeof FINLAND_REGIONS)[number];

const PLACES: Record<FinlandRegion, string> = {
  uusimaa:
    'Helsinki Helsingfors Espoo Esbo Vantaa Vanda Kauniainen Grankulla Kerava Kervo Järvenpää Tuusula Nurmijärvi Hyvinkää Porvoo Borgå Lohja Lojo Kirkkonummi Kyrkslätt Sipoo Sibbo Vihti Mäntsälä Raasepori Raseborg Tammisaari Ekenäs Hanko Hangö Loviisa Lovisa Siuntio Inkoo Pornainen Askola Myrskylä Pukkila Lapinjärvi Karkkila',
  'varsinais-suomi':
    'Turku Åbo Salo Kaarina Raisio Naantali Nådendal Lieto Uusikaupunki Nystad Loimaa Parainen Pargas Masku Paimio Somero Kemiönsaari Kimitoön Laitila Mynämäki Rusko Sauvo Nousiainen',
  satakunta:
    'Pori Björneborg Rauma Ulvila Kankaanpää Harjavalta Kokemäki Eura Huittinen Nakkila Eurajoki Säkylä',
  'kanta-hame':
    'Hämeenlinna Tavastehus Riihimäki Forssa Janakkala Hattula Loppi Hausjärvi Tammela',
  pirkanmaa:
    'Tampere Tammerfors Nokia Ylöjärvi Kangasala Lempäälä Pirkkala Valkeakoski Sastamala Mänttä-Vilppula Orivesi Ikaalinen Parkano Hämeenkyrö Akaa Virrat Vesilahti',
  'paijat-hame':
    'Lahti Lahtis Hollola Orimattila Heinola Asikkala Sysmä Padasjoki Hartola Kärkölä',
  kymenlaakso: 'Kotka Kouvola Hamina Fredrikshamn Pyhtää Miehikkälä Virolahti',
  'etela-karjala':
    'Lappeenranta Villmanstrand Imatra Lemi Luumäki Taipalsaari Parikkala Ruokolahti Rautjärvi Savitaipale',
  'etela-savo':
    'Mikkeli Sankt_Michel Savonlinna Nyslott Pieksämäki Juva Kangasniemi Mäntyharju Sulkava Rantasalmi Puumala',
  'pohjois-savo':
    'Kuopio Iisalmi Varkaus Siilinjärvi Suonenjoki Leppävirta Lapinlahti Kiuruvesi Pielavesi',
  'pohjois-karjala':
    'Joensuu Kitee Lieksa Nurmes Outokumpu Kontiolahti Liperi Ilomantsi Tohmajärvi Juuka Polvijärvi',
  'keski-suomi':
    'Jyväskylä Jämsä Äänekoski Laukaa Muurame Keuruu Saarijärvi Viitasaari Jämsänkoski Petäjävesi',
  'etela-pohjanmaa':
    'Seinäjoki Lapua Kauhava Kurikka Alavus Ilmajoki Kauhajoki Ähtäri Alajärvi Teuva',
  pohjanmaa:
    'Vaasa Vasa Mustasaari Korsholm Pietarsaari Jakobstad Kristiinankaupunki Kristinestad Närpiö Närpes Uusikaarlepyy Nykarleby Kaskinen Kaskö Laihia Pedersöre Vöyri Vörå Maalahti Malax',
  'keski-pohjanmaa': 'Kokkola Karleby Kannus Kaustinen Veteli Toholampi',
  'pohjois-pohjanmaa':
    'Oulu Uleåborg Raahe Kempele Kuusamo Ruka Ylivieska Nivala Haapajärvi Liminka Pudasjärvi Oulainen Kalajoki Ii Muhos Tyrnävä Haapavesi',
  kainuu:
    'Kajaani Kajana Kuhmo Sotkamo Vuokatti Suomussalmi Paltamo Puolanka Hyrynsalmi',
  lappi:
    'Rovaniemi Kemi Tornio Torneå Kemijärvi Sodankylä Kittilä Levi Inari Enare Ivalo Saariselkä Kolari Ylläs Äkäslompolo Muonio Enontekiö Hetta Utsjoki Salla Pello Ylitornio Keminmaa Tervola Posio Ranua Savukoski Pelkosenniemi Simo Pyhä',
  ahvenanmaa:
    'Maarianhamina Mariehamn Jomala Finström Lemland Saltvik Eckerö Hammarland',
};

const REGION_BY_PLACE = new Map<string, FinlandRegion>(
  FINLAND_REGIONS.flatMap((region) =>
    PLACES[region]
      .split(' ')
      .map(
        (place) => [normalizePlace(place.replace(/_/g, ' ')), region] as const,
      ),
  ),
);

function normalizePlace(value: string): string {
  return value.normalize('NFC').trim().toLocaleLowerCase('fi');
}

export function regionForPlace(
  place: string | null | undefined,
): FinlandRegion | null {
  if (!place) {
    return null;
  }
  for (const part of place.split(/[,/]/)) {
    const name = normalizePlace(part.replace(/\b\d{5}\b/g, ''));
    const region = REGION_BY_PLACE.get(name);
    if (region) {
      return region;
    }
  }
  return null;
}

export function isFinlandRegion(value: unknown): value is FinlandRegion {
  return (FINLAND_REGIONS as readonly unknown[]).includes(value);
}
