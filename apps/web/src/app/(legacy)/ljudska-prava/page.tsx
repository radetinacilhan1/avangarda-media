import type { Metadata } from "next";

import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { SectionTitle } from "@/components/section-title";
import { EditorialPhoto } from "@/components/editorial-photo";
import { AiDisclosure } from "@/components/editorial-details";
import { RightsCatalog } from "@/components/rights-catalog";
import { rightsPhotos } from "./rights-photos";
import { RightsSituations, type Situation } from "./rights-situations";
import styles from "./human-rights-intro.module.css";
import { getDictionary, resolveLang, withLang } from "@/lib/i18n";
import {
  fetchHumanRightsCatalog,
  fetchHumanRightsPage,
  fetchLegalResources,
  getFallbackHumanRightsPage,
  getFrameworkLabel,
  type HumanRightSummary,
  getHumanRightsCopy,
  getHumanRightsSeo,
  getLegalResourceTypeLabel,
  type HumanRightCategoryKey,
} from "@/lib/human-rights";
import { getRichTextHtml } from "@/lib/richtext";
import { buildPageTitle, buildSeoMetadata } from "@/lib/seo";
import type { Lang } from "@/lib/i18n";

type SearchParamValue = string | string[] | undefined;

function renderRichText(value: string, lang: ReturnType<typeof resolveLang>) {
  return {
    __html: getRichTextHtml(value, {
      lang,
      imageCredits: [],
      bodyImages: [],
    }),
  };
}

const places = {
  sr: {
    title: "Gde se prava vide?",
    labels: ["Na poslu", "U školi", "U bolnici", "U opštini", "Na ulici", "U prirodi"],
    questions: [
      "Ko određuje kad se završava moj radni dan?",
      "Šta ako za mene nema mesta u školi?",
      "Kome da se obratim ako mi odbiju pregled?",
      "Mogu li da vidim kako opština troši naš novac?",
      "Ko odlučuje gde smemo da se okupimo?",
      "Šta mogu da uradim kad reka promeni boju?",
    ],
  },
  en: {
    title: "Where do rights show up?",
    labels: ["At work", "At school", "In hospital", "At city hall", "On the street", "In nature"],
    questions: [
      "Who decides when my working day ends?",
      "What if the school has no place for me?",
      "Who can I turn to if I’m refused care?",
      "Can I see how my town spends our money?",
      "Who decides where we can gather?",
      "What can I do when the river changes colour?",
    ],
  },
  tr: {
    title: "Haklar nerede görünür?",
    labels: ["İşte", "Okulda", "Hastanede", "Belediyede", "Sokakta", "Doğada"],
    questions: [
      "Mesaimin ne zaman biteceğine kim karar verir?",
      "Ya okulda bana yer yoksa?",
      "Muayene talebim reddedilirse kime başvurabilirim?",
      "Belediyenin paramızı nasıl harcadığını görebilir miyim?",
      "Nerede toplanabileceğimize kim karar verir?",
      "Nehir renk değiştirirse ne yapabilirim?",
    ],
  },
  fr: {
    title: "Où voit-on les droits ?",
    labels: ["Au travail", "À l'école", "À l'hôpital", "À la mairie", "Dans la rue", "Dans la nature"],
    questions: [
      "Qui décide de la fin de ma journée de travail ?",
      "Et si l’école n’a pas de place pour moi ?",
      "À qui m’adresser si on refuse de m’examiner ?",
      "Puis-je savoir comment la mairie dépense notre argent ?",
      "Qui décide où l’on peut se rassembler ?",
      "Que faire quand la rivière change de couleur ?",
    ],
  },
  de: {
    title: "Wo werden Rechte sichtbar?",
    labels: ["Bei der Arbeit", "In der Schule", "Im Krankenhaus", "In der Gemeinde", "Auf der Straße", "In der Natur"],
    questions: [
      "Wer bestimmt, wann mein Arbeitstag endet?",
      "Was, wenn die Schule keinen Platz für mich hat?",
      "An wen wende ich mich, wenn eine Untersuchung abgelehnt wird?",
      "Kann ich sehen, wofür die Stadt unser Geld ausgibt?",
      "Wer entscheidet, wo wir uns versammeln dürfen?",
      "Was kann ich tun, wenn sich der Fluss verfärbt?",
    ],
  },
  es: {
    title: "¿Dónde se ven los derechos?",
    labels: ["En el trabajo", "En la escuela", "En el hospital", "En el municipio", "En la calle", "En la naturaleza"],
    questions: [
      "¿Quién decide cuándo acaba mi jornada laboral?",
      "¿Y si no hay sitio para mí en la escuela?",
      "¿A quién acudo si se niegan a atenderme?",
      "¿Puedo saber en qué gasta nuestro dinero el municipio?",
      "¿Quién decide dónde podemos reunirnos?",
      "¿Qué puedo hacer si el río cambia de color?",
    ],
  },
  el: {
    title: "Πού φαίνονται τα δικαιώματα;",
    labels: ["Στην εργασία", "Στο σχολείο", "Στο νοσοκομείο", "Στον δήμο", "Στον δρόμο", "Στη φύση"],
    questions: [
      "Ποιος αποφασίζει πότε σχολάω από τη δουλειά;",
      "Κι αν δεν υπάρχει θέση για μένα στο σχολείο;",
      "Πού απευθύνομαι αν αρνηθούν να με εξετάσουν;",
      "Μπορώ να δω πώς ξοδεύει τα χρήματά μας ο δήμος;",
      "Ποιος αποφασίζει πού μπορούμε να συγκεντρωθούμε;",
      "Τι μπορώ να κάνω αν το ποτάμι αλλάξει χρώμα;",
    ],
  },
  ar: {
    title: "أين تظهر الحقوق؟",
    labels: ["في العمل", "في المدرسة", "في المستشفى", "في البلدية", "في الشارع", "في الطبيعة"],
    questions: [
      "من يحدد متى ينتهي يوم عملي؟",
      "ماذا لو لم يكن لي مكان في المدرسة؟",
      "إلى من ألجأ إذا رُفض فحصي؟",
      "هل يمكنني معرفة كيف تنفق البلدية أموالنا؟",
      "من يقرر أين يمكننا التجمع؟",
      "ماذا أفعل إذا تغيّر لون النهر؟",
    ],
  },
} satisfies Record<Lang, { title: string; labels: string[]; questions: string[] }>;

