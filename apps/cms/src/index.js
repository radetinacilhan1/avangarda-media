const { applyAvangardaAdminLayouts } = require("./admin-layouts");
const { registerAvangardaCustomFields } = require("./custom-fields");
const { initializeAuthorMapDefaults } = require("./author-map-defaults");
const { backfillTopicNameTranslations } = require("./topic-name-translations");
const { installArticleDocumentValidation, configureArticleDocumentFields } = require("./article-documents");
const { installHeadlineSelection, initializeHeadlineSelection } = require("./headline-selection");
const { configureHeadlineAdminLayout } = require("./headline-admin-layout");
const { configurePublicationNote } = require("./publication-note-layout");
const { installFactCheckWorkflow } = require("./fact-check-workflow");
const { installEditorialBodyLimit } = require("./editorial-body-limit");
const { installGalleryValidation } = require("./gallery-validation");
const { installPhotoValidation } = require("./photo-validation");

const PUBLIC_ACTIONS = [
  "api::about-page.about-page.find",
  "api::about-page.about-page.findOne",
  "api::article.article.find",
  "api::article.article.findOne",
  "api::author.author.find",
  "api::author.author.findOne",
  "api::comment.comment.create",
  "api::comment.comment.find",
  "api::comment.comment.findOne",
  "api::daily-question.daily-question.find",
  "api::daily-question.daily-question.findOne",
  "api::documentary.documentary.find",
  "api::documentary.documentary.findOne",
  "api::editorial-direction.editorial-direction.find",
  "api::editorial-direction.editorial-direction.findOne",
  "api::editorial-signal.editorial-signal.find",
  "api::editorial-signal.editorial-signal.findOne",
  "api::homepage-config.homepage-config.find",
  "api::homepage-config.homepage-config.findOne",
  "api::impressum.impressum.find",
  "api::impressum.impressum.findOne",
  "api::team-member.team-member.find",
  "api::team-member.team-member.findOne",
  "api::topic.topic.find",
  "api::topic.topic.findOne"
];

const DEFAULT_EDITORIAL_CARDS = [
  {
    label: "ŠTA NE OBJAVLJUJEMO",
    label_en: "WHAT WE DO NOT PUBLISH",
    label_tr: "Neyi YAYINLAMIYORUZ",
    label_fr: "CE QUE NOUS NE PUBLIONS PAS",
    label_de: "WAS WIR NICHT VERÖFFENTLICHEN",
    title: "NE OBJAVLJUJEMO SVE.",
    title_en: "WE DO NOT PUBLISH EVERYTHING.",
    title_tr: "HER ŞEYİ YAYINLAMIYORUZ.",
    title_fr: "NOUS NE PUBLIIONS PAS TOUT.",
    title_de: "WIR VERÖFFENTLICHEN NICHT ALLES.",
    text: "Ne jurimo brzinu po svaku cenu. Ako priča nema kontekst, ostaje van sajta. Tišina je nekad bolja od loše informacije.",
    text_en: "We do not chase speed at any cost. If a story has no context, it stays off the site. Silence is sometimes better than bad information.",
    text_tr: "Her ne pahasına olursa olsun hızın peşine düşmüyoruz. Bir hikâyenin bağlamı yoksa siteye girmiyor. Bazen sessizlik kötü bilgiden iyidir.",
    text_fr: "Nous ne poursuivons pas la vitesse à tout prix. Si une histoire n'a pas de contexte, elle reste hors du site. Le silence vaut parfois mieux qu'une mauvaise information.",
    text_de: "Wir jagen nicht um jeden Preis der Geschwindigkeit nach. Wenn einer Geschichte der Kontext fehlt, bleibt sie draußen. Schweigen ist manchmal besser als schlechte Information."
  },
  {
    label: "KAKO ČITATI",
    label_en: "HOW TO READ",
    label_tr: "NASIL OKUNUR",
    label_fr: "COMMENT LIRE",
    label_de: "WIE MAN LIEST",
    title: "OVO NIJE SCROLL, OVO JE ČITANJE.",
    title_en: "THIS IS NOT SCROLLING. THIS IS READING.",
    title_tr: "BU BİR KAYDIRMA DEĞİL, OKUMADIR.",
    title_fr: "CE N'EST PAS DU SCROLL, C'EST DE LA LECTURE.",
    title_de: "DAS IST KEIN SCROLLEN. DAS IST LESEN.",
    text: "Ovaj sajt nije pravljen za brz prolaz. Ako ostaneš duže od jednog minuta, već si ušao u priču.",
    text_en: "This site was not made for a quick pass. If you stay longer than a minute, you have already entered the story.",
    text_tr: "Bu site hızlı geçişler için yapılmadı. Bir dakikadan uzun kalırsan, hikâyenin içindesin demektir.",
    text_fr: "Ce site n'a pas été conçu pour un passage rapide. Si tu restes plus d'une minute, tu es déjà entré dans l'histoire.",
    text_de: "Diese Seite ist nicht für einen schnellen Durchlauf gemacht. Wenn du länger als eine Minute bleibst, bist du schon in der Geschichte."
  },
  {
    label: "ODGOVORNOST",
    label_en: "RESPONSIBILITY",
    label_tr: "SORUMLULUK",
    label_fr: "RESPONSABILITÉ",
    label_de: "VERANTWORTUNG",
    title: "NIJE SAMO DO NAS.",
    title_en: "IT IS NOT ONLY ON US.",
    title_tr: "BU SADECE BIZE BAGLI DEGIL.",
    title_fr: "CE N'EST PAS QU'UNE AFFAIRE DE NOUS.",
    title_de: "ES LIEGT NICHT NUR AN UNS.",
    text: "Ako vidiš problem i nastaviš dalje, postaješ deo njega. Ovaj sajt ne traži samo pažnju, nego stav.",
    text_en: "If you see the problem and keep going, you become part of it. This site does not ask only for attention, but for a position.",
    text_tr: "Sorunu görüp yoluna devam edersen onun bir parçası olursun. Bu site yalnızca dikkat değil, tavır da ister.",
    text_fr: "Si tu vois le problème et que tu passes ton chemin, tu en deviens une part. Ce site ne demande pas seulement de l'attention, mais une position.",
    text_de: "Wenn du das Problem siehst und weitergehst, wirst du Teil davon. Diese Seite fordert nicht nur Aufmerksamkeit, sondern Haltung."
  }
];

