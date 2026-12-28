import type { Lang } from "./i18n";
import { strapiGet, unwrapStrapiCollection } from "./strapi";

export type PublicComment = {
  id: number;
  parentId: number | null;
  authorName: string;
  content: string;
  createdAt?: string;
  orphaned?: boolean;
};

export type CommentPage = {
  comments: PublicComment[];
  page: number;
  pages: number;
  total: number;
  closed: boolean;
};

type Result = {
  data?: unknown[];
  meta?: { closed?: boolean; pagination?: { page?: number; pageCount?: number; total?: number } };
};

// This projection also protects the browser during a rollout against the old
// response, whose records can contain moderation and contact fields.
export function publicComment(row: Partial<PublicComment>): PublicComment {
  return {
    id: Number(row.id),
    parentId: row.parentId ? Number(row.parentId) : null,
    orphaned: row.orphaned === true,
    authorName: row.authorName?.trim() || "",
    content: row.content || "",
    createdAt: row.createdAt,
  };
}

export async function readComments(articleId: number, lang: Lang, page = 1, fresh = false): Promise<CommentPage | null> {
  const result = await strapiGet<Result>(
    `/api/comments?filters[article][id][$eq]=${articleId}&lang=${lang}&fields[0]=content&fields[1]=authorName&fields[2]=createdAt&sort=createdAt:desc&pagination[pageSize]=10&pagination[page]=${page}`,
    fresh ? { cache: "no-store" } : {},
  );
  if (!Array.isArray(result?.data)) return null;
  const comments = unwrapStrapiCollection<PublicComment>(result.data).map(publicComment);
  const counts = result.meta?.pagination;
  return {
    comments, page: counts?.page || 1, pages: counts?.pageCount || 1,
    total: counts?.total ?? comments.length, closed: result.meta?.closed === true,
  };
}

export function threadRows(comments: PublicComment[]) {
  type Row = PublicComment & { depth: number; count: number; parentName?: string; end: number };
  const stack: Row[] = [];
  const rows: Row[] = [];
  // The CMS sends each thread in depth-first order. Record its interval for
  // collapse and counts without recursive DOM or extra requests per reply.
  for (const comment of comments) {
    while (stack.length && stack[stack.length - 1].id !== comment.parentId) {
      stack.pop()!.end = rows.length;
    }
    const parent = stack.at(-1);
    const row: Row = { ...comment, depth: stack.length, count: 0, end: comments.length, parentName: parent?.authorName };
    rows.push(row);
    stack.push(row);
  }
  rows.forEach((row, index) => { row.count = row.end - index - 1; });
  return rows;
}
