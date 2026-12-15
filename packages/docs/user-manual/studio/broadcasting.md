---
description: Go live from OBS, Mixxx, Traktor or a phone, mirror to other platforms, invite guests, and keep recordings.
---

# Broadcasting

Everything for going live is under **Studio → Broadcast**. Its pages, in the row of links under the Studio tabs: **Go live**, **Schedule** (broadcasts, events and listening parties), **Shows** and **Channel** (with your 24/7 **Radio**). **Go live** has the tabs **Prep**, **Credentials**, **Recording**, **Destinations** and **Green room**.

The **Channel manager** at the top of **Studio → Broadcast** shows your channel's live status and its rotation (what plays while you're offline), with the stream controls.

## Before you start (Prep)

The checklist shows what's ready: show title, stream credentials and the encoder signal. **Confirm show info** sets what listeners see: show name, tagline, type, visibility and whether it's an episode of a series.

## Connect your software (Credentials)

Pick your app at the top of **Connect broadcasting software**: **OBS**, **Traktor** or **Other app**. Tahti remembers the pick and shows only the fields that app asks for, with numbered steps.

- **OBS, Streamlabs, Larix (RTMP):** copy **Server** and **Stream key**. In OBS: Settings → Stream → Service *Custom*, paste both, Apply. Use 128–192 kbps AAC audio. **Ready-made OBS setup** downloads a scene preset with your server and key filled in. Tahti carries your sound; the OBS picture stays in OBS.
- **Traktor:** copy **Address**, **Port**, **Mount path** and **Password** into Preferences → Broadcasting → Server Settings. Set Format to Ogg Vorbis, 44100 Hz, 192 kbps or higher, then click the broadcast (antenna) button in the Audio Recorder panel.
- **Mixxx, butt and other Icecast apps:** choose **Other app** and paste **Server**, **Mount** and **Password** into the app's Icecast 2 settings.
- You can replace your stream key or Icecast password here if it leaks.

Start streaming in your app; your channel shows **Live** when the signal arrives.

## Mirror to other platforms (Destinations)

Stream once to Tahti and let Tahti forward it to YouTube, Twitch, Facebook, Kick, Mixcloud and other RTMP destinations. Add their keys here; don't also point your software at them directly. Defaults live in **Settings → Broadcast → Multistream**.

Tick each destination that should get this broadcast. Leave **Remember my choices for next broadcasts** on to keep the ticks for next time, or turn it off to use them for this broadcast only: they go back to how they were when it ends. The **Go live** confirmation names every platform the broadcast also goes to. Destinations get your sound with your show artwork and title as the picture, so audio-only apps like Traktor can stream to YouTube and Twitch too.

## Guests (Green room)

Open the green room, invite guests, see who's joined and remove anyone.

## Recordings

With recording on, finished broadcasts appear under **Library → Recordings**, where you can publish them as tracks. Defaults for recording and publishing are in **Settings → Broadcast**.

## Limits

Free artists get about one hour of live time a week; Tahti ry members have no limit. The **Prep** tab shows how much you have left.
