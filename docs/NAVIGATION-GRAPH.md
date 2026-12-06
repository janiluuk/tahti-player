# Navigation graph

Every feature in Tahti (the web app at tahti.live and the desktop app, which
runs the same app) and how you reach it. Updated 2026-12-04.

- **Solid arrows** are links you can click.
- **Dashed arrows** show where work in Studio or Admin shows up somewhere else,
  such as a published track appearing on its public page.
- **Colors** show who can open it: blue for everyone, green once signed in,
  purple for artists with a channel, red for the board.

The same graph is the first diagram on the in-app Tahti map (`/more` and
Admin → Platform → Diagnostics → Map, under Flow gallery).

```mermaid
flowchart LR
  Shell(["App shell · sidebar · top bar · mobile bottom bar + More drawer"])
  Player["Player bar · Queue rail · Full-screen player"]
  Auth["Sign in /login · Join /join · Verify · Password reset · Onboarding"]

  subgraph listen["Listen /"]
    L_Home["Home · Tahti Radio player on top · stations row · Tahti Selects · new releases"]
    L_Feed["Feed /listen/feed"]
    L_Search["Search /search · tracks by tag ?tag="]
  end

  subgraph radio["Radio (on Listen; /radio redirects to /)"]
    R_Live["Tahti Radio player · Up next · Just played · Shows · Featured"]
    R_Show["Radio show /radio/show/$channelSlug"]
    R_Station["Station /radio/station/$stationId"]
    R_Schedule["Programme /schedule"]
  end

  subgraph discover["Discover /discover"]
    D_Tabs["Discover · Feed · Events · Parties · Artists · Groups · Venues"]
    D_Event["Event /events/$eventId"]
    D_Party["Listening party /party/$id"]
    D_Group["Group /groups/$slug"]
    D_Venue["Venue /v/$slug · register /venues/register"]
  end

  subgraph public["Public pages"]
    P_Artist["Artist /u/$username"]
    P_Channel["Channel /channel/$slug"]
    P_Release["Release or collection /u/$username/c/$slug"]
    P_Track["Track /t/$id"]
    P_Smart["Smart link /r/$slug"]
    P_Sub["Subscribe /subscribe/$username"]
    P_Green["Green room /u/$username/green-room"]
    P_Chat["Channel chat /chat/$slug"]
    P_Jam["Jam /jam/$code"]
  end

  subgraph library["Library /library"]
    Lib_Tabs["Favorites · Playlists · History · Following · Files"]
    Lib_Files["Files chips: Media · Stash · Local files on desktop"]
  end

  subgraph studio["Studio /studio · artists"]
    S_Home["Home · activity · section tiles"]
    S_Music["Music: Tracks · Releases · Collections · Distribution · Editor · Groups"]
    S_Upload["Upload · Smart links · Track editor · Mastering"]
    S_Broadcast["Broadcast hub: Go live · Schedule · Shows · 24/7 · Recordings"]
    S_GoLive["Go live wizard · full-window takeover"]
    S_Community["Events · Listening parties · Venues"]
    S_Channel["Channel: Design · Radio · Visibility · Address"]
    S_Fans["Fans: Posts · Newsletter · Memberships · Store · Chat · Earnings"]
    S_Stats["Stats · Insights"]
    S_Profile["Profile: Identity · Links · Link page · Branding · Gallery and press kit"]
  end

  subgraph coop["Co-op /governance · members"]
    G_Home["Motions · Meetings · Members · History"]
    G_Talk["Discussions · Feature requests"]
    G_Docs["Guide · Documents"]
  end

  subgraph admin["Admin /admin · board"]
    A_Overview["Overview: health · queues · community stats"]
    A_Inbox["Inbox: Support · Beta · Radio · Reports · Features · Missed shows · Themes"]
    A_People["People: Users · Community"]
    A_Content["Content: News · Announcements · Selects · Top lists · Radio · Venues · Artwork · Catalog"]
    A_Coop["Co-op: Governance · AGM · Grants · Financial"]
    A_Platform["Platform: Add-ons · Languages · Vendors · Storage · Streams · Encoding queue"]
    A_Diag["Diagnostics: Logs · Orphan pages · Map"]
  end

  subgraph help["Help /help"]
    H_Articles["Articles /help/$slug"]
    H_Info["What's new · News · Status · Transparency · About · Legal"]
  end

  subgraph settings["Settings modal /settings/$section"]
    Set_Account["Account · Security · Notifications · Profile without a channel · Playback"]
    Set_App["App: General · Library on desktop · Themes · Add-ons · About"]
  end

  subgraph topbar["Top bar · signed in"]
    T_Notif["Notifications"]
    T_Msg["Messages /messages/$id"]
  end

  Shell --> listen
  Shell --> radio
  Shell --> discover
  Shell --> library
  Shell --> studio
  Shell --> coop
  Shell --> admin
  Shell --> help
  Shell --> settings
  Shell --> topbar
  Shell --> Player
  Shell --> Auth

  L_Home --> P_Track
  L_Home --> P_Release
  L_Home --> R_Live
  L_Search --> P_Track
  R_Live --> R_Show
  R_Live --> R_Station
  R_Show --> P_Channel
  D_Tabs --> D_Event
  D_Tabs --> D_Party
  D_Tabs --> D_Group
  D_Tabs --> D_Venue
  D_Tabs --> P_Artist
  P_Artist --> P_Release
  P_Artist --> P_Sub
  P_Artist --> P_Green
  P_Channel --> P_Chat
  P_Channel --> R_Schedule
  P_Release --> P_Track
  P_Track --> L_Search
  P_Track --> D_Venue
  Lib_Tabs --> Lib_Files
  Lib_Tabs --> P_Artist
  Lib_Tabs --> P_Jam
  T_Notif --> T_Msg

  S_Music --> S_Upload
  S_Broadcast --> S_GoLive
  S_Broadcast --> S_Community
  S_Fans -.-> P_Chat
  S_Upload -.->|publishes| P_Track
  S_Music -.->|publishes| P_Release
  S_Upload -.->|publishes| P_Smart
  S_Profile -.->|shapes| P_Artist
  S_Channel -.->|shapes| P_Channel
  S_Community -.->|lists on| D_Tabs
  S_GoLive -.->|goes live on| R_Live
  A_Coop -.-> G_Home
  A_Diag -.-> H_Info
  H_Articles --> H_Info
  Auth -.->|unlocks| studio
  Auth -.->|unlocks| coop

  classDef shell fill:#0a0f1e,stroke:#f0a500,color:#e8eaf6;
  classDef pub fill:#eef4ff,stroke:#3b82f6,color:#1e3a8a;
  classDef member fill:#ecfdf5,stroke:#10b981,color:#065f46;
  classDef artist fill:#f3e8ff,stroke:#9333ea,color:#6b21a8;
  classDef board fill:#fef2f2,stroke:#ef4444,color:#7f1d1d;
  class Shell,Player,Auth shell;
  class L_Home,L_Feed,L_Search,R_Live,R_Show,R_Station,R_Schedule,D_Tabs,D_Event,D_Party,D_Group,D_Venue,P_Artist,P_Channel,P_Release,P_Track,P_Smart,P_Sub,P_Green,P_Chat,P_Jam,H_Articles,H_Info,Set_App pub;
  class Lib_Tabs,Lib_Files,G_Home,G_Talk,G_Docs,Set_Account,T_Notif,T_Msg member;
  class S_Home,S_Music,S_Upload,S_Broadcast,S_GoLive,S_Community,S_Channel,S_Fans,S_Stats,S_Profile artist;
  class A_Overview,A_Inbox,A_People,A_Content,A_Coop,A_Platform,A_Diag board;
```