// Keep these links independent of editorial sorting and translated titles.
const groups = [
  { photo: "work", rights: ["pravo-na-rad-pravicne-uslove-i-odmor", "sloboda-udruzivanja-sindikata-i-strajka", "pravo-na-zastitu-od-diskriminacije"] },
  { photo: "school", rights: ["pravo-na-obrazovanje", "prava-deteta", "pravo-na-zastitu-od-diskriminacije"] },
  { photo: "hospital", rights: ["pravo-na-zdravlje-i-zdravstvenu-zastitu", "pravo-na-privatnost-i-zastitu-podataka", "dostojanstvo-i-pravna-licnost"] },
  { photo: "city", rights: ["pravo-na-demokratsko-ucesce", "pravo-na-slobodu-izrazavanja", "pravo-na-pravicno-sudjenje"] },
  { photo: "street", rights: ["sloboda-mirnog-okupljanja", "pravo-na-slobodu-izrazavanja", "pravo-na-licnu-slobodu-i-bezbednost"] },
  { photo: "nature", rights: ["pravo-na-zdravu-zivotnu-sredinu", "pravo-na-zivot", "pravo-na-zdravlje-i-zdravstvenu-zastitu"] },
] as const;

function Icon({ name }: { name: "next" | "down" | "plus" }) {
  const paths = { next: "M2 12h19m-8-8 8 8-8 8", down: "M12 2v19m-8-8 8 8 8-8", plus: "M12 3v18M3 12h18" };
  return <svg className={name === "next" ? styles.arrow : undefined} width={18} height={18}
    viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6">
    <path d={paths[name]}/>
  </svg>;
}

