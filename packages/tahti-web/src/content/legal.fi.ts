import type { LegalPage } from './legal';

/** Finnish copy of the info pages in `legal.ts`, keyed by slug. Section
 * order matches the English pages. */
export const LEGAL_PAGES_FI: Record<
  LegalPage['slug'],
  Pick<LegalPage, 'title' | 'description' | 'sections'>
> = {
  about: {
    title: 'Tietoa Tahdista',
    description:
      'Suomalainen voittoa tavoittelematon lähetysalusta, jonka omistavat ja jota hallitsevat sen artistijäsenet.',
    sections: [
      {
        heading: 'Tehtävämme',
        paragraphs: [
          'Tahti ry on suomalainen voittoa tavoittelematon yhdistys, joka perustettiin antamaan rahat, yleisö ja infrastruktuuri itsenäisten muusikoiden käsiin – ilman osakkeenomistajia, mainoksia tai myyntiä eteenpäin.',
          'Alusta on olemassa ollakseen paras lähetyskoti itsenäisille artisteille. Laatu on sääntöihin kirjattu velvoite, ei pelkkä tavoite.',
        ],
      },
      {
        heading: 'Miten raha liikkuu',
        paragraphs: [
          'Artistit voivat käyttää ilmaistasoa tai tukea osuuskuntaa jäsenyydellä (40 €/vuosi). Toiminnan ylijäämä palautetaan pääosin artisteille apurahoina sitoutumisen perusteella.',
          'Fanitilaukset menevät lähes kokonaan artistille (2 %:n alustamaksu menee apurahapottiin). Täydet kirjanpidot löytyvät läpinäkyvyyssivulta.',
        ],
      },
      {
        heading: 'Avoin lähdekoodi',
        paragraphs: [
          'Tahti on AGPL-lisensoitu. Lisätiedot löytyvät sovelluksen AGPL-ilmoituksesta ja julkisesta lähdekoodivarastosta.',
        ],
      },
    ],
  },
  'what-is-it': {
    title: 'Mikä on Tahti',
    description:
      'Voittoa tavoittelematon lähetysalusta, jonka omistavat ja jota hallitsevat sen artistijäsenet. Ei osakkeenomistajia, ei mainoksia, AGPL-3.0.',
    sections: [
      {
        heading: 'Kenelle se on',
        paragraphs: [
          'Itsenäisille artisteille, DJ:ille, bändeille ja kollektiiveille, jotka haluavat yhden kodin livelähetyksille, ympärivuorokautisille kanaville, julkaisuille ja Studio-työkaluille – sekä kuuntelijoille, jotka haluavat häviötöntä ääntä ilman mainoksia ja seurantaa (suosikkeineen, historioineen ja Tahti Jamineen), ja jäsenille, jotka äänestävät alustan toiminnasta.',
        ],
      },
      {
        heading: 'Mitä se tekee',
        paragraphs: [
          'Tahti korvaa viisi erillistä palvelua (striimauspalvelu, julkaisutyökalut, fanimaksut, profiilisivu, epäselvät ehdot) yhdellä jäsenten omistamalla alustalla: aina päällä olevat kanavat, Channel Designer, äänieditori, tuonti- ja vientilisäosat, fanitilaukset, kauppatasot ja julkiset apurahat.',
        ],
      },
      {
        heading: 'Mitä saat',
        paragraphs: [
          'Livelähetykset (OBS / Mixxx / Traktor, green room, monilähetys, automaattinen tallennus, Tahti Radio ja Discord-botti), Channel Designer ja aaltomuotoeditori, kirjasto ja julkaisut stemmeineen ja DSP-jakeluineen, maksut faneilta artistille 2 %:n toimintamaksulla, Jam ja löytäminen ilman algoritmista järjestystä, Tahti Player -työpöytäsovellus ilmaisella lisäosa- ja teemakaupalla, osuuskuntamainen hallinto julkisella kirjanpidolla, ja koko järjestelmä AGPL-3.0-lisenssillä. Artistijäsenyys maksaa 40 €/vuosi; kuuntelu on ilmaista. Yhdeksänkymmentä prosenttia toiminnan ylijäämästä palaa artisteille apurahoina.',
        ],
      },
      {
        heading: 'Apurahat pidetään rehellisinä',
        paragraphs: [
          'Apurahat perustuvat latauksista ja fanirahasta kertyviin sitoutumisyksiköihin – ei passiivisiin kuunteluihin. Käyttörajat, kaksoiskappaleiden poisto sekä Tor- ja ei-laskettavat verkot karsivat jo helpot botit. Kuviontunnistus merkitsee sen jälkeen massana luodut tilit, tasaiset latausvälit, verkon IP-ryppäät ja toisiaan paisuttavat renkaat hallituksen tarkistettaviksi apurahojen esikatselussa; algoritmi ei peru mitään hiljaa. Jos merkintä vaikuttaa väärältä, artisti voi ottaa yhteyttä hallitukseen kohdasta Ohje → Tulot (myös Studio → Fanit linkittää sinne).',
        ],
      },
    ],
  },
  'how-it-works': {
    title: 'Näin Tahti toimii',
    description:
      'Ei ominaisuuslista vaan läpikäynti: mitä oikeasti tapahtuu, kun kuuntelet, ja mitä oikeasti tapahtuu, kun lähetät. Jokainen alla oleva luku on sama kuin läpinäkyvyyssivulla julkaistu.',
    sections: [
      {
        heading: 'Kuuntelijoille',
        paragraphs: [
          'Kuunteluun ei tarvita tiliä. Ei koskaan tarvita – se on kirjattu sääntöihin, eikä se ole kasvuhakkeroinnin raja, jota kiristetään myöhemmin.',
          'Löydä kanava. Katso, kuka on lähetyksessä, viritä artistin ympärivuorokautiselle kanavalle (live sulautuu suoraan arkistoon, kun artisti ei ole lähetyksessä) tai kuuntele Tahti Radiota, koko yhteisön reilusti kierrättävää yhteislähetystä. Mikään algoritmi ei päätä, mitä kuulet seuraavaksi – Tahdissa ei ole tarkoituksella ”suositeltu sinulle” -osiota.',
          'Kuuntele täydellä laadulla, ilmaiseksi. Jokainen kuuntelija saa FLAC 16/44 -häviötöntä ääntä jäsenartistin kanavalla, maksoipa kuuntelija tai artisti mistään tai ei. Useimmat alustat rajoittavat ilmaiskuuntelijat 128 kbps:iin tai alle. Tahti ei rajoita äänenlaatua kuuntelijatasolla – sekin on kirjattu sääntöihin.',
          'Tue artistia suoraan, jos haluat. Fanitilaukset maksavat 1–100 € kuukaudessa – artisti päättää hinnan – suoraan sinulta hänelle.',
          'Pysy nimettömänä. Kuuntelu, lataaminen ja chattailu toimivat ilman tiliä. Kun tili on olemassa (tilaaminen maksaa, joten laskutus vaatii tilin), IP-tiivisteet vaihtuvat päivittäin – emme voi tietää, että sama kuuntelija palasi eilen. Ei seurantaa enempää kuin tuote ehdottomasti tarvitsee toimiakseen, ei analytiikkaevästeitä, ei mainoksia, ei koskaan.',
        ],
      },
      {
        heading: 'Artisteille',
        paragraphs: [
          'Ilmaistaso on kokonainen tuote, ei kokeilu. Kaikki alla oleva toimii, vaikka et koskaan maksaisi Tahdille senttiäkään.',
          'Luo kanavasi. Oma nimimerkki.tahti.live ja /c/oma-osoite – valmiina minuuteissa ohjauspaneelista.',
          'Lähetä ja pidä arkisto, joka ei koskaan pimene. Mene liveen OBS:stä, Mixxxistä, Traktorista tai suoraan selaimesta. Kun et ole lähetyksessä, kanavasi soittaa arkistoasi saumattomasti – kuuntelijat eivät koskaan päädy tyhjälle sivulle. Ilmaistaso lähettää MP3 192 kbps -laadulla; jäsenet ja heidän kuuntelijansa saavat häviöttömän FLACin.',
          'Saat rahaa kahta kautta. Fanitilauksista 98 % jää sinulle – 2 %:n toimintamaksu kattaa Stripen ja tuen, ja sen mahdollinen ylijäämä siirtyy seuraavan vuoden apurahapottiin eikä muutu Tahdin voitoksi. Lisäksi 90 % alustan koko vuotuisesta toiminnan ylijäämästä jaetaan artisteille apurahoina sitoutumisyksiköiden mukaan – latauksista ja fanitilausten euroista, ei passiivisista kuunteluista – joten artisti, jonka yleisö oikeasti välittää, saa enemmän kuin artisti, joka vain kerää kuuntelutunteja.',
          'Jakele myös kaikkialle muualle. Älylinkki, jossa on palvelupainikkeet Spotifyyn, Apple Musiciin, Bandcampiin ja muihin. Yhden lomakkeen jakelu Spotifyyn, Appleen ja Tidaliin Revelatorin kautta sekä suora julkaisu Mixcloudiin.',
          'Saat oikean äänen, et palautelomaketta. Jokainen artistijäsen äänestää vuosikokouksessa. Hallitus valitaan jäsenistöstä. Tiekartta on julkinen, ja se muuttuu sen mukaan, mitä jäsenet oikeasti hyväksyvät – ei perustajien harkinnan mukaan.',
        ],
      },
      {
        heading: 'Raha läpinäkyvästi',
        paragraphs: [
          'Tämä ei ole markkinointiyhteenveto luvuista – se on sama sääntö, jonka mukaan hallitus toimii, julkaistuna yhdistyksen omissa säännöissä:',
          'Fanitilaukset: 98 % artistille, 2 % toimintamaksu, 0 % Tahdin voittoa.',
          'Vuotuinen ylijäämä: 90 % jaetaan artisteille apurahoina, 10 % pidetään toimintavarauksena, jonka katto on kuuden kuukauden kulut – katon ylittävä osa palaa myös artisteille.',
          'Ei riskipääomaa, ei omistusosuuksia, ei myyntiä. Tahti ry on suomalainen voittoa tavoittelematon yhdistys – se ei lain mukaan voi muuttua voittoa tavoittelevaksi yhtiöksi purkamatta jäsenistöä.',
          'Jokainen sisään ja ulos tuleva euro julkaistaan kuukausittain kirjanpidossa, johon voi vain lisätä – ei kerran vuodessa ilmestyvänä PDF:nä.',
        ],
      },
      {
        heading: 'Apurahapotti pidetään rehellisenä',
        paragraphs: [
          'Passiivinen kuuntelu ei koskaan kerrytä apurahayksiköitä. Latauksia rajoitetaan ja kaksoiskappaleet poistetaan; tunnetut botti- ja Tor-verkot voivat yhä ladata, mutta niitä ei lasketa.',
          'Kuviontunnistus etsii massana luotuja tilejä, epäilyttävän tasaisia latausajoituksia, tiiviitä IP-ryppäitä ja toisiaan paisuttavia renkaita. Merkinnät näkyvät hallituksen apurahojen esikatselussa ja auditointihälytyksinä. Ihminen tarkistaa ennen kuin yksiköitä perutaan – ei hiljaisia algoritmisia vähennyksiä. Artistit voivat avata Ohje → Tulot (linkki myös Studio → Fanit) ja ottaa yhteyttä hallitukseen merkinnästä.',
        ],
      },
    ],
  },
};

export const LEGAL_HUB_TITLES_FI: Record<string, string> = {
  about: 'Tietoa Tahdista',
  terms: 'Käyttöehdot',
  privacy: 'Tietosuojaseloste',
  agpl: 'Lähdekoodi ja AGPL-lisenssi',
  'what-is-it': 'Mikä on Tahti',
  'how-it-works': 'Näin Tahti toimii',
  'for-artists': 'Tahti artisteille',
};
