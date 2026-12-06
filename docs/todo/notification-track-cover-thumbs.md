# Notification track cover thumbnails

**Status:** blocked

Web side shipped in 0.0.571: inbox (`NotificationsView`), account-menu
`NotificationsPopover`, and `showNotificationToast` show `MediaArtwork` for
track / release notification types. Optional `imageUrl` on
`TahtiNotification` is used when present; otherwise default artwork via
`seed` (track / release id from `url`, else notification id). Mock + Storybook
cover the with-URL and default-art states.

The API does not return `imageUrl` yet (`NotificationSchema` /
`NOTIFICATION_SELECT` / Prisma `Notification` have no image field), so live
rows use default artwork until tahti-org is extended. Blocked on approval to
edit `../tahti-org`.

## Plan (tahti-org)

- [ ] `NotificationSchema`: optional nullable `imageUrl` (same pattern as
      session `ipAddress` / `countryCode`).
- [ ] Prisma `Notification.imageUrl String?` + migration, **or** resolve at
      read time from `/t/:id` / `/r/:slug` (denormalise on create is simpler
      and survives deleted sounds).
- [ ] Populate when creating track/release notices (`NEW_TRACK`, `NEW_LIKE`,
      `NEW_REPOST`, `TRACK_SHARED`, `PLAYLIST_TRACK_ADDED`, `NEW_RELEASE`,
      listening-party types, radio / Selects / board-edit, etc.) from
      `Sound.bannerUrl` / release artwork (prefer a 256–640 thumb when
      renditions exist).
- [ ] `GET /api/me/notifications` select + map includes `imageUrl`.

## Done when

A real NEW_TRACK / NEW_LIKE on tahti.live shows the track’s cover in the
inbox and toast, not only the default artwork.