const DEFAULT_IMPRESSUM = {
  heroTitle: "Impresum cuva osnovne podatke o platformi, izdavacu i urednickoj odgovornosti.",
  editorialPolicyShort:
    "Avangarda je autorska dokumentarno-istrazivacka platforma udruzenja NOVA SPONA - Centar za drustvene inicijative. Platforma objavljuje tekstove, intervjue, analize, video sadrzaje i druge autorske forme iz oblasti drustva, ljudskih prava, ekologije, kulture i politickih procesa.",
  pageSummary:
    "Ova stranica objedinjeno prikazuje identitet platforme, podatke o izdavacu i okvir urednicke i autorske odgovornosti, bez tvrdnje da je Avangarda trenutno upisana u Registar medija APR-a.",
  statusNote:
    "Avangarda trenutno funkcionise kao autorska dokumentarno-istrazivacka platforma udruzenja NOVA SPONA - Centar za drustvene inicijative. Ukoliko platforma bude upisana u Registar medija Agencije za privredne registre Republike Srbije, podaci o registraciji i registarski broj medija bice objavljeni na ovoj stranici.",
  copyrightNotice:
    "Svi tekstovi, fotografije, video materijali i drugi sadrzaji objavljeni na platformi Avangarda zasticeni su autorskim pravom, osim ako je drugacije naznaceno. Preuzimanje sadrzaja dozvoljeno je samo uz jasno navodjenje izvora i autora, kao i aktivan link ka originalnom sadrzaju kada je to tehnicki moguce.",
  responsibilityNote:
    "Objavljeni tekstovi i autorski sadrzaji izrazavaju stavove autora, osim ako je izricito navedeno drugacije. Avangarda zadrzava pravo da uredjuje, dopunjuje ili uklanja sadrzaj u skladu sa urednickim standardima, zakonom i zastitom dostojanstva osoba o kojima se pise.",
  siteName: "Avangarda",
  publisherName: "NOVA SPONA - Centar za drustvene inicijative",
  publisherFullLegalName: "NOVA SPONA - Centar za drustvene inicijative",
  organisationName: "NOVA SPONA - Centar za drustvene inicijative",
  publisherLegalForm: "Udruzenje",
  registeredAddress: "Mirka Milojkovica 34",
  municipality: "Palilula, Beograd",
  country: "Srbija",
  registrationNumber: "28180292",
  taxNumber: "109128615",
  legalRepresentative: "Ilhan Radetinac",
  editorInChief: "Ilhan Radetinac",
  contactEmail: "info@avangarda.media",
  websiteUrl: "https://www.avangarda.media",
  socialLinks: [],
  mediaProjectName: "Avangarda",
  projectOwner: "NOVA SPONA - Centar za drustvene inicijative",
  privacyContactEmail: "info@avangarda.media",
  lastUpdatedLabel: "Poslednje azuriranje"
};

