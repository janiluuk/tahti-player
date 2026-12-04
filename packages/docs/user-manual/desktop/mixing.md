---
description: Key notation, mixable tracks, tempo corrections, and a Prepare playlist for the music on your computer.
---

# Mixing your local library

**Library → Local files** in the desktop app can show keys the way a DJ reads them, find tracks that sit next to the one you are playing, and keep a short list for the next set. Analyse the library first (BPM, key, and loudness) so these tools have something to read.

{% hint style="info" %}
These tools belong to the desktop app. In the browser, **Library → Local files** only lists files you pick for that session, and it does not analyse BPM or key.
{% endhint %}

## DJ settings

Above the track list, the disc icon opens **DJ settings**.

<figure><img src="../../.gitbook/assets/desktop-dj-settings.png" alt="DJ settings with key notation set to Camelot, tempo range ±6 percent, and half and double tempo on"><figcaption><p>DJ settings above the track list</p></figcaption></figure>

**Key notation** chooses how a key is written in the track list, in track details, in **Mixes well with**, and in a smart-playlist key rule:

| Setting | How A minor looks |
| --- | --- |
| Musical (Am) | Am |
| Camelot (8A) | 8A |
| Open Key (1m) | 1m |

The key is stored once. Changing the setting only changes the label. The same choice follows you onto a track page's **Key** row.

**Tempo range for mixable tracks** is how far another track's BPM may sit from the one you are looking at: **±3%**, **±6%** (the starting choice), or **±8%**.

**Count half and double tempo** is on to start with. A 70 BPM track can then match a 140 BPM one. Turn it off when you only want the printed tempo.

## The Key column

<figure><img src="../../.gitbook/assets/desktop-dj-catalog.png" alt="Local files track list with a Key column. Each key has a coloured dot: 8A blue, 9A purple, 7A teal"><figcaption><p>The Key column. Neighbouring keys use neighbouring colours.</p></figcaption></figure>

A key the app can read has a colour dot. The colour follows that key's place on the wheel, twelve steps around the circle, so keys that mix look close in colour. Hover a cell to see the key as it is stored.

A value the app cannot read (for example a word that is not a key) is shown as typed, with no dot. An empty key shows an em dash.

## Mixes well with

Open a track with **I**, or **Details** on the row. **Mixes well with** lists other tracks in your library that fit.

<figure><img src="../../.gitbook/assets/desktop-mixes-well-with.png" alt="Mixes well with listing tracks in the same key, one step up or down the wheel, the relative major, and a half-tempo match"><figcaption><p>Mixes well with, for a track in 8A at 128 BPM</p></figcaption></figure>

A match can be:

- the **same key**
- **one step** either way on the wheel
- the **relative major or minor**

When the track has a BPM, the match also has to fall inside the tempo range from DJ settings. With **Count half and double tempo** on, a track at half or double that BPM counts too.

The section needs a BPM or a readable key. If both are missing, it asks you to analyse the track or set them first. If nothing in the library fits, widen the tempo range or analyse more tracks.

Each row shows the key in your notation, the BPM, how far the tempo sits (including **half tempo** or **double tempo**), and the relationship: **Same key**, **One up the wheel**, **One down the wheel**, or **Relative major/minor**. From the row you can play the track, press **Queue**, or add it to Prepare.

## Correct the BPM and the key

In the same details panel, **Analysis** shows the estimate. Estimates can be half or double the tempo you hear, or the relative major or minor. **Your BPM** and **Your key** are yours.

<figure><img src="../../.gitbook/assets/desktop-bpm-tools.png" alt="Analysis panel with Tap, half tempo, and double tempo. Your BPM is 128, twice the 64 BPM estimate"><figcaption><p>Tap, half, and double. Saving keeps your number through the next analysis.</p></figcaption></figure>

**Tap** along with the beat. A couple of taps sets a BPM. Wait about two seconds and the next tap starts a new count. The result has to land between 40 and 300.

**½×** and **2×** halve or double the number in **Your BPM**, and they stay inside 40–300. If halving or doubling would leave that range, that button does nothing.

Leave **Your BPM** blank, or type **0**, and save to clear a BPM you set earlier.

