import { Link } from '@tanstack/react-router';

import { LegalDocSection, LegalDocShell } from '../../components/LegalDocShell';
import { mail, p, strong, ul } from './legalStyles';

export function TermsFi() {
  return (
    <LegalDocShell
      title="Käyttöehdot"
      meta="Päivitetty 1.8.2026. Nämä ehdot koskevat tahti.live-palvelun käyttöä."
    >
      <LegalDocSection title="Kuka voi käyttää Tahtia">
        <p className={p}>
          <strong className={strong}>Kuuntelijat</strong> — kuka tahansa voi
          selata kanavia, kuunnella suoria lähetyksiä ja arkistoja sekä tukea
          artisteja fanitilauksilla ilman tiliä.
        </p>
        <p className={p}>
          <strong className={strong}>Artistit</strong> — suljetun beetan aikana
          artistitilin saa kutsulla. Julkisen avauksen jälkeen kuka tahansa
          itsenäinen artisti voi rekisteröityä. Sinun on oltava vähintään
          18-vuotias tai sinulla on oltava huoltajan suostumus, jos laki sitä
          edellyttää.
        </p>
      </LegalDocSection>

      <LegalDocSection title="Sisällön käyttöoikeus">
        <p className={p}>
          Säilytät täyden tekijänoikeuden kaikkeen, mitä lataat tai lähetät
          Tahdissa. Lataamalla tai lähettämällä annat Tahti ry:lle
          ei-yksinomaisen, maailmanlaajuisen ja maksuttoman oikeuden:
        </p>
        <ul className={ul}>
          <li>suoratoistaa sisältöäsi kuuntelijoille,</li>
          <li>tallentaa ja jakaa arkistosi kappaleita,</li>
          <li>tehdä pienoiskuvia ja aaltomuotoesikatseluja,</li>
          <li>
            jakaa sisältöäsi suoratoistopalveluihin, jos valitset jakelun,
          </li>
          <li>ottaa sisältösi mukaan Tahti Radion soittolistaan.</li>
        </ul>
        <p className={p}>
          Oikeus päättyy, kun poistat sisällön tai suljet tilisi. Jakeluun
          lähetetyn sisällön poistuminen muiden palveluiden kaupoista voi kestää
          poiston jälkeen enintään 30 päivää.
        </p>
      </LegalDocSection>

      <LegalDocSection title="Sinun vastuusi">
        <p className={p}>
          Saat ladata tai lähettää vain sisältöä, johon sinulla on tarvittavat
          oikeudet. Vastaat siitä, että:
        </p>
        <ul className={ul}>
          <li>
            kaikki samplet, cover-versiot ja muiden materiaali on selvitetty,
          </li>
          <li>
            sinulla on tarvittaessa voimassa oleva Gramex-, PPL- tai vastaava
            lupa omalla alueellasi,
          </li>
          <li>sisältösi ei ole laitonta.</li>
        </ul>
      </LegalDocSection>

      <LegalDocSection title="Kielletty sisältö">
        <p className={p}>Tahdissa ei saa julkaista:</p>
        <ul className={ul}>
          <li>
            sisältöä, joka loukkaa tekijänoikeutta tai muita immateriaali-
            oikeuksia,
          </li>
          <li>Suomen lain tai EU:n säädösten vastaista sisältöä,</li>
          <li>vihapuhetta, häirintää tai kohdennettua solvaamista,</li>
          <li>
            väkivaltaan tai itsensä vahingoittamiseen yllyttävää sisältöä,
          </li>
          <li>roskapostia, tietojenkalastelua tai haittaohjelmia.</li>
        </ul>
      </LegalDocSection>

      <LegalDocSection title="Palvelun säännöt">
        <ul className={ul}>
          <li>
            Yksi tili henkilöä kohden. Yhteiset artistitilit ovat sallittuja,
            kun kaikki jäsenet suostuvat.
          </li>
          <li>
            Automaattinen kerääminen tai rajapinnan massakäyttö vaatii
            kirjallisen luvan.
          </li>
          <li>
            Käyttöoikeuksien, nopeusrajoitusten tai tietoturvan kiertäminen on
            kielletty.
          </li>
          <li>
            Fanitilausten tulot maksetaan Stripe Connect -tiliisi liitetylle
            pankkitilille. Vastaat itse tulojen ilmoittamisesta verotuksessa.
          </li>
        </ul>
      </LegalDocSection>

      <LegalDocSection title="Fanitilaukset ja peruuttamisoikeus">
        <ul className={ul}>
          <li>
            Fanitilaus veloitetaan Stripen kautta kuukausittain artistin
            tilaussivulla näkyvällä hinnalla, kunnes perut sen.
          </li>
          <li>
            Voit perua tilauksen milloin tahansa kohdassa Asetukset → Tili →
            Tilaukset ja ostot. Fanipääsysi jatkuu maksetun kuukauden loppuun,
            eikä sinua veloiteta uudelleen.
          </li>
          <li>
            Kuluttajana sinulla on yleensä 14 päivää aikaa peruuttaa verkossa
            tehty sopimus (kuluttajansuojalaki, 6 luku). Fanipääsy on
            digitaalista sisältöä, joka alkaa heti tilattaessa, joten pyydät
            maksaessasi sen alkamista heti ja vahvistat ymmärtäväsi, että
            peruuttamisoikeutesi päättyy silloin. Vahvistus tallennetaan
            tilauksesi yhteyteen.
          </li>
          <li>
            Jos maksamasi sisältö ei toimi, ota yhteyttä osoitteeseen{' '}
            <a href="mailto:support@tahti.live" className={mail}>
              support@tahti.live
            </a>
            ; virheellistä digitaalista sisältöä koskevat lakisääteiset
            oikeutesi säilyvät.
          </li>
        </ul>
      </LegalDocSection>

      <LegalDocSection title="Mitä Tahti ei tee">
        <p className={p}>
          Yhdistyksen sääntöjen mukaan Tahti ry ei saa näyttää mainoksia
          kuuntelijoille, myydä tietojasi, nostaa sisältöä esiin
          suosittelualgoritmeilla eikä rajoittaa maksuttomia ominaisuuksia
          tavalla, joka rankaisee maksamattomia kuuntelijoita. Nämä ovat
          sääntöihin kirjattuja sitoumuksia, eivät linjauksia.
        </p>
      </LegalDocSection>

      <LegalDocSection title="AGPL ja sisältösi">
        <p className={p}>
          Tahti-palvelun ohjelmisto on AGPL-3.0-lisensoitu. Lisenssi koskee
          ohjelmistoa, ei sisältöäsi. Musiikkisi, tallenteesi ja muu luova työsi
          eivät kuulu AGPL:n piiriin.
        </p>
      </LegalDocSection>

      <LegalDocSection title="Tilin jäädyttäminen ja päättäminen">
        <p className={p}>
          Voimme jäädyttää tai sulkea tilin, joka rikkoo näitä ehtoja. Vakavissa
          tapauksissa (laiton sisältö, petos) tili voidaan jäädyttää heti ilman
          ennakkoilmoitusta. Muissa tapauksissa yritämme ottaa sinuun yhteyttä
          ennen toimenpiteitä.
        </p>
        <p className={p}>
          Voit sulkea tilisi milloin tahansa asetuksista. Tilin sulkeminen
          poistaa henkilötietosi{' '}
          <Link to="/privacy" className={mail}>
            tietosuojaselosteen
          </Link>{' '}
          mukaisesti.
        </p>
      </LegalDocSection>

      <LegalDocSection title="Vastuunrajoitus">
        <p className={p}>
          Tahti tarjotaan sellaisenaan. Tavoittelemme parasta mahdollista
          luotettavuutta ja laatua (se on sääntöihin kirjattu velvoite), mutta
          emme voi taata keskeytyksetöntä palvelua. Suomen lain sallimissa
          rajoissa Tahti ry:n vastuu rajoittuu summaan, jonka olet maksanut
          palvelusta edeltävien 12 kuukauden aikana.
        </p>
      </LegalDocSection>

      <LegalDocSection title="Sovellettava laki">
        <p className={p}>
          Näihin ehtoihin sovelletaan Suomen lakia. Riidat ratkaistaan Helsingin
          käräjäoikeudessa, ellei EU:n kuluttajansuojalainsäädäntö edellytä
          muuta. Kuluttajana voit myös viedä asian kuluttajariitalautakuntaan.
        </p>
      </LegalDocSection>

      <LegalDocSection title="Ehtojen muutokset">
        <p className={p}>
          Ilmoitamme rekisteröityneille artisteille sähköpostilla vähintään 30
          päivää ennen olennaisten muutosten voimaantuloa. Palvelun käytön
          jatkaminen voimaantulon jälkeen tarkoittaa, että hyväksyt muutetut
          ehdot.
        </p>
      </LegalDocSection>

      <LegalDocSection title="Yhteystiedot">
        <p className={p}>
          Kysymykset näistä ehdoista:{' '}
          <a href="mailto:legal@tahti.live" className={mail}>
            legal@tahti.live
          </a>
        </p>
      </LegalDocSection>
    </LegalDocShell>
  );
}