const DEFAULT_ABOUT_PAGE = {
  title: "O nama",
  title_en: "About",
  title_tr: "Hakkimizda",
  title_fr: "A propos",
  title_de: "Uber uns",
  intro:
    "Avangarda je urednicka platforma za ljudska prava, drustvo, demokratiju, ekologiju, secanje, rad, manjine i politicki zivot Balkana i sireg prostora.",
  intro_en:
    "Avangarda is an editorial platform focused on human rights, society, democracy, environment, memory, labour, minorities and political life in the Balkans and beyond.",
  intro_tr:
    "Avangarda; insan haklari, toplum, demokrasi, ekoloji, hafiza, emek, azinliklar ve Balkanlar ile otesindeki politik hayata odaklanan bir editoryal platformdur.",
  intro_fr:
    "Avangarda est une plateforme editoriale consacree aux droits humains, a la societe, a la democratie, a l'ecologie, a la memoire, au travail, aux minorites et a la vie politique des Balkans et d'ailleurs.",
  intro_de:
    "Avangarda ist eine redaktionelle Plattform zu Menschenrechten, Gesellschaft, Demokratie, Umwelt, Erinnerung, Arbeit, Minderheiten und politischem Leben auf dem Balkan und daruber hinaus.",
  whoWeAreTitle: "Ko smo mi",
  whoWeAreTitle_en: "Who we are",
  whoWeAreTitle_tr: "Biz kimiz",
  whoWeAreTitle_fr: "Qui sommes-nous",
  whoWeAreTitle_de: "Wer wir sind",
  whoWeAreText:
    "Avangarda nije klasicni portal za brz promet sadrzaja, vec platforma za price, analize, teren i dokumentarne formate koji traze vreme, kontekst i jasnu urednicku liniju.",
  whoWeAreText_en:
    "Avangarda is not a classic portal built for quick content turnover, but a platform for stories, analysis, field reporting and documentary forms that need time, context and a clear editorial line.",
  whoWeAreText_tr:
    "Avangarda, hizli icerik akisi icin kurulmus klasik bir portal degil; zaman, baglam ve net bir editoryal cizgi gerektiren hikayeler, analizler, saha metinleri ve belgesel formatlari icin bir platformdur.",
  whoWeAreText_fr:
    "Avangarda n'est pas un portail classique pense pour la rotation rapide du contenu, mais une plateforme pour des recits, des analyses, du terrain et des formats documentaires qui demandent du temps, du contexte et une ligne editoriale claire.",
  whoWeAreText_de:
    "Avangarda ist kein klassisches Portal fur schnellen Content-Umschlag, sondern eine Plattform fur Geschichten, Analysen, Terrain und dokumentarische Formate, die Zeit, Kontext und eine klare redaktionelle Linie brauchen.",
  editorialPrincipleTitle: "Urednicki princip",
  editorialPrincipleTitle_en: "Editorial principle",
  editorialPrincipleTitle_tr: "Editoryal ilke",
  editorialPrincipleTitle_fr: "Principe editorial",
  editorialPrincipleTitle_de: "Redaktionelles Prinzip",
  editorialPrincipleText:
    "Cetiri urednicka pravca - Sistem, Teren, Tisina i Kontra - cine okvir kroz koji Avangarda povezuje price, moc, iskustvo i otpor bez odustajanja od konteksta.",
  editorialPrincipleText_en:
    "The four editorial directions - Sistem, Teren, Tisina and Kontra - form the frame through which Avangarda connects stories, power, lived experience and resistance without giving up context.",
  editorialPrincipleText_tr:
    "Dort editoryal yon - Sistem, Teren, Tisina ve Kontra - Avangarda'nin hikayeleri, gucu, deneyimi ve direnci baglamdan vazgecmeden bir araya getirdigi cerceveyi kurar.",
  editorialPrincipleText_fr:
    "Les quatre directions editoriales - Sistem, Teren, Tisina et Kontra - constituent le cadre par lequel Avangarda relie les recits, le pouvoir, l'experience vecue et la resistance sans renoncer au contexte.",
  editorialPrincipleText_de:
    "Die vier redaktionellen Richtungen - Sistem, Teren, Tisina und Kontra - bilden den Rahmen, durch den Avangarda Geschichten, Macht, Erfahrung und Widerstand verbindet, ohne den Kontext aufzugeben.",
  peopleSectionTitle: "Ljudi iza Avangarde",
  peopleSectionTitle_en: "People behind Avangarda",
  peopleSectionTitle_tr: "Avangarda'nin arkasindaki insanlar",
  peopleSectionTitle_fr: "Les personnes derriere Avangarda",
  peopleSectionTitle_de: "Die Menschen hinter Avangarda",
  peopleSectionIntro:
    "Ovaj prostor okuplja ljude koji razvijaju urednicki, istrazivacki i dokumentarni identitet platforme.",
  peopleSectionIntro_en:
    "This section gathers the people shaping the editorial, investigative and documentary identity of the platform.",
  peopleSectionIntro_tr:
    "Bu alan, platformun editoryal, arastirmaci ve belgesel kimligini olusturan insanlari bir araya getirir.",
  peopleSectionIntro_fr:
    "Cette section rassemble les personnes qui construisent l'identite editoriale, investigative et documentaire de la plateforme.",
  peopleSectionIntro_de:
    "Dieser Bereich versammelt die Menschen, die die redaktionelle, investigative und dokumentarische Identitat der Plattform praegen.",
  portfolioCtaLabel: "Pogledaj portfolio",
  portfolioCtaLabel_en: "View portfolio",
  portfolioCtaLabel_tr: "Portfolyoyu gor",
  portfolioCtaLabel_fr: "Voir le portfolio",
  portfolioCtaLabel_de: "Portfolio ansehen",
  impressumLinkLabel: "Impresum",
  impressumLinkLabel_en: "Imprint",
  impressumLinkLabel_tr: "Kunye",
  impressumLinkLabel_fr: "Mentions legales",
  impressumLinkLabel_de: "Impressum"
};

