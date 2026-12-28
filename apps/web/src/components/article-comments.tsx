import { readComments } from "@/lib/comment-threads";
import type { Lang } from "@/lib/i18n";
import { getDictionary } from "@/lib/i18n";
import { CommentThreads } from "./comment-threads";

type Props = { articleId: number | string; slug: string; lang: Lang; closed?: boolean };

export async function ArticleComments({ articleId, slug, lang, closed = false }: Props) {
  const t = getDictionary(lang);
  // A transient discussion outage must not truncate or replace an article.
  const initial = await readComments(Number(articleId), lang).catch(error => {
    if (error && typeof error === "object" && "digest" in error) throw error;
    return null;
  });
  return <CommentThreads key={lang + "/" + slug} articleId={Number(articleId)} slug={slug} lang={lang}
    initial={initial} closed={closed}
    labels={{ title: t.commentsTitle, name: t.commentName, email: t.commentEmail, submit: t.sendComment, placeholder: t.commentPlaceholder }} />;
}
