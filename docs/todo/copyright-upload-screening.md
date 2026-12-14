# Copyright screening for uploads (tracks strict, DJ sets licensed)

**Status:** partial

Goal: music owned by other labels or artists cannot be published as a Tahti track. Every audio upload is checked before anyone else can hear it. DJ sets, which contain other people's music by design, are not blocked. They are licensed, identified and reported.

## Shipped (rights-scan, 2026-12-14)

Decided by the user: a match **holds** the track, and a track that breaks copyright is never released.

- tahti-org `feat/rights-scan`:
  - **`RightsCheck` rows.** Every new track, import, replacement audio and release track is fingerprinted and recorded: AcoustID in strict mode, so a failed lookup is an error and never reads as "no match". When `ACRCLOUD_ENABLED` and the keys are set, ACRCloud also checks three 12 s samples taken across the file. Tag clues (ISRC, label, store markers) are recorded too.
  - **`Sound.rightsState`.** A gated track (track, remix, clip, or any "set" under 15 min) stays `PROCESSING` while `CHECKING`, so it never reaches READY. A confident match (score ≥ 0.8 with a named recording) means `HELD`, and the artist is told in their language. A clean result releases the track with the usual ready notice and follower announcement.
  - **Failed lookups.** The track stays held and the ten-minute sweep scans it again; after 6 failures it waits for the board.
  - **Gates on publishing.** Releases can't be published or sent to Revelator, and a version can't be activated, while a track is held.
  - **Board review.** `GET /api/admin/rights-checks` and `POST …/:id/clear`, with a `RIGHTS_CHECK_CLEAR` audit entry.
- tahti-web:
  - Studio shows *Checking rights* and *Not released* (with help text).
  - Admin → Moderation → Rights lists held tracks, matches and clues, with 30-day counts and Release / Clear.
  - Publishing and switching versions explain a hold or a pending check, in the app language.

Not yet: the "set or track?" check across multiple identified recordings; a claim flow inside Studio (artists ask through Help → Support for now); ISRC owner lookup; Tahti's own fingerprint index and staydown list; notices and strikes; catalogue backfill; DJ-set tracklists and restrictions. The 11 EANP / Wata Igarashi beta tracks on prod are left as they are by the user's choice (2026-12-14).

## Where we were before (2026-12-14)

| Exists | Where (tahti-org) | Gap |
| --- | --- | --- |
| Chromaprint (`fpcalc`) + AcoustID lookup | `apps/worker/src/lib/track-fingerprint.ts` | Runs only for **release tracks** (`transcode-release-track.ts`). A match sends a notice and blocks nothing. Plain `Sound` uploads, SoundCloud / hearthis / Google Drive imports and versions are never fingerprinted. `fpcalc` reads only the first 120 s. |
| AcoustID key | per-user integration or `ACOUSTID_API_KEY` | Check that prod sets it. AcoustID is free only for non-commercial use, and Tahti sells fan subs and downloads. Its coverage of label electronic music is thin (crowd-sourced from MusicBrainz). |
| Live set tracklists from fingerprints | `fingerprint-tracklist.ts`, `routes/internal/broadcast-fingerprint.ts` | Live only. Uploaded DJ sets get no tracklist. |
| Content reports with `COPYRIGHT` reason | admin moderation queue | Needs an account. No rightsholder notice form, counter-notice or staydown. No strike count. |
| `SoundContentType` (`TRACK`, `REMIX`, `DJ_SET`, `LIVE`, `SHOW`, …) | `schema.prisma` | The uploader picks the type, so labelling a single track `DJ_SET` currently skips any future track rules. |
| `license` (default `ALL_RIGHTS_RESERVED`), P/C-lines on releases | Sound / Release | No record that the uploader declared they own the rights. |

## Rules

**Tracks** (`TRACK`, `REMIX`, release tracks, versions, imports): the uploader must own or control the master, and must have the rights to the composition and any samples. A confident match to someone else's recording stops the track from being published.

**DJ sets** (`DJ_SET`, `LIVE` recordings, `SHOW`): third-party music is expected. Licensing allows them, and they are covered by:
- a service licence,
- an identified tracklist for reporting,
- restrictions: no downloads, no paid access to third-party music, no export to services that will strike the org.

