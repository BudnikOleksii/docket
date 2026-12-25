import type { MergedPullRequest } from './github-gateway';
import type { CommentList } from './github-response.schema';

export const prepareCommentList = (commentList: CommentList): MergedPullRequest['commentList'] =>
  commentList.map((comment) => ({
    id: comment.id,
    authorLogin: comment.user?.login ?? null,
    createdAt: comment.created_at,
    body: comment.body,
  }));