function resolveHumanRightsCardKey(card: { key?: string; href?: string }): HumanRightCategoryKey | null {
  if (card.key) {
    const directKey = card.key as HumanRightCategoryKey;
    if (directKey === "whatAreRights" || directKey === "everydayLife" || directKey === "catalog" || directKey === "rightsInSerbia" || directKey === "legalCompass" || directKey === "internationalFramework") {
      return directKey;
    }
  }

  const href = (card.href || "").toLowerCase();
  if (href.includes("#sta-su-ljudska-prava")) return "whatAreRights";
  if (href.includes("#prava-u-svakodnevnom-zivotu")) return "everydayLife";
  if (href.includes("#katalog-prava")) return "catalog";
  if (href.includes("framework=serbia")) return "rightsInSerbia";
  if (href.includes("/pravni-kompas") && href.includes("type=international_document")) return "internationalFramework";
  if (href.includes("/pravni-kompas")) return "legalCompass";
  return null;
}

export function generateMetadata({
  searchParams,
}: {
  searchParams: Record<string, SearchParamValue>;
}): Metadata {
  const lang = resolveLang(searchParams.lang);
  const seo = getHumanRightsSeo(lang);

  return buildSeoMetadata({
    lang,
    pathname: "/ljudska-prava",
    title: buildPageTitle(seo.title.replace(" | Avangarda", "")),
    description: seo.description,
  });
}

