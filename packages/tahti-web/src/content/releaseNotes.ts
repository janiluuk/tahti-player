export type ReleaseNoteSectionId =
  | 'listen'
  | 'studio'
  | 'library'
  | 'admin'
  | 'settings'
  | 'desktop'
  | 'platform';

export type ReleaseNoteSection = {
  id: ReleaseNoteSectionId;
  label: string;
  highlights: string[];
};

export type ReleaseNote = {
  /** Stable key, usually the cycle end date. */
  id: string;
  /** Biweekly period shown in the timeline, e.g. "7–20 Oct 2026". */
  period: string;
  /** ISO date for sorting / display (end of the cycle). */
  date: string;
  /** Web package version around the end of the cycle, when known. */
  version?: string;
  sections: ReleaseNoteSection[];
};

export function countHighlights(note: ReleaseNote): number {
  return note.sections.reduce(
    (sum, section) => sum + section.highlights.length,
    0,
  );
}

/** Plain-language, user-facing release notes in ~two-week cycles.
 * Grouped by product section. Translated from shipped PRs / worklog into
 * what an artist or listener would notice — not every internal bump. */
export const RELEASE_NOTES: ReleaseNote[] = [
  {
    id: '2026-12-06',
    period: '23 Nov – 6 Dec 2026',
    date: '2026-12-06',
    version: '0.0.550',
    sections: [
      {
        id: 'listen',
        label: 'Listen',
        highlights: [
          'Finnish news on Listen now says “Mitä täällä tapahtuu?”, and the open-doors post has a proper cover; a new post invites governing members.',
          'Coming-up event posters slide to the next one after twenty quiet seconds, so the banner keeps moving without you poking it.',
          'Tahti Radio shows the full track title when it fits, and gently scrolls long ones instead of chopping them off.',
          'Studio Collections remembers search and type in the address bar, the same way Tracks and Releases already do.',
          'Liked tracks and embeds on an artist page also start with two dozen rows and Show more, so huge profiles stay lighter.',
          'Studio Releases keeps your search in the address bar, so a filtered release list comes back after a refresh.',
          'Discover → Events has a Map view: every town with events gets a pin sized by how much is on, and tapping one lists what is happening there, so you can see where things are at a glance.',
          'A Today choice in the events date filter shows just what is on today, for when you want to go out tonight.',
          'An event page now glows with its own artwork behind the whole page, the previous and next arrows sit on the banner where your eyes already are, and stepping between events eases in gently.',
          'Comments stay out of the way until you want them: a quiet "No comments yet" and a Comment button replace the big empty box and always-open form on tracks, events, channels, co-op motions and feature requests.',
          'Discover → Events opens on music shows by default, lets you pick a city calendar (Helsinki, Espoo, Vantaa…), and tucks the extra filters behind a More filters button so search stays easy to scan.',
          'Discover → Events can be narrowed to a Finnish region, from Uusimaa to Lapland, so you only see gigs you can get to; the choice stays in the link you share.',
          'Event photos show a soft loading shimmer instead of popping in empty, so Discover, the Coming up row and event pages feel steadier while covers load.',
          'When a live stream answers “forbidden”, the player says the stream is private or blocked instead of a raw HTTP 403, so it is clearer what to try next.',
          'An empty Member pill no longer appears beside a channel name when membership is unknown.',
          'A long Popular tracks list on an artist page starts with two dozen rows and Show more, so huge catalogs stay lighter.',
          'Studio Releases and Collections put search and type filters in the same bordered bar as Tracks, so the studio music pages feel like one surface.',
          'Creating a DJ set series in Studio explains what the style is for, so mix collections are easier to start on purpose.',
          'When something fails without a reason from the server, the message now reads in your language too, and the green room, blocked accounts, queue restore, star ratings and image descriptions are in Finnish.',
          'Discover’s own language pack loads with Discover, so Listen and Studio first paint stay lighter while Finnish stays in step.',
          "An artist's Popular tracks show which songs are in Tahti's top lists again, so a charting track is obvious on their page.",
          'Finnish reaches more corners: fan subscription and purchase prices, the track inspector, grant states on Transparency, the status page and a dozen form messages now read in your language, and payout and grant states say Paid or Pending instead of a code.',
          'On a phone, a track page puts the artwork above the title so the play, like and react buttons fit, and Transparency’s History and Resolutions links are big enough to tap.',
          'Cards on Listen and Discover give the title and the artist name a full finger-sized row each, so tapping one on a phone no longer opens the other.',
          'Long Finnish labels stay on screen on phones: Account settings, finishing setup, group pages and diagram controls wrap instead of running off the edge.',
          'A missing group says Not found with a way back to browsing, instead of a Retry button that could never work; signed-out Setup shows Welcome and Log in instead of a blank page.',
          'Screen readers and keyboards get a tidier page: headings follow in order across Discover events, Co-op documents, Add-ons and more, related artists and the Jam search show where focus is, and the live chat can be scrolled from the keyboard.',
          'Studio Tracks keeps status, visibility and pinned filters in the address bar with search and genre, so a carefully filtered library comes back after a refresh.',
          'Studio Tracks remembers your search and genre in the address bar, so a filtered list survives a refresh, and Listen’s Trending row can Show more when the week has more than a dozen plays.',
          'Joining is just email and password now: you start as a listener, confirm the link we send, and Tahti signs you in as soon as the address is verified — no account-type picker or duplicate password heading on the way in.',
          'Three new 3D visualizers: fly through a tunnel of rings that speeds up with the music, watch a planet’s rings pulse while its moons orbit, or see a field of cubes ripple out from the centre on every beat.',
          'Artist and track pages share clearer titles, descriptions and artwork with search engines and link previews, so finding someone or a track by name leads to the right page more often.',
          'Radio stations without a working programme feed no longer show a broken “what’s playing” link: YleX, Suomipop and Radio Rock stick to the live stream title instead.',
          'Backdrop video, living cover glow, title changes and visualizers stay still when you ask the system to reduce motion, so full-screen listening stays calm.',
          'Cover cards on Listen and Library load a smaller copy of each cover, about half the data for the same sharp-looking tile, so grids fill in faster on a slow connection.',
          'New tracks on Listen starts with a dozen fresh tracks and a Show more button for the rest, so the home page opens and scrolls lighter on phones and older laptops.',
          'After you connect Spotify or SoundCloud from Add widget, Tahti brings you straight back to Listen with your playlists ready to pick, instead of dropping you in Settings.',
          'Listen and Library open with much less to download: track rows load small copies of the default covers and radio logos instead of full-size pictures, covers further down a list wait until you scroll to them, and Library only fetches the listening charts when you open History. On a slow or data-saving connection Tahti no longer preloads pages in the background.',
          'Tahti no longer downloads its live-stream player in the background for every visitor: it loads when you hover a radio station or a live channel’s play button, or start a stream, so pages open lighter and stay out of the way of what you came to see.',
          'Discover’s news now follows the Finnish music scene: fresh stories from Konekellari, Soundi, Rumba, Inferno, Kaaoszine, Mesta.net, Noise.fi, Metalliluola, Jazzrytmit, Radio Helsinki and Yle land there every hour, each linking back to the full article.',
          'Typing tahti.live/events takes you straight to Discover → Events.',
          'Screen readers hear the same words you see on buttons and tabs: the Following button on an artist page, the like button on track rows and the count tabs on a track page now start with what is on screen, so voice control and screen readers agree.',
          'Adding a Spotify or SoundCloud playlist to Listen is one tap after you connect the account: your playlists appear in Add widget, and a paste link still works with the name filled in for you.',
          'Add widget never leaves you at an empty form: signed out, without any playlists yet, or when connecting isn’t available, the link field is open and ready to paste into, and connecting Spotify or SoundCloud brings you straight back to Listen with your playlists to tap. If connecting fails, it says so instead of quietly closing.',
          'Discover → Events fills up with hundreds of upcoming concerts and gigs in Helsinki, Espoo and Vantaa, picked up every night from the cities’ own event calendars. Each one says which calendar it came from and links to the organiser’s page for tickets.',
          'A Who posted it filter on Discover → Events shows everything, only Tahti artists’ own events, or only the city listings, and the Coming up row always puts artists’ shows first.',
          'An empty chart now says whether nothing was played this week or your genre and type filters simply match nothing, so it never looks broken.',
          'Charts and most-loved lists no longer include the yaniho demo account, so Discover rankings stay about community listening.',
          'Import from SoundCloud asks for your SoundCloud profile name first (for example yani-ho), then lists that account’s downloadable tracks so you can pull them into your archive.',
          'Timed comments on a track sit as avatar bubbles on the waveform; the side list keeps only untimed notes, each with a coloured accent for the author.',
          'On an artist’s short link page, the track section is called Releases (Julkaisut in Finnish) instead of Sounds / Äänet.',
          'Demo beta artist pages each use a different layout, colour scheme and stage style, so browsing them no longer feels like the same page with a new name.',
          'The track page puts a larger cover on the left and keeps like, share, add and the other actions as matching icon buttons beside play, so the player reads as one row instead of a scatter of controls.',
          'Default and demo covers are a more varied set of artwork, so artist pages and track grids no longer look like the same abstract blob repeated.',
          'Joining is email and passwords only: confirm the mail and you are signed in, Terms and Privacy sit under Create account, and a sign-in blocked by an unverified email offers to send the link again.',
          'The email verification link now just verifies, says so when it was already used, and offers a new link when it has expired.',
          'Tahti Selects has a richer set of distinct covers in the demo, so the row feels like a real selection instead of repeated placeholder art.',
          'FinnRadio, a station devoted to Finnish independent and alternative music, replaces Radio Nova in the radio row with its own logo, programme guide and live track information.',
          'On Tahti Radio the play and pause button now sits on the cover and appears when you point at it, instead of in a corner. When the song or the visuals change, the old title, cover and visuals fade out as the new ones fade in, instead of blinking.',
          'On a phone, Tahti Radio’s small player shows the whole cover as a square with the song and artist beside it, and the buttons fit without crowding the text.',
          'The full schedule uses the whole screen and is easier to read at a glance: today stands out, your shows, live sets and talks each have their own colour with a small legend above the week, and the extra help text under the calendar is gone.',
          'Tahti Radio’s player opens and closes without flickering, the full cover shows in the small player too, and the visuals behind it change with each song while sticking to calm, slow styles. If you play a song from the radio lists, a Back to radio button takes you straight back to the broadcast. The Up next list no longer repeats the song that is playing, and in Finnish the tab is now called Tulossa.',
          'The browser tab shows the Tahti star logo, the same one as at the top of the page.',
          'News articles always show a cover: when the picture link does not open as an image, the article shows the Tahti opening picture instead of an empty space, both in the list and when you open it.',
          'Discover widgets show bigger artwork, and the Listening parties tile looks like the other widgets: one tidy row per party that opens it, with a Live now marker or the start time. In Finnish, venues are now called tapahtumapaikat.',
          'Tracks that play through hearthis.at show just the hearthis.at player in full screen, so there is one play button instead of two competing controls.',
          'Channel background videos start faster and play smoothly on phones: Tahti makes a lighter copy sized for your screen, shows a still frame while it loads, and pauses the video when it is off screen.',
          'Tahti Selects always has a selection to show: when only a few picks are curated, it adds tracks from other artists, one each, so the row is never a single song.',
          'Covers, avatars and pictures load faster and use less mobile data: Tahti keeps smaller copies of every image and shows the size that fits, falling back to the full picture if a copy is missing.',
          'Tahti Radio’s player shows the cover at full height, keeps the song title readable on a soft panel over the visuals, and fades in the new track and artist when the song changes, and opens and closes smoothly. Its buttons are larger and see-through so the visuals show behind them.',
          'Channels on 24/7 replay only show up on Listen when they have music to play, and replays on a free channel no longer stop with a playback error.',
          'Links you share to collections, releases, channels and tracks keep their preview picture in Slack, Facebook, X and LinkedIn instead of going blank after an hour or showing nothing.',
          'Tahti Radio’s “Next:” line and the radio playlist’s on-air marker point at the right track even when two songs in the rotation share a title.',
          'Recently played now lives under History, above your listening stats, so Listen stays about what is new; on phones Order and Add sit in the Listen tab row instead of taking a row of their own.',
          'Tahti Radio’s expanded player shows bigger artwork with what is playing beside it, and the play, favourite and channel buttons along the bottom with play in the left corner.',
          'Listening parties on Discover are now a tile in the widget grid with the others, instead of a wide panel under it.',
          'Refreshing the page no longer loses your spot: the player comes back with the same track, paused where you left it, and pressing play carries on from there.',
          'The account menu at the top no longer has a tahti.live link; you are already on Tahti.',
          'On phones, Listen and Library no longer repeat the page name under their tabs, the Studio Sounds type filter stays on one row you can swipe, and the Admin sections sit in one swipeable row.',
          'Tahti runs much more smoothly on computers without graphics acceleration: channel pages, Listen and Discover no longer redraw a page-sized animated background, and the full-screen player keeps a steady frame rate. Track lists do less work while music plays, and queued tracks no longer blink.',
          'On phones, pages use more of the screen width and Studio lists show fewer buttons per row: secondary actions sit in the ⋯ menu.',
          'Track lists on phones no longer show a checkbox on every row. Tap Select when you want to pick several tracks, and Done when you are finished.',
          'New tracks on Listen is a card of its own: search sits on the same row as sort and size, track titles get more room, and the duration column is narrow.',
          'Shared links to tahti.live show a proper preview image, and old app.tahti.live links forward to tahti.live.',
          'The full-screen player can turn the visualizer off: under Visualizer → Ambience, “Off” fills the screen with a soft glow from the cover art, and “Water landscape” turns the cover into a slowly drifting landscape over its own rippling reflection.',
          'An artist’s own site (name.tahti.live) shows their header, colours and menu choices again, so it looks the way they designed it.',
          'The full-screen player is calmer: Add to playlist moved into the ⋯ menu with the other track actions, leaving the artwork and controls in focus.',
          'An artist’s short link page (tahti.live/u/name) shows their round profile picture again, instead of one large blurry picture covering the page.',
          'Listening parties moved to the bottom of Discover, so music picks come first.',
          'Artist pages get Albums and DJ sets tabs when the artist has album or DJ set series collections, so long mixes no longer sit between the albums.',
          'An artist’s own site (name.tahti.live) no longer has a tahti.live link in its top bar, so the header is just the artist.',
          'Tracks in your queue, favourites or history keep playing after a long break: when a saved link to the audio has expired, the player fetches a fresh one and carries on from the same spot.',
          'Cards stay put when you hover them: a soft outline shows instead of the card jumping sideways, so the edge of a row no longer gets cut off.',
          'Pages use slightly tighter edge spacing on computers, giving corner buttons enough room for their shadows and keyboard focus outlines without clipping them.',
          'Collections whose name starts with “Set” land under DJ sets on the artist page, and ones naming an LP, EP or album under Albums, even when they were saved as plain playlists.',
          'Setting your password from an invite link no longer flashes a false “invalid or expired link” error after it worked. A link that really is used up or expired now says so clearly and offers Log in or a new link.',
          'Upcoming events now live only on Discover, where you go to find things to do, so Home stays about music you can play right away.',
          'Upcoming events on Discover is now one event poster at a time, glowing in the colours of its picture. Flip through with the arrows, a swipe or drag, or the arrow keys, and it loops back to the start. Start times use the 24-hour clock, with small icons for time, host and place.',
          'Listeners are no longer sent to Studio from Library: Create playlist and Open Branding only show for accounts that can use Studio.',
          'Dates on Feed stories sit on a dark chip, so they stay readable on bright artwork.',
          'The comment box on an event page uses the full width of its panel instead of a narrow strip beside the button.',
          'More of Tahti speaks Finnish: support request status, radio station details, track insights, the visualizer picker, mention labels and filter choices.',
          'Artist pages have a clear Follow button that shows when you are following, and hearts now only mean likes.',
          'You can comment on any track from its Comments section, and the like and comment counts at the top match the lists below.',
          'Event pages show the date, place and lineup right under the title, and the arrows say which event of the row you are on.',
          'Playlist pages keep Play, Favorite and Jam up front with the rest under More, and adding to a shared playlist starts with the search.',
          'Artist headers fit on a phone with followers, tracks and plays, and an artist’s own track list no longer repeats their name on every row.',
          'Event, party and broadcast times read the same way everywhere, on the clock your language uses.',
          'Listen and Discover feel calmer: card-size buttons are gone on phones, Discover’s move and remove buttons wait until you choose Edit layout, and each page is named once.',
          'Discover → Events lists each event once, and on phones the period picker stays on one line.',
          'The Radio page shows every station at a glance in a grid and says plainly who is live now, with the filter on its own row on phones.',
          'Group names show in full on two lines, and Groups search works like Artists search.',
          'On an artist’s page, open their followers and switch to Following to see who they follow.',
          'On an event page, tap the host’s name to go straight to their channel or profile.',
          'Event, party, show and radio times use the 24-hour clock in every language, so 18:00 reads the same in English and Finnish.',
          'Tahti paints its first screen sooner: your saved colours and light or dark mode apply without waiting on a separate download, so a slow connection no longer holds the page blank.',
        ],
      },
      {
        id: 'library',
        label: 'Library',
        highlights: [
          'Smart playlists speak Finnish: rule fields, conditions and the one-line summary, and track counts in library tools use your language’s number format.',
          'Clicking a playlist’s cover in Library → Playlists opens the playlist, the same as clicking its name.',
          'Stash files and media in your Library show their type, size, status and shares as small coloured pills that wrap neatly on a phone, instead of a plain line of text.',
          'Every channel you follow or favorite is in one place, Library → Following, so you no longer check two lists.',
          'Your listening history lives only in Library → History, and old History links still take you there.',
        ],
      },
      {
        id: 'studio',
        label: 'Studio',
        highlights: [
          'Studio money and play counts follow your language (12,50 € in Finnish), and collection, stem, schedule and press-kit messages are translated.',
          'Studio speaks Finnish in more places: stem splitting, episode setup errors, distribution submit buttons, BPM and key limits, and stem and episode states (Ready, Waiting for approval) instead of raw codes; the income table no longer squeezes the description on a phone.',
          'The multitrack editor keeps mute and solo at full size; track gain opens from the dB value, so the controls are easy to hit on any screen.',
          'Studio group and channel radio settings fit a phone: header buttons wrap and the Play clips switch gets its own row instead of a squeezed column.',
          'More of Studio speaks Finnish: channel releases, download gate stats, overlay and nameplate examples, Add person and Saving… all follow your language.',
          'Studio → Tracks puts search, types, sort and size in one filter bar: types sit in a multiselect (all shown by default), waveforms are taller on the large size, and the pinned counter is gone so the toolbar stays calm.',
          'The audio editor keeps your work safe: if a project fails to open you get a Retry instead of an empty project that could overwrite your edits, and opening a project no longer saves it for nothing. Track buttons on the timeline are bigger and easier to hit, the pro editor explains its two modes in plain words, and a simpler waveform no longer shows up as an error. Playlist covers in Studio → Collections open the playlist editor. In Finnish the Studio editor is now called Editori.',
          'Studio’s Get started card now ticks off profile, first track and go live as you finish each one, and stays until all three are done so you always know the next step.',
          'When you start a group or edit its settings, you pick a cover with the same crop-and-upload tool as playlists, instead of pasting an image URL.',
          'If the download check flags your channel and you think it got it wrong, Studio → Fans → Appeal a download flag lets you tell the board what happened and follow their answer; you get a notification when they decide.',
          'In Studio → Sounds each track’s date, plays, likes, downloads and comments sit in their own pills next to its status, so you can scan a long list for what is doing well.',
          'Channel → Radio tells you when an older linked collection is playing on your 24/7 radio instead of the rotation you edit, with one button to switch back.',
          'Listener stats show a tighter world map with a colour scale from cyan to orange, so you can read where plays come from without a stretched polar blob.',
          'In Sounds, the type filter uses a coloured pill for each kind (track, DJ set, podcast and the rest), so you can spot the filter you want at a glance.',
          'When you set a show to Private, Go live explains that the stream address is only hidden, not locked behind a login, so you do not treat the link as a secret vault.',
          'Studio Fans points you to Help if a grant review flags unusual listening patterns, so you know how to ask the board for a second look.',
          'Channel clips show when they are still processing, failed to render or are paused because channel clips are off, and a voice recording shows how much time is left.',
          'Every picture you upload in Studio keeps the full image, so Re-crop lets you change the framing later without uploading again: covers, profile picture, backdrop, logo, member pictures and post images.',
          'When an upload of a cover, picture, press kit or track version fails, Tahti now says why in plain words.',
          'Uploading a track shows how far it has got, can be cancelled, and explains a failure in plain words. Leaving the page while the file is still being sent asks first.',
          'An untitled upload gets a readable name from its file name, so final_mix_v3.wav becomes Final mix v3.',
          'After an upload the track page says whether the track is public or private and offers the next step: copy its link, add it to a release or playlist, or go live.',
          'A new artist lands in Studio after their first sign-in, with a short Get started card (profile, upload, go live) that ticks each step off until all three are done.',
          'In Studio → Sounds, pressing pause on a track’s cover now pauses it for good, instead of pausing for a moment and playing on.',
          'The Upload page on a phone is tidy: one Import button opens a clear list of services, each with a sensible-sized icon and its connection status, instead of a wall of huge tiles.',
          'My venues uses the whole page: venues sit side by side as cards with a cover picture (default artwork until you add a photo), verification and show status as coloured pills, and Book a show, Edit and Public page on one row.',
          'Background videos can get a live effect - chroma drift, kaleidoscope, mosaic, edge glow or liquid - that can follow your music or move on its own. Pick it in the Channel Designer, below your background video. Background videos can now be up to 30 MB.',
          'Uploading a file that is not a real image, or one too large to open, now tells you straight away instead of leaving a picture that never shows.',
          'Every image you upload, from covers and profile pictures to banners, logos and post photos, first opens a quick crop step: drag to choose what shows, zoom with the slider, and see the circle a profile picture will appear in. Images are resized before they upload, so big photos go up faster and always fit where they are shown.',
          'Studio → Collections lists a playlist called “Sets” or “2026 sets” under DJ sets, the same way your artist page shows it.',
          'Tracks and sets you import from hearthis.at keep their hearthis.at cover art instead of getting a stock cover.',
          'Your channel has its own Studio tab: its design, 24/7 radio, who can find it and its address each sit one tap away in a row of sub-tabs, instead of being split between Broadcast and Profile.',
          'Studio → Profile is a row of five tabs instead of a page of cards: your name, story and band members are on one page with one Save, release visuals sit with your branding, and the gallery and press kit share a page.',
          'Studio → Music opens on Tracks. Each track shows a coloured status (processing, failed, public or private), types are tabs above the search, and the compact layout has larger cover art and easier-to-read text.',
          'Studio → Broadcast shows the red, blinking On air only while you are actually live; when just your 24/7 rotation plays it says Off air.',
          'Import on the Sounds page opens a step-by-step import: pick SoundCloud, hearthis.at, Spotify or Mixcloud, and if your profile already links to it, Tahti uses that link and goes straight to choosing tracks.',
          'Schedule → Events stays on the Upcoming, Past or Invites tab you pick, and an event invite notification opens straight on Invites.',
          'Your 24/7 automatic programme now lives in Channel → Settings, with clearer English and Finnish guidance. Choosing the playlist already in use no longer offers to apply it again.',
          'Clips between programmes have their own manager, with focused upload and voice-recording dialogs. The Manage clips shortcut stays unavailable until clip playback is turned on.',
          'Go live keeps the normal Studio and Broadcast navigation visible, and Studio → Broadcast shows one Stream manager with a play button that matches the player bar.',
          'Sections you hide on your artist page (bio, gallery, feed and the rest) now stay hidden for every visitor and on your other devices, not just in the browser you hid them in.',
          'If the board’s daily check sees unusual download activity on your channel, you get a notification saying so, in Finnish or English, before anything about your units changes.',
          'Scheduled broadcasts and Recent broadcasts on Studio home show artwork instead of an empty banner or a dot, and the Next / Upcoming labels are in Finnish too.',
          'The live preview beside Studio → Profile shows the same profile picture as your profile header.',
          'The set and group pickers on a track show artwork for every entry, and the Sounds search no longer has an empty box at its end.',
          'Every Studio section, Channel included, has a shortcut on Studio home that says what is inside, and Upload and Go live no longer show twice.',
          'Your Tracks page uses one name throughout and shows the count once; on a phone each track’s status sits under its title instead of being cut off.',
          'Create buttons on Releases, Schedule, News and Languages say what they do, like “New release” or “Schedule broadcast”, instead of a bare +.',
          'On a phone, Go live keeps its title on one line with Start broadcast underneath, and the extra menu in Channel design says it saves a preset or resets.',
          'Studio → Tracks calls your music tracks everywhere, from search and empty lists to bulk edits and confirmations, and the 24/7 rotation labels are in Finnish too.',
        ],
      },
      {
        id: 'settings',
        label: 'Settings',
        highlights: [
          'Settings → Security → Devices lists each sign-in in a compact row with the country and IP address it came from, and signing a device out is one small button, so a sign-in you do not recognise is quick to spot and cut off.',
          'API tokens and the MCP address copy from a button inside the field, so a new token fits on one line next to Dismiss.',
          'Help → Feedback & support is the place to ask for more info or governing membership questions; messages show up in the board support inbox.',
          'Themes is colourful again: Dracula, Nord, Solarized, Everforest, Cotton Candy, YoRHa and the rest of the community palettes sit beside Tahti Blue and Gruvbox, so you can pick a look that matches your mood instead of a short dull list.',
          'Signing in on an artist page (yourname.tahti.live) stays on that site only, so a stolen cookie from one hostname cannot open your session on another. You may need to sign in once more on those pages after this update.',
          'Settings → Playback is split into tabs: Output, Queue, Player and Radio, so volume, shuffle, the full-screen title animation and your radio stations each have their own place instead of one long page.',
          'Status pills (Verified, Scheduled, Live and the rest) are easy to read in every theme, including Gruvbox light: a soft tint of the colour with darker text and a matching outline, instead of dark text on a strong colour.',
          'Buttons are easier to read on the default Gruvbox theme: light-cream text on a deeper orange instead of black on orange. Only the main action on a screen stands out in orange; everyday actions like copy, play in a feed, approve in a list or close use the calmer secondary style. Buttons on artist and channel headers now take their colours from the header itself, so they stay readable on any backdrop.',
          'App preferences are easier to scan: General holds language and the full-screen title animation, Themes offers light or dark plus the community palettes, and Add-ons opens straight on available choices when nothing is installed. Web Playback no longer lists desktop-only controls.',
          'Settings → Security is one page: change your password or email from a small edit button that opens the form in a window, with clear messages when an address looks wrong or the new password matches the old one. Two-factor authentication sits on the same page, and while it is off a friendly note suggests turning it on.',
          'Settings → Appearance is quieter: explanations sit behind a small question-mark icon. What visitors see on your profile (counts, connections, top lists, comments) moved to Studio → Profile → Visibility, and sub-pages have a round back arrow instead of a text link.',
          'Settings → Account is easier to read at a glance: your subscriptions and purchases share one tab with totals on top, each subscription shows a coloured status, and Storage shows used and free space as a ring chart.',
          'The Account overview says exactly what each button does, Language opens the right page, and the Account tabs stay on one row you can swipe on a phone.',
        ],
      },
      {
        id: 'desktop',
        label: 'Desktop',
        highlights: [
          'The desktop library can colour-code keys on the Camelot wheel and tempos by how close they are to the playing track (DJ settings → Colour code by key and tempo), so harmonic and tempo matches stand out while you dig for the next record.',
          'Library Settings can import an unencrypted Rekordbox master.db (or a Pioneer Library folder that contains one), not only the XML collection export.',
          'Settings → Library can import an Engine DJ library (the Engine Library folder), alongside playlist files from Native Instruments through Pioneer. Artist, album and folder browse lists stay light when you have hundreds of groups, and saved loops wrap more tightly to the playhead.',
          'Settings → Library can import playlist files from Native Instruments through Pioneer: M3U, PLS, a Traktor collection, a Rekordbox XML export, and VirtualDJ playlists, including a whole folder with its subfolders. The desktop library list also asks for the next page and the total at the same time, so a large library stays responsive while you scroll.',
        ],
      },
      {
        id: 'admin',
        label: 'Admin',
        highlights: [
          'Admin forms for elections, board terms, auditors and annual reports explain what is missing in Finnish too, and cron history, bulk edit and rotation notices are translated; the monitoring dashboard link wraps on a phone.',
          'Admin → Platform → Plugins shows the marketplace catalog next to discovery add-ons as a read-only list, so the board can see what is listed, installed or due an update without touching install controls.',
          'Admin → Storage shows a clear empty state when MinIO and R2 analytics tokens are not set yet, instead of a blank grid that looks broken.',
          'Admin → Storage shows how much space, traffic and requests each storage backend uses: our own media servers (cdn.tahti.live and tahti.local) and Cloudflare R2 with 30 days of requests and an estimated monthly bill, so the board can watch costs and disk room before they become a problem.',
          'Admin → Inbox opens on Mail: the board can read and reply to the shared support mailbox (hello@, support@ and the other contact aliases) without leaving Tahti.',
          'Appeals against download flags have their own Inbox queue: start a review, uphold or keep the flag, and the artist is told with your note. A new appeal notifies the board.',
          'The board can hide an imported city event that doesn’t belong on Tahti straight from its page (the nightly import won’t bring it back), and can run the import on demand from Discover → Events.',
          'Admin → Top lists names the accounts kept off every public chart and Tahti Selects.',
          'The Admin languages page says plainly that board translation import is not wired to the API yet, instead of pretending the tools already work.',
          'Emails about your account, security, support requests, fan payments and newsletters now arrive in Finnish when Tahti is set to Finnish.',
          'Adding tracks to Tahti Radio or Tahti Selects lists every artist’s music, not just the newest uploads: the list mixes artists, and search finds tracks by artist name as well as title. Fill rotation in Selects picks one track per artist and leaves out your own.',
          'The admin dashboard is split into Health, Jobs, Monitoring and Activity tabs, and live channels, queues and cron jobs fit in a few compact rows, so the board sees what needs attention without scrolling through one long page.',
          'Grafana opens inside Admin → Monitoring again, and when it cannot load there you get a clear Open Grafana button instead of a blank frame.',
          'Every admin page opens the same way: its title, one line on what it is for, and a single back link, without a breadcrumb trail on top.',
          'A user in Admin → Users opens on Overview, Account and Tracks tabs. Tracks lists everything they uploaded, so you can play a track, make it public or private, or delete it without leaving the account.',
          'Admin → Platform → Encoding queue shows upload transcode jobs by state and refreshes itself every few seconds. Retry or remove a job, pause the queue, see how long a job has been running, and re-queue stuck uploads in one place.',
          'Adding tracks to Tahti Radio’s playlist no longer loses the ones you picked when you search again: tick tracks across searches, use Select all shown, and see exactly how many were added if one fails. Board members also get an edit-playlist pencil on the radio player.',
          'The first Admin page is called Overview, the same as its tab, without a Status checks link that only jumped to the panel below it.',
          'The People list’s Role and Membership filters line up, Overview shows failed fan-sub payouts as a count, status badges all read OK or Down, and the dashboard tabs keep their names on a phone.',
          'Sending a test notification lives in Platform → Diagnostics, so News is only about news posts.',
          'The Diagnostics page says it holds the test notification sender, so admins know where to find it.',
        ],
      },
    ],
  },
  {
    id: '2026-11-22',
    period: '9–22 Nov 2026',
    date: '2026-11-22',
    version: '0.0.436',
    sections: [
      {
        id: 'listen',
        label: 'Listen',
        highlights: [
          'Albums list their tracks in order with track numbers, so a record plays the way the artist meant it.',
          'On a channel, only the track you point at shows a play button, so a long list stays calm to read. Hold Shift to add a track to the queue instead of playing it.',
          'A radio station you add lands in the radio row with your other stations, right where you look for it.',
          'The Radio page fits on one screen: the player and your stations show without scrolling, and the station blurb waits behind a ? icon.',
          'Discover has an Upcoming events widget, and the Events tab opens with what is happening next.',
          'Playlist pages pick up a soft glow from their cover instead of a solid colour wall, so dark mode stays easy on the eyes.',
          'Visualizers take their colours from the artwork of the track that is playing.',
        ],
      },
      {
        id: 'listen',
        label: 'On phones',
        highlights: [
          'Track lists on phones have bigger artwork, one date per row and room for long titles, so they are easier to scan with a thumb.',
          'The full-screen player on phones has a Love button where Add to playlist used to be (it is still in the ⋯ menu).',
          'When nothing is playing, a small × hides the player bar so it is out of your way; it comes back as soon as you press play.',
        ],
      },
      {
        id: 'studio',
        label: 'Studio',
        highlights: [
          'Artists can drag their album tracks into order, and the board can fix the order of any album.',
          'Uploads named after files get clean titles: no track numbers, file endings or your own name in front.',
        ],
      },
      {
        id: 'admin',
        label: 'Admin',
        highlights: [
          'Board members can edit or remove Tahti news right from the news widget, and removing always asks first.',
          'The admin overview loads faster: the slowest checks are now cached for a few seconds instead of being recounted on every open.',
        ],
      },
      {
        id: 'settings',
        label: 'Language',
        highlights: [
          'The last English sentences on transparency, earnings, sign-up, DJ hints and the Discover widget menu now read in Finnish too.',
        ],
      },
    ],
  },
  {
    id: '2026-10-20',
    period: '7–20 Oct 2026',
    date: '2026-10-20',
    version: '0.0.230',
    sections: [
      {
        id: 'listen',
        label: 'Listen',
        highlights: [
          'Space plays and pauses the current track; Enter in search opens a full results page.',
          'The front page leads with Tahti Selects, new releases, this week’s trending, Coming up shows, and the latest Tahti news — plus a clearer intro for signed-out visitors.',
          'Live now and Replays are separate on Listen home; Spotify Listen widgets show real playlist tracks.',
          'Spotify, Mixcloud, Bandcamp and hearthis embeds play like native tracks in tables, Favorites, History and the player bar.',
          'Open the full-screen player from the queue; Ambient track rows on Library Sounds have a size control.',
          'Full-screen player includes radio programme; long bios and descriptions get Show more.',
        ],
      },
      {
        id: 'studio',
        label: 'Studio',
        highlights: [
          'Studio home shows recent uploads and this month’s fan-sub income.',
          'Published releases can register with MusicBrainz and remember the choice; tracks show a Processing animation while they finish.',
          'Upload progress for SoundCloud and Drive imports; add several selected sounds to a playlist or release at once.',
          'Distribution sits in the Studio nav; Chat is reachable from More.',
          'Studio Pro multitrack: stems, automation, morph, MIDI piano roll and bounce upload.',
          'Channel visualizer show packs; choose public playlist track order; off-air channels say when no shows are booked.',
        ],
      },
      {
        id: 'library',
        label: 'Library',
        highlights: [
          'Smart playlists with richer rules, live counts, and typed editors (desktop library sync).',
          'Listener Stash shows files without requiring Studio; listeners’ Library hides artist-only tools.',
        ],
      },
      {
        id: 'admin',
        label: 'Admin & governance',
        highlights: [
          'Monitoring hub embeds Grafana vital services and live container logs, with shortcuts from the admin dashboard.',
          'Members can second motion drafts; proposers can edit or withdraw drafts; comment moderation on motions.',
          'Channel chat moderation with ban list and message actions; Admin → Venues names who submitted each venue.',
        ],
      },
      {
        id: 'desktop',
        label: 'Desktop & CLI',
        highlights: [
          'Desktop update check and install from Settings; Discord and MPD control the player again.',
          'tahti CLI covers likes, feed, messages, mentions, blocks, purchases, collections, releases and library tools.',
          'Maintainer tahti-ops CLI covers env, smoke, backup status and deploy helpers.',
        ],
      },
      {
        id: 'platform',
        label: 'Platform',
        highlights: [
          'Empty lists and failed loads say what went wrong and offer Retry instead of looking blank.',
          'Phone top bar search; every page has its own browser-tab title; Shift+click Play queues a track.',
        ],
      },
    ],
  },
  {
    id: '2026-10-06',
    period: '23 Sep – 6 Oct 2026',
    date: '2026-10-06',
    sections: [
      {
        id: 'listen',
        label: 'Listen',
        highlights: [
          'Discover widgets for Latest releases and Tahti Selects; channel and /channel link previews.',
          'Repost a track from its page; AI-generated tracks are labeled on the track page.',
          'Artists can hide the page hero or keep their name out of the annual grant report.',
        ],
      },
      {
        id: 'studio',
        label: 'Studio',
        highlights: [
          'Import draft releases from CSV; add Mixcloud cloudcasts to a collection.',
          'Newsletter delivery stats per send; artist nameplate and page-hero settings.',
        ],
      },
      {
        id: 'settings',
        label: 'Settings',
        highlights: [
          'Account and Artist settings are grouped into clearer tab sections.',
          'Block and unblock people from Settings, messages, or an artist page; membership invoices live under Account.',
          'Mentions link to where they happened; data export explains what is included; API tokens can expire.',
        ],
      },
      {
        id: 'admin',
        label: 'Admin',
        highlights: [
          'Support queue highlights tickets that need a reply; content reports can be filtered by what was reported.',
          'Trim system announcement clips; delete a reported comment from the reports queue.',
        ],
      },
      {
        id: 'desktop',
        label: 'Desktop & CLI',
        highlights: [
          'Desktop local library phases: roots, fast search, browse, sortable table and filters.',
          'tahti CLI interactive shell with hearthis discography import.',
        ],
      },
    ],
  },
  {
    id: '2026-09-22',
    period: '9–22 Sep 2026',
    date: '2026-09-22',
    version: '0.0.113',
    sections: [
      {
        id: 'listen',
        label: 'Listen',
        highlights: [
          'Favorites is its own page; artists live under Discover → Artists.',
          'hearthis embeds play in-app; Finnish radio stations appear in Radio Browser.',
          'Mobile compact player and a slimmer bottom nav.',
        ],
      },
      {
        id: 'studio',
        label: 'Studio',
        highlights: [
          'Channel Designer rebuilt: backdrop, player and look panels, layout hints, and live artist-page look control.',
          'Studio → Audience is the home for tiers and Stripe; Studio subtabs sit under the Studio nav.',
          'Stream Manager no longer wipes 24/7 rotation when replacing a playlist.',
        ],
      },
      {
        id: 'settings',
        label: 'Settings',
        highlights: [
          'Settings on phones use a list/detail layout with wrapping tabs.',
          'Last.fm and ListenBrainz scrobbling via the registry.',
        ],
      },
      {
        id: 'desktop',
        label: 'Desktop',
        highlights: [
          'Independent desktop player path with pro library, Soulseek and Tahti chrome.',
          'Local library metadata survives reload.',
        ],
      },
      {
        id: 'platform',
        label: 'Platform',
        highlights: [
          'Shared ViewShell headers across Listen, Studio and Admin; TrackContextMenu on track listings.',
          'Player bar queue on the right rail; sticky notification toasts.',
        ],
      },
    ],
  },
  {
    id: '2026-09-03',
    period: 'Up to 3 Sep 2026',
    date: '2026-09-03',
    version: '0.0.23',
    sections: [
      {
        id: 'studio',
        label: 'Studio',
        highlights: [
          'Channel Designer reorganized into clear sections; visualizers have plain names.',
          'Text overlays and clickable link blocks on channel pages, plus shared cover/backdrop upload.',
          'Elements snap to a grid; share a private Stash link before a sound is public.',
        ],
      },
      {
        id: 'platform',
        label: 'Platform',
        highlights: [
          'Help Center uses tabbed categories with related guides.',
          'Admin orphan-pages hub gathers hard-to-find admin surfaces.',
          'Favourites for channels, playlists and artists; “What is Tahti” page and radio station browser.',
          'Governance for cooperative members; smoother artist subscriptions; consistent Studio/Library track listings.',
          'Faster loads and playback fixes; menus behave on tablet screens.',
        ],
      },
    ],
  },
];