const DEFAULT_TEAM_MEMBER = {
  fullName: "Ilhan Radetinac",
  slug: "ilhan-radetinac",
  role: "Founder / Editor, Avangarda",
  role_en: "Founder / Editor, Avangarda",
  role_tr: "Kurucu / Editor, Avangarda",
  role_fr: "Fondateur / Editeur, Avangarda",
  role_de: "Gruender / Editor, Avangarda",
  shortBio:
    "Ilhan Radetinac vodi razvoj Avangarde kao urednicke, dokumentarne i drustveno-politicke platforme usmerene na ljudska prava, javni interes i dugacku formu.",
  shortBio_en:
    "Ilhan Radetinac leads the development of Avangarda as an editorial, documentary and socio-political platform focused on human rights, public interest and long-form work.",
  shortBio_tr:
    "Ilhan Radetinac, Avangarda'nin insan haklari, kamusal yarar ve uzun form etrafinda kurulan editoryal, belgesel ve toplumsal-politik platform olarak gelisimini yurutur.",
  shortBio_fr:
    "Ilhan Radetinac dirige le developpement d'Avangarda en tant que plateforme editoriale, documentaire et socio-politique consacree aux droits humains, a l'interet public et au long format.",
  shortBio_de:
    "Ilhan Radetinac leitet die Entwicklung von Avangarda als redaktionelle, dokumentarische und gesellschaftspolitische Plattform mit Fokus auf Menschenrechte, oeffentliches Interesse und lange Formate.",
  longBio:
    "Kao osnivac i urednik, radi na oblikovanju urednicke linije, formata i saradnji oko prica koje traze vise konteksta, vise terena i vecu odgovornost prema javnosti.",
  longBio_en:
    "As founder and editor, he works on shaping the editorial line, formats and collaborations around stories that need more context, more field work and greater accountability to the public.",
  longBio_tr:
    "Kurucu ve editor olarak; daha fazla baglam, daha fazla saha calismasi ve kamuya daha yuksek sorumluluk gerektiren hikayeler etrafinda editoryal cizgiyi, formatlari ve is birliklerini sekillendirir.",
  longBio_fr:
    "En tant que fondateur et editeur, il travaille a la ligne editoriale, aux formats et aux collaborations autour de recits qui demandent davantage de contexte, de terrain et de responsabilite envers le public.",
  longBio_de:
    "Als Gruender und Editor arbeitet er an redaktioneller Linie, Formaten und Kooperationen rund um Geschichten, die mehr Kontext, mehr Terrain und groessere Verantwortung gegenueber der Oeffentlichkeit brauchen.",
  portfolioEnabled: true,
  order: 1,
  isActive: true
};