What is blocked here is abuse of the label: a "set" that is really one track, or a full album played straight through.

## Layers (tracks)

1. **Declaration at upload.** Every track, remix and release asks for a rights statement: "I own or control this recording and its composition, and any samples are cleared." A remix also asks for the remix permission (original label or artist, or a contest link). Store the version, time and IP with the sound (a `RightsDeclaration` row) as the legal record. Update the Terms with the repeat-infringer policy (layer 7).
2. **Hold until checked.** New audio stays private while it is scanned: a `SCANNING` state between `PROCESSING` and `READY`. The artist sees "Checking rights…". It is published automatically when the scan is clean. Embeds (`HEARTHIS_EMBED`) carry no file, so they get layers 4–5 only.
3. **Fingerprint the whole file, against several catalogues:**
   - Scan 3–5 windows across the track (start, ¼, ½, ¾, end) instead of `fpcalc`'s first 120 s, so a new intro can't hide a lifted track.
   - **Commercial content ID**: label catalogues and some tolerance to pitch and tempo changes. Candidates:
     - ACRCloud: pay per query; strong electronic and label coverage; it also scans mixes, which layer 2 of the DJ-set plan needs.
     - Audible Magic: what SoundCloud, Mixcloud and Twitch use; a contract and higher cost.
   - Run a trial on a sample of the real catalogue before signing either.
   - **AcoustID** stays as a free second opinion that gives MusicBrainz IDs.
   - **Tahti's own index.** Keep every published track's fingerprint in a self-hosted index (AcoustID's open-source `acoustid-index`, or a Postgres table of hashed sub-fingerprints). This catches re-uploads of another Tahti artist's track. It is also the **staydown list**: removed tracks stay in it, so the same file can't be re-uploaded.
4. **File and metadata signals** (cheap, catch store-bought files the fingerprint misses):
   - **Embedded tags:** ID3 `TSRC` (ISRC), `TPUB` (label), and store comments (Beatport, Traxsource, Juno, "promo only").
   - **Store-style filenames:** Beatport `12345678_Title_(Original_Mix).mp3`.
   - **ISRC owner:** ask the ISRC registrar or MusicBrainz who registered it. A different label is a strong signal.
   - **Title and artist search** in MusicBrainz, Discogs and Spotify. A release by a different artist with the same title and a similar length is flagged for review, never blocked on its own.
5. **Verified identity as an allowlist.** When the artist's channel is linked to their own Spotify, Beatport or MusicBrainz artist ID (ties into `artist-identity`), a match to *their own* catalogue passes. A matched label they have proven they belong to also passes. This is what keeps the system from flagging real artists who also release elsewhere.
6. **Decision:**
   - **Confident match** to another artist or label, not covered by layer 5: the track stays private. The artist sees what it matched and can either delete it or **claim it** with evidence: a distributor statement, a label licence, or a link to their own release page. Claims go to a board review queue. The board decides, and the decision is logged and audited.
   - **Weak match or metadata signal only:** publish, but put the track in the board queue with the evidence.
   - **Release distribution (Revelator) and the hearthis / Mixcloud exports** require a clean or board-cleared track. A distributor that receives an infringing file strikes Tahti's account, not the artist's.
   - **Paid downloads, purchase tiers and fan-sub-only tracks** also require a clean result.
7. **Notice, takedown, staydown and strikes** (EU DSA notice-and-action; Finnish Copyright Act as amended for DSM Art. 17):
   - A public rightsholder notice form that needs no account. It asks for the work, the infringing URL and a good-faith statement.
   - The track is hidden on a valid notice. The artist gets a statement of reasons and a counter-notice route. That reuses the internal complaint handling the DSA already requires.
   - Removed audio goes into the staydown index (layer 3).
   - Strikes per account: the 1st is a warning, the 2nd suspends uploads for 30 days, the 3rd closes uploads pending a board decision. Strikes expire after 12 months. This uses the existing account restrictions and the `ACCOUNT_RESTRICTED` notice.
8. **Existing catalogue backfill.** Run layers 3–4 over every published track at a low nightly rate, like the peaks and renditions backfills. Confident matches go to the board queue first. Nothing is hidden automatically until the board has reviewed the first batch, so the false-positive rate is known before anything is taken down.

## DJ sets: the different animal

1. **Licence first** (an action for the board, not code). Get Teosto (compositions) and Gramex (recordings) licences that cover webcasting and on-demand DJ mixes and live streams on tahti.live. Mixcloud works under the same kind of licences. Until the licence exists, the Terms say DJ sets are hosted under notice-and-takedown, and layers 3–4 below already apply.
2. **Identify every set.** Run the live tracklist builder (`buildTracklistFromFingerprints`) on uploaded sets too, using the mix-scan feature of the chosen content-ID provider. The tracklist feeds:
   - the usage reports the licences require,
   - artist credits on the set page,
   - search ("sets that play this track").
3. **Restrictions while a set contains third-party music:**
   - no downloads;
   - no purchase tier or fan-sub-only lock (selling someone else's recordings);
   - no hearthis export;
   - Mixcloud export stays (Mixcloud is licensed);
   - no YouTube or Twitch restream (already decided in `DECISIONS.md`).
   - The tracklist shows after a track has played, not as a skippable index. This is the usual non-interactive webcasting condition; confirm the exact terms with Teosto and Gramex.
4. **Stop people using "DJ set" to slip a track past the checks:**
   - `DJ_SET` needs at least ~20 min (`DJ_SET_MIN_DURATION_SEC` is 15 min for hearthis today).
   - It needs several distinct identified recordings.
   - One recording matched across most of the file means it is a track, and the track rules apply.
   - Consecutive full-length tracks from one release mean it is an album rip. Block it.
   - A single third-party track longer than, say, 50% of the set goes to board review.
5. **Rightsholder requests on sets** use the same notice form. A set comes down by notice, not by automatic matching.

## Data model (tahti-org)

- `SoundRightsCheck`: soundId, provider, windowsScanned, matches (JSON with provider IDs, ISRC, label, artist, confidence), signals, decision (`CLEAN | REVIEW | BLOCKED | CLEARED_BY_BOARD`), decidedBy, decidedAt.
- `RightsDeclaration`: soundId or releaseId, userId, textVersion, ip, at.
- `RightsClaim`: an artist's appeal with evidence plus the board's decision.
- `CopyrightNotice`: rightsholder, contact, work, target, status, counter-notice, and the statement of reasons sent.
- `CopyrightStrike`: userId, noticeId, expiresAt.
- `Sound.status` gains `SCANNING`.
- `Sound.rightsState` is derived for fast gating of public, download and paid access, and of distribution.
- Fingerprint index: `SoundFingerprint` (soundId, chromaprint, sub-fingerprint hashes), or an `acoustid-index` container on vimage.

## Slices (in order)

1. ~~Fingerprint every upload and record it~~. Shipped with the hold (slice 5) in rights-scan. Prod has `ACOUSTID_API_KEY` set and `fpcalc` on the worker; ACRCloud is off until the board adds keys.
2. Add the rights declaration at upload and release, plus the Terms update. (web + org)
3. Tag and filename signals: ISRC lookup and store markers.
4. Trial the content-ID provider on a sample of about 500 tracks. Pick one, then wire it in as the second provider.
5. ~~Hold and decision rules, Studio result, Admin review~~. Shipped in rights-scan, using `rightsState` instead of a new status. Left: an in-Studio claim form.
6. Gating: publishing, Revelator and version activation shipped. Left: hearthis/Mixcloud exports, paid access and downloads.
7. Build Tahti's own fingerprint index and staydown list.
8. Rightsholder notice form, counter-notice, strikes and DSA statements of reasons.
9. Back-fill the existing catalogue into the review queue.
10. DJ sets: tracklists for uploaded sets, then the "set or track?" rules, then the set restrictions.
11. Once licensed: Teosto/Gramex usage reports from the tracklists.

## Decisions needed (user / board)

- [ ] Content-ID provider and budget (ACRCloud trial first?). Commercial use of AcoustID (paid plan, or only as a second opinion).
- [x] How strict to be: hold (user, 2026-12-14).
- [ ] Legal opinion on how DSM Art. 17 applies to Tahti (small/new-service relief: under 3 years, under €10M turnover, under 5M monthly visitors) and on the Terms wording.
- [ ] Start the Teosto and Gramex licence talks for DJ sets and live streams.
- [ ] Strike thresholds and expiry.
