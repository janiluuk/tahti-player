import type { TrackComment } from '../api/types';

export type CommentThread = { comment: TrackComment; replies: TrackComment[] };

/** Top-level comments in order, each with its replies (oldest first). A
 * reply whose comment is not in the list is shown on its own. */
export function threadComments(
  comments: readonly TrackComment[],
): CommentThread[] {
  const ids = new Set(comments.map((comment) => comment.id));
  const replies = new Map<string, TrackComment[]>();
  const threads: CommentThread[] = [];
  for (const comment of comments) {
    if (comment.parentId && ids.has(comment.parentId)) {
      const list = replies.get(comment.parentId) ?? [];
      list.push(comment);
      replies.set(comment.parentId, list);
    }
  }
  for (const comment of comments) {
    if (!comment.parentId || !ids.has(comment.parentId)) {
      threads.push({ comment, replies: replies.get(comment.id) ?? [] });
    }
  }
  return threads;
}