const DEFAULT_EDITORIAL_DIRECTIONS = [
  {
    title: "SISTEM",
    title_en: "SYSTEM",
    title_tr: "SİSTEM",
    title_fr: "SYSTÈME",
    title_de: "SYSTEM",
    title_es: "SISTEMA",
    title_el: "ΣΥΣΤΗΜΑ",
    title_ar: "النظام",
    slug: "sistem",
    ordinal: 1,
    displayOrder: 1,
    description: "Kako stvari funkcionisu ispod povrsine. Zakoni, moc, novac.",
    description_en: "How things work beneath the surface. Law, power, money.",
    description_tr: "Yuzeyin altinda islerin nasil yurudugu. Hukuk, guc, para.",
    description_fr: "Ce qui fonctionne sous la surface. Lois, pouvoir, argent.",
    description_de: "Wie Dinge unter der Oberflache funktionieren. Gesetze, Macht, Geld.",
    description_es: "Como funcionan las cosas bajo la superficie. Leyes, poder, dinero.",
    description_el: "Πώς λειτουργούν τα πράγματα κάτω από την επιφάνεια. Νόμοι, εξουσία, χρήμα.",
    description_ar: "كيف تعمل الأشياء تحت السطح. القانون، السلطة، المال.",
    isActive: true
  },
  {
    title: "TEREN",
    title_en: "FIELD",
    title_tr: "SAHA",
    title_fr: "TERRAIN",
    title_de: "FELD",
    title_es: "TERRENO",
    title_el: "ΠΕΔΙΟ",
    title_ar: "الميدان",
    slug: "teren",
    ordinal: 2,
    displayOrder: 2,
    description: "Price sa lica mesta. Ljudi, prostor, stvarni zivot.",
    description_en: "Stories from the ground. People, places, real life.",
    description_tr: "Sahadan hikayeler. Insanlar, mekanlar, gercek hayat.",
    description_fr: "Des histoires depuis le terrain. Personnes, lieux, vie réelle.",
    description_de: "Geschichten vor Ort. Menschen, Raume, echtes Leben.",
    description_es: "Historias desde el terreno. Personas, lugares, vida real.",
    description_el: "Ιστορίες από το πεδίο. Άνθρωποι, τόποι, πραγματική ζωή.",
    description_ar: "قصص من الميدان. الناس، المكان، الحياة كما هي.",
    isActive: true
  },
  {
    title: "TISINA",
    title_en: "SILENCE",
    title_tr: "SESSIZLIK",
    title_fr: "SILENCE",
    title_de: "STILLE",
    title_es: "SILENCIO",
    title_el: "ΣΙΩΠΗ",
    title_ar: "الصمت",
    slug: "tisina",
    ordinal: 3,
    displayOrder: 3,
    description: "Teme o kojima se ne govori dovoljno. Licno, drustveno, bez filtera.",
    description_en: "Themes that are not spoken about enough. Personal, social, unfiltered.",
    description_tr: "Yeterince konusulmayan konular. Kisisel, toplumsal, filtresiz.",
    description_fr: "Des sujets dont on ne parle pas assez. Personnel, social, sans filtre.",
    description_de: "Themen, uber die zu wenig gesprochen wird. Personlich, gesellschaftlich, ungefiltert.",
    description_es: "Temas de los que no se habla lo suficiente. Personal, social, sin filtro.",
    description_el: "Θέματα για τα οποία δεν μιλάμε αρκετά. Προσωπικά, κοινωνικά, χωρίς φίλτρο.",
    description_ar: "مواضيع لا يُتحدث عنها بما يكفي. شخصية، اجتماعية، بلا فلتر.",
    isActive: true
  },
  {
    title: "KONTRA",
    title_en: "COUNTER",
    title_tr: "KARSI",
    title_fr: "CONTRE",
    title_de: "GEGEN",
    title_es: "CONTRA",
    title_el: "ΑΝΤΙΘΕΤΑ",
    title_ar: "عكس التيار",
    slug: "kontra",
    ordinal: 4,
    displayOrder: 4,
    description: "Suprotno od dominantnog narativa. Argumentovano, bez kompromisa.",
    description_en: "Against the dominant narrative. Argued, uncompromising.",
    description_tr: "Hakim anlatinin karsisinda. Gerekceli, tavizsiz.",
    description_fr: "A rebours du recit dominant. Argumente, sans compromis.",
    description_de: "Gegen das dominante Narrativ. Begrundet, kompromisslos.",
    description_es: "Contra el relato dominante. Argumentado, sin concesiones.",
    description_el: "Απέναντι στο κυρίαρχο αφήγημα. Τεκμηριωμένα, χωρίς συμβιβασμό.",
    description_ar: "في مواجهة السردية السائدة. بحجة واضحة، ومن دون مساومة.",
    isActive: true
  }
];

