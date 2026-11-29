# UX review leftovers

**Status:** open

What the 2026-11-29 UX review follow-ups (0.0.499, see HISTORY) left open or decided on the way. Each needs a product call or a tahti-org change.

## Product calls

- [ ] **Favorites → Channels vs Following** in Library: the same channels show in both. Proposal: merge Favorites → Channels into Following.
- [ ] **Following list on the artist page**: the header now shows followers, tracks and plays only, so nothing opens the "Following" list any more (the dialog still supports it). Bring it back somewhere or drop it.
- [ ] **Event host link**: the event page no longer links the host's name to their channel (it was on the removed summary card). `ViewShell` subtitle is plain text; add a link there if wanted.
- [ ] **12 h clock in English**: the shared schedule formatter follows the language, so English shows "6:00 PM" and Finnish "18.00"; party times no longer show the zone name. 24 h everywhere is a one-line change in `formatScheduleClock` (`src/lib/scheduleTime.ts`).
- [ ] **Studio Go live icon on Studio home** is hidden while off air, so its menu (booking calendar, 24/7 rotation) is not reachable from Studio home then.
- [ ] **"Sounds" left in Studio Tracks**: search placeholder, empty/error states, bulk edit and toasts still say sounds.
- [ ] **Listen → History** duplicates Library → History.
- [ ] **Admin Diagnostics description** ("Logs, orphan pages, and the screen atlas.") does not mention the test notification that moved there.

## tahti-org

- [ ] `GET /api/admin/users` (`apps/api/src/routes/admin/users.ts`): select `avatarUrl` and add `avatarUrl: z.string().nullable()` to the item in `AdminUserListResponseSchema` (`packages/shared/src/dto/responses/admin.ts`), so Admin → People rows show real avatars (the web already reads `avatarUrl`; only the mock has it today).
