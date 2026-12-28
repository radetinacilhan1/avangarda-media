"use client";

import { useState } from "react";

import type { Lang } from "@/lib/i18n";
import s from "./footer.module.css";

const messages = {
  sr:["Prijava je primljena.","Prijava trenutno nije dostupna."],en:["Signup received.","Signup is currently unavailable."],
  fr:["Demande reçue.","Inscription momentanément indisponible."],es:["Solicitud recibida.","Suscripción no disponible por ahora."],
  el:["Η αίτηση ελήφθη.","Η εγγραφή δεν είναι διαθέσιμη."],de:["Anmeldung erhalten.","Anmeldung derzeit nicht möglich."],
  ar:["تم استلام الطلب.","التسجيل غير متاح حاليًا."],tr:["Talep alındı.","Kayıt şu anda kullanılamıyor."]
};
export function FooterNewsletterForm({ placeholder, buttonLabel, lang }: { placeholder: string; buttonLabel: string; lang: Lang }) {
  const [state, setState] = useState<"idle"|"sending"|"ok"|"failed">("idle");
  return (
    <form className={s.form} method="post" action="/api/newsletter" aria-busy={state==="sending"}
      onSubmit={async event => {
        event.preventDefault();
        if (state==="sending") return;
        const form = event.currentTarget;
        const email = new FormData(form).get("email");
        setState("sending");
        try {
          const response = await fetch("/api/newsletter", {
            method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({ email,lang })
          });
          if (!response.ok || !(await response.json()).ok) throw new Error();
          form.reset();
          setState("ok");
        } catch {
          setState("failed");
        }
      }}>
      <div>
        <input type="email" name="email" required maxLength={254} placeholder={placeholder} aria-label={placeholder}
          autoComplete="email" readOnly={state==="sending"} onChange={()=>setState("idle")}/>
        <button type="submit" disabled={state==="sending"}>{buttonLabel} {state==="sending"?"…":lang==="ar"?"←":"→"}</button>
      </div>
      <small role="status">{state==="ok"? messages[lang][0]:state==="failed"?messages[lang][1]:""}</small>
    </form>
  );
}