function isBlankString(value) {
  return typeof value !== "string" || !value.trim();
}

function buildMissingFieldPatch(current, defaults) {
  const patch = {};

  for (const [key, value] of Object.entries(defaults)) {
    const existing = current?.[key];

    if (typeof value === "string") {
      if (isBlankString(existing)) {
        patch[key] = value;
      }
      continue;
    }

    if (typeof value === "number") {
      if (typeof existing !== "number" || !Number.isFinite(existing)) {
        patch[key] = value;
      }
      continue;
    }

    if (typeof value === "boolean") {
      if (typeof existing !== "boolean") {
        patch[key] = value;
      }
    }
  }

  return patch;
}

const DEFAULT_DOCUMENTARY = {
  title: "Avangarda dokumentarci",
  title_en: "Avangarda documentaries",
  title_tr: "Avangarda belgeselleri",
  title_fr: "Documentaires Avangarda",
  title_de: "Avangarda Dokumentarfilme",
  slug: "avangarda-dokumentarci",
  description:
    "Dokumentarne price koje prate teren, ljude, sistem i ono sto obicno ostane van kadra.",
  description_en:
    "Documentary stories following the field, the people, the system and what usually stays outside the frame.",
  description_tr:
    "Sahayi, insanlari, sistemi ve cogu zaman kadraj disinda kalan seyi izleyen belgesel hikayeler.",
  description_fr:
    "Des recits documentaires qui suivent le terrain, les personnes, le systeme et tout ce qui reste habituellement hors champ.",
  description_de:
    "Dokumentarische Geschichten ueber Terrain, Menschen, Systeme und das, was meist ausserhalb des Bildes bleibt.",
  youtubeUrl: "https://www.youtube.com/watch?v=N1tVQEorBN0",
  youtubeVideoId: "N1tVQEorBN0",
  date: "2025-06-24",
  isFeatured: true,
  order: 1,
  isActive: true
};

