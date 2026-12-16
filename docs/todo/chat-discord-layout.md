# Chat: Discord-style layout (channel tabs + user list)

**Status:** partial

## Shipped

- Compact "Join" button: icon plus "Join" (accessible name stays "Join chat").
- In-panel Chat and Fan room tabs (`role="tablist"`), replacing the old Fan room button.
- "In chat" column on the right of the message log: `GET /api/channels/:slug/chat-members` (tahti-org, PR [#1298](https://github.com/janiluuk/tahti-org/pull/1298)) returns the handles connected right now, owner and moderators first. Fingerprints never leave the server.
- The Chat page already had channel tabs across the top (`ChatView` `chat-room-tabs`), so channel tabs were not new.

## Left to do

1. **Multiple rooms inside one channel.** Each channel still has one public room and one fan room. A real room list needs a sibling contract and a product call.
2. **Mobile.** The member column is hidden below `sm`; decide whether it should move into a sheet.

## Notes

- Deploy tahti-org before tahti-web so the member list has data; before that it shows "Nobody in chat yet".
- Existing tests query `Join chat` by role name; keep the aria-label when changing the button.
