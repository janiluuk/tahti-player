# Group cover: standard image uploader / cropper

**Status:** open

Requested 2026-12-04: when creating (and editing) a group, use the same
crop-and-upload flow as playlist covers instead of a Cover image URL field.

## Plan

- [x] Org: `POST /api/me/groups/:slug/cover/{prepare,complete,from-url}` for
  owners/admins; also sync `artistGroup` when a linked collection cover uploads
- [x] Web: create form + settings replace URL input with FilePicker + crop
- [ ] PR + merge both repos; fold this file

## Done when

Create and settings no longer show a cover URL field; crop-upload works on
mock and against the API.