const DEFAULT_CONTRIBUTE_PAGE = {
  submissionEnabled: false,
  submissionFormTitle: "Pošalji priču / Saradnja",
  submissionFormTitle_en: "Pitch a story / Collaborate",
  submissionFormTitle_tr: "Hikaye gönder / İş birliği",
  submissionFormTitle_fr: "Envoyer une histoire / Collaborer",
  submissionFormTitle_de: "Geschichte senden / Zusammenarbeit",
  submissionFormTitle_es: "Enviar una historia / Colaborar",
  submissionFormTitle_el: "Στείλε ιστορία / Συνεργασία",
  submissionFormTitle_ar: "أرسل قصة / تعاون",
  submissionFormIntro:
    "Ako tvoja priča nosi dokument, sagovornika, teren ili posledicu, ovde možeš poslati urednički sažetak pre nego što uđe u dalji razgovor.",
  submissionFormIntro_en:
    "If your story carries documents, sources, fieldwork or consequence, you can send an editorial summary here before it moves into a deeper conversation.",
  submissionFormIntro_tr:
    "Hikayen belge, kaynak, saha çalışması ya da sonuç taşıyorsa, daha ileri bir görüşmeye geçmeden önce burada editoryal bir özet gönderebilirsin.",
  submissionFormIntro_fr:
    "Si ton histoire repose sur des documents, des sources, du terrain ou une conséquence claire, tu peux envoyer ici un résumé éditorial avant d'aller plus loin.",
  submissionFormIntro_de:
    "Wenn deine Geschichte Dokumente, Quellen, Feldarbeit oder eine klare Konsequenz hat, kannst du hier zuerst eine redaktionelle Zusammenfassung schicken.",
  submissionFormIntro_es:
    "Si tu historia tiene documentos, fuentes, trabajo de campo o una consecuencia clara, aquí puedes enviar un resumen editorial antes de seguir adelante.",
  submissionFormIntro_el:
    "Αν η ιστορία σου στηρίζεται σε έγγραφα, πηγές, πεδίο ή συνέπεια, εδώ μπορείς να στείλεις μια σύντομη συντακτική σύνοψη πριν προχωρήσει η συζήτηση.",
  submissionFormIntro_ar:
    "إذا كانت قصتك تستند إلى وثائق أو مصادر أو عمل ميداني أو تحمل تبعة واضحة، يمكنك هنا إرسال ملخص تحريري قبل الانتقال إلى المرحلة التالية.",
  submissionClosedTitle: "Sledeća faza još nije otvorena",
  submissionClosedTitle_en: "The next phase is not open yet",
  submissionClosedTitle_tr: "Bir sonraki aşama henüz açık değil",
  submissionClosedTitle_fr: "La prochaine phase n'est pas encore ouverte",
  submissionClosedTitle_de: "Die nächste Phase ist noch nicht geöffnet",
  submissionClosedTitle_es: "La siguiente fase aún no está abierta",
  submissionClosedTitle_el: "Η επόμενη φάση δεν έχει ανοίξει ακόμη",
  submissionClosedTitle_ar: "المرحلة التالية لم تُفتح بعد",
  submissionClosedText:
    "Prijave za saradnju trenutno nisu otvorene. Kada ih redakcija aktivira, ovde će se pojaviti forma za slanje priče bez javnog izlaganja privatnih kontakata.",
  submissionClosedText_en:
    "Submissions are currently closed. When the editorial team opens them, the submission form will appear here without exposing private contact details publicly.",
  submissionClosedText_tr:
    "Başvurular şu anda kapalı. Editoryal ekip açtığında, özel iletişim bilgileri kamusal olarak görünmeden gönderim formu burada açılacak.",
  submissionClosedText_fr:
    "Les soumissions sont actuellement fermées. Quand la rédaction les ouvrira, le formulaire apparaîtra ici sans exposer publiquement des contacts privés.",
  submissionClosedText_de:
    "Einreichungen sind derzeit geschlossen. Wenn die Redaktion sie öffnet, erscheint hier das Formular, ohne private Kontaktangaben öffentlich zu machen.",
  submissionClosedText_es:
    "Las postulaciones están cerradas por ahora. Cuando la redacción las abra, el formulario aparecerá aquí sin exponer públicamente contactos privados.",
  submissionClosedText_el:
    "Οι υποβολές είναι προς το παρόν κλειστές. Όταν η σύνταξη τις ανοίξει, η φόρμα θα εμφανιστεί εδώ χωρίς να εκτεθούν δημόσια ιδιωτικά στοιχεία επικοινωνίας.",
  submissionClosedText_ar:
    "الإرساليات مغلقة حاليًا. عندما تفتحها هيئة التحرير، سيظهر النموذج هنا من دون كشف بيانات الاتصال الخاصة على الواجهة العامة."
};

