"use client";

import { useMemo, useRef, useState, type FormEvent } from "react";
import type { Lang } from "@/lib/i18n";
import { formatDisplayDate } from "@/lib/strapi";
import { threadRows, type CommentPage } from "@/lib/comment-threads";
import s from "./comment-threads.module.css";

const messages = {
  sr: ["Razgovor uz tekst", "Napiši komentar", "Tvoj komentar", "Odgovori", "Odgovor za", "Odustani", "Sakrij odgovore", "Prikaži odgovore", "Prijavi", "Prijavljeno", "Gost", "Prethodni komentar je uklonjen.", "Komentari su zatvoreni.", "Komentar čeka odobrenje.", "Komentar je objavljen.", "Proveri unos i da li je razgovor još otvoren.", "Pokušaj ponovo", "Previše zahteva. Pokušaj kasnije.", "Prethodna", "Sledeća", "Imejl nije javan. Komentare koji krše pravila možeš prijaviti redakciji."],
  en: ["Discussion", "Write a comment", "Your comment", "Reply", "Reply to", "Cancel", "Hide replies", "Show replies", "Report", "Reported", "Guest", "Original comment removed.", "Comments are closed.", "Awaiting approval.", "Comment published.", "Check your entry and whether this thread is still open.", "Try again", "Too many requests. Try later.", "Previous", "Next", "Your email stays private. You can report a comment to the editors."],
  tr: ["Tartışma", "Yorum yaz", "Yorumunuz", "Yanıtla", "Yanıtlanan", "Vazgeç", "Yanıtları gizle", "Yanıtları göster", "Bildir", "Bildirildi", "Misafir", "Önceki yorum kaldırıldı.", "Yorumlar kapalı.", "Onay bekleniyor.", "Yorum yayımlandı.", "Girdinizi ve yorumların açık olup olmadığını kontrol edin.", "Tekrar dene", "Çok fazla istek. Daha sonra deneyin.", "Önceki", "Sonraki", "E-postanız gizlidir. Yorumu editörlere bildirebilirsiniz."],
  fr: ["Discussion", "Écrire un commentaire", "Votre commentaire", "Répondre", "Réponse à", "Annuler", "Masquer les réponses", "Voir les réponses", "Signaler", "Signalé", "Visiteur", "Commentaire précédent supprimé.", "Les commentaires sont fermés.", "En attente de validation.", "Commentaire publié.", "Vérifiez votre saisie et si la discussion est encore ouverte.", "Réessayer", "Trop de requêtes. Réessayez plus tard.", "Précédent", "Suivant", "Votre adresse reste privée. Vous pouvez signaler un commentaire à la rédaction."],
  de: ["Diskussion", "Kommentar schreiben", "Ihr Kommentar", "Antworten", "Antwort an", "Abbrechen", "Antworten ausblenden", "Antworten anzeigen", "Melden", "Gemeldet", "Gast", "Vorheriger Kommentar entfernt.", "Kommentare sind geschlossen.", "Wartet auf Freigabe.", "Kommentar veröffentlicht.", "Bitte prüfen Sie Ihre Eingabe und ob der Beitrag noch offen ist.", "Erneut versuchen", "Zu viele Anfragen. Versuchen Sie es später.", "Zurück", "Weiter", "Ihre E-Mail-Adresse bleibt privat. Kommentare können der Redaktion gemeldet werden."],
  es: ["Conversación", "Escribir un comentario", "Tu comentario", "Responder", "Respuesta a", "Cancelar", "Ocultar respuestas", "Ver respuestas", "Denunciar", "Denunciado", "Invitado", "Comentario anterior eliminado.", "Los comentarios están cerrados.", "Pendiente de aprobación.", "Comentario publicado.", "Comprueba los datos y si la conversación sigue abierta.", "Reintentar", "Demasiadas solicitudes. Inténtalo más tarde.", "Anterior", "Siguiente", "Tu correo es privado. Puedes denunciar comentarios a la redacción."],
  el: ["Συζήτηση", "Γράψτε σχόλιο", "Το σχόλιό σας", "Απάντηση", "Απάντηση στον χρήστη", "Ακύρωση", "Απόκρυψη απαντήσεων", "Εμφάνιση απαντήσεων", "Αναφορά", "Αναφέρθηκε", "Επισκέπτης", "Το προηγούμενο σχόλιο αφαιρέθηκε.", "Τα σχόλια είναι κλειστά.", "Αναμένεται έγκριση.", "Το σχόλιο δημοσιεύτηκε.", "Ελέγξτε τα στοιχεία και αν η συζήτηση παραμένει ανοιχτή.", "Δοκιμάστε ξανά", "Πολλά αιτήματα. Δοκιμάστε αργότερα.", "Προηγούμενο", "Επόμενο", "Το email σας δεν δημοσιεύεται. Μπορείτε να αναφέρετε σχόλια στη σύνταξη."],
  ar: ["نقاش حول المقال", "اكتب تعليقًا", "تعليقك", "رد", "رد على", "إلغاء", "إخفاء الردود", "عرض الردود", "إبلاغ", "تم الإبلاغ", "ضيف", "تم حذف التعليق الأصلي.", "التعليقات مغلقة.", "التعليق بانتظار الموافقة.", "نُشر التعليق.", "تحقق من البيانات وأن النقاش ما زال مفتوحًا.", "حاول مجددًا", "طلبات كثيرة. حاول لاحقًا.", "السابق", "التالي", "بريدك الإلكتروني غير معلن. يمكنك إبلاغ هيئة التحرير عن أي تعليق."],
} satisfies Record<Lang, string[]>;

