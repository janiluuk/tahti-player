import type { ContentLocale } from '../lib/contentLocale';

export type WhatIsItPillarId =
  'monetize' | 'fans' | 'broadcast' | 'catalog' | 'listen' | 'coop';

export type WhatIsItCopy = {
  title: string;
  subtitle: string;
  backLabel: string;
  heroEyebrow: string;
  heroHeading: string;
  heroBody: string;
  goodiesCta: string;
  joinCta: string;
  artistsCta: string;
  howCta: string;
  highlightEyebrow: string;
  highlightTitle: string;
  highlights: {
    monetize: { title: string; body: string };
    fans: { title: string; body: string };
    page: { title: string; body: string };
  };
  pillarsEyebrow: string;
  pillarsTitle: string;
  pillarsLead: string;
  pillars: Record<WhatIsItPillarId, { title: string; body: string }>;
  moneyEyebrow: string;
  moneyTitle: string;
  moneyStats: Array<{ value: string; label: string }>;
  moneyBody: string;
  whyLinkEyebrow: string;
  whyLinkTitle: string;
  whyLinkBody: string;
  whyLinkCta: string;
  principlesEyebrow: string;
  principlesTitle: string;
  principles: string[];
  closingTitle: string;
  closingBody: string;
  aboutLink: string;
  transparencyLink: string;
  governanceLink: string;
};