## Sections at a glance

| Section      | Who                                           | Where it starts                      | What's inside                                                                                              |
| ------------ | --------------------------------------------- | ------------------------------------ | ---------------------------------------------------------------------------------------------------------- |
| Listen       | Everyone                                      | `/`                                  | Home with the Tahti Radio player on top, the stations row, Tahti Selects and new releases; Feed; search by tag                               |
| Radio        | Everyone                                      | on Listen (`/radio` → `/`)           | Tahti Radio player on Listen; radio show and station pages; the public programme at `/schedule`              |
| Discover     | Everyone                                      | `/discover`                          | Tabs: Discover · Feed · Events · Parties · Artists · Groups · Venues                                       |
| Public pages | Everyone                                      | from cards, search and the player    | Artist, channel, release, track, smart link, subscribe, green room, chat, jam                              |
| Library      | Everyone (Favorites); signed in for the rest  | `/library`                           | Favorites · Playlists · History · Following · Files (Media · Stash · Local files on desktop)               |
| Studio       | Artists                                       | `/studio`                            | Home · Music · Broadcast · Channel · Fans · Stats · Profile                                                |
| Co-op        | Members                                       | `/governance`                        | Motions, meetings, members, history, discussions, feature requests, guide, documents                       |
| Admin        | Board                                         | `/admin`                             | Overview · Inbox · People · Content · Co-op · Platform (with Diagnostics)                                  |
| Help         | Everyone                                      | `/help`                              | Articles, What's new, news, status, transparency, about and legal pages                                    |
| Settings     | Everyone (signed-in sections need an account) | Settings modal, `/settings/$section` | Account · Security · Notifications · Profile · Playback; App: General · Library · Themes · Add-ons · About |
| Top bar      | Signed in                                     | every page                           | Notifications and messages                                                                                 |

## More detail

- [`packages/tahti-web/NAVIGATION-SITEMAP.md`](../packages/tahti-web/NAVIGATION-SITEMAP.md):
  every route, redirect and alias, and which chrome item covers it.
- [`packages/tahti-web/NAVIGATION-GAPS.md`](../packages/tahti-web/NAVIGATION-GAPS.md):
  pages with no way in and other navigation findings.
- [`packages/tahti-web/docs/VIEW-GUIDE.md`](../packages/tahti-web/docs/VIEW-GUIDE.md):
  screenshots of every screen.
- [`docs/DATA-FLOW.md`](./DATA-FLOW.md): what happens behind listening,
  publishing and going live.

## Keeping it current

The graph lives in
[`packages/tahti-web/src/content/featureNavigationGraph.ts`](../packages/tahti-web/src/content/featureNavigationGraph.ts).
When a section, tab or feature is added, moved or removed, change it there and
paste the same text into the block above. `flowDiagrams.test.ts` fails when the
two differ and when the graph stops parsing.