export default async function HumanRightsPage({
  searchParams,
}: {
  searchParams: Record<string, SearchParamValue>;
}) {
  const lang = resolveLang(searchParams.lang);
  const t = getDictionary(lang);
  const copy = getHumanRightsCopy(lang);
  const [pageData, catalog, legalResources, photos] = await Promise.all([
    fetchHumanRightsPage(lang),
    fetchHumanRightsCatalog(lang),
    fetchLegalResources(lang),
    rightsPhotos(lang),
  ]);
  const featured = legalResources.filter(entry => entry.isFeatured);
  const featuredResources = (featured.length ? featured : legalResources).slice(0, 3);
  const request = legalResources.find(entry => entry.slug === "zahtev-za-pristup-informaciji-od-javnog-znacaja");

  // Only summaries are needed in the interactive preview and catalogue.
  const rights: HumanRightSummary[] = catalog.map(({ id, title, slug, shortDescription, isFeatured }) =>
    ({ id, title, slug, shortDescription, isFeatured }));
  const bySlug = new Map(rights.map(right => [right.slug, right]));
  const everyday = places[lang];
  const situations: Situation[] = groups.map(({ photo, rights }, index) => ({
    label: everyday.labels[index],
    question: everyday.questions[index],
    photo: photos.scenes[photo],
    rights: rights.flatMap(slug => {
      const right = bySlug.get(slug);
      return right ? [right] : [];
    }),
    resource: photo === "city" && request
      ? { title: request.title, href: withLang(`/pravni-kompas/${request.slug}`, lang) }
      : undefined,
  }));

  const guides = getFallbackHumanRightsPage(lang).cards
    .filter(card => card.key === "rightsInSerbia" || card.key === "legalCompass" || card.key === "internationalFramework")
    .map(base => pageData.cards.find(card => resolveHumanRightsCardKey(card) === base.key) || base)
    .concat(pageData.cards.filter(card => !resolveHumanRightsCardKey(card)));
  const { hero } = photos;
  const headline = pageData.heroText && pageData.heroText !== copy.heroText ? pageData.heroText : copy.heroTitle;
  const intro = pageData.introText || copy.introText;

  return (
    <>
      <SiteHeader lang={lang} currentPath="/ljudska-prava" activeNav="news" />
      <main className={`site-main ${styles.paper}`} data-rights-page="">
        <div className={styles.inner}>
          <div className={styles.mast}>
            <SectionTitle title={pageData.title}/>
            <nav aria-label={pageData.title}>
              <a href="#sta-su-ljudska-prava">{copy.introSectionLabel}</a>
              <a href="#katalog-prava">{copy.rightsCatalogTitle} · {rights.length.toLocaleString(lang)}<Icon name="down"/></a>
            </nav>
          </div>

          <section className={styles.lead}>
            <div>
              <div className={styles.eyebrow}>{copy.introSectionLabel}</div>
              <h2 className={styles.statement}>{headline}</h2>
              <p>{copy.heroText}</p>
              <a className={styles.primary} href="#prava-u-svakodnevnom-zivotu">
                {copy.everydaySectionLabel}<Icon name="down"/>
              </a>
            </div>
            {hero && <figure>
              <EditorialPhoto naturalSize photo={hero.size} src={hero.src} alt={hero.alt || hero.caption || ""}
                title={hero.caption || undefined} width={hero.size.width} height={hero.size.height}
                data-protected-media="true" draggable={false}/>
              {hero.credit && <figcaption title={hero.fullCredit}>{hero.credit}</figcaption>}
              <AiDisclosure value={hero.aiData} lang={lang}/>
            </figure>}
          </section>

          <RightsSituations lang={lang} heading={everyday.title} title={copy.rightsCatalogTitle}
            openLabel={copy.openRightLabel} situations={situations}/>

          <section className={styles.explanation} id="sta-su-ljudska-prava">
            <div>
              <div className={styles.eyebrow}>{copy.introSectionLabel}</div>
              <h2>{copy.cards.whatAreRights.title}</h2>
            </div>
            <details>
              <summary>{copy.cards.whatAreRights.linkLabel}<Icon name="plus"/></summary>
              {intro && intro !== headline && intro !== copy.heroText && intro !== pageData.body &&
                <div className={styles.body} dangerouslySetInnerHTML={renderRichText(intro, lang)}/>}
              {pageData.body
                ? <div className={styles.body} dangerouslySetInnerHTML={renderRichText(pageData.body, lang)}/>
                : <p>{copy.fallbackExplain}</p>}
              <p>{copy.fallbackEverydayLife}</p>
            </details>
          </section>

          <section className={styles.guides} aria-label={copy.openSectionLabel}>
            {guides.map((card, index) => (
              <a key={card.href} href={card.href} data-rights-guide="">
                <span className={styles.number}>{(index + 1).toLocaleString(lang, { minimumIntegerDigits: 2 })}</span>
                <h3>{card.title}</h3>
                <p>{card.description}</p>
                <span className={styles.action}>{card.linkLabel || copy.openSectionLabel}<Icon name="next"/></span>
              </a>
            ))}
          </section>

          <RightsCatalog lang={lang} rights={rights} copy={{
            rightsCatalogTitle: copy.rightsCatalogTitle, openRightLabel: copy.openRightLabel,
            noResultsTitle: copy.noResultsTitle, noRightsTitle: copy.noRightsTitle, noRightsCopy: copy.noRightsCopy,
          }}/>

          <details id="pravni-kompas" className={styles.resources}>
            <summary>{copy.legalCompassSectionTitle}<Icon name="plus"/></summary>
            <p>{copy.legalCompassSectionCopy}</p>
            <p>{copy.disclaimerCompact}</p>
            {featuredResources.length ? (
              <div className={styles.guides}>
                {featuredResources.map(resource => (
                  <a key={resource.slug} href={withLang(`/pravni-kompas/${resource.slug}`, lang)}>
                    <span className={styles.number}>
                      {getLegalResourceTypeLabel(resource.type, lang)} · {getFrameworkLabel(resource.countryOrFramework, lang)}
                    </span>
                    <h3>{resource.title}</h3>
                    {resource.legalArea && <p><strong>{copy.legalAreaLabel}:</strong> {resource.legalArea}</p>}
                    {resource.shortDescription && <p>{resource.shortDescription}</p>}
                    <span className={styles.action}>{copy.openResourceLabel}<Icon name="next"/></span>
                  </a>
                ))}
              </div>
            ) : (
              <div>
                <h3>{copy.noResourcesTitle}</h3>
                <p>{copy.noResourcesCopy}</p>
              </div>
            )}
            <a href={withLang("/pravni-kompas", lang)} className={styles.primary}>
              {copy.browseResourcesLabel}<Icon name="next"/>
            </a>
          </details>
        </div>
      </main>
      <SiteFooter lang={lang} t={t}/>
    </>
  );
}