type Props = {
  articleId: number; slug: string; lang: Lang; initial: CommentPage | null; closed: boolean;
  labels: { title: string; name: string; email: string; submit: string; placeholder: string };
};

export function CommentThreads({ articleId, slug, lang, initial, closed, labels }: Props) {
  const [data, setData] = useState(initial);
  const [open, setOpen] = useState<number | null>(null);
  const [collapsed, setCollapsed] = useState<Set<number>>(new Set());
  const [reported, setReported] = useState<Set<number>>(new Set());
  const [notice, setNotice] = useState("");
  const [failure, setFailure] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [retry, setRetry] = useState<number | null>(initial ? null : 1);
  const [tag, write, your, reply, to, cancel, hide, show, report, flagged, guest, removed, locked, pending, sent, invalid, again, limit, prev, next, info] = messages[lang];
  const list = useMemo(() => threadRows(data?.comments || []), [data]);
  const mainField = useRef<HTMLTextAreaElement>(null);
  const isClosed = data?.closed || closed;
  const current = data?.page || 1;

  const refresh = async (page: number) => {
    setBusy(true);
    try {
      const result = await fetch("/api/comments?" + new URLSearchParams({ article: String(articleId), page: String(page), lang }), { cache: "no-store" });
      if (!result.ok) throw new Error();
      const updated: CommentPage = await result.json();
      setData(updated);
      setRetry(null);
      setCollapsed(new Set());
      if (page !== current) document.getElementById("comments")?.scrollIntoView({ block: "start" });
    } catch { setRetry(page); }
    finally { setBusy(false); }
  };
  const submit = async (form: FormData, owner: number, source?: HTMLFormElement) => {
    if (busy) return;
    setFailure(null);
    setNotice("");
    setBusy(true);
    try {
      const response = await fetch("/api/comments", { method: "POST", body: form, headers: { Accept: "application/json" } });
      if (!response.ok) throw new Error(response.status === 429 ? limit : invalid);
      const result = await response.json();
      if (result.status === "reported") {
        setReported(prev => new Set(prev).add(owner));
        return;
      }
      source?.reset();
      if (owner) setOpen(null);
      setNotice(result.status === "pending" ? pending : sent);
      if (result.status === "approved") await refresh(owner ? current : 1);
    } catch (error) {
      setFailure(owner);
      setNotice(error instanceof Error && [limit, invalid].includes(error.message) ? error.message : again);
    } finally { setBusy(false); }
  };
  function onSubmit(e: FormEvent<HTMLFormElement>, owner: number) {
    e.preventDefault();
    void submit(new FormData(e.currentTarget), owner, e.currentTarget);
  }
  function flag(id: number) {
    const form = new FormData();
    form.set("slug", slug); form.set("lang", lang); form.set("report", String(id));
    void submit(form, id);
  }
  function composer(owner = 0, person?: string) {
    return <form className={s.form} action="/api/comments" method="post" onSubmit={event => onSubmit(event, owner)}>
      <input type="hidden" name="slug" value={slug} />
      <input type="hidden" name="lang" value={lang} />
      <input type="hidden" name="returnTo" value={"/" + lang + "/a/" + slug + "#comments"} />
      {owner > 0 && <input type="hidden" name="parent" value={owner} />}
      <div className="comment-form__honeypot" aria-hidden="true">
        <label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label>
      </div>
      <div className={s.respond}>
        <label htmlFor={"compose-" + owner}>{person ? <>{to} <bdi>{person}</bdi></> : your}</label>
        {owner > 0 && <button type="button" disabled={busy} onClick={() => {
          setOpen(null); document.getElementById("reply-" + owner)?.focus();
        }}>{cancel}</button>}
      </div>
      <textarea id={"compose-" + owner} ref={owner ? undefined : mainField} name="content" required minLength={2} maxLength={2000} rows={4}
        placeholder={labels.placeholder} aria-label={labels.placeholder} dir="auto" />
      <div className={s.identity}>
        <input name="authorName" placeholder={labels.name} aria-label={labels.name} autoComplete="name" maxLength={80} dir="auto" />
        <input type="email" name="authorEmail" placeholder={labels.email} aria-label={labels.email} autoComplete="email" maxLength={160} />
      </div>
      <div className={s.action}>
        <small>{info}</small>
        <button className={s.post} type="submit" disabled={busy}>{labels.submit} <span aria-hidden="true">→</span></button>
      </div>
      {failure === owner && <p role="alert">{notice}</p>}
    </form>;
  }

  let skip = 0;
  return <section className={s.discussion} id="comments" aria-labelledby="comment-title">
    <div className={s.tag}>{tag}</div>
    <div className={s.heading}>
      <h2 id="comment-title">{labels.title} <sup>{data?.total ?? ""}</sup></h2>
      {!isClosed && <button type="button" onClick={() => mainField.current?.focus()}>{write}<span aria-hidden="true">→</span></button>}
    </div>
    <div className={s.status} role="status">{isClosed ? locked : failure === null ? notice : null}</div>
    {retry && <button type="button" disabled={busy} onClick={() => void refresh(retry)}>{again}</button>}
    <div className={s.grid} aria-busy={busy}>
      <div>
        {list.map((comment, index) => {
          if (index < skip) return null;
          const { id, depth, count } = comment;
          const person = comment.authorName || guest;
          const hidden = collapsed.has(id);
          if (hidden) skip = comment.end;
          return <article id={"msg-" + id} key={id} className={s.entry} data-level={Math.min(2, depth)}>
            <div className={s.byline}>
              <i aria-hidden="true">{Array.from(person)[0]?.toUpperCase()}</i>
              <div><h3 dir="auto">{person}</h3>
                <small>{formatDisplayDate(comment.createdAt, lang)}
                  {comment.parentId ? <> · {to} <bdi>{comment.parentName || guest}</bdi></> : comment.orphaned ? " · " + removed : null}
                </small>
              </div>
            </div>
            <p dir="auto">{comment.content}</p>
            <div className={s.links}>
              {!isClosed && <button id={"reply-" + id} type="button" aria-expanded={open === id} disabled={busy}
                aria-label={reply + " · " + person} onClick={() => {
                  setOpen(id); requestAnimationFrame(() => document.getElementById("compose-" + id)?.focus());
                }}><span aria-hidden="true">↶</span>{reply}</button>}
              {count > 0 && <button type="button" aria-expanded={!hidden} onClick={() => {
                const next = new Set(collapsed);
                if (hidden) next.delete(id); else next.add(id);
                setCollapsed(next);
              }}>{hidden ? show : hide} ({count}) <span aria-hidden="true">{hidden ? "+" : "−"}</span></button>}
              <button type="button" disabled={busy || reported.has(id)} onClick={() => flag(id)}>{reported.has(id) ? flagged : report}</button>
            </div>
            {open === id && !isClosed ? composer(id, person) : failure === id ? <p role="alert">{notice}</p> : null}
          </article>;
        })}
        {data && data.pages > 1 && <nav className={s.links} aria-label={labels.title}>
          <button type="button" disabled={busy || current === 1} onClick={() => void refresh(current - 1)}>{prev}</button>
          <span>{current} / {data.pages}</span>
          <button type="button" disabled={busy || current === data.pages} onClick={() => void refresh(current + 1)}>{next}</button>
        </nav>}
      </div>
      {!isClosed && composer()}
    </div>
  </section>;
}
