import type { HelpArticleTranslation } from './help';
import { PLUGIN_HELP_TABLE_FI } from './pluginHelpCatalog.fi';

/**
 * Finnish help copy, keyed by article slug. Each `sections` array lines up
 * index-for-index with the English article in `help.ts`. A section without
 * its own `table` keeps the English one; the keyboard shortcut lists are not
 * translated here.
 */
export const HELP_ARTICLES_FI: Record<string, HelpArticleTranslation> = {
  'getting-around': {
    title: 'Näin liikut Tahdissa',
    description:
      'Yksinkertainen kartta: Kuuntele, Kirjasto, Studio, Asetukset ja soitin.',
    sections: [
      {
        heading: 'Mikä tahti.live on?',
        body: [
          'tahti.live on voittoa tavoittelematon lähetysalusta itsenäisille artisteille. Se on tehty tukemaan artisteja, ei algoritmeja. Kuuntelu on ilmaista ja jäsenkanavilla häviötöntä. Artistijäsenyys rahoittaa oman kanavasi, julkaisusi ja livelähetyksesi — ajantasaiset ehdot ovat kohdassa Asetukset → Tili → Jäsenyys.',
          'Yksi jäsen, yksi ääni: alustaa ohjaavat jäsenten aloitteet ja vuosikokous, ei yrityksen hallitus. Lähes kaikki fanien tuki menee artistille, ja koodi on avointa AGPL-lisenssillä.',
          'Koko esittely, suunnitelmat, rahoitus ja hallinto: /what-is-it. Rahojen käyttö on julkista osoitteessa /transparency.',
        ],
      },
      {
        heading: 'Pääalueet',
        body: [
          'Kuuntele on aloituspaikka musiikin, kanavien, radion ja julkisten sivujen löytämiseen. Se toimii ilman tiliä.',
          'Radio ja Löydä ovat sivupalkissa Kuuntelen vieressä. Kirjasto → Suosikit sisältää tallennetut radiot ja kappaleet; seuraamasi ja suosikkeihin lisäämäsi kanavat ovat kohdassa Kirjasto → Seuratut.',
          'Kirjastossa ovat Suosikit, Soittolistat, Historia, Seuratut ja Tiedostot. Kirjasto aukeaa myös ilman tiliä; kirjautumattomana tallennettu pysyy tässä selaimessa, kunnes kirjaudut sisään. Omat latauksesi, julkaisusi ja kokoelmasi ovat kohdassa Studio → Musiikki.',
          'Studio on artisteille. Sen ylärivillä ovat Koti, Musiikki, Lähetys, Kanava, Fanit, Tilastot ja Profiili.',
          'Ohjekeskus ja Asetukset ovat sivupalkin alaosassa. Asetuksissa ovat tili, turvallisuus, ilmoitukset, toisto, ulkoasu ja lisäosat.',
          'Oikea reunapalkki on jono (Näytä jono soittimessa). Ilmoitukset ja viestit aukeavat avatarista oikeasta yläkulmasta. Omalta koneelta soitettavat tiedostot toimivat vain työpöytäsovelluksessa (Kirjasto → Tiedostot → Paikalliset tiedostot). Soitin näkyy vasta, kun jokin kappale on ladattu.',
        ],
      },
      {
        heading: 'Mihin kukin alue on',
        body: [
          'Kuuntele on koti: jatka kuuntelua, yhteisöradio ja kuka on nyt lähetyksessä. Kirjasto → Historia näyttää viimeksi soitetut.',
          'Löydä-sivun välilehdet ovat widgetit, Syöte (seuraamiesi artistien julkaisut), Tapahtumat, Kuuntelubileet, Artistit, Ryhmät ja Tapahtumapaikat. Suosikeissa ovat tallennetut radiot ja kappaleet, ja Seuratuissa seuraamasi kanavat.',
          'Studion ylärivi pysyy näkyvissä kaikilla Studion sivuilla, myös Mene liveen -sivulla. Musiikilla, Lähetyksellä, Kanavalla ja Profiililla on omat alivälilehtensä heti sen alla, sivun otsikon yläpuolella. Kanavasuunnittelija on kohdassa Studio → Kanava → Ulkoasu; logo, galleria ja lehdistöpaketti ovat kohdassa Studio → Profiili.',
          'Paina H, niin saat opastetun kierroksen nykyisen sivun säätimiin. Pidemmät ohjeet ovat tässä ohjekeskuksessa.',
        ],
      },
      {
        heading: 'Kirjautuminen',
        body: [
          'Voit selata, kuunnella ja avata Kirjaston kirjautumatta. Kirjaudu, kun haluat tallentaa suosikkeja tilillesi, tehdä soittolistoja, tilata artisteja, chattailla, ladata musiikkia tai käyttää Studiota.',
          'Studion kirjautumissivulla on painike Tutustu Studioon. Se avaa Studion esimerkkiaineistolla kuvitteellisesta kanavasta, jotta voit tutustua työkaluihin. Banneri kertoo, että tutustut Studioon, ja siinä ovat painikkeet Kirjaudu sisään ja Poistu esikatselusta. Mikään siellä ei ole sinun kanavaasi.',
          'Jos avaat yksityisen alueen kirjautumatta, Tahti vie sinut kohtaan Asetukset → Tili, jossa voit kirjautua ja jatkaa.',
        ],
      },
    ],
  },
  'for-listeners': {
    title: 'Kuuntelijan opas',
    description:
      'Löydä kanavat, tue artisteja suoraan, lataa ja chattaile. Tiliä ei tarvita.',
    sections: [
      {
        heading: 'Löydä kuunneltavaa',
        body: [
          'Katso Kuuntele-sivulta, kuka on lähetyksessä, tai avaa kanava osoitteessa /channel/$slug.',
          'Kun artisti ei ole livenä, kanava soittaa arkistoa.',
          'Tahti Radio (/radio) on reilusti vuorotteleva lähetys koko yhteisöltä. Avaa Radion kalenteri nähdäksesi koko ohjelmiston (/schedule), tai varaa lähetysvuoro kirjautuneena.',
          'Löydä-sivulla ovat widgetit, Syöte, Tapahtumat, Kuuntelubileet, Artistit, Ryhmät ja tapahtumapaikat. Löydä → Paikat näyttää vahvistetut paikat, Löydä → Artistit hakemiston.',
          'Pyöritätkö tapahtumapaikkaa? Rekisteröi se kohdasta Löydä → Paikat. Omat paikat (/venues/mine) näyttää, onko hallitus vahvistanut sen; siellä voit myös muokata tietoja ja lisätä tai perua keikkoja.',
          'Kirjautuneet kuuntelijat voivat asentaa Disco-widgetejä Kuuntele-sivulle kohdasta Asetukset → Lisäosat → Löytäminen.',
        ],
      },
      {
        heading: 'Tue artistia',
        body: [
          'Avaa /u/$username ja valitse Tilaa. Artisti päättää tilaustasot.',
          'Suurin osa maksustasi menee artistille. Tilauksesi ja ostosi näkyvät kohdassa Asetukset → Tili → Tilaukset ja ostot, jossa voit perua milloin tahansa.',
        ],
      },
      {
        heading: 'Chat',
        body: [
          'Chatilla on oma välilehti sivupalkissa (/chat). Julkisia huoneita voi lukea kuka tahansa, ensimmäisenä Tahti - Yleinen; kirjautuneena Omat chatit listaa avaamasi huoneet ja niiden uudet viestit. Kanavan oma chat on myös kanavan sivulla (ja osoitteessa /chat/$slug).',
          'Kanavan chatissa on välilehdet ylhäällä: Chat on julkinen huone, ja Fanihuone on fanitilaajille, kun voit liittyä siihen. Paina Liity (pieni kuvake chatin otsikossa) liittyäksesi huoneeseen.',
          'Chatissa-luettelo näyttää, kuka on huoneessa juuri nyt. Omistaja ja moderaattorit ovat ensin, ja tukijat on merkitty. Leveällä näytöllä luettelo on oikealla sarakkeena; puhelimella chatin otsikon henkilöpainike avaa saman luettelon.',
          'Viestit (/messages) ovat yksityisviestejä tilien välillä, eivät kanavan chat.',
          'Kirjautumaton liittyminen livekanavalle voi vaatia hCaptcha-tarkistuksen. Moderaattorit voivat hiljentää tai poistaa häiritseviä viestejä.',
        ],
      },
      {
        heading: 'Kuunnelkaa yhdessä',
        body: [
          'Valitse julkisella soittolistalla tai kokoelmalla Aloita Jam. Se avaa yhteisen kuuntelusession, johon voit kutsua muita linkillä.',
          'Tämä on eri asia kuin työpöytäsovelluksen Tahti Jam -kaukosäädin (työpöytäsovelluksen Asetukset → Toisto → Integraatiot), jolla ohjaat työpöytäsoitinta puhelimesta.',
        ],
      },
    ],
  },
  player: {
    title: 'Soittimen käyttö',
    description:
      'Soita kappaleita, hallitse jonoa, käytä visualisointeja ja ymmärrä soittimen tilat.',
    sections: [
      {
        heading: 'Soita jotain',
        body: [
          'Valitse kappale tai paina Toista kanavalla, julkaisulla, soittolistalla tai radioasemalla. Soiva kohde näkyy sovelluksen alareunan soittimessa.',
          'Kun mitään ei ole ladattu, soitin pysyy piilossa eikä vie tilaa sivulta. Lataa kappale, niin säätimet tulevat näkyviin.',
          'Puhelimessa soitin on alavalikon yläpuolella. Pienennä soitin kutistaa sen kapeaksi palkiksi, josta voi yhä toistaa ja keskeyttää; napauta palkkia, niin koko soitin palaa. Tahti muistaa valintasi.',
        ],
      },
      {
        heading: 'Koko näytön soitin',
        body: [
          'Valitse Avaa koko näytön soitin (tai paina V), niin saat suuren näkymän kansikuvalla ja visualisoinnilla. Pyyhkäise vasemmalle tai oikealle vaihtaaksesi kappaletta; Pienennä soitin sulkee sen.',
          'Ajotilassa on isot, yksinkertaiset säätimet. Asetukset → Toisto → Pidä näyttö päällä koko näytön tilassa estää puhelinta himmenemästä toiston aikana.',
          'Asetukset → Ulkoasu → Koko näytön nimen vaihtuminen valitsee, miten kappaleen nimi vaihtuu: Häivytys, Liuku ylös, Pehmeä skaalaus tai Liuku sivulle. Kun vähennetty liike on päällä, nimi vaihtuu ilman liikettä.',
        ],
      },
      {
        heading: 'Jono ja visualisoinnit',
        body: [
          'Näytä jono avaa jonon oikeaan reunapalkkiin: näet, mitä soi seuraavaksi, voit järjestää, poistaa, tyhjentää tai tallentaa sen soittolistaksi. Edellinen ja seuraava liikkuvat jonossa. Sekoitus ja toisto ovat kohdassa Asetukset → Toisto.',
          'Valitse visualisointi kohdasta Asetukset → Lisäosat → Visualisoinnit, tai käytä artistin valitsemaa kanavan visualisointia. Visualisoinnit voi kytkeä pois, kun haluat rauhallisemman näytön.',
        ],
      },
      {
        heading: 'Kappalerivit',
        body: [
          'Kanavan kappaleet, artistin suosituimmat, soittolistat ja Kuuntelen uudet kappaleet näkyvät riveinä: pyöreä toistopainike, tyylilaji ja kesto sekä aaltomuoto, jota klikkaamalla tai vetämällä hyppäät kappaleessa.',
          'Aaltomuodon alla: sydän ja luku tykkää kappaleesta (kirjautuneena), sitten lisää jonoon, lisää soittolistaan ja lataa, jos artisti sallii. Oikealla ovat julkaisupäivä sekä tykkäysten, soittojen, latausten ja kommenttien määrät.',
          'Samat rivit näkyvät tykätyissä kappaleissa, soittolistoissa, julkaisusivuilla ja kanavan Soittolista-widgetissä; kappaleen omalla sivulla näkyvät myös soitot.',
          'Kappaleen sivulla on lisäksi välilehdet julkisille kokoelmille, joissa kappale on, sekä sille, ketkä tykkäsivät, jakoivat ja soittivat sen (vain kirjautuneet kuuntelijat; nimettömiä soittoja ei koskaan näytetä). Näytä lisää lataa välilehden loput.',
        ],
      },
      {
        heading: 'Pehmeä toisto ja pikaliikkeet',
        body: [
          'Kappaleet liukuvat toisiinsa: seuraava alkaa muutamaa sekuntia ennen kuin edellinen loppuu, ja ohitus häivyttää hetken sen sijaan, että katkaisisi. Asetukset → Toisto → Ristihäivytys asettaa sekunnit, tai Pois. Radio, livelähetykset ja pitkät miksaukset eivät koskaan liu’u.',
          'Keskeytys häivyttää musiikin pehmeästi pois ja jatkaminen takaisin, eikä ääni katkea kesken nuotin.',
          'Pidä Shift pohjassa julkaisun päällä Kuuntelussa, niin koko julkaisu menee jonoon. Uusien julkaisujen vieressä Toista kaikki soittaa kaikki uudet julkaisut peräkkäin.',
          'Paina Esc kappaleen tai tapahtuman sivulla, niin palaat listaan, josta sen avasit, suodattimet ennallaan. Listaan palatessa olet samassa kohdassa kuin ennen etkä alussa.',
          'Koko kappaleen sivulla on edellinen ja seuraava, joilla siirryt jonossa tai artistin muissa kappaleissa.',
        ],
      },
    ],
  },
  'favorites-playlists': {
    title: 'Suosikit ja soittolistat',
    description:
      'Tallenna kappaleita, artisteja, kanavia ja soittolistoja ja pidä omat listasi järjestyksessä.',
    sections: [
      {
        heading: 'Tallenna ja löydä suosikit',
        body: [
          'Paina sydäntä tai Suosikki kappaleella, soittolistalla, kanavalla tai artistilla. Avaa Suosikit sivupalkista soittaaksesi, jonottaaksesi tai poistaaksesi tallennettuja.',
          'Suosikit ovat järjestyksessä uusimmasta vanhimpaan.',
          'Kirjasto aukeaa ilman tiliä. Kirjautumattomana välilehdet ovat auki, ja banneri kertoo, että kaikki siellä tallennettu pysyy tässä selaimessa, kunnes kirjaudut sisään tai luot tilin. Tykätyt kappaleet näyttävät kirjautumiskehotuksen.',
        ],
      },
      {
        heading: 'Tee soittolista',
        body: [
          'Avaa Kirjasto → Soittolistat ja valitse Luo soittolista, tai käytä kappaleen Lisää soittolistaan -toimintoa. Anna nimi, lisää kappaleet ja valitse, onko se julkinen. Artisteilla on lisäksi kokoelmat kohdassa Studio → Musiikki → Kokoelmat.',
          'Julkisen soittolistan voi löytää, tilata, soittaa ja upottaa. Yksityiset soittolistat näkyvät vain sinulle.',
        ],
      },
    ],
  },
  'comments-and-timeline': {
    title: 'Kommentit ja aikajanareaktiot',
    description:
      'Jätä kommentti juuri siihen kohtaan, jota kuuntelet kappaleen koko näkymässä.',
    sections: [
      {
        heading: 'Kommentoi hetkeä',
        body: [
          'Avaa kappaleen koko näkymä ja pysäytä tai siirry kohtaan, josta haluat puhua. Aikajanan alla olevassa reaktiorivissä ovat hymiöt ja kommentointi.',
          'Valitse hymiö reagoidaksesi siihen kohtaan. Kommentti-ikoni avaa kommenttikentän; kommentin alkuun lisätään nykyinen aika, jotta muut tietävät, mistä kohtaa kuunnella.',
          'Kommentointi vaatii kirjautumisen. Artisti voi kytkeä kommentit pois yksittäiseltä kappaleelta Studion asetuksista.',
          'Omalla kappaleellasi kommentin alla oleva Vastaa vastaa siihen suoraan, ketjuna kuulijan kommentin alle.',
        ],
      },
      {
        heading: 'Kysymys artistille',
        body: [
          'Kun kommentoit kappaletta, kanavaa tai tapahtumaa, rastita Kysymys artistille. Artisti näkee sen kohdassa Studio → Fanit → Kommentit ja kysymykset, ja vastaus näkyy suoraan kommenttisi alla.',
          'Kommentit pysyvät poissa tieltä, kunnes haluat ne: tyhjän laatikon tilalla on Ei vielä kommentteja ja Kommentoi-painike. Pitkissä ketjuissa näkyy kaksi ensimmäistä vastausta ja Näytä lisää.',
        ],
      },
    ],
  },
  'shared-jam': {
    title: 'Yhteiskuuntelu (Jam)',
    description:
      'Aloita Jam soittolistasta, niin vieraat kuulevat saman jonon samaan aikaan.',
    sections: [
      {
        heading: 'Aloita Jam',
        body: [
          'Avaa julkinen soittolista tai kokoelma (Kirjasto → Soittolistat, tai jonkun muun julkinen kokoelmasivu). Valitse Aloita Jam.',
          'Jaa /jam/$code-linkki. Vieraat liittyvät selaimessa; isäntä ohjaa toistoa, taukoa ja jonoa, ellei vieraalle ole annettu yhteisohjausta.',
          'Kun Jam päättyy, kaikki palaavat Kuuntele-sivulle. Virheellinen tai päättynyt koodi näyttää selkeän virheen Jam-sivulla.',
        ],
      },
      {
        heading: 'Ei työpöydän kaukosäädin',
        body: [
          'Työpöydän Tahti Jam (Asetukset → Toisto → Integraatiot → Tahti Jam, vain työpöytäsovelluksessa) on puhelinkaukosäädin lähiverkon työpöytäsoittimelle. Yhteiskuuntelun Jamit ovat erillisiä verkkosessioita osoitteissa beta.tahti.live / tahti.live.',
        ],
      },
    ],
  },
  'for-artists': {
    title: 'Artistin opas',
    description:
      'Luo kanava, mene liveen, lataa settejä ja jaa julkiset linkkisi.',
    sections: [
      {
        heading: 'Luo kanavasi',
        body: [
          'Aseta Studiossa kanavasi tunnus. Julkinen kanavasi on /channel/oma-tunnus ja artistiprofiilisi /u/käyttäjänimi.',
          'Studion työkaluilla striimaat, hallitset musiikkia, suunnittelet ohjelmia, opit tuntemaan yleisösi ja suunnittelet kanavasi ulkoasun.',
        ],
      },
      {
        heading: 'Striimaa ja julkaise',
        body: [
          'Avaa Studio → Striimaus → Mene liveen, kopioi RTMP- tai Icecast-tunnukset ja striimaa OBS:llä, Mixxxillä tai Traktorilla.',
          'Lataa arkistosettejä ja julkaisuja kohdassa Studio → Musiikki; ne näkyvät kanavallasi ja profiilissasi.',
          'Jakelu on Studio → Musiikki -välilehti Julkaisujen vieressä: toimitusten tila ja rojaltit. Studion etusivu ja Julkaisut-sivu linkittävät sinne, kun sinulla on julkaisuja.',
        ],
      },
      {
        heading: 'Artistigalleria',
        body: [
          'Avaa Studio → Profiili → Galleria ja pressikitti lisätäksesi kuvia julkiselle artistisivullesi. Lataa kuvia gallerian otsikon plus-ikonista; erillistä Lisää kuvia -painiketta ei ole.',
          'Kytke Julkinen päälle, niin galleria näkyy profiilissasi, tai pidä se pois päältä, kun järjestelet kuvia.',
          'Vedä kuvaa muuttaaksesi järjestystä, tai käytä nuolia hiiren ollessa kuvan päällä. Valitse kuvat ruksilla ja poista ne, joita et halua.',
          'Kuvat, joissa on Mukaan lehdistöpakettiin, näkyvät lehdistöpaketissa, jonka promoottorit lataavat ZIP-tiedostona. Kanavan taustat ja diaesitykset kerrotaan oppaassa Suunnittele kanavasi.',
        ],
      },
      {
        heading: 'Studion sivut',
        body: [
          'Koti näyttää tilin tilan, pikapainikkeet Lataa, Luo julkaisu ja Mene liveen sekä viimeaikaiset tapahtumat.',
          'Musiikki: Kappaleet, Julkaisut, Kokoelmat, Jakelu, Editori, Ryhmät. Lähetys: Mene liveen, Aikataulu, Ohjelmat sekä tapahtumat, kuuntelubileet ja tallenteet. Kanava: Ulkoasu, Radio, Asetukset, Näkyvyys, Osoite. Profiili: Identiteetti, Linkit, Linkkisivu, Brändi, Galleria ja pressikitti.',
          'Fanit kokoaa julkaisut, uutiskirjeen, chatin, jäsenyydet, kaupan ja tulot. Tilastoissa ovat Yleiskatsaus, Soitot, Yleisö ja Kärkilistat sekä kappalekohtaiset katsaukset.',
          'Ylläpidon moderointijonot (tuki, beta, radio, ilmoitukset) toimivat samalla tavalla Ylläpidon valikossa.',
        ],
      },
      {
        heading: 'Fanituki ja tilaukset',
        body: [
          'Studio → Fanit → Ansiot näyttää viimeisimmät fanitilaukset, maksutilastot ja tyypillisen tilauksen jakautumisen.',
          'Sivulta aukeava ansio-opas kertoo, missä fanitilaukset ja apurahat näkyvät Studiossa.',
        ],
      },
      {
        heading: 'Kommentit, kysymykset ja esiintyjät',
        body: [
          'Studio → Fanit → Kommentit ja kysymykset kokoaa, mitä kuuntelijat kirjoittivat kappaleistasi, kanavastasi ja tapahtumistasi, vastaamattomat kysymykset ensin. Vastaa ketjuun sieltä tai suoraan kommentin alle oman kappaleesi sivulla.',
          'Studiosta lisäämälläsi tapahtumalla voi olla esiintyjälista: siinä olevat Tahdin artistit linkittyvät sivuilleen, ja muille voi lisätä linkin heidän omalle sivulleen.',
          'Studion etusivun aloituslista väistyy, kun profiilisi ja ensimmäinen kappaleesi ovat valmiit; Striimaa on yhä yhden napautuksen päässä ylhäällä.',
        ],
      },
    ],
  },
  'channel-design': {
    title: 'Suunnittele kanavasi',
    description:
      'Muokkaa Kanavasuunnittelijalla otsikkoa, soitinta, taustaa, peitteitä ja visualisointia.',
    sections: [
      {
        heading: 'Valitse ulkoasu',
        body: [
          'Avaa Studio → Kanava → Ulkoasu. Esikatselu näyttää, mitä kuuntelijat näkevät julkisella kanavallasi ja artistisivullasi.',
          'Valitse lohko elementtivalikosta: julkaisut, kappaleet, uusimmat, syöte, uutiset, soitin tai tausta. Piilota lohko silmäpainikkeella.',
          'Soitin säätää lavaa, visualisointia, liukuväriä ja peitettä. Tausta säätää otsikon tyyliä, diaesitystä ja sivun värejä.',
        ],
      },
      {
        heading: 'Lisää tausta tai galleria',
        body: [
          'Käytä taustana videota, still-kuvaa tai diaesitystä. Kun tausta on olemassa, suunnittelija näyttää poistotoiminnon uuden lisäämisen sijaan.',
          'Tallenna asettelu muutosten jälkeen. Tausta on vapaaehtoinen; ilman sitä valittu liukuväri tai visualisointi täyttää tilan.',
        ],
      },
    ],
  },
  'desktop-library': {
    title: 'Paikalliset tiedostot ja Soulseek',
    description:
      'Tuo omia äänitiedostoja kohdasta Kirjasto → Tiedostot → Paikalliset tiedostot, ja miten Soulseek-lisäosa toimii.',
    sections: [
      {
        heading: 'Paikalliset tiedostot',
        body: [
          'Kirjasto → Tiedostot → Paikalliset tiedostot kuuluu Tahti Player -työpöytäsovellukseen. Se indeksoi koneesi kansiot ja soittaa ne yhteisessä Tahti-soittimessa.',
          'Verkkosivulla (tahti.live) välilehti on piilossa. Käytä sen sijaan Studio → Lataa viedäksesi ääntä Tahti-arkistoosi.',
        ],
      },
      {
        heading: 'Soulseek',
        body: [
          'Soulseek on vertaisverkko. Tahti ei hae tai siirrä tiedostoja palvelimiensa kautta. Määritä Tahti Player -työpöytäsovelluksessa Asetukset → Lisäosat → Soulseek omalla tililläsi ja käytä sitten Hae Soulseekistä -toimintoa: lataukset tallennetaan Musiikki-kansion Soulseek-kansioon ja lisätään kirjastoosi.',
          'Kunnes se on valmis, Asetukset → Lisäosat → Tuonti näyttää Määritä-ikkunan, joka kertoo rajoituksesta.',
          'Vastaat itse siitä, mitä jaat ja lataat. Käytä vain materiaalia, johon sinulla on oikeudet.',
        ],
      },
    ],
  },
  'uploads-and-processing': {
    title: 'Lataus ja käsittely',
    description:
      'Lataa kappaleita ja settejä, seuraa niiden etenemistä ja löydä ne valmiina.',
    sections: [
      {
        heading: 'Lataa ääntä',
        body: [
          'Avaa Studio → Lataa (myös Kirjasto → Lataa), valitse äänitiedosto ja täytä tiedot. Uusi lataus ilman kansikuvaa saa automaattisesti abstraktin pikkukuvan.',
          'Studio → Musiikki → Kappaleet -sivun yläreunan Järjestä-kuvake määrää, missä järjestyksessä julkiset kappaleet näkyvät artistisivusi Kappaleet-välilehdellä (Kappalejärjestys profiilissasi). Kiinnitetyt kappaleet näkyvät silti ensin.',
          'Arkistokohteen sivulla voit lisätä kansikuvan, taustan, kappalelistan, näkyvyyden, kommentit, lataukset ja julkaisutiedot.',
        ],
      },
      {
        heading: 'Seuraa käsittelyä',
        body: [
          'Kun lataus tai palvelusta tuonti on käsittelyssä, vasemman yläkulman valikossa näkyy sininen merkkivalo. Avaa se nähdäksesi jonossa ja työn alla olevat kohteet.',
          'Kun käsittely valmistuu, merkkivalo sammuu ja ilmoitus vie suoraan kappaleeseen. Pitkät äänitteet ja tuonnit voivat viedä aikaa.',
          'Uusi lataus näkyy käsittelyssä, kunnes sen aaltomuoto on valmis, joten kappale ei koskaan näytä valmiilta tyhjällä aaltomuodolla.',
        ],
      },
      {
        heading: 'Lisää musiikkia Mikseri.netistä',
        body: [
          'Avaa kokoelma Studiossa ja valitse "Lisää musiikkisi Mikseri.netistä": liitä Mikserin kappalesivu, sen virallinen upotusosoite tai numeerinen kappaletunnus, ja kirjoita nimi ja artistin nimi.',
          'Vahvista, että omistat kappaleen tai sinulla on lupa upottaa se. Tahti tallentaa vain upotusviitteen ja tietosi; ääni pysyy Mikseri.netissä ja soi sen soittimessa.',
        ],
      },
      {
        heading: 'Julkaisutarkistus',
        body: [
          'Ennen julkaisua avaa kappale Studiossa ja valitse ⋯ (pikamuokkaukset) → Tarkista julkaisua varten, tai Studio → Musiikki → Kappaleet -listassa rivin valikko → Äänityökalut → Tarkista julkaisua varten.',
          'Tarkistus kuuntelee alkuperäisen tiedoston selaimessasi ja mittaa äänenvoimakkuuden, huiput, leikkautumisen, DC-siirtymän (keskeltä siirtynyt aaltomuoto), hiljaisuuden alussa ja lopussa, voimakkuuden vaihtelun sekä sen, kumoutuuko osa miksauksesta monona.',
          'Jokainen ongelma kerrotaan selkokielellä, esimerkiksi Hiljaisempi kuin useimmat striimauskappaleet: nosta 7 dB, ja sille on valmiiksi rastitettu korjaus: normalisointi −14 LUFS:iin, limitteri −1 dBTP:hen, DC-siirtymän poisto, hiljaisuuden leikkaus tai lyhyt häivytys.',
          'Vertaa ennen kuin päätät: alkuperäinen ja viimeistelty aaltomuoto ovat päällekkäin samassa mittakaavassa, Toista soittaa ne, ja Alkuperäinen / Viimeistelty -valinta pysyy samassa kohdassa kappaletta. Luvut näyttävät ennen → jälkeen.',
          'Käytä tallentaa viimeistellyn äänen uutena versiona ja asettaa sen heti kuuluvaksi kuulijoille. Alkuperäinen jää Versioihin, joten voit vaihtaa takaisin.',
        ],
      },
    ],
  },
  'mastering-and-audit': {
    title: 'Masterointi ja julkaisutarkistus',
    description:
      'Tarkista kappale ennen julkaisua, korjaa äänekkyys ja huiput ja masteroi se referenssikappaleen mukaan.',
    sections: [
      {
        heading: 'Tarkista julkaisua varten',
        body: [
          'Studio → Musiikki → Kappaleet: avaa kappaleen valikko → Äänityökalut → Tarkista julkaisua varten, tai käytä samaa toimintoa kappaleen sivulla.',
          'Tarkistus kuuntelee alkuperäisen äänesi ja kertoo äänekkyyden suhteessa siihen, millä striimauspalvelut soittavat, huiput jotka voivat säröytyä pakkauksessa, leikkautuneet näytteet, DC-siirtymän, hiljaisuuden ennen ja jälkeen musiikin, osat jotka kumoutuvat monona (puhelimen kaiuttimet, klubien äänentoistot) sekä miksaukset, jotka on puristettu litteiksi tai ovat niin dynaamisia, että hiljaiset kohdat katoavat.',
          'Jokaiselle ongelmalle on ehdotettu korjaus. Vertaa alkuperäistä ja viimeisteltyä -toiminnolla voit vaihtaa niiden välillä samasta kohdasta ennen päätöstä.',
          'Käytä tallentaa viimeistellyn äänen uutena versiona ja tekee siitä kuuntelijoille soivan version. Alkuperäinen jää Versiot-kohtaan, joten voit palata siihen milloin vain.',
        ],
      },
      {
        heading: 'Referenssimasterointi',
        body: [
          'Avaa kappaleen valikko → Äänityökalut → Referenssimasterointi, tai Masterointi kappaleen sivulla.',
          'Valitse referenssi: valmis kappale, jonka äänekkyyteen ja sointiin haluat päästä. Tahdin palvelimet masteroivat kappaleesi sen mukaan Matcheringilla, samalla moottorilla kuin työpöytätyökalu, yleensä alle minuutissa.',
          'Kuulet masterin ja alkuperäisen rinnakkain ja vaihdat niiden välillä samasta kohdasta. Mikään ei muutu ennen kuin tallennat masterin uutena versiona; alkuperäinen jää Versiot-kohtaan.',
        ],
      },
      {
        heading: 'Kumpaa kannattaa käyttää?',
        body: [
          'Tarkista jokainen julkaistava kappale: tarkistus löytää tekniset ongelmat ja tekee pieniä, turvallisia korjauksia.',
          'Käytä referenssimasterointia, kun kappale kuulostaa yhä hiljaisemmalta tai tunkkaisemmalta kuin saman tyylin musiikki. Tarkista master sen jälkeen huippujen varalta.',
        ],
      },
    ],
  },
  'importing-music': {
    title: 'Tuo musiikkisi muista palveluista',
    description:
      'Tuo kappaleita ja settejä SoundCloudista, hearthis.atista, Mixcloudista, Bandcampista, Spotifysta ja Google Drivesta.',
    sections: [
      {
        heading: 'Mistä aloittaa',
        body: [
          'Studio → Musiikki → Kappaleet → Tuo, tai Studio → Lataa → Tuo. Valitse palvelu ja seuraa ohjeita; jos profiilissasi on jo linkki palveluun, Tahti käyttää sitä ja siirtyy suoraan kappaleiden valintaan.',
          'Kerran yhdistämäsi palvelut näkyvät kohdassa Asetukset → Lisäosat → Tuonti yhteyden tilan kanssa.',
          'Jos palvelulla ei ole Yhdistä-painiketta, sitä ei ole vielä otettu käyttöön tällä palvelimella.',
        ],
      },
      {
        heading: 'Mitä kustakin palvelusta tulee',
        body: [
          'hearthis.at: hae tai avaa kirjastosi ja valitse kappaleet ja setit. Ne säilyttävät hearthis.atin kansikuvansa.',
          'SoundCloud: kirjoita SoundCloud-profiilisi nimi (esimerkiksi yani-ho) ja valitse tilin ladattavista kappaleista.',
          'Mixcloud: yhdistä tilisi ja lisää cloudcastisi, tai lisää Mixcloud-ohjelmia kokoelmaan.',
          'Bandcamp: yhdistä tilisi ja tuo kokonaisia albumeita kappaleineen.',
          'Google Drive: yhdistä Drive ja valitse sieltä äänitiedostoja.',
          'Spotify: hae julkaisujasi ja lisää niiden tiedot. Spotify ei luovuta ääntä, joten lataa äänitiedostot itse.',
        ],
      },
      {
        heading: 'Tuonnin jälkeen',
        body: [
          'Tuodut kappaleet käsitellään kuten lataukset: Tahti tekee striimausversiot ja aaltomuodon ja tarkistaa tekijänoikeuden alaiset äänitteet ennen julkaisua.',
          'Tuonnit ovat aluksi yksityisiä. Tee niistä julkisia kappaleen valikosta tai lisää ne ensin julkaisuun.',
          'Tuo vain musiikkia, johon sinulla on oikeudet. DJ-setit, joissa on muiden artistien musiikkia, ovat Tahdissa sallittuja; katso Lataus ja käsittely.',
        ],
      },
    ],
  },
  broadcast: {
    title: 'Lähetyksen asetukset',
    description:
      'Yhdistä OBS, Traktor, Mixxx tai muu lähetyssovellus vaihe vaiheelta.',
    sections: [
      {
        heading: 'OBS / Streamlabs (RTMP)',
        body: [
          'Studio → Striimaus → Mene liveen → Striimitunnukset: valitse OBS. Tahti muistaa valintasi ja näyttää vain OBS:n kysymät kentät ohjeineen.',
          'OBS → Asetukset → Lähetys: palveluksi Mukautettu, liitä palvelin ja avain ja paina Apply.',
          'Äänen bittinopeus 128–192 kbps AAC. Aloita lähetys; kanava näyttää Live, kun yhteys syntyy.',
          'Lähetyssivulla on "Valmis OBS-asetus" -lataus, jossa on kohtausasetus ja tämän kanavan palvelin ja avain valmiiksi täytettyinä, jos haluat tuoda profiilin kirjoittamatta arvoja käsin.',
        ],
      },
      {
        heading: 'Traktor, Mixxx ja muut Icecast-yhteensopivat',
        body: [
          'Traktor: valitse Striimitunnuksissa Traktor. Kopioi osoite, portti, mount-polku ja salasana kohtaan Preferences → Broadcasting → Server Settings, valitse Format-kohtaan Ogg Vorbis, 44100 Hz, vähintään 192 kbps, ja paina Audio Recorder -paneelin lähetyspainiketta (antenni).',
          'Mixxx, butt ja muut Icecast-sovellukset: valitse Muu sovellus ja liitä palvelin, mount ja salasana sovelluksen Icecast 2 -asetuksiin, ja aloita lähetys.',
          'Tahti soittaa äänesi. OBS:n kuva jää OBS:ään; kohteet näyttävät lähetyksesi kuvan ja nimen.',
        ],
      },
      {
        heading: 'Puhelin',
        body: [
          'Samat RTMP-tunnukset toimivat Larix Broadcasterissa ja vastaavissa sovelluksissa.',
        ],
      },
      {
        heading: 'Mene liveen vaihe vaiheelta',
        body: [
          'Mene liveen etenee vaiheittain: Ohjelman tiedot (nimi, tyyppi, näkyvyys), Striimitunnukset, Enkooderin signaali, Tallennus, Kohteet ja Green room. Ohjelman tiedot ja enkooderin signaali ovat pakollisia, muut vapaaehtoisia.',
          'Valitse Aloita lähetys, kun enkooderin signaali tulee perille, ja Lopeta lähetys, kun olet valmis. Studion valikko pysyy näkyvissä koko ajan.',
          'Kytke Tallenna lähetys päälle, niin ohjelma jää talteen kappaleeksi. Green roomissa kutsutut vieraat voivat kuunnella ennen kuin menet ilmaan.',
        ],
      },
    ],
  },
  releasing: {
    title: 'Musiikin julkaisu',
    description:
      'Selkeä opas julkaisun valmisteluun, tunnisteiden valintaan ja jakamiseen kaikkialle.',
    sections: [
      {
        heading: 'Mitä julkaisutapaa kannattaa käyttää?',
        body: [
          'Kaikkia tapoja ei tarvita. Valitse ne, jotka sopivat siihen, mitä sinulla jo on.',
          'UPC / EAN on viivakoodi, joka tunnistaa koko julkaisun. Käytä sitä, jos levy-yhtiö, jakelija tai viivakoodipalvelu on antanut sellaisen.',
          'MusicBrainz on yhteisön ylläpitämä musiikkitietokanta. Käytä sitä, jos haluat julkaisusi ja artistitietosi avoimeen julkiseen tietokantaan.',
          'Discogs on toinen yhteisötietokanta, erityisen hyödyllinen fyysisille julkaisuille ja vanhoille painoksille.',
          'Älylinkit kokoavat kuuntelupaikat, kuten Spotifyn, Apple Musicin, Bandcampin, SoundCloudin, YouTube Musicin ja Tidalin, yhdelle Tahti-sivulle.',
          'Toimitus lähettää kelpoiset julkaisutiedot jakelupalveluun, kuten Revelatoriin. Se on automaattinen tapa toimittaa musiikkia tuetuille striimauspalveluille; maksuja tai vaatimuksia voi olla.',
        ],
      },
      {
        heading: 'Suoraviivainen julkaisun kulku',
        body: [
          'Luo julkaisu kohdassa Studio → Julkaisut ja lisää lopullinen kappalelista, kansikuva, päivämäärä ja kuvaus.',
          'Avaa Julkaisutoimet → Luettelo ja tekijät. Kytke päälle vain haluamasi tavat; kukin näyttää sitten tarvitsemansa kentät.',
          'Tallenna luettelotiedot. Vie JSON, kun haluat siirrettävän kopion julkaisun tiedoista.',
          'Käytä MusicBrainzin tai Discogsin opasikoneita. Niiden Kopioi esitäyttö -toiminnot valmistelevat nimen, viivakoodin, tekijät ja kappalelistan, ja ulkoiset linkit avaavat palvelun.',
          'Kun olet lähettänyt tiedot ulkoiseen tietokantaan, kopioi sen julkaisu- tai artistitunnus takaisin Tahtiin, jotta yhteys tallentuu.',
        ],
      },
      {
        heading: 'MusicBrainz selkokielellä',
        body: [
          'Avaa MusicBrainzin julkaisueditori oppaasta. Valitse julkaisutyyppi, kirjoita artisti ja päivämäärä, lisää kappaleet järjestyksessä ja tallenna.',
          'MusicBrainz ei ole musiikkikauppa eikä toimita ääntä Spotifyhin. Se on avoin viitetietokanta tarkkoja julkisia tietoja ja tunnistamista varten.',
        ],
      },
      {
        heading: 'Discogs selkokielellä',
        body: [
          'Hae Discogsista ennen uuden merkinnän tekemistä, jotta et luo kaksoiskappaletta.',
          'Käytä Discogsia painoksen, levy-yhtiön, formaatin, maan, päivämäärän, viivakoodin ja kappalelistan luettelointiin. Se on erityisen hyödyllinen vinyyleille, CD:ille ja muille fyysisille versioille.',
        ],
      },
      {
        heading: 'Mitä tekniset kentät tarkoittavat',
        body: [
          'Julkaisun MBID on MusicBrainzin yksilöllinen tunnus julkaisulle. Artistin MBID tunnistaa artistin siellä. Discogsin julkaisutunnus tunnistaa Discogs-merkinnän.',
          'P-rivi kertoo, kuka omistaa äänitteen tekijänoikeuden. C-rivi kertoo, kuka omistaa kansitaiteen tai kustannusoikeuden. Levymerkki on julkaisun yhteydessä näkyvä levy-yhtiön nimi.',
          'Jos et tiedä kentän arvoa, jätä se tapa pois päältä tai kysy levy-yhtiöltä tai jakelijalta. Älä keksi tunnisteita.',
        ],
      },
    ],
  },
  multistream: {
    title: 'Monilähetys',
    description:
      'Peilaa livelähetyksesi YouTubeen, Twitchiin ja muille alustoille.',
    sections: [
      {
        heading: 'Miten se toimii',
        body: [
          'Striimaa kerran Tahtiin. Lisää monistriimin kohteet kohdassa Studio → Striimaus → Mene liveen → Kohteet; älä ohjaa OBS:ää suoraan YouTube- tai Twitch-avaimiin, jos Tahti jo peilaa.',
          'Rastita jokainen kohde, johon tämä lähetys menee. Kun Muista valintani seuraaviin lähetyksiin on päällä, valinnat pysyvät ensi kerralla; ota se pois, niin ne palautuvat ennalleen lähetyksen päätyttyä. Mene liveen -vahvistus nimeää kaikki palvelut, joihin lähetys menee myös.',
          'Kohteet saavat äänesi ja kuvaksi lähetyksesi kuvan ja nimen, joten myös pelkkää ääntä lähettävät sovellukset, kuten Traktor, voivat lähettää YouTubeen ja Twitchiin.',
          'Tuettuja kohteita ovat YouTube Live, Twitch, Facebook Live, Kick, Mixcloud ja muut, kun RTMP-avaimet ovat saatavilla.',
        ],
      },
    ],
  },
  'embed-and-share': {
    title: 'Jaa ja upota musiikkia',
    description:
      'Jaa julkisia kappaleita, julkaisuja, soittolistoja ja artistisivuja tai lisää niitä toiselle sivustolle.',
    sections: [
      {
        heading: 'Mitä voi jakaa',
        body: [
          'Julkisilla artistisivuilla, kanavilla, kappaleilla, julkaisuilla ja soittolistoilla on jakolinkit. Listaamattomat linkit toimivat linkin saaneille, mutta eivät näy hauissa.',
          'Kirjautuneet kuuntelijat voivat tilata julkisen soittolistan. Tilaus pitää sen helposti löydettävissä ilman kappaleiden kopioimista omalle listalle.',
        ],
      },
      {
        heading: 'Upota julkinen sivu',
        body: [
          'Valitse Upota julkisella kappaleella, julkaisulla, soittolistalla tai kanavalla, kopioi iframe-koodi ja liitä se sivustolle, joka hyväksyy upotukset.',
          'Sivun pitää pysyä julkisena, jotta upotus toimii. Palveluissa isännöidyt kappaleet käyttävät upotuksessa palvelun omaa soitinta.',
        ],
      },
    ],
  },
  'tier-limits': {
    title: 'Ilmaistaso vai jäsenyys',
    description:
      'Livetuntien rajat, äänenlaatu ja mitä muuttuu, kun tuet Tahti ry:tä.',
    sections: [
      {
        heading: 'Ilmaistason artisti',
        body: [
          'Noin 1 tunti livelähetystä viikossa (nollautuu maanantaina klo 00.00 UTC).',
          'Kuuntelijat kuulevat noin 192 kbps MP3 HLS -lähetyksen; arkisto soi, kun et ole livenä.',
        ],
      },
      {
        heading: 'Tahti ry:n jäsen',
        body: [
          'Rajaton liveaika ja osuuskunnan tukeminen jäsenyyden kautta. Ajantasaiset ehdot ovat kohdassa Asetukset → Tili → Jäsenyys.',
          'Jäsenyys on yhdistyksen tukemista, ei kuluttajan "tilaus".',
          'Kanavan omaavat artistit ja hallituksen jäsenet saavat oman käyttäjänimi@tahti.live-osoitteen keikkoja, mediaa ja faneja varten. Ota se käyttöön kohdassa Studio → Fanit → Posti ja lue, vastaa ja kirjoita postia suoraan siellä, ilman erillistä sähköpostiohjelmaa tai salasanaa.',
          'Jäsenet näkevät Hallinto-sivulla (/governance) enemmän: nykyisen hallituksen, hallitusvaalit (asetu ehdolle tai vetäydy ehdokasasettelun aikana), julkaistut vuosikertomukset sekä yhdistyksen rekisteritiedot ja tilintarkastajat.',
          'Onko jäsentiedoissasi tai julkaistussa tiedossa virhe? Käytä Hallinto-sivun Pyydä korjausta -toimintoa; hallituksen vastaus näkyy siellä, ja voit perua pyynnön sen odottaessa.',
        ],
      },
    ],
  },
  earnings: {
    title: 'Ansiot ja fanitilaukset',
    description:
      'Miten fanitilaus jakautuu, missä maksut näkyvät ja miten apurahat tulevat päälle.',
    sections: [
      {
        heading: 'Mistä katsoa',
        body: [
          'Studio → Fanit → Ansiot on tilausten hallintanäkymä: viimeisimmät fanitilaukset, tilaaja- ja maksutilastot sekä kunkin tilauksen ajantasainen jako.',
          'Kun Stripe on käytössä, Studioon tulee myös Stripe-kojelauta maksutilillesi ja Express-kojelauta. Paina H tai Yleisö-sivun ohjeikonia opastettua kierrosta varten. Stripe-kojelautasi näyttää, mitä oikeasti tuli perille.',
        ],
      },
      {
        heading: 'Rahan kulku',
        body: [
          'Kuuntelija maksaa sinulle kuukausittain Stripe Connectin kautta. Alusta- ja korttimaksut vähennetään ensin; loput ovat sinun. Studio → Fanit → Ansiot näyttää kunkin tilauksen luvut — käytä sitä, älä tätä opasta, totuuden lähteenä.',
          'Tahtille jäävät toimintamaksut kattavat Connect-alustan kulut, laskutustuen, riitatapaukset ja GDPR-työn. Ylijäämä siirtyy seuraavaan artistien apurahapottiin.',
        ],
      },
      {
        heading: 'Kun fani peruu',
        body: [
          'Edut säilyvät laskutuskauden loppuun ja sen jälkeen noin seitsemän päivän armonajan. Sinun ei tarvitse tehdä mitään; tilauslista päivittyy itsestään.',
        ],
      },
      {
        heading: 'Apurahat tulevat päälle',
        body: [
          'Lataukset ja fanitilausten eurot lasketaan myös vuosittaisiin osallistumisyksiköihin. Kelpoiset artistit jakavat osuuskunnan apurahapotin; se tulee jo tilauksista maksettujen rahojen lisäksi. Hahmontunnistus liputtaa liian siistin tekaistun aktiivisuuden (erissä luodut tilit, tasaiset välit, IP-klusterit, vastavuoroiset renkaat) hallituksen apurahakierroksen arvioon; yksiköitä ei leikata hiljaa.',
        ],
      },
      {
        heading: 'Jos hahmolippu osuu sinuun',
        body: [
          'Hallitus arvioi liput ennen kuin osallistumisyksiköitä peruutetaan — mikään ei leikkaudu pelkän algoritmin voimalla. Jos lippu on mielestäsi väärä, kirjoita hallitukselle Ohjeen kautta (tämä artikkeli) ja avaa Studio → Fanit → Ansiot, jotta tilaus- ja apurahakonteksti on valmiina. Studio → Fanit ohjaa tänne myös Apurahalipun ohje -kortista.',
        ],
      },
    ],
  },
  'keyboard-shortcuts': {
    title: 'Pikanäppäimet',
    description:
      'Kaikki sovelluksen yleiset pikanäppäimet, myös opastettu sivukierros.',
    sections: [
      { heading: 'Sivukierros', body: [] },
      { heading: 'Navigointi', body: [] },
      { heading: 'Soitin', body: [] },
      { heading: 'Huomiot', body: [] },
    ],
  },
  'add-ons': {
    title: 'Lisäosat',
    description:
      'Mitä kohdassa Asetukset → Lisäosat on valmiina tänään, ja miten kunkin saa päälle.',
    sections: [
      {
        heading: 'Missä lisäosat ovat',
        body: [
          'Avaa Asetukset → Lisäosat. Luokat vastaavat alla olevaa taulukkoa: Teemat, Visualisoinnit, Tuonti, Monilähetys, Tunnistus, Äänityökalut, Radio, Upotus, Löytäminen, Kanava ja Toisto. Scrobblaus on kohdassa Asetukset → Toisto → Integraatiot.',
          'Listalla ovat vain integraatiot, joita voit käyttää nyt. ListenBrainz- ja Last.fm-scrobblaus ovat valmiita (vain kuuntelujen lähetys). Suunnitellut Nuclear-rekisterin kohteet, kuten ListenBrainz-listat, OmniSource, KHInsider ja NetEase, lisätään oppaaseen vasta, kun niillä on Tahti-sopimus.',
        ],
      },
      {
        heading: 'Valmiit lisäosat',
        body: [
          'Tila Valmis tarkoittaa, että polku toimii alusta loppuun, myös sovelluksen sisäinen toisto, jos rivi niin kertoo. Tuonti valmis tai Haku valmis tarkoittaa, että yhdistäminen tai haku toimii, mutta loppuosa, yleensä palvelinpuolen tuonti, on vielä kesken; katso tarkka rajoitus sarakkeesta "Näin käytät sitä".',
          'hearthis.at-, Mixcloud-, Spotify- ja Bandcamp-kappaleisiin viitataan, niitä ei isännöidä: Tahti tallentaa vain linkin, ja palvelun oma soitin toistaa äänen, kun painat niiden kappaleissa Toista, myös kappaleen omalla sivulla.',
        ],
        table: PLUGIN_HELP_TABLE_FI,
      },
      {
        heading: 'Jos jotain puuttuu',
        body: [
          'Vientikohteet, kuten Spotify tai Apple Music, ovat julkaisun toimituslinkkejä kohdassa Studio → Jakelu, eivät vielä asennettavia lisäosia.',
          'Tuontilähteitä hallitaan kohdassa Lisäosat → Tuonti. Siellä näkyvät vain lähteet, joilla on toimiva Tahti-toteutus.',
        ],
      },
    ],
  },
  'desktop-mcp': {
    title: 'Tekoälytyökalut (MCP)',
    description:
      'Anna Clauden, Cursorin tai muun tekoälytyökalun hakea Tahdista ja hallita tykkäyksiäsi, seurattujasi ja soittolistojasi, tai ohjata työpöytäsovellusta.',
    sections: [
      {
        heading: 'Kaksi tapaa yhdistää',
        body: [
          'Tahti-tilisi: tekoälytyökalu yhdistää Tahdin rajapintaan henkilökohtaisella API-tunnisteella. Tämä toimii kaikkialla, missä käytät Tahtia, myös tällä sivustolla.',
          'Työpöytäsovellus: tekoälytyökalu yhdistää koneesi Tahti Player -sovellukseen ja ohjaa, mitä se soittaa, sen jonoa, työpöytäkirjastoasi ja radiota.',
        ],
      },
      {
        heading: 'Yhdistä Tahti-tilisi',
        body: [
          'Luo tunniste kohdassa Asetukset → Turvallisuus → API-avaimet. Vain luku -tunniste voi hakea ja listata tykkäyksesi ja soittolistasi; anna kirjoitusoikeus, jos työkalun pitää myös tykätä kappaleista, seurata artisteja ja luoda tai täyttää soittolistoja.',
          'Ohjaa tekoälytyökalu tunnistelistan yläpuolella näkyvään MCP-palvelimen osoitteeseen Streamable HTTP -yhteydellä ja lähetä tunniste bearer-tunnisteena. Claude Codessa: claude mcp add tahti-account --transport http <URL> --header "Authorization: Bearer <token>".',
          'Kaikki, mitä työkalu tekee, tehdään sinun nimissäsi samoin säännöin kuin sivustolla. Peru tunniste, niin pääsy katkeaa heti.',
        ],
      },
      {
        heading: 'Kytke päälle työpöytäsovelluksessa',
        body: [
          'Avaa Tahti Player -työpöytäsovellus → Asetukset → Toisto → Integraatiot ja kytke MCP-palvelin päälle. Valinta muistetaan, joten palvelin käynnistyy uudelleen sovelluksen mukana.',
          'Palvelin käynnistyy osoitteessa http://127.0.0.1:8800/mcp. Jos portti on varattu, se kokeilee seuraavia porttiin 8809 asti; rivi näyttää tarkan osoitteen kopiointipainikkeen kanssa. Se vastaa vain tältä koneelta tuleviin pyyntöihin.',
          'Ohjaa tekoälytyökalu tähän osoitteeseen Streamable HTTP -yhteydellä, esimerkiksi claude mcp add tahti --transport http http://127.0.0.1:8800/mcp. Sen jälkeen se voi soittaa, pysäyttää ja ohittaa, muuttaa jonoa, hakea ja soittaa työpöytäkirjastoasi ja sen soittolistoja, virittää radion ja hakea Tahdista.',
        ],
      },
    ],
  },
  governance: {
    title: 'Hallinto jäsenille',
    description:
      'Aloitteet ja äänestykset, hallituksen keskustelut, kehitysehdotukset ja tietojen korjaaminen.',
    sections: [
      {
        heading: 'Aloitteet ja äänestykset',
        body: [
          'Avaa Osuuskunta sivupalkista (/governance). Aloite alkaa luonnoksena, jota jäsenet kannattavat; kun kannattajia on tarpeeksi, hallitus avaa sen äänestykseen.',
          'Lue aloite, keskustele siitä kommenteissa ja äänestä sen ollessa auki. Aloitteen sivulla näkyvät kannattajat, tulostodistus sen sulkeuduttua ja kokous, jossa se käsiteltiin.',
          'Osuuskunnan sivulla Keskustelut ja Lähetä aloiteluonnos ovat omilla välilehdillään yleiskatsauksen alla, ja Vaatii huomiotasi näyttää määrät merkkeinä. Alasivut, kuten Ehdota ideaa, käyttävät koko sivun ja tavallista paluunuolta.',
        ],
      },
      {
        heading: 'Keskustelut',
        body: [
          'Hallinto → Keskustelut (/governance/discussions) listaa aiheet, jotka hallitus avasi jäsenten keskusteltavaksi. Jokainen jäsen saa ilmoituksen, kun aihe avautuu.',
          'Vastaa osallistuaksesi; vastaaminen seuraa aihetta, joten saat ilmoituksen uusista vastauksista ja lista näyttää lukemattomien määrän. Hiljennä ilmoitukset jatkaa seuraamista hiljaa. Voit muokata tai poistaa oman vastauksesi aiheen ollessa auki ja ilmoittaa vastauksesta, jonka ei kuulu olla siellä. Pitkät ketjut avautuvat uusimmista vastauksista; Näytä aiemmat vastaukset lataa loput.',
          'Kirjoita vastaukseen @käyttäjänimi mainitaksesi jäsenen; hän saa ilmoituksen. Lista kertoo, kuka vastasi viimeksi, ja Merkitse kaikki luetuiksi nollaa uusien vastausten laskurit.',
          'Keskustelu ei ole äänestys: päätökset tehdään aloitteilla.',
        ],
      },
      {
        heading: 'Kehitysehdotukset',
        body: [
          'Hallinto → Kehitysehdotukset on paikka, jossa jäsenet ehdottavat ja äänestävät Tahdin parannuksista. Hallitus käy ne läpi neljännesvuosittain ja julkaisee päätöksensä.',
        ],
      },
      {
        heading: 'Tietojen korjaaminen',
        body: [
          'Onko jäsentiedoissasi tai julkaistussa tiedossa virhe? Pyydä korjausta Hallinto-sivulla; hallitus vastaa siellä, ja voit perua pyynnön sen odottaessa.',
        ],
      },
    ],
  },
  notifications: {
    title: 'Ilmoitukset',
    description:
      'Pysy kärryillä tykkäyksistä, seuraajista, käsittelyn tuloksista, viesteistä ja muusta tilisi toiminnasta.',
    sections: [
      {
        heading: 'Mitä täällä näkyy',
        body: [
          'Tilivalikon (profiilikuvasi oikeassa yläkulmassa) Ilmoitukset näyttävät tilisi kannalta tärkeät tapahtumat, kuten tykkäykset sisällöstäsi, uudet seuraajat ja valmistuneet käsittelyt. Punainen piste profiilikuvassa tarkoittaa lukematonta ilmoitusta, syaani piste lukematonta viestiä.',
          'Ilmoitusten pikanäkymän Näytä kaikki avaa sivun /notifications: suodata tyypin mukaan (Sosiaalinen, Musiikki, Raha, Hallinto, Muu) lukemattomien määrät kussakin, merkitse yksittäiset luetuiksi tai poista ne, tai Tyhjennä luetut.',
          'Käsittelyilmoitukset linkittävät valmiiseen kappaleeseen, jotta voit tarkistaa sen tiedot ja julkaisuasetukset.',
          'Vasemman yläkulman sininen valo on varattu vielä käynnissä olevalle työlle; avaa se nähdäksesi tilanteen.',
        ],
      },
    ],
  },
  'admin-guide': {
    title: 'Ylläpidon opas',
    description:
      'Kartta työkaluista, joilla hallitus ja ylläpitäjät pyörittävät Tahtia turvallisesti.',
    sections: [
      {
        heading: 'Ylläpidon alueet',
        body: [
          'Ylläpidon valikossa ovat Yleiskatsaus (Kojelauta), Saapuneet, Ihmiset (Käyttäjät, Yhteisö), Sisältö, Osuuskunta ja Alusta. Saapuneet käsittelee tuki-, beta-, radio-, ilmoitus- ja kehitysehdotusjonot.',
          'Sisällössä ovat Uutiset, Tiedotteet, Tahti Selects, Kärkilistat, Radio, Paikat, Kansikuvapohjat (abstraktit oletuskuvat kansikuvattomille latauksille) ja Katalogi. Alustassa ovat Lisäosat, Kielet, Toimittajat, Tallennustila, Lähetykset, koodausjono ja Diagnostiikka, josta aukeavat lokit ja kartta.',
          'Osuuskunnassa ovat Hallinto (vuosikokouksineen) ja Talous. Disco-widgetit hallitsee hyväksyttyjä lisäosia.',
          'Hallinto → Vuosikertomukset vie vuosikertomuksen luonnoksesta hyväksytyksi, jäsenille julkaistuksi ja rekisteriin toimitetuksi; hyväksyttyä kertomusta korjataan (aiemmat versiot säilyvät), ja minkä tahansa kertomuksen voi asettaa oikeudelliseen säilytykseen.',
          'Hallinto → Hallitus kirjaa hallituskaudet (lisää tai päätä ennenaikaisesti) ja hoitaa hallitusvaalit: järjestä vaali, muokkaa tai peru se, näe ja aseta ehdokkaita ja kirjaa tulos, joka antaa jokaiselle valitulle hallituskauden.',
          'Hallinto → Tietueet sisältää jäsenten korjauspyynnöt (vastaa kuhunkin jäsenen luettavalla huomautuksella), yhdistyksen rekisteritiedot ja tilintarkastajat sekä yhden listan kaikesta oikeudellisessa säilytyksessä olevasta.',
          'Hallinto → Vuosikokous pitää kunkin kokouksen esityslistan numeroituina kohtina (lisää, muokkaa, järjestä, poista ja kirjaa päätökset), esteellisyydet, kokousten ja asiakirjojen oikeudelliset säilytykset, asiakirjojen arkistoinnin ja haettavan jäsenrekisterin.',
          'Aloitteen sivulla hallitus voi lähettää luonnoksen kannatettavaksi, viedä aloitteen kokoukseen ja sen esityslistan kohtaan sekä liittää korjauksen suljetun aloitteen tulostodistukseen.',
          'Orpo-sivut (/admin/orphan-pages) kokoaa oikeat ylläpitosivut, joilla ei ole omaa valikkokohtaa; kukin on siellä oma välilehtensä eikä katoa linkittämättömään osoitteeseen.',
        ],
      },
      {
        heading: 'Turvallisuus ja käyttöoikeudet',
        body: [
          'Ylläpitosivut vaativat valtuutetun hallitus- tai ylläpitotilin. Tee muutokset olemassa olevien lomakkeiden, vahvistusten ja auditointien kautta, jotta ne voidaan tarkistaa.',
          'Jos työkalu ei näy, tililläsi ei ehkä ole tarvittavaa roolia tai ominaisuutta ei ole vielä otettu käyttöön tuotannossa.',
        ],
      },
      {
        heading: 'AI-DJ ja tuki',
        body: [
          'Ylläpito → Radio → AI-DJ kytkee DJ:n päälle asemakohtaisesti, asettaa kuinka usein ja millä kielillä se puhuu, muokkaa sille annettavaa ohjetta ja pitää jokaisen uuden juonnon hyväksyttävänä ennen lähetystä.',
          'Tukipyynnöissä näkyy koko aihe, ja sen alla Odottaa vastausta ja Avoin. Tuodussa tapahtumassa Piilota ilmoitus on pieni kuvake Jaa-painikkeen vieressä.',
        ],
      },
      {
        heading: 'Radio-ohjelmat',
        body: [
          'Ylläpito → Radio → Ohjelmat luo Tahti Radion nimettyjä ohjelmia. Anna ohjelmalle nimi, valitse kappaleet Tahti Radion soittolistalta, lisää tyylilajit täyttämään aika ja aseta viikoittaiset lähetysajat (Helsingin aikaa). Toisen ohjelman kanssa päällekkäiset ajat hylätään.',
          'Ohjelman aikana lähetys soittaa ensin sen kappaleet ja sitten sen tyylilajien julkisia kappaleita. Vaihto tapahtuu muutaman minuutin kuluessa alkamisajasta. Muulloin soi tavallinen soittolista.',
        ],
      },
    ],
  },
  'disco-widgets': {
    title: 'Tee oma Disco-widget',
    description:
      'Rakenna hiekkalaatikossa toimiva lisäosa Kuuntele-sivulle, artistin kanavalle tai etusivulle ja lähetä se tarkistettavaksi.',
    sections: [
      {
        heading: '1. Rakenna se',
        body: [
          'Käytä tahti-org-repositorion @tahti/widget-sdk-pakettia. packages/widget-sdk/README.md käy läpi sopimuksen (mitä widget vie, miten se puhuu isäntäsivun kanssa ja mitkä koko- ja turvarajat koskevat sitä). packages/widget-sdk/example/live-status/ on valmis toimiva esimerkki.',
          'Widget toimii vain hiekkalaatikoidussa iframessa (ei evästeitä, ei pääsyä isäntäsivun DOMiin). Se puhuu isännän kanssa pienellä postMessage-protokollalla: ready, init, resize ja saman alkuperän open-link.',
        ],
      },
      {
        heading: '2. Avaa pull request',
        body: [
          'Haarauta tahti-org ja lisää widgetisi kansioon contrib/disco-widgets/<widgetin-tunnus>/. Mukaan src/index.ts, lyhyt README, joka kertoo käyttöalueen (kuuntelija, artisti tai ylläpito), ja sen tarvitsemat asetukset.',
          'Kerro PR:ssä, mihin se on tarkoitettu, ja anna tarkat vaiheet, joilla tarkistaja voi varmistaa sen (rakenna paketti, lataa se hiekkalaatikkoon, varmista että se näkyy edustavalla kontekstilla).',
        ],
      },
      {
        heading: '3. Mitä seuraavaksi tapahtuu',
        body: [
          'Ylläpitäjä tarkistaa koodin. Yhdistämisen jälkeen ylläpitäjä rakentaa widgetin, julkaisee sen Disco-widgetit-paneelissa ja hyväksyy sen. Sen jälkeen se on kaupassa sinun nimissäsi.',
          'Kuuntelijawidgetit asennetaan kohdasta Asetukset → Lisäosat → Löytäminen. Artistit asentavat kanavawidgetit kohdasta Asetukset → Lisäosat → Kanava; ne näkyvät osoitteissa /channel/$slug ja /u/$username.',
        ],
      },
    ],
  },
  'studio-notices': {
    title: 'Ilmoitukset Studio-työstäsi',
    description:
      'Mitä Tahti kertoo latauksista, renderöinneistä, vienneistä ja jakelusta, ja miten ne kytketään pois.',
    sections: [
      {
        heading: 'Voit poistua sivulta',
        body: [
          'Lataukset, editorin renderöinnit, raitojen erottelut, lähetysten tallenteet, viennit Mixcloudiin ja hearthis.atiin, tuonnit ja jakelu toimivat taustalla. Voit sulkea sivun; tilivalikon Ilmoitukset ja /notifications kertovat, miten kukin päättyi.',
          'Valmis työ linkittää kappaleeseen tai julkaisuun. Epäonnistunut työ merkitään Epäonnistui ja kertoo, mitä tehdä seuraavaksi.',
        ],
      },
      {
        heading: 'Mistä sinulle kerrotaan',
        body: [
          'Uusi lataus on valmis tai sitä ei voitu käsitellä. Korvaavaa versiota ei voitu käsitellä.',
          'Editorin renderöinti tai raitojen erottelu on valmis tai epäonnistui. Lähetyksen tallenne tallennettiin kappaleeksi tai luonnokseksi.',
          'Mixcloud- tai hearthis.at-vienti valmistui tai epäonnistui. Julkaisu lähetettiin jakeluun, tai sitä ei voitu lähettää. Julkaisun kappale vastaa AcoustIDistä jo löytyvää äänitettä.',
          'Tuonti SoundCloudista, Google Drivesta tai hearthis.atista epäonnistui. Automaattinen somepäivitys ei lähtenyt. Jäsenyytesi päättyi.',
        ],
      },
      {
        heading: 'Kytke ne pois',
        body: [
          'Asetukset → Ilmoitukset → Studio-työ sisältää Sovelluksessa-kytkimen näille ilmoituksille. Jäsenyys- ja maksuilmoitukset noudattavat sen sijaan Tulojen liikkeet -asetusta.',
        ],
      },
    ],
  },
  'account-security': {
    title: 'Pidä tilisi turvassa',
    description:
      'Vaihda salasana tai sähköposti, käytä kaksivaiheista kirjautumista ja tiedä, mistä muutoksista lähetämme sähköpostia.',
    sections: [
      {
        heading: 'Salasana ja sähköposti',
        body: [
          'Vaihda salasanasi kohdassa Asetukset → Tietoturva. Tarvitset nykyisen salasanan; kaikki muut laitteet kirjataan ulos, ja aiemmin lähetetyt salasanan palautuslinkit lakkaavat toimimasta.',
          'Vaihtaaksesi sähköpostin kirjoita uusi osoite ja salasanasi. Lähetämme linkin uuteen osoitteeseen, eikä mikään muutu ennen kuin se avataan (24 tunnin sisällä). Nykyiseen osoitteeseesi ilmoitetaan heti, ja voit perua odottavan muutoksen samassa paikassa.',
          'Salasanassa on oltava vähintään 10 merkkiä, pieni kirjain, iso kirjain ja numero.',
        ],
      },
      {
        heading: 'Kaksivaiheinen kirjautuminen, laitteet ja tunnisteet',
        body: [
          'Kytke kaksivaiheinen kirjautuminen päälle kohdassa Asetukset → Turvallisuus ja säilytä varakoodit turvallisessa paikassa.',
          'Asetukset → Turvallisuus → Laitteet listaa kaikki kirjautuneet laitteet; kirjaa ulos yksi tai kaikki.',
          'Asetukset → Turvallisuus → API-avaimet antavat skripteille pääsyn tiliisi. Peru ne, joita et enää käytä.',
        ],
      },
      {
        heading: 'Tiliäsi koskevat sähköpostit',
        body: [
          'Lähetämme sähköpostia tilisi osoitteeseen, kun: salasanasi vaihdetaan tai palautetaan; sähköpostin vaihtoa pyydetään ja kun se on tehty (vanhaan osoitteeseen); kaksivaiheinen kirjautuminen kytketään päälle tai pois; uusi laite kirjautuu kaupungista tai maasta, jota tilillä ei ole ennen käytetty (viesti kertoo paikan); uusi API-tunniste luodaan; maksutilisi perustetaan, hyväksytään tai keskeytetään tai sille vaihdetaan pankkitili; hallitus jäädyttää tilin tai palauttaa sen.',
          'Jos joku näistä ei ollut sinä, vaihda salasanasi heti ja kirjoita osoitteeseen support@tahti.live.',
        ],
      },
      {
        heading: 'Artistinimesi suojaaminen',
        body: [
          'Vain sinä, kirjautuneena, julkaiset kanavallesi. Kukaan muu ei voi lisätä kappaletta sivullesi tai seuraajiesi syötteisiin.',
          'Kappaleen artistiksi ei voi merkitä toisen Tahti-artistin nimeä. Jos haluat featuroida jotakuta, kreditoi hänet profiilillaan kohdassa Kreditit: krediitti linkittää häneen eikä lisää mitään hänen sivulleen.',
          'Jos joku esiintyy sinuna tai äänesi tekoälyklooni ilmestyy, ilmoita siitä kappaleen ⋮-valikosta tai kirjoita osoitteeseen support@tahti.live. Valittu hallitus lukee jokaisen ilmoituksen; algoritmi ei päätä mitään.',
          'Valitse syyksi Esiintyy minuna tai toisena artistina. Asetukset → Tili → Ilmoitukset näyttää, missä vaiheessa kukin lähettämäsi ilmoitus on, ja saat ilmoituksen, kun hallitus sulkee sen. Sisällöstäsi tehdyt ilmoitukset näkyvät siellä myös, ilman lähettäjän nimeä.',
          'Spotify-artistiprofiilin voi liittää vain yhteen Tahti-tiliin. Jos omasi on jo varattu, kirjoita osoitteeseen support@tahti.live, niin hallitus selvittää, kenelle se kuuluu.',
          'Julkaisuja ei voi lähettää striimauskauppoihin sellaisen artistin nimellä, joka oli Tahdissa ensin, joten kukaan ei voi julkaista nimissäsi sielläkään.',
        ],
      },
    ],
  },
  support: {
    title: 'Palaute ja tuki',
    description:
      'Kysy lisätietoja, lähetä palautetta tai tavoita hallitus jäsenyydestä, laskutuksesta tai teknisestä ongelmasta.',
    sections: [
      {
        heading: 'Ohjekeskuksen palaute',
        body: [
          'Tämä on ohjekeskuksen paikka kysyä lisätietoja, hallitusjäsenyydestä tai lähettää muuta palautetta — ei vain vikatikettejä.',
          'Valitse aihe, kirjoita lyhyt otsikko ja viesti. Kirjautuneena pyynnöt käyttävät tilisi sähköpostia automaattisesti; muuten jätä sähköposti vastausta varten.',
          'Aiemmat pyyntösi näkyvät vastauksineen. Merkitse ratkaistuksi sulkee pyynnön, kun asia on hoidettu; ratkaistuun pyyntöön vastaaminen avaa sen uudelleen.',
        ],
      },
    ],
  },
  discover: {
    title: 'Löydä',
    description:
      'Widgetit, syöte, tapahtumat, kuuntelubileet, artistit, ryhmät ja tapahtumapaikat yhdessä paikassa.',
    sections: [
      {
        heading: 'Välilehdet',
        body: [
          'Löydä-sivulla (/discover) on seitsemän välilehteä: Löydä, Syöte, Tapahtumat, Kuuntelubileet, Artistit, Ryhmät ja Tapahtumapaikat.',
          'Löydä-välilehti on valitsemiesi widgetien sivu, esimerkiksi uusimmat julkaisut, viikon artisti tai tulevat tapahtumat. Lisää widget lisää uuden; jokaista widgetiä voi siirtää, säätää tai poistaa. Suodata tyylilajin ja sisältötyypin mukaan.',
          'Syöte näyttää seuraamiesi artistien julkaisut Tarinoina tai Kalenterina.',
          'Artistit on hakemisto hakuineen ja suodattimineen. Ryhmät ovat artistikollektiiveja, joilla on yhteinen soittolista. Tapahtumapaikoissa ovat vahvistetut paikat sekä Rekisteröi tapahtumapaikka ja Omat tapahtumapaikat.',
          'Uusimmat kappaleet on pelkkiä kappaleita; Uusimmat DJ-setit -widget näyttää tuoreimmat miksaukset ja DJ-setit. Kuuntelussa Uudet DJ-setit on erillään uusista kappaleista, ja artistin ja kanavan sivuilla sekä Kirjasto → Tykätyt -listassa DJ-setit ovat omassa osiossaan.',
          'Ryhmiä voi selata ja ryhmän sivun avata kirjautumatta; kirjaudu, kun painat Liity tai Kuuntele yhdessä.',
        ],
      },
    ],
  },
  'events-and-parties': {
    title: 'Tapahtumat ja kuuntelubileet',
    description:
      'Löydä keikat ja kuuntelubileet, kommentoi tapahtumia ja liity bileisiin.',
    sections: [
      {
        heading: 'Löydä tapahtumat',
        body: [
          'Avaa Löydä → Tapahtumat. Valitse aikaväli, hae tai suodata kaupungin tai paikan mukaan, ja vaihda Listan ja Kalenterin välillä. Menneet tapahtumat näyttää aiemmat.',
          'Lisää tapahtuma lisää oman tapahtumasi. Artistit hallitsevat tapahtumiaan myös kohdassa Studio → Striimaus → Tapahtumat.',
          'Kartta näyttää, missä tapahtuu: jokainen keikka on omalla paikallaan. Osoita nastaa, niin näet sen tapahtumat päivä päivältä; leveällä näytöllä paikan klikkaus listaa tapahtumat kartan viereen. Näytä tapahtumapaikat tuo esiin paikkapainikkeet.',
          'Päivämääräsuodattimen Tänään näyttää vain tämän päivän tapahtumat. Listalla ovat Konekellarin, Klubitus.orgin ja Biletti.fin klubi-illat. Kaupunkien kalentereiden keikat (15 vuotta täyttäneille) ovat piilossa, kunnes käännät Näytä kaupunkien tapahtumat -kytkimen päälle, ja kukin lista linkittää lähteeseensä. Myös muut kuin musiikkitapahtumat, alue ja kalenteri rajaavat listaa; Suodattimet-painikkeen vieressä oleva tyhjennys palauttaa kaiken.',
        ],
      },
      {
        heading: 'Tapahtumasivu',
        body: [
          'Yläreunan nuolet siirtävät edelliseen tai seuraavaan tapahtumaan, ja laskuri näyttää esimerkiksi 3/12. Takaisin tapahtumiin palaa listaan.',
          'Banneri tulee ensin; napauta sitä, niin näet sen koko näytöllä nimen, ajan, paikan ja lipputilanteen kanssa, ja nuolet siirtävät yhä tapahtumasta toiseen. Kahden päivän sisällä alkavissa lukee Tänään 18:00 tai Huomenna 15:00.',
          'Jokaisessa tapahtumassa lukee, ovatko liput myynnissä, loppuunmyyty tai milloin myynti alkaa, ja hinta, kun ilmoitus sen kertoo (Ilmainen, kun ostettavaa ei ole). Esiintyjälista linkittää Tahdin artistit profiileihinsa. Facebookin ja muiden kalentereiden tapahtumat linkittävät alkuperäiselle sivulleen.',
          'Kalenteripainike lisää tapahtuman Google-kalenteriin, Tilaa (.ics) ja Jaa vieressään. Alla olevat kommentit ovat keskustelu tapahtumasta kaikille menijöille ja harkitsijoille; kommentointi vaatii kirjautumisen. Peruttuja tapahtumia ei voi kommentoida. Esc palauttaa listaan.',
        ],
      },
      {
        heading: 'Kuuntelubileet',
        body: [
          'Kuuntelubileissä julkaisu soi kaikille samaan aikaan. Löydä → Kuuntelubileet listaa käynnissä olevat ja tulevat bileet.',
          'Valitse bilesivulla muistutuskello ennen alkua ja sitten Liity juhlaan. Seuraa kappalelistaa ja juhlien chattia, lue esittelytekstit ja valitse Poistu, kun olet valmis. Bileiden jälkeen Avaa julkaisu soittaa sen omaan tahtiisi.',
          'Artistit järjestävät bileet kohdasta Löydä → Kuuntelubileet (Järjestä bileet) tai Studio → Striimaus → Kuuntelubileet.',
        ],
      },
    ],
  },
  radio: {
    title: 'Tahti Radio',
    description:
      'Kuuntele yhteisöradiota, katso ohjelmakartta ja varaa lähetysvuoro.',
    sections: [
      {
        heading: 'Kuuntele',
        body: [
          'Radio on Kuuntelun yläosassa (/radio avaa sen): Tahti Radio -soitin on ympärivuorokautinen yhteisöradio, jonka välilehdet ovat Seuraavaksi, Ohjelmat, Juuri soitettu ja Esillä. Muut asemat ovat Asemat-rivissä, ja Lisää asema lisää uuden.',
          'Asemat, jotka kertovat sen, näyttävät soivan kappaleen ja artistin, ääkköset ja heittomerkit kunnossa. Tahti Radion kierrossa on artistien kappaleita ja rojaltivapaita instrumentaaleja, joten se toistaa harvoin.',
          'Ohjelmasivulla näkyy, mikä on nyt ilmassa, tulevat jaksot ja menneet jaksot. Muut asemat aukeavat Radion asemalistasta.',
          'Tahti Radiossa on nimettyjä ohjelmia: ohjelman aikana sen nimi näkyy nyt soivan vieressä, ja Ohjelmat-välilehti sekä Tahti Radion asemasivu kertovat, mitä on tulossa ja milloin.',
          'Aseman sivulla näkyy, mitä asema on soittanut viimeisen viikon aikana, niillä asemilla joiden soittolistaa Tahti osaa lukea, vaikka et olisi ollut kuuntelemassa.',
        ],
      },
      {
        heading: 'Ohjelmakartta ja varaus',
        body: [
          'Aikataulu (/schedule) on viikkonäkymä; siirry Edellinen viikko- ja Seuraava viikko -painikkeilla.',
          'Kirjautuneena voit varata lähetysvuoron aikataulusta.',
        ],
      },
      {
        heading: 'AI-DJ',
        body: [
          'Tahdin omilla asemilla lyhyet juonnot kappaleiden välissä voivat tulla AI-DJ:ltä. Ne on aina merkitty radiokorttiin AI-DJ:ksi, joten tiedät, ettei puhuja ole ihminen.',
          'Se kertoo vain sen, minkä Tahti jo tietää: kappaleen, artistin julkisen profiilin, uudet julkaisut ja tulevat keikat. Se ei koskaan mainitse linkkiä, jota Tahti ei sille antanut, ja hallitus voi tarkistaa jokaisen juonnon ennen lähetystä.',
          'Kun asema ottaa vastaan toiveita, radiokortin Toivo kappaletta -painikkeella voit valita kappaleen sen soittolistalta ja kirjoittaa lyhyen viestin. DJ tervehtii sinua ennen kappaletta, kun se seuraavan kerran tulee vuoroon.',
          'Artisti voi kieltää AI-DJ:tä mainitsemasta itseään kohdassa Asetukset → Kanava; silloin hänen kappaleitaan ei myöskään voi toivoa.',
        ],
      },
    ],
  },
  'studio-channel': {
    title: 'Kanavasi Studiossa',
    description:
      'Ulkoasu, 24/7-radio, automaattisoiton asetukset, klipit, näkyvyys ja osoite.',
    sections: [
      {
        heading: 'Kanavan välilehdet',
        body: [
          'Studio → Kanava -kohdassa on viisi välilehteä: Ulkoasu, Radio, Asetukset, Näkyvyys ja Osoite.',
          'Ulkoasu on Kanavasuunnittelija: kanavasivusi asettelu, lohkot ja värit.',
          'Radio on kanavasi ympärivuorokautinen lähetys välilehdillä Striimi ja Kiinnitetyt (lähetykseen kiinnitetyt viestit).',
          'Näkyvyys määrää, miten fanit löytävät kanavasi ja mitä vierailijat näkevät. Osoitteessa ovat kanavasi osoite ja oma verkkotunnus.',
        ],
      },
      {
        heading: 'Asetukset ja klipit',
        body: [
          'Asetukset valitsee, mitä kanavasi soittaa, kun et ole livenä: Kiertotila, Lisää lataukset automaattisesti ja Soita klippejä ohjelmien välissä.',
          'Hallitse klippejä avaa sivun Klipit ohjelmien välissä: asematunnukset, puheosuudet ja tiedotteet, jotka soivat ohjelmien välissä. Takaisin Kanavan asetuksiin palaa.',
        ],
      },
    ],
  },
  'artist-profile': {
    title: 'Artistiprofiilisi',
    description:
      'Identiteetti, linkit, linkkisivu, brändi, galleria ja pressikitti kohdassa Studio → Profiili.',
    sections: [
      {
        heading: 'Profiilin välilehdet',
        body: [
          'Identiteetti alkaa profiilisi otsakkeesta: Vaihda taustakuva ja Vaihda profiilikuva. Niiden alla ovat Perustiedot, Tarina ja Ihmiset.',
          'Linkeissä ovat verkkosivusi, somekanavasi ja striimausprofiilisi. Linkkisivu kokoaa kaikki linkkisi yhdelle sivulle, jonka voit jakaa biossasi.',
          'Brändissä ovat logosi (avatarissa, kansikuvassa tai molemmissa) ja Julkaisujen visuaalit, uusien julkaisujen oletustyyli.',
          'Galleria ja pressikitti sisältää julkiset kuvat ja lehdistöpaketin, jonka promoottorit lataavat ZIP-tiedostona.',
        ],
      },
    ],
  },
  settings: {
    title: 'Asetukset',
    description:
      'Tili, turvallisuus, ilmoitukset, toisto, ulkoasu ja lisäosat.',
    sections: [
      {
        heading: 'Asetusten osiot',
        body: [
          'Tili: Yhteenveto, Jäsenyys, Tallennustila, Tilaukset ja ostot sekä Yksityisyys ja data. Fanitilauksesi ja ostosi ovat kohdassa Tilaukset ja ostot.',
          'Turvallisuus: salasana ja sähköposti, kaksivaiheinen kirjautuminen, Laitteet ja API-avaimet. Ilmoitukset: mistä sinulle kerrotaan, ja Maininnat.',
          'Profiili näkyy tileillä, joilla ei ole kanavaa. Artistit muokkaavat profiiliaan kohdassa Studio → Profiili.',
        ],
      },
      {
        heading: 'Toisto ja ulkoasu',
        body: [
          'Toisto: äänenvoimakkuus, sekoitus, toisto, äänenvoimakkuuden tasoitus, ohitusaika, näytön pitäminen päällä koko näytön tilassa ja omat radioasemasi. Integraatiot-välilehdellä on scrobblaus ListenBrainziin ja Last.fm:ään.',
          'Ulkoasu: kieli, koko näytön nimen vaihtuminen ja teemat.',
          'Lisäosissa ovat valmiit lisäosat. Tietoa kertoo, mitä kussakin versiossa muuttui.',
        ],
      },
    ],
  },
};
