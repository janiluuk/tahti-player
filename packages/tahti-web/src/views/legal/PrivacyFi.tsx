import { LegalDocSection, LegalDocShell } from '../../components/LegalDocShell';
import { code, mail, p, strong, ul } from './legalStyles';
import { LegalTermList } from './LegalTermList';

export function PrivacyFi() {
  return (
    <LegalDocShell
      title="Tietosuojaseloste"
      meta="Voimassa 1.8.2026 alkaen. Rekisterinpitäjä: Tahti ry, Suomi."
    >
      <LegalDocSection title="Keitä olemme">
        <p className={p}>
          Tahti ry (y-tunnus rekisteröidään myöhemmin) on suomalainen voittoa
          tavoittelematon yhdistys ja tahti.live-palvelussa käsiteltävien
          henkilötietojen rekisterinpitäjä. Yhteystiedot:{' '}
          <a href="mailto:tietosuoja@tahti.live" className={mail}>
            tietosuoja@tahti.live
          </a>
          .
        </p>
      </LegalDocSection>

      <LegalDocSection title="Mitä keräämme ja miksi">
        <LegalTermList
          entries={[
            {
              term: 'Tilitiedot',
              body: 'Sähköpostiosoite, käyttäjänimi, näyttönimi sekä valinnainen profiilikuva ja esittely. Kerätään rekisteröityessäsi. Käytetään tilisi ylläpitoon, tunnistamiseen ja siihen, että kuuntelijat löytävät sinut.',
            },
            {
              term: 'Kirjautuneet laitteet',
              body: 'Kun kirjaudut sisään, tallennamme kirjautumisen IP-osoitteen ja maan istunnon yhteyteen, jotta voit tarkistaa ne kohdassa Asetukset → Tietoturva → Laitteet. Ne poistetaan, kun istunto päättyy (kirjaudut ulos, poistat laitteen tai istunto vanhenee).',
            },
            {
              term: 'Maksutiedot',
              body: 'Stripe käsittelee kaikki korttimaksut. Saamme Stripen asiakastunnuksen ja tilauksen tilan. Emme tallenna korttinumeroita tai pankkitietoja.',
            },
            {
              term: 'Lataamasi sisältö',
              body: 'Äänitiedostot, julkaisujen tiedot, kappalelistat, kuvat ja uutiskirjeiden tekstit. Tallennetaan palvelun tarjoamiseksi. Säilytät täyden tekijänoikeuden.',
            },
            {
              term: 'Käyttötiedot',
              body: 'Soitto- ja latausmäärät sekä fanitilausten tapahtumat. Käytetään vuotuisen avustusjaon osallistumisyksiköiden laskemiseen. Yhteenlasketut luvut julkaistaan läpinäkyvyyssivulla (nimelläsi vain suostumuksellasi).',
            },
            {
              term: 'Kuuntelutilastot',
              body: 'Kun kappale tai kanava soi, soitin kertoo muutaman minuutin välein, että kuuntelet yhä. Jokaisesta kuuntelukerrasta tallennamme kappaleen tai kanavan, ajan, päivittäin vaihtuvan tiivisteen IP-osoitteestasi, IP-osoitteesta päätellyn maan ja kaupungin, käyttäjäagentista luetun selaimen, käyttöjärjestelmän sekä laitteen tyypin ja valmistajan, sinut tänne ohjanneen sivuston osoitteen ja sen, kuinka pitkälle kappaletta kuuntelit. IP-osoitetta ja koko käyttäjäagenttia ei tallenneta. Artistit näkevät vain osuudet kaikista kuuntelijoistaan, ja selain, laite, sivusto tai kaupunki nimetään vasta, kun vähintään viisi kuuntelukertaa jakaa sen.',
            },
            {
              term: 'Uutiskirjeiden tiedot',
              body: 'Jos kuuntelijat tilaavat uutiskirjeesi, heidän sähköpostiosoitteensa tallennetaan puolestasi. Sinä olet tilaajalistasi rekisterinpitäjä; me olemme käsittelijä.',
            },
            {
              term: 'Tekniset lokit',
              body: 'Palvelimen käyttölokit (IP-osoite, käyttäjäagentti, aika) säilytetään 30 päivää tietoturvaa ja vianetsintää varten. Niitä ei käytetä profilointiin tai mainontaan.',
            },
          ]}
        />
      </LegalDocSection>

      <LegalDocSection title="Evästeet ja selaimen tallennustila">
        <p className={p}>
          Asetamme kolme evästettä, jotka kaikki ovat välttämättömiä eikä niitä
          jaeta kenellekään: <code className={code}>tahti_session</code> ja{' '}
          <code className={code}>tahti_refresh</code> pitävät sinut
          kirjautuneena, ja <code className={code}>tahti_csrf</code> estää muita
          sivustoja toimimasta nimissäsi. Emme käytä mainosevästeitä,
          seurantapikseleitä emmekä kolmansien osapuolten analytiikkaa.
        </p>
        <p className={p}>
          Sovellus tallentaa asetuksesi myös selaimen paikalliseen
          tallennustilaan: teeman, soittojonon, kirjaston, soittimen ja
          visualisoinnin valinnat, vierityskohdan sekä kopiot avaamistasi
          sivuista, jotta ne latautuvat nopeammin. Ne pysyvät laitteellasi, ja
          voit tyhjentää ne selaimestasi milloin tahansa.
        </p>
        <p className={p}>
          Yksi niistä on satunnainen lataustunniste (
          <code className={code}>tahti_listener_fp</code>), joka lähetetään, kun
          lataat kappaleen, jotta saman selaimen lataukset lasketaan kerran ja
          latausehdot ja -rajat toimivat. Tallennamme sen vain päivittäin
          vaihtuvalla avaimella tiivistettynä, eikä sitä käytetä muilla
          sivustoilla.
        </p>
      </LegalDocSection>

      <LegalDocSection title="Kenelle tietoja luovutetaan">
        <ul className={ul}>
          <li>
            <strong className={strong}>Stripe</strong> — maksujen käsittely.
            Maksutietoihin sovelletaan Stripen tietosuojakäytäntöä.
          </li>
          <li>
            <strong className={strong}>Hetzner / UpCloud</strong> — palvelimet
            EU:n tai ETA:n alueella.
          </li>
          <li>
            <strong className={strong}>Revelator</strong> — musiikin jakelu
            suoratoistopalveluihin, jos valitset jakelun. Vain julkaisun tiedot
            (nimi, ISRC, tekijät) jaetaan, ei tilisi henkilötietoja.
          </li>
          <li>
            <strong className={strong}>hCaptcha</strong> — bottitarkistus
            kirjautumisessa, rekisteröitymisessä, vahvistusviestin
            uudelleenlähetyksessä ja kanavan chattiin liityttäessä, kun se on
            käytössä. Se saa IP-osoitteesi ja selaimesi tiedot erottaakseen
            ihmiset automaattisista rekisteröinneistä. Tarkistukseen sovelletaan
            hCaptchan tietosuojakäytäntöä.
          </li>
        </ul>
        <p className={p}>
          Emme myy tietoja emmekä jaa niitä mainostajille. Palvelimet ovat EU:n
          tai ETA:n alueella. Stripe ja hCaptcha toimivat Yhdysvalloissa ja
          voivat käsitellä tietoja siellä; siirrot perustuvat EU:n ja
          Yhdysvaltojen väliseen tietosuojakehykseen (Data Privacy Framework)
          tai Euroopan komission vakiosopimuslausekkeisiin.
        </p>
      </LegalDocSection>

      <LegalDocSection title="Käsittelyn oikeusperuste">
        <LegalTermList
          entries={[
            {
              term: 'Sopimus (tietosuoja-asetus 6 artiklan 1 kohdan b alakohta)',
              body: 'Tilisi, kirjautuminen, lataukset, julkaisut, fanitilaukset ja ostot: tarvitsemme nämä tiedot tarjotaksemme palvelun, johon olet rekisteröitynyt.',
            },
            {
              term: 'Lakisääteinen velvoite (c alakohta)',
              body: 'Maksutositteet, jotka säilytetään kirjanpitolain mukaan 7 vuotta.',
            },
            {
              term: 'Oikeutettu etu (f alakohta)',
              body: 'Kirjautuneet laitteet, palvelinlokit, lataustunniste ja hCaptcha-tarkistus suojaavat tilejä ja palvelua väärinkäytöltä; kuuntelutilastojen ja osallistumisyksiköiden avulla näytämme artisteille heidän yleisönsä ja jaamme vuotuiset avustukset reilusti. Voit vastustaa tätä käsittelyä milloin tahansa.',
            },
            {
              term: 'Suostumus (a alakohta)',
              body: 'Artistien uutiskirjeet ja nimesi näyttäminen läpinäkyvyyssivulla. Voit perua suostumuksesi milloin tahansa, esimerkiksi jokaisen uutiskirjeen peruutuslinkistä.',
            },
          ]}
        />
      </LegalDocSection>

      <LegalDocSection title="Kuinka kauan tietoja säilytetään">
        <ul className={ul}>
          <li>
            Tilitiedot: niin kauan kuin tilisi on käytössä ja vuoden tilin
            poistamisen jälkeen.
          </li>
          <li>
            Ladattu sisältö: poistetaan 30 päivän kuluessa tilin poistamisesta
            (tai heti pyynnöstä).
          </li>
          <li>Maksutositteet: 7 vuotta (kirjanpitolaki).</li>
          <li>
            Osallistumisyksiköiden tiedot: 7 vuotta (avustusjaon
            tarkastettavuus).
          </li>
          <li>Palvelinlokit: 30 päivää.</li>
        </ul>
      </LegalDocSection>

      <LegalDocSection title="Oikeutesi tietosuoja-asetuksen mukaan">
        <p className={p}>Sinulla on oikeus:</p>
        <ul className={ul}>
          <li>
            <strong className={strong}>Tarkastaa tietosi</strong> — pyytää kopio
            kaikista sinusta tallennetuista henkilötiedoista.
          </li>
          <li>
            <strong className={strong}>Oikaista</strong> — korjata virheelliset
            tiedot.
          </li>
          <li>
            <strong className={strong}>Poistaa</strong> — poistaa tilisi ja
            henkilötietosi.
          </li>
          <li>
            <strong className={strong}>Siirtää tietosi</strong> — ladata tietosi
            JSON-muodossa kohdasta Asetukset → Tili → Tiedon vienti: profiilisi,
            lataukset, julkaisut kappaleineen, kokoelmat, julkaisut, tapahtumat,
            kommentit, chat-viestit ja reaktiot, tykkäykset, uudelleenjaot,
            seuraamiset, lähettämäsi viestit, ostot ja tilaukset, tukipyynnöt ja
            vastauksesi, ominaisuustoiveet ja hallintoon osallistumisesi
            (kommentit, kannatukset, äänesi, oikaisupyynnöt,
            keskusteluvastauksesi ja seuraamasi keskustelut), lisäämäsi
            radioasemat, teemat ja upotukset, lataukset, Tahti Jamit,
            kuuntelukerrat, ylläpitämäsi tapahtumapaikat ja varaamasi keikat,
            Tahti Radioon lähettämäsi kappaleet ja ehdottamasi asemat,
            fanitilaustasosi ja kauppasi tuotteet, hallituksen tilillesi
            asettamat rajoitukset, ilmoituksesi, avustukset ja fanitilausmaksut,
            julkaisemasi tai asentamasi lisäosat, kirjautuneet laitteesi ja
            API-tunnuksesi (vain nimet, ei koskaan salaisuuksia), tekemäsi tai
            saamasi yksityiset kappalejaot ja green room -kutsut,
            sähköpostiosoitteen vaihtopyyntösi sekä ilmoitus- ja
            näkyvyysasetuksesi. Muut ihmiset näkyvät vain käyttäjänimellä.
          </li>
          <li>
            <strong className={strong}>Vastustaa</strong> — vastustaa
            oikeutettuun etuun perustuvaa käsittelyä.
          </li>
          <li>
            <strong className={strong}>Rajoittaa</strong> — rajoittaa käsittelyä
            erimielisyyden selvittämisen ajaksi.
          </li>
        </ul>
        <p className={p}>
          Käytä oikeuksiasi lähettämällä sähköpostia osoitteeseen{' '}
          <a href="mailto:tietosuoja@tahti.live" className={mail}>
            tietosuoja@tahti.live
          </a>
          . Vastaamme 30 päivän kuluessa. Jos et ole tyytyväinen, voit tehdä
          valituksen tietosuojavaltuutetulle (tietosuoja.fi).
        </p>
      </LegalDocSection>

      <LegalDocSection title="Muutokset tähän selosteeseen">
        <p className={p}>
          Ilmoitamme rekisteröityneille artisteille sähköpostilla olennaisista
          muutoksista vähintään 30 päivää ennen niiden voimaantuloa. Voimassa
          oleva versio on aina tässä osoitteessa.
        </p>
      </LegalDocSection>
    </LegalDocShell>
  );
}
