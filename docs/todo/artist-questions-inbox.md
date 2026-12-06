# Artist questions and comments inbox

**Status:** open

## Ask (user, 2026-12-07)

When someone writes a comment that is a question to the artist, show it in a
separate tab in the artist dashboard (Studio), so the artist sees new comments
and questions from other users. Support answering in a thread.

## Plan

1. Find where comments live (track comments, channel comments, event comments)
   and whether tahti-org already has an artist-side "comments on my stuff"
   endpoint and threaded replies (`parentId`).
2. Question detection: a comment ending in `?` or addressed to the artist; let
   the commenter mark "Question for the artist" so it is not a guess.
3. Studio → Fans (or Home) tab "Comments & questions": new since last visit,
   questions first, unread count on the tab.
4. Reply in thread from that tab; the reply shows under the comment on the
   public page and notifies the asker.
5. Needs tahti-org work (endpoint + reply notice) before the UI is real.