**Your key** accepts a musical name (Am, F#, Bbm), a Camelot code (8A), or an Open Key code (1m). Anything else shows **Use a key like Am, F#, Bbm, 8A or 1m.** and **Save correction** stays off. The same check applies to **Filters → Key (e.g. Am, F#, 8A)**: unknown text blocks **Apply**. An empty key filter is fine.

A smart-playlist key rule uses a menu that follows **Key notation**. With Camelot selected, an option reads **8A · A minor**.

**Save correction** keeps your BPM and key. Analysing the file again does not overwrite them. A saved BPM is marked **your correction**. **Undo** on the confirmation puts the previous correction back.

## Energy

Analysis also rates each track's **Energy** from 1 (calm) to 10 (intense), from how loud it is, how often new sounds start, and how much of it sits above the bass. It is an estimate made by this app: compare it between your own tracks, not with the energy number another program shows. **Energy** is a column you can turn on in the table settings and sort by, and a smart-playlist rule (**Energy (1-10)** is at least 7, for example). Tracks analysed before this version show no energy until you analyse them again.

## Beatgrid

Analysis places a beatgrid: the tempo from **BPM** and the **First beat**, in seconds from the start. The waveform in the details panel draws a line on every bar, with the first beat stronger. If the lines sit off the kicks, type **Your first beat (s)**, or play the track, pause on the first beat and press **Use playhead**, then **Save beatgrid**. Leave it blank and save to go back to the estimate. **Undo** on the confirmation puts the previous value back, and analysing again never overwrites yours. A wrong BPM gives a wrong grid, so correct the BPM first.

## Hot cues

Each track has eight hot cues, **A** to **H**, in the details panel under the waveform. Play the track, and **Set** on an empty slot marks the current position. A set cue shows its letter and time and a coloured line on the waveform; click it to jump there. If the track is not playing, it starts and then jumps. The cross clears a cue, and **Undo** on the confirmation brings it back. Hot cues are stored in your library on this computer and travel with a library backup. Importing a Rekordbox, Traktor, Serato or Engine DJ library, or playlist files from those programs (M3U, PLS, Rekordbox XML, Traktor .nml, VirtualDJ, Engine DJ m.db), in Settings → Library brings in its hot cues on pads A-H, but only into empty pads: a cue you set here is never replaced.

## Memory cues and loops

Below the hot cues, **Memory cues and loops** lists any number of marked positions and saved loops. Click one to jump there (the track starts if it is not playing). A loop shows its start and end; the loop button beside it plays that stretch over and over until you press it again, seek outside the loop or play another track. **Add memory cue** marks the current position while the track plays, and the cross removes a cue with **Undo** on the confirmation. Importing a Rekordbox, Traktor, Serato or Engine DJ library, or those playlist files, brings in its memory cues and saved loops too, including loops on pads; importing the same collection again adds no copies. They are stored in your library on this computer and travel with a library backup.

## The Prepare playlist

**P**, once the track list has focus, adds the focused track to a local playlist named **Prepare**. If the focused track is part of a larger selection, **P** adds the whole selection. The details panel has **Add to Prepare**, and so does each row under **Mixes well with**.

<figure><img src="../../.gitbook/assets/desktop-prepare.png" alt="Track details with an Add to Prepare button next to Play and Add to queue"><figcaption><p>Add to Prepare from the track details</p></figcaption></figure>

The first time, the app creates **Prepare**. Tracks already on that playlist are left where they are. A confirmation says how many tracks were added, and whether the playlist is new.

The keyboard list (the keyboard icon above the table) includes **P**. See [Keyboard shortcuts](../reference/keyboard-shortcuts.md).

## Resume the last session

**Library tools → History** lists local listens on this computer, newest first. Each row shows when you played it in ordinary language (a few minutes ago, yesterday, or a short date). A listen counts after 30 seconds of a local track. This list is separate from [Listening history](../listening/history.md), which is the plays kept for your account.

The play icon is **Resume**. It plays the newest run of those listens, oldest first. A gap longer than 60 minutes ends the session, so an earlier listen stays in the full list and is not part of Resume. A track whose file is gone is skipped. If none of the session can be played, the app says so. The trash icon is **Clear history**, and it asks before deleting the list.