export const WHAT_IS_IT_COPY: Record<ContentLocale, WhatIsItCopy> = {
  en: {
    title: 'What is Tahti',
    subtitle:
      'A nonprofit home for music — owned by its artist members, free to listen.',
    backLabel: 'Listen',
    heroEyebrow: 'tahti.live',
    heroHeading: 'Music for the sake of music, not content.',
    heroBody: 'Use for free, become a member for €40 a year.',
    goodiesCta: 'See all the goodies it covers here!',
    joinCta: 'Join Tahti',
    artistsCta: 'Tahti for artists',
    howCta: 'How it works',
    highlightEyebrow: 'For artists',
    highlightTitle: 'Earn from your work. Stay close to your fans.',
    highlights: {
      monetize: {
        title: 'Monetize all or some of your work',
        body: 'Fan subscriptions, pay-what-you-want, gated tracks, store tiers and downloads — turn on what fits each release. You keep 98% of every fan-sub euro; Tahti takes no platform cut of your sales.',
      },
      fans: {
        title: 'Stay connected to your fans',
        body: 'Your channel is one address for live, releases and posts. Live chat, DMs, newsletters and listening parties keep the people who care in reach — without ads or a feed that sells their attention.',
      },
      page: {
        title: 'Your artist page, fully yours',
        body: 'Layouts, colours, sections, gallery and feed — shape a home that actually looks like you. MySpace on steroids: one address fans remember, without ads or a template every other artist shares.',
      },
    },
    pillarsEyebrow: 'In short',
    pillarsTitle: 'One place for the whole craft.',
    pillarsLead:
      'Broadcast, publish, get paid and listen — without stitching five vendors together, and with a vote when the rules change.',
    pillars: {
      monetize: {
        title: 'Get paid directly',
        body: 'Fans support you with cards, not a shared per-stream pot. Grants share 90% of the co-op surplus with artists.',
      },
      fans: {
        title: 'Talk to your audience',
        body: 'Posts, chat, messages and newsletters from the same Studio that runs your channel.',
      },
      broadcast: {
        title: 'Go live & stay on air',
        body: 'OBS, Mixxx, Traktor or the browser. Live when you are there; archive rotation when you are not.',
      },
      catalog: {
        title: 'Publish your catalogue',
        body: 'Upload, edit, release, embed and deliver to shops from one library — credits and stems included.',
      },
      listen: {
        title: 'Listen without the noise',
        body: 'No ads, no tracking cookies. What’s live, new releases and human-picked Selects — not an algorithmic feed.',
      },
      coop: {
        title: 'A co-op you belong to',
        body: 'Artist members vote. The board is elected. Every euro is in a public ledger. The code is AGPL-3.0.',
      },
    },
    moneyEyebrow: 'Money at a glance',
    moneyTitle: 'Designed so the surplus stays with artists.',
    moneyStats: [
      { value: '€40', label: 'artist membership / year' },
      { value: '€0', label: 'to listen — always' },
      { value: '98%', label: 'of each fan-sub euro → you' },
      { value: '90%', label: 'of surplus → artist grants' },
    ],
    moneyBody:
      'Free tier or member: listening is always free. Members get lossless FLAC and uncapped live hours, and every artist can have their own name@tahti.live address. The small fan-sub fee covers cards and ops — and rolls into the grant pool.',
    whyLinkEyebrow: 'Deeper read',
    whyLinkTitle: 'Why Tahti exists',
    whyLinkBody:
      'Streaming rewards bots, claim farms and silence when you need a human. See how Tahti answers each of those problems.',
    whyLinkCta: 'Why Tahti exists',
    principlesEyebrow: 'Three rules',
    principlesTitle: 'Written into the constitution.',
    principles: [
      'This is for artists, not for corporate. Administration paid fairly. No profit motive.',
      'Highest quality, useful, community-driven platform — by design.',
      'The artist shines brightest. We don’t rip off anyone in the chain.',
    ],
    closingTitle: 'You won’t be a user here — you’ll be a member.',
    closingBody:
      'Start a channel, go live, publish a release, or just listen. When you join as an artist, you help decide what we build next.',
    aboutLink: 'About Tahti',
    transparencyLink: 'Transparency ledger',
    governanceLink: 'Governance',
  },
  fi: {
    title: 'Mikä on Tahti',
    subtitle:
      'Voittoa tavoittelematon koti musiikille — artistijäsenten omistama, kuuntelu ilmaista.',
    backLabel: 'Kuuntele',
    heroEyebrow: 'tahti.live',
    heroHeading: 'Musiikkia musiikin vuoksi, ei sisältöä varten.',
    heroBody: 'Käytä ilmaiseksi, jäseneksi 40 € vuodessa.',
    goodiesCta: 'Katso kaikki edut täältä!',
    joinCta: 'Liity Tahtiin',
    artistsCta: 'Tahti artisteille',
    howCta: 'Näin se toimii',
    highlightEyebrow: 'Artisteille',
    highlightTitle: 'Ansaitse työstäsi. Pysy lähellä fanejasi.',
    highlights: {
      monetize: {
        title: 'Monetisoi koko työsi tai osa siitä',
        body: 'Fanitilaukset, maksa-mitä-haluat, lukitut kappaleet, kaupan tasot ja lataukset — kytke päälle se mikä sopii kullekin julkaisulle. Pidät 98 % jokaisesta fanitilauksen eurosta; Tahdilla ei ole omaa leikkausta myynnistäsi.',
      },
      fans: {
        title: 'Pysy yhteydessä faneihin',
        body: 'Kanavasi on yksi osoite livelle, julkaisuille ja postauksille. Live-chat, viestit, uutiskirjeet ja kuuntelubileet pitävät välittävät kuulijat tavoitettavissa — ilman mainoksia tai syötettä, joka myy heidän huomiotaan.',
      },
      page: {
        title: 'Oma artistisivu, täysin sinun',
        body: 'Asettelut, värit, osiot, galleria ja syöte — rakenna koti joka näyttää sinulta. MySpace steroidilla: yksi osoite jonka fanit muistavat, ilman mainoksia tai samaa sapluunaa kuin kaikilla muilla.',
      },
    },
    pillarsEyebrow: 'Lyhyesti',
    pillarsTitle: 'Yksi paikka koko työlle.',
    pillarsLead:
      'Striimaa, julkaise, saa palkkaa ja kuuntele — ilman viiden palvelun tilkkutäkkiä, ja äänellä kun säännöt muuttuvat.',
    pillars: {
      monetize: {
        title: 'Saa palkka suoraan',
        body: 'Fanit tukevat kortilla, ei yhteisellä per-toisto-potilla. Apurahat jakavat 90 % osuuskunnan ylijäämästä artisteille.',
      },
      fans: {
        title: 'Puhu yleisöllesi',
        body: 'Postaukset, chat, viestit ja uutiskirjeet samasta Studiosta joka pyörittää kanavaasi.',
      },
      broadcast: {
        title: 'Mene liveen ja pysy ilmassa',
        body: 'OBS, Mixxx, Traktor tai selain. Live kun olet paikalla; arkistorotaatio kun et ole.',
      },
      catalog: {
        title: 'Julkaise katalogisi',
        body: 'Lataa, editoi, julkaise, upota ja toimita kauppoihin yhdestä kirjastosta — krediitit ja stemmit mukana.',
      },
      listen: {
        title: 'Kuuntele ilman hälyä',
        body: 'Ei mainoksia, ei seurantakeksejä. Mikä on live, uudet julkaisut ja ihmisten valitsemat Selects — ei algoritmisyötettä.',
      },
      coop: {
        title: 'Osuuskunta johon kuulut',
        body: 'Artistijäsenet äänestävät. Hallitus valitaan. Jokainen euro on julkisessa kirjanpidossa. Koodi on AGPL-3.0.',
      },
    },
    moneyEyebrow: 'Raha lyhyesti',
    moneyTitle: 'Suunniteltu niin, että ylijäämä jää artisteille.',
    moneyStats: [
      { value: '40 €', label: 'artistijäsenyys / vuosi' },
      { value: '0 €', label: 'kuuntelu — aina' },
      { value: '98 %', label: 'fanitilauksen eurosta → sinulle' },
      { value: '90 %', label: 'ylijäämästä → apurahat' },
    ],
    moneyBody:
      'Ilmaistaso tai jäsen: kuuntelu on aina ilmaista. Jäsenet saavat häviöttömän FLAC:in ja rajattoman liveajan, ja jokainen artisti voi saada oman nimi@tahti.live-osoitteen. Pieni fanitilausmaksu kattaa kortit ja ylläpidon — ja menee apurahapottiin.',
    whyLinkEyebrow: 'Syvempi lukeminen',
    whyLinkTitle: 'Miksi Tahti on olemassa',
    whyLinkBody:
      'Striimaus palkitsee botteja, claim-farmausta ja hiljaisuutta kun tarvitset ihmistä. Katso, miten Tahti vastaa jokaiseen näistä ongelmista.',
    whyLinkCta: 'Miksi Tahti on olemassa',
    principlesEyebrow: 'Kolme sääntöä',
    principlesTitle: 'Kirjattu perussääntöön.',
    principles: [
      'Tämä on artisteille, ei yrityksille. Hallinto maksetaan reilusti. Ei voittomotiivia.',
      'Korkein laatu, hyödyllinen, yhteisöohjattu alusta — suunnittelusta lähtien.',
      'Artisti loistaa kirkkaimpana. Emme kisko ketään ketjussa.',
    ],
    closingTitle: 'Et ole täällä käyttäjä — olet jäsen.',
    closingBody:
      'Aloita kanava, mene liveen, julkaise release tai kuuntele vain. Kun liityt artistina, päätät yhdessä mitä rakennamme seuraavaksi.',
    aboutLink: 'Tietoa Tahdista',
    transparencyLink: 'Läpinäkyvyyskirjanpito',
    governanceLink: 'Hallinto',
  },
};
