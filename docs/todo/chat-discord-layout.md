# Chat: Discord-style layout (channel tabs + user list)

**Status:** partial

## Ask

- Make the "Join chat" control much smaller: an icon plus "Join". Done in `ChannelChatPanel.tsx` (accessible name stays "Join chat").
- Show a Discord-like chat view: tabs for different channels, and a user list on the right.

## Left to do

1. **Channel tabs.** Today each channel has one public chat room (`channel:<slug>`). The only second room is the fan room (`FanChatRoom`, `canJoinFanChat`). Decide the room model: fixed tabs (Chat, Fan room) or real multiple rooms per channel. Real rooms need a room list from `../tahti-org` (no invented DTOs).
2. **User list on the right.** `fetchChannelPresence` returns only a count (`ChatListeningNow`). A named member list needs a sibling API contract (who is online, role, badges) in `../tahti-org`, plus privacy review (handles only, no emails).
3. **Layout.** Rail/desktop: tabs above the message log, member list in a right column that collapses under `compact` / mobile. Storybook first (`ChannelChatPanel.stories.tsx`), then tests.
4. **i18n.** New strings in `en_US.json` and `fi_FI.json` (`channelChatPanel*`).

## Notes

- Decision needed from the owner: fixed tabs first (no backend change), or wait for multi-room support.
- Existing tests query `Join chat` by role name; keep the aria-label when changing the button.
