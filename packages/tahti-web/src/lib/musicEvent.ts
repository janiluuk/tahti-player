import { isImportedListing } from './eventSource';

/** Titles / places that usually mean a show rather than a lecture or fair. */
const MUSIC_HINT =
  /\b(music|musiikki|concert|konsertti|gig|keikka|keikat|dj\b|live\s*set|live\s*music|club|klubi|festival|festivaali|jazz|metal|punk|techno|house|trance|disco|hip[\s-]?hop|rap\b|orkesteri|orchestra|choir|kuoro|opera|ooppera|sinfonia|symphony|biisi|set\b|bileet|bailut|afterparty|rave|gigs?|keikalla|musiikkikeikka|musiikkifestivaali)\b/i;

/** City-calendar imports already run through the music keyword query; artist
 * posts need a light title/place hint so Discover defaults to shows. */
export function looksLikeMusicEvent(event: {
  title?: string | null;
  description?: string | null;
  place?: string | null;
  location?: string | null;
  importedFrom?: string | null;
}): boolean {
  if (isImportedListing(event)) {
    return true;
  }
  const haystack = [event.title, event.description, event.place, event.location]
    .filter(Boolean)
    .join(' ');
  return MUSIC_HINT.test(haystack);
}
