# Events: link performers to their artist pages

**Status:** open

Requested 2026-12-12: an event can link to the artist pages of the people
playing it, on Tahti when they have one, or elsewhere (their own site,
Bandcamp, SoundCloud, Spotify…).

- Artist-posted events already have participants (`ArtistEventParticipant`,
  Tahti accounts only). Add outside links per performer (name + URL) for
  people without a Tahti account.
- Imported listings: match lineup names (Konekellari `lineup`, Klubitus
  description lines) to Tahti artists by exact display name / username and
  link them; never guess on a fuzzy match.
- Event page shows a Lineup block: Tahti artists link to their profile,
  others to their outside link, plain name when neither is known.
- Never show an email as a performer name.
