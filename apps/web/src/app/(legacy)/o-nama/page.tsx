import type { Metadata } from "next";

import { AboutPortraits, TeamPhoto } from "@/components/about-team-carousel";
import styles from "@/components/about-newsroom.module.css";
import { fetchImpressumOverview, type ImpressumEntry } from "@/lib/impressum";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { fetchAboutPageData } from "@/lib/about";
import { getDictionary, type Lang, resolveLang, withLang } from "@/lib/i18n";
import { buildPageTitle, buildSeoMetadata } from "@/lib/seo";

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}): Promise<Metadata> {
  const lang = resolveLang(searchParams.lang);
  const about = await fetchAboutPageData(lang);

  return buildSeoMetadata({
    lang,
    pathname: "/o-nama",
    title: buildPageTitle(about.label),
    description: about.intro,
  });
}

const aboutLabels: Record<Lang, [string, string, string, string, string]> = {
  sr: ["Činjenice nemaju obavezu da budu patriotske.", "Biografija", "Platforma i kontakt", "Registracija, urednička odgovornost i autorska prava", "Otvori ceo impresum"],
  en: ["Facts have no obligation to be patriotic.", "Biography", "Platform and contact", "Registration, editorial responsibility and copyright", "Open full imprint"],
  tr: ["Gerçekler vatansever olmak zorunda değildir.", "Biyografi", "Platform ve iletişim", "Kayıt, editoryal sorumluluk ve telif hakkı", "Künyenin tamamını aç"],
  fr: ["Les faits n’ont aucune obligation d’être patriotiques.", "Biographie", "Plateforme et contact", "Enregistrement, responsabilité éditoriale et droits d’auteur", "Toutes les mentions légales"],
  de: ["Fakten sind nicht verpflichtet, patriotisch zu sein.", "Biografie", "Plattform und Kontakt", "Registrierung, redaktionelle Verantwortung und Urheberrecht", "Vollständiges Impressum öffnen"],
  es: ["Los hechos no tienen la obligación de ser patrióticos.", "Biografía", "Plataforma y contacto", "Registro, responsabilidad editorial y derechos de autor", "Ver aviso legal completo"],
  el: ["Τα γεγονότα δεν έχουν καμία υποχρέωση να είναι πατριωτικά.", "Βιογραφία", "Πλατφόρμα και επικοινωνία", "Εγγραφή, συντακτική ευθύνη και πνευματικά δικαιώματα", "Όλα τα στοιχεία έκδοσης"],
  ar: ["الحقائق ليست ملزمة بأن تكون وطنية.", "السيرة الذاتية", "المنصة والتواصل", "التسجيل والمسؤولية التحريرية وحقوق النشر", "افتح بيانات النشر الكاملة"],
};

function Heading({ text }: { text: string }) {
  return <h2>{text.replace(/\.+$/u, "")}<span aria-hidden="true">.</span></h2>;
}

function ImprintList({ rows }: { rows: ImpressumEntry[] }) {
  return <dl>{rows.map(({ label, value, href }) => (
    <div key={label}>
      <dt>{label}</dt>
      <dd>{href ? <a href={href}><bdi>{value}</bdi></a> : <bdi>{value}</bdi>}</dd>
    </div>
  ))}</dl>;
}

export default async function ONamaPage({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const lang = resolveLang(searchParams.lang);
  const [about, imprint] = await Promise.all([fetchAboutPageData(lang), fetchImpressumOverview(lang)]);
  const [headline, bio, platform, registration, open] = aboutLabels[lang];
  const mark = headline.lastIndexOf(" ") + 1;
  const [name, ...description] = imprint.publisher?.value?.split(/\s+[-–—]\s+/u) || [];
  // Pass a deliberate subset to the interactive wall, never the entire profile.
  const members = about.people.map(person => ({
    name: person.fullName, slug: person.slug, photo: person.portraitUrl, role: person.role,
    shortBio: person.shortBio, longBio: person.longBio,
    href: person.portfolioEnabled ? withLang("/people/" + person.slug, lang) : undefined,
  }));

  return (
    <>
      <SiteHeader lang={lang} currentPath="/o-nama" activeNav="about" />
      <main className={styles.newsroom} data-newsroom="">
        <div className={styles.who}>
          <div>
            <span className={styles.cap}>{about.title}</span>
            <h1>{headline.slice(0, mark)}<span>{headline.slice(mark)}</span></h1>
            <p>{about.intro}</p>
            <div className={styles.jumps}>
              {members.length > 0 && <a href="#ljudi">{about.peopleSectionTitle}</a>}
              <a href="#impresum">{about.impressumLinkLabel}</a>
            </div>
          </div>
          {members.length > 0 && <div className={styles.parade}>
            {members.map(person => (
              <a key={person.slug} href={"#osoba-" + person.slug} title={person.name}>
                <TeamPhoto name={person.name} photo={person.photo} eager/>
              </a>
            ))}
          </div>}
        </div>

        <section id="urednicki-princip">
          <Heading text={about.editorialPrincipleTitle}/>
          <div className={styles.principles}>
            {about.directions.map(direction => (
              <a key={direction.slug} href={withLang(direction.href, lang)}>
                <h3>{direction.title}</h3>
                <p>{direction.description}</p>
              </a>
            ))}
          </div>
          {about.editorialPrincipleText && <p className={styles.statement}>{about.editorialPrincipleText}</p>}
        </section>

        <section id="ko-smo-mi">
          <Heading text={about.whoWeAreTitle}/>
          <p className={styles.description}>{about.whoWeAreText}</p>
        </section>

        {members.length > 0 && <section id="ljudi">
          <Heading text={about.peopleSectionTitle}/>
          {about.peopleSectionIntro && <p className={styles.description}>{about.peopleSectionIntro}</p>}
          <AboutPortraits members={members} portfolioLabel={about.portfolioCtaLabel} bioLabel={bio}/>
        </section>}

        <section id="impresum">
          <Heading text={about.impressumLinkLabel}/>
          <div className={styles.imprint}>
            <div>
              <span className={styles.cap}>{imprint.publisher?.label}</span>
              <h3>{name}</h3>
              {description.length > 0 && <p>{description.join(" – ")}</p>}
              <ImprintList rows={imprint.registration}/>
            </div>
            <div>
              <span className={styles.cap}>{platform}</span>
              <ImprintList rows={imprint.platform}/>
            </div>
          </div>
          <div className={styles.more}>
            <span>{registration}</span>
            <a href={withLang("/impresum", lang)}>{open}</a>
          </div>
        </section>
      </main>
      <SiteFooter lang={lang} t={getDictionary(lang)} />
    </>
  );
}