module.exports = {
  register({ strapi }) { registerAvangardaCustomFields(strapi); installEditorialBodyLimit(strapi); },

  async bootstrap({ strapi }) {
    require("./reader-fields").installReaderValidation(strapi);
    installGalleryValidation(strapi);
    installPhotoValidation(strapi);
    installFactCheckWorkflow(strapi);
    installArticleDocumentValidation(strapi);
    installHeadlineSelection(strapi);
    try {
      await configureArticleDocumentFields(strapi);
      await applyAvangardaAdminLayouts(strapi);
      await configureHeadlineAdminLayout(strapi);
      await configurePublicationNote(strapi);
      await require("./reader-fields").configureReaderFields(strapi);
      await require("./number-layout").configureNumberLayout(strapi);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      strapi.log.error(`[avangarda-admin-layout-v1] Layout bootstrap failed without stopping Strapi: ${message}`);
    }

    for (const [name, initialize] of [
      ["author-map-defaults", initializeAuthorMapDefaults],
      ["topic-name-translations", backfillTopicNameTranslations],
    ]) {
      try {
        await initialize(strapi);
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        strapi.log.error(`[${name}] Optional appearance bootstrap failed; will retry on next boot: ${message}`);
      }
    }

    const editorialSignal = await strapi
      .query("api::editorial-signal.editorial-signal")
      .findOne();

    if (!editorialSignal) {
      await strapi.entityService.create("api::editorial-signal.editorial-signal", {
        data: {
          label: "UREDNIČKI SIGNAL",
          text: "Dobar magazinski sajt mora da ima stav čim se otvori.",
          author: "Avangarda",
          type: "statement",
          ctaLabel: "Pročitaj kontekst",
          isActive: true,
          backgroundMode: "yellow"
        }
      });
    }

    const homepageConfig = await strapi
      .query("api::homepage-config.homepage-config")
      .findOne();

    if (!homepageConfig) {
      await strapi.entityService.create("api::homepage-config.homepage-config", {
        data: {
          currentLabel: "Sada",
          mostReadLabel: "Naj\u010ditanije",
          editorialCards: DEFAULT_EDITORIAL_CARDS
        }
      });
    } else if (!homepageConfig.editorialCards || !homepageConfig.editorialCards.length) {
      await strapi.entityService.update("api::homepage-config.homepage-config", homepageConfig.id, {
        data: {
          editorialCards: DEFAULT_EDITORIAL_CARDS
        }
      });
    }

    // One-time seed is calculated under lock from the live, existing hero rules.
    // Subsequent boots preserve all editorial choices made since introduction.
    await initializeHeadlineSelection(strapi);

    const dailyQuestion = await strapi
      .query("api::daily-question.daily-question")
      .findOne();

    if (!dailyQuestion) {
      await strapi.entityService.create("api::daily-question.daily-question", {
        data: {
          label: "PITANJE DANA",
          question: "Da li misli\u0161 da je umor politi\u010dki problem?",
          answerA: "DA",
          answerB: "NE",
          votesA: 0,
          votesB: 0,
          isActive: true,
          ctaLabel: "Pro\u010ditaj kontekst"
        }
      });
    }

    const impressum = await strapi
      .query("api::impressum.impressum")
      .findOne();

    if (!impressum) {
      await strapi.entityService.create("api::impressum.impressum", {
        data: DEFAULT_IMPRESSUM
      });
    }

    const aboutPage = await strapi
      .query("api::about-page.about-page")
      .findOne();

    if (!aboutPage) {
      await strapi.entityService.create("api::about-page.about-page", {
        data: DEFAULT_ABOUT_PAGE
      });
    }

    const teamMembers = await strapi
      .query("api::team-member.team-member")
      .findMany({ limit: 1 });

    if (!teamMembers?.length) {
      await strapi.entityService.create("api::team-member.team-member", {
        data: DEFAULT_TEAM_MEMBER
      });
    }

    const documentaries = await strapi
      .query("api::documentary.documentary")
      .findMany({ limit: 1 });

    if (!documentaries?.length) {
      await strapi.entityService.create("api::documentary.documentary", {
        data: DEFAULT_DOCUMENTARY
      });
    }

    const contributePage = await strapi
      .query("api::contribute-page.contribute-page")
      .findOne();

    if (!contributePage) {
      await strapi.entityService.create("api::contribute-page.contribute-page", {
        data: DEFAULT_CONTRIBUTE_PAGE
      });
    } else {
      const patch = buildMissingFieldPatch(contributePage, DEFAULT_CONTRIBUTE_PAGE);

      if (Object.keys(patch).length) {
        await strapi.entityService.update("api::contribute-page.contribute-page", contributePage.id, {
          data: patch
        });
      }
    }

    const editorialDirections = await strapi
      .query("api::editorial-direction.editorial-direction")
      .findMany({
        limit: 20
      });

    const directionIds = [];

    for (const defaults of DEFAULT_EDITORIAL_DIRECTIONS) {
      const existing = editorialDirections.find((direction) => direction.slug === defaults.slug);

      if (!existing) {
        const createdDirection = await strapi.entityService.create("api::editorial-direction.editorial-direction", {
          data: defaults
        });
        directionIds.push(createdDirection.id);
        continue;
      }

      const patch = buildMissingFieldPatch(existing, defaults);

      if (Object.keys(patch).length) {
        await strapi.entityService.update("api::editorial-direction.editorial-direction", existing.id, {
          data: patch
        });
      }

      directionIds.push(existing.id);
    }

    if (aboutPage && directionIds.length && (!aboutPage.directions || !aboutPage.directions.length)) {
      await strapi.entityService.update("api::about-page.about-page", aboutPage.id, {
        data: {
          directions: directionIds
        }
      });
    }

    const publicRole = await strapi
      .query("plugin::users-permissions.role")
      .findOne({ where: { type: "public" } });

    if (!publicRole) return;

    const permissions = await strapi
      .query("plugin::users-permissions.permission")
      .findMany({
        where: {
          role: publicRole.id,
          action: {
            $in: PUBLIC_ACTIONS
          }
        }
      });

    await Promise.all(
      permissions
        .filter((permission) => !permission.enabled)
        .map((permission) =>
          strapi.query("plugin::users-permissions.permission").update({
            where: { id: permission.id },
            data: { enabled: true }
          })
        )
    );
  }
};
