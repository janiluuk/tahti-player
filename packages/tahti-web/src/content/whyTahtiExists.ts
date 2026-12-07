import type { ContentLocale } from '../lib/contentLocale';

export type WhyTahtiExistsCopy = {
  title: string;
  subtitle: string;
  backLabel: string;
  whyEyebrow: string;
  whyTitle: string;
  whyLead: string;
  whyElsewhereLabel: string;
  whyTahtiLabel: string;
  whyPoints: Array<{ title: string; elsewhere: string; tahti: string }>;
  whySourceLabel: string;
  whySourceTitle: string;
  honestEyebrow: string;
  honestTitle: string;
  honestLead: string;
  honestPoints: Array<{ title: string; body: string }>;
};

export const WHY_SOURCE_URL = 'https://www.youtube.com/watch?v=plleJ0Zv0Ww';

export const WHY_TAHTI_EXISTS_COPY: Record<ContentLocale, WhyTahtiExistsCopy> =
  {
    en: {
      title: 'Why Tahti exists',
      subtitle:
        'Music streaming is broken for independent artists. Tahti is built the other way round.',
      backLabel: 'What is Tahti',
      whyEyebrow: 'Why Tahti exists',
      whyTitle: 'It’s not just you: music streaming is broken.',
      whyLead:
        'Anyone can upload anything as anyone, a shared per-stream pot pays whoever fakes the most plays, and when something goes wrong there is no person to talk to. Independent artists pay for all of it.',
      whyElsewhereLabel: 'Elsewhere',
      whyTahtiLabel: 'On Tahti',
      whyPoints: [
        {
          title: 'Bought streams',
          elsewhere:
            'Every play draws from one shared royalty pot, so a few million bot plays shrink everyone else’s share.',
          tahti:
            'Plays never pay out. Fan money goes straight to the artist, and grants count only downloads and real card payments.',
        },
        {
          title: 'Sabotage takedowns',
          elsewhere:
            'Someone puts your music on a botted playlist and reports it; your catalogue disappears and nobody shows you the evidence.',
          tahti:
            'Nothing a stranger does with your tracks can take them down. Flags only pause grant units, you see them, and the elected board answers your appeal.',
        },
        {
          title: 'Claim traps',
          elsewhere:
            'Stock loops are stitched into a one-minute track, backdated and registered for automatic matching, which then claims everyone who used the same samples.',
          tahti:
            'There is no claim system to farm. Upload fingerprints only help you identify your own recording; they never redirect your money.',
        },
        {
          title: 'Pay-to-playlist promoters',
          elsewhere:
            'Cold emails sell placements on playlists full of bots, which then get the paying artist banned.',
          tahti:
            'Placement is not for sale. Tahti Selects and the front page are picked by people, and there is no algorithmic feed to game.',
        },
        {
          title: 'Fake features',
          elsewhere:
            'Type a famous name in the featured-artist field and the track lands in their fans’ release radar within hours, with no approval asked.',
          tahti:
            'A release lives on the channel of the person who uploaded it. Crediting someone links to them; it never puts anything on their page or in their followers’ feeds.',
        },
        {
          title: 'Uploads to your profile',
          elsewhere:
            'A brand-new account with fake details can publish to your verified artist page the same day, and removal takes weeks or months.',
          tahti:
            'Only you, signed in, publish to your channel, with an authenticator code if you turn on two-step sign-in. No one else can add a track to your page.',
        },
        {
          title: 'Your name on someone else’s track',
          elsewhere:
            'Any uploader can type your artist name on their release, and it shows up as yours in search and on your page.',
          tahti:
            'A track can’t be credited to another Tahti artist’s name. To feature someone, credit them by their profile, which links to them and nothing more.',
        },
        {
          title: 'Account takeovers',
          elsewhere:
            'Someone gets into an artist account, changes the payout details and the money is gone before anyone notices.',
          tahti:
            'You get an email when your account is signed in from a new device in a new place, and when the email address, password, two-step sign-in or payout account or bank details change.',
        },
        {
          title: 'AI clones',
          elsewhere:
            'Voice models and cover generators put “you” on other people’s tracks with no consent or label.',
          tahti:
            'AI-made tracks get a visible label, and a report that someone else is appearing as you goes to humans on the board — not an auto-reply.',
        },
        {
          title: 'No one to talk to',
          elsewhere:
            'Support is a form and an algorithm; artists only get an answer by finding the CEO.',
          tahti:
            'Help → Feedback & support lands in the board’s inbox. The board is elected by the artist members, so it answers to you.',
        },
      ],
      whySourceLabel: 'Further watching',
      whySourceTitle:
        'Venus Theory: It’s Not Just You: Music Streaming Is Broken Now',
      honestEyebrow: 'Keeping it honest',
      honestTitle: 'You can’t game what pays nothing to game.',
      honestLead:
        'Grants use engagement units from deliberate acts — downloads and fan money — not passive listening. Real fandom is messy; fake activity is too tidy. Pattern detection flags the tidy stuff for humans.',
      honestPoints: [
        {
          title: 'Passive listening earns nothing',
          body: 'The classic bot-farm trick has no target here. Plays never mint grant units.',
        },
        {
          title: 'Deliberate acts only',
          body: 'Units come from downloads (rate-limited, deduped, Tor/no-count networks excluded) and fan money on a real card.',
        },
        {
          title: 'Pattern detection',
          body: 'Batch-created accounts, even download intervals, network IP clusters, and reciprocal rings are flagged for board review before any units are reversed.',
        },
        {
          title: 'Humans decide',
          body: 'Nothing is docked silently by an algorithm. We would rather miss something than punish someone who did nothing wrong.',
        },
      ],
    },
    fi: {
      title: 'Miksi Tahti on olemassa',
      subtitle:
        'Musiikin striimaus on rikki itsenäisille artisteille. Tahti on rakennettu toisin päin.',
      backLabel: 'Mikä on Tahti',
      whyEyebrow: 'Miksi Tahti on olemassa',
      whyTitle: 'Et ole ainoa: musiikin striimaus on rikki.',
      whyLead:
        'Kuka tahansa voi ladata mitä tahansa kenen tahansa nimissä, yhteinen per-toisto-potti palkitsee eniten toistoja feikanneen, ja kun jokin menee pieleen, kukaan ihminen ei vastaa. Itsenäiset artistit maksavat kaiken tämän.',
      whyElsewhereLabel: 'Muualla',
      whyTahtiLabel: 'Tahdissa',
      whyPoints: [
        {
          title: 'Ostetut toistot',
          elsewhere:
            'Jokainen toisto ottaa samasta rojaltipotista, joten muutama miljoona bottitoistoa pienentää kaikkien muiden osuutta.',
          tahti:
            'Toistot eivät koskaan tuota rahaa. Faniraha menee suoraan artistille, ja apurahoihin lasketaan vain lataukset ja oikeat korttimaksut.',
        },
        {
          title: 'Sabotaasitakedownit',
          elsewhere:
            'Joku laittaa musiikkisi bottisoittolistalle ja ilmiantaa sen; katalogisi katoaa, eikä kukaan näytä todisteita.',
          tahti:
            'Mikään vieraan tekemä ei voi poistaa kappaleitasi. Liputukset vain jäädyttävät apurahayksiköitä, näet ne, ja valittu hallitus vastaa valitukseesi.',
        },
        {
          title: 'Claim-ansat',
          elsewhere:
            'Stock-loopit ommellaan minuutin kappaleeseen, päivämäärä väärennetään ja rekisteröidään automaattiseen tunnistukseen, joka sitten claimaa kaikki samat samplet käyttäneet.',
          tahti:
            'Claim-järjestelmää ei ole. Latauksen sormenjäljet auttavat vain sinua tunnistamaan oman äänitteesi; ne eivät siirrä rahojasi.',
        },
        {
          title: 'Maksa-soittolistalle-promootio',
          elsewhere:
            'Kylmäsähköpostit myyvät paikkoja bottisoittolistoille, jotka sitten saavat maksavan artistin bänniin.',
          tahti:
            'Paikkaa ei myydä. Tahti Selects ja etusivu valitaan ihmisten toimesta, eikä pelattavaa algoritmisyötettä ole.',
        },
        {
          title: 'Feikatut featurit',
          elsewhere:
            'Kirjoita kuuluisa nimi featured-kenttään ja kappale ilmestyy heidän fanien release-tutkaan tunnissa ilman lupaa.',
          tahti:
            'Julkaisu elää sen kanavalla, joka latasi sen. Kreditoiminen linkittää heihin; se ei koskaan laita mitään heidän sivulleen tai seuraajien syötteisiin.',
        },
        {
          title: 'Lataukset profiiliisi',
          elsewhere:
            'Brand-new-tili väärennetyillä tiedoilla voi julkaista verifioidulle artistisivullesi samana päivänä, ja poisto kestää viikkoja tai kuukausia.',
          tahti:
            'Vain sinä, kirjautuneena, julkaiset kanavallesi — authenticator-koodilla, jos kytket kaksivaiheisen. Kukaan muu ei voi lisätä kappaletta sivullesi.',
        },
        {
          title: 'Nimesi jonkun toisen kappaleessa',
          elsewhere:
            'Kuka tahansa voi kirjoittaa artistinimesi omaan julkaisuunsa, ja se näkyy sinun nimissäsi haussa ja sivullasi.',
          tahti:
            'Kappaletta ei voi merkitä toisen Tahti-artistin nimiin. Jos haluat featuroida jotakuta, kreditoi hänet profiilillaan: se vain linkittää häneen.',
        },
        {
          title: 'Tilikaappaukset',
          elsewhere:
            'Joku pääsee artistin tilille, vaihtaa maksutiedot, ja rahat ovat poissa ennen kuin kukaan huomaa.',
          tahti:
            'Saat sähköpostin, kun tilillesi kirjaudutaan uudelta laitteelta uudesta paikasta ja kun sähköpostiosoite, salasana, kaksivaiheinen tunnistus tai maksutili tai sen pankkitili muuttuu.',
        },
        {
          title: 'Tekoälykloonit',
          elsewhere:
            'Äänimallit ja cover-generaattorit laittavat “sinut” muiden kappaleisiin ilman lupaa tai merkintää.',
          tahti:
            'Tekoälyllä tehdyissä kappaleissa on näkyvä merkintä, ja ilmoitus toisena esiintymisestä menee hallituksen ihmisille, ei automaattivastaukseen.',
        },
        {
          title: 'Ei ihmistä toisessa päässä',
          elsewhere:
            'Tuki on lomake ja algoritmi; vastauksen saa vain tavoittamalla toimitusjohtajan.',
          tahti:
            'Ohjeet → Palaute ja tuki menee hallituksen postilaatikkoon. Artistijäsenet valitsevat hallituksen, joten se vastaa sinulle.',
        },
      ],
      whySourceLabel: 'Katso lisää',
      whySourceTitle:
        'Venus Theory: It’s Not Just You: Music Streaming Is Broken Now (englanniksi)',
      honestEyebrow: 'Pidämme rehellisenä',
      honestTitle: 'Et voi pelata järjestelmää, joka ei maksa pelaamisesta.',
      honestLead:
        'Apurahat perustuvat tahallisiin tekoihin — latauksiin ja fanirahaan — ei passiiviseen kuunteluun. Aito fanius on sekavaa; tekaistu aktiivisuus on liian siistiä. Hahmontunnistus liputtaa siistin toiminnan ihmisille.',
      honestPoints: [
        {
          title: 'Passiivinen kuuntelu ei tuota mitään',
          body: 'Klassisella bottifarmilla ei ole maalia täällä. Toistot eivät koskaan luo apurahayksiköitä.',
        },
        {
          title: 'Vain tahalliset teot',
          body: 'Yksiköt tulevat latauksista ja fanirahasta oikealla kortilla.',
        },
        {
          title: 'Hahmontunnistus',
          body: 'Erissä luodut tilit, tasaiset latausvälit, IP-klusterit ja vastavuoroiset renkaat liputetaan hallituksen arvioon ennen kuin yksiköitä peruutetaan.',
        },
        {
          title: 'Ihmiset päättävät',
          body: 'Mikään ei leikkaudu hiljaa algoritmilla. Mieluummin ohitamme jotain kuin rankaisemme syytöntä.',
        },
      ],
    },
  };
