import type { PowerTranslation } from "@/lib/power-locales";

export const de: PowerTranslation = {
  listingIntro: "In politischen Simulationen und interaktiven Essays erlebst du durch deine eigenen Entscheidungen, wie Systeme funktionieren.",
  gameSubtitle: "Ein Spiel, in dem du wählen kannst, deine Wahl aber nicht immer den Ausschlag gibt.",
  introEyebrow: "Ausgangslage",
  introStatement: "Du hast die freie Wahl.",
  introCopy: "Anfangs sind alle Optionen sichtbar und die Regeln wirken neutral. Achte darauf, was mit deinem Spielraum geschieht, wenn die Macht vom offenen Konflikt auf die Tagesordnung übergeht und schließlich deine eigenen Erwartungen prägt.",
  resultTitle: "Du wurdest nicht besiegt. Du wurdest angepasst.",
  resultCopy: "Die Macht musste dich nicht zum Schweigen bringen. Es reichte, dir beizubringen, was du besser verschweigst.",
  resultQuote: "Am Ende siehst du statt einer Punktzahl, wie oft deine Wahlmöglichkeiten schon vor dem Klick vorgeprägt waren.",
  contextIntro: "Diese Simulation geht über einzelne Politiker und Institutionen hinaus. Sie zeigt, wie Macht Entscheidungen prägt. Sie wirkt durch sichtbare Konflikte, durch die Kontrolle der Tagesordnung und dadurch, dass Menschen selbst ihre Vorstellung davon einschränken, was sie fordern dürfen.",
  inspiration: "Die Simulation beruht auf Steven Lukes’ Theorie der drei Dimensionen der Macht.",
  seoDescription: "Eine interaktive Simulation über Entscheidungen, Verfahren, die Kontrolle der Tagesordnung und die Grenzen der eigenen Handlungsmacht.",
  listingSeoDescription: "Politische Simulationen im Browser und interaktive Essays von Avangarda.",
  context: [
    "Die Macht ist sichtbar. Es gibt einen Konflikt, die Beteiligten sind bekannt und die Entscheidung scheint offen.",
    "Das Problem existiert, kommt aber nicht auf die Tagesordnung. Wer bestimmt, worüber gesprochen werden darf, muss dich nicht mehr besiegen.",
    "Am tiefsten wirkt Macht, wenn du auch ohne Verbot deine Vorstellungskraft, deine Sprache und deine Forderungen schon im Voraus einschränkst.",
  ],
  resultVariants: {
    changed: { eyebrow: "Spielraum blieb erhalten", title: "Einige Entscheidungen haben die Lage tatsächlich verändert.", copy: "Du hast mehrere Fragen konkret, öffentlich und mit klaren Verantwortlichkeiten verbunden gehalten. Das System gab den Weg vor, konnte aber nicht jede Forderung formen." },
    symbolic: { eyebrow: "Sichtbarkeit ohne Kontrolle", title: "Viele Entscheidungen blieben sichtbar, aber symbolisch.", copy: "Du durftest sprechen, Anträge stellen und dich zeigen. Die Akten wuchsen leichter als dein Einfluss auf die Entscheidung." },
    shaped: { eyebrow: "Anpassung abgeschlossen", title: "Die meisten Entscheidungen waren schon vor dem Klick vorgeprägt.", copy: "Das System musste selten Nein sagen. Es engte Wortwahl, Zeitpunkt und Thema immer weiter ein, bis Gehorsam wie eine freie Entscheidung aussah." },
  },
  levels: {
    1: { label: "Stufe 1", theme: "Die Macht ist sichtbar. Die Beteiligten sind bekannt. Die Entscheidung scheint noch offen.", scenario: "A will einen Park. B will einen Parkplatz." },
    2: { label: "Stufe 2", theme: "Bevor sich die Frage stellt, ob du gewinnen kannst, muss das Thema überhaupt erst in den Saal gelangen.", scenario: "Das Wasser ist verschmutzt. Der Wald wird abgeholzt. Die Menschen beschweren sich." },
    3: { label: "Stufe 3", theme: "Das System braucht keine Verbote mehr. Du beginnst, deine Forderung umzuformulieren, bevor jemand antwortet.", scenario: "Niemand hat dich aufgefordert, aufzuhören. Die Grenzen erscheinen dir jetzt als eigene, vernünftige Gedanken." },
  },
  decisions: {
    "visible-voice": {
      prompt: "Der Vorschlag kommt in die öffentliche Anhörung. Was tust du zuerst?", detail: "Der Saal ist offen, die Mikrofone funktionieren und beide Seiten haben Redezeit.",
      choices: {
        "speak": { label: "Das Wort ergreifen", response: "Die Menschen hören zu. Einige stimmen zu. Andere schauen weg." },
        "organize": { label: "Sich organisieren", response: "Die Unterstützung wächst. Es wird lauter im Saal und die Stimmen lassen sich schwerer überhören." },
        "publish": { label: "Beweise veröffentlichen", response: "Die Beweise machen die Runde. Der Konflikt wird sichtbar." },
        "vote": { label: "Abstimmen", response: "Deine Stimme wird gezählt. Vorerst wirkt das System fair." },
      },
    },
    "visible-record": {
      prompt: "Der Gemeinderat veröffentlicht ein Kurzprotokoll ohne die Einwände der Bevölkerung.", detail: "Das Protokoll kann noch berichtigt werden.",
      choices: {
        "minutes": { label: "Vollständiges Protokoll fordern", response: "Die ausgelassenen Einwände stehen wieder im amtlichen Protokoll." },
        "residents": { label: "Die Anwohner zurückholen", response: "Der Saal füllt sich wieder. Die Aussagen verleihen dem Protokoll Gewicht." },
        "comments": { label: "Schriftlich Stellung nehmen", response: "Deine Anmerkungen werden erfasst und beigefügt, aber nicht besprochen." },
        "trust": { label: "Der Zusammenfassung vertrauen", response: "Der Konflikt wird kürzer, übersichtlicher und leichter zu steuern." },
      },
    },
    "visible-proof": {
      prompt: "Die Baufirma stellt den Umweltverträglichkeitsbericht infrage.", detail: "Die Fakten sind öffentlich umstritten, aber noch für alle sichtbar.",
      choices: {
        "verify": { label: "Öffentlich prüfen lassen", response: "Unabhängige Fachleute bestätigen das zentrale Ergebnis." },
        "circulate": { label: "Den Bericht verbreiten", response: "Der Bericht erreicht Menschen außerhalb der Anhörung." },
        "review": { label: "Die amtliche Prüfung abwarten", response: "Die Prüfung beginnt. Der Zeitplan für die Entscheidung läuft weiter." },
        "withdraw": { label: "Die Aussage zurückziehen", response: "Der Beweis bleibt gültig, hat aber im Saal keine Wirkung mehr." },
      },
    },
    "visible-count": {
      prompt: "Die Schlussabstimmung ist für Freitagnachmittag angesetzt.", detail: "Noch können alle sehen, wo die Entscheidung fällt.",
      choices: {
        "attend": { label: "An der Sitzung teilnehmen", response: "Deine Anwesenheit macht es schwerer, die Abstimmung durchzupeitschen." },
        "monitor": { label: "Die Auszählung beobachten", response: "Die Stimmenzahl und jede Enthaltung werden öffentlich." },
        "press": { label: "Die Presse einladen", response: "Die Abstimmung bekommt ein Publikum. Die Regeln bleiben gleich." },
        "proxy": { label: "Das Ergebnis der Stellvertretung akzeptieren", response: "Das Verfahren endet ohne eine weitere Frage." },
      },
    },
    "visible-outcome": {
      prompt: "Der Park bleibt erhalten, aber ein Teil des Grundstücks wird einem Investor angeboten.", detail: "Ein sichtbarer Konflikt endet selten mit einem vollständigen Sieg.",
      choices: {
        "defend": { label: "Den ganzen Park verteidigen", response: "Der Konflikt bleibt offen und die Grenze umstritten." },
        "negotiate": { label: "Über die Grenze verhandeln", response: "Durch einen öffentlichen Kompromiss bleibt ein kleinerer Park erhalten." },
        "challenge": { label: "Die Entscheidung anfechten", response: "Der Einspruch hält die Frage offen, verzögert aber das Ergebnis." },
        "move": { label: "Die Sache abhaken", response: "Schon bald erinnern sich alle nur noch an die neue Grenze." },
      },
    },
    "agenda-entry": {
      prompt: "Die Gemeinde veröffentlicht die Tagesordnung. Dein Anliegen fehlt.", detail: "Du kannst noch wählen, aber nur unter den Themen, die das System vorbereitet hat.", systemNote: "Dieses Thema steht derzeit nicht auf der Tagesordnung.",
      choices: {
        "tourism": { label: "Über die Tourismusstrategie sprechen", response: "Der Fluss erscheint als Kulisse. Das verschmutzte Wasser gerät aus dem Blick." },
        "image": { label: "Das öffentliche Ansehen verbessern", response: "Deine Botschaft wird angenommen, umformuliert und unter Kommunikationszielen begraben.", originalLabel: "Beweise zur Wasserqualität vorlegen" },
        "identity": { label: "Die lokale Identität feiern", response: "Der Wald wird zum Symbol, während die Abholzung auf der Tagesordnung fehlt." },
        "postpone": { label: "Umweltfragen vertagen", response: "Deine Wahl wurde vermerkt. Die Tagesordnung bleibt unverändert." },
      },
    },
    "agenda-request": {
      prompt: "Du beantragst eine Dringlichkeitsdebatte über die Ergebnisse der Wasseranalysen.", detail: "Der Antrag liegt vor. Sein Weg durch das Verfahren ist weniger gewiss.", systemNote: "Genehmigung erforderlich. Die Antwort verzögert sich.",
      choices: {
        "submit": { label: "Aufnahme in die Tagesordnung beantragen", response: "Der Antrag bekommt eine Nummer und wartet ohne Aussprachetermin.", status: "In Bearbeitung" },
        "committee": { label: "Beim Ausschussvorsitz nachfragen", response: "Der Vorsitz erkennt das Problem an und verweist zurück auf das Verfahren." },
        "public": { label: "Die Ergebnisse veröffentlichen", response: "Die Ergebnisse machen die Runde, doch der Rat spricht über das Vertrauen der Öffentlichkeit." },
        "emergency": { label: "Dringlichkeitsabstimmung beantragen", response: "Der Eilweg bleibt bis zur Genehmigung gesperrt.", disabledReason: "Nicht verfügbar. Die Genehmigung wird noch geprüft." },
      },
    },
    "agenda-language": {
      prompt: "Die Verantwortlichen wollen die Verschmutzung erwähnen, wenn die Formulierung geändert wird.", detail: "Das Thema wird erst zugelassen, wenn die Verantwortlichen ungenannt bleiben.",
      choices: {
        "incident": { label: "Von einem vorübergehenden Vorfall sprechen", response: "Das Problem erscheint als Einzelfall im Protokoll.", originalLabel: "Den Verursacher nennen" },
        "concern": { label: "Allgemeine Bedenken anmelden", response: "Die Bedenken finden Gehör, weil sie weder Verantwortliche noch eine Frist benennen." },
        "names": { label: "Namen und Daten beibehalten", response: "Die Erklärung fehlt in der amtlichen Zusammenfassung, bleibt aber öffentlich." },
        "technical": { label: "Dem technischen Dienst überlassen", response: "Die Verantwortung verliert sich in einer künftigen Begutachtung." },
      },
    },
    "agenda-window": {
      prompt: "Am Ende der Sitzung bekommt die Öffentlichkeit zwei Minuten für Stellungnahmen.", detail: "Es gibt Raum, doch er ist so bemessen, dass das Thema in engen Grenzen bleibt.", systemNote: "Das Thema existiert. Der Platz dafür fehlt.",
      choices: {
        "two-minutes": { label: "Die zwei Minuten nutzen", response: "Du kommst zu Wort, nachdem die Beschlüsse bereits protokolliert sind." },
        "outside": { label: "Vor dem Saal sprechen", response: "Die Menschen hören die ganze Begründung. Auf der Tagesordnung kommt sie nicht an." },
        "summary": { label: "Eine kürzere Zusammenfassung schicken", response: "Der Text passt ins Formular. Die Kette der Verantwortlichkeiten geht verloren." },
        "next": { label: "Die nächste Sitzung abwarten", response: "Die nächste Tagesordnung wird ohne das Thema entworfen." },
      },
    },
    "agenda-normal": {
      prompt: "Einen Monat später gilt die Verschmutzung als altes Anliegen.", detail: "Die Verzögerung wirkt allmählich wie ein Beleg dafür, dass es nichts Dringendes gab.",
      choices: {
        "timeline": { label: "Die Chronologie der Verzögerungen veröffentlichen", response: "Das Verfahren selbst wird als Teil der Geschichte sichtbar." },
        "status": { label: "Erneut nach dem Stand fragen", response: "Du erhältst einen neuen Antworttermin. Einen Entscheidungstermin bekommst du nicht.", status: "In Bearbeitung" },
        "campaign": { label: "An der Imagekampagne mitwirken", response: "Der Fluss kehrt als makelloses Logo hinter einem öffentlichen Slogan zurück." },
        "accept": { label: "Die Verzögerung hinnehmen", response: "Das Ausbleiben einer Entscheidung wird selbst zur Entscheidung." },
      },
    },
    "invisible-question": {
      prompt: "Dir fallen neue Untersuchungsergebnisse auf, die der offiziellen Erklärung widersprechen.", detail: "Noch bevor du sprichst, hörst du schon die möglichen Reaktionen.",
      choices: {
        "ask": { label: "Eine Frage stellen", response: "Die Frage ist klar, doch du schwächst den letzten Satz ab.", thought: "Vielleicht ist das zu viel." },
        "evidence": { label: "Beweise veröffentlichen", response: "Du bereitest die Beweise vor und streichst dann den stärksten Vergleich.", thought: "Die Leute werden sagen, ich übertreibe." },
        "gather": { label: "Zu einer Versammlung aufrufen", response: "Du entwirfst die Einladung und beschränkst sie dann auf ein privates Gespräch.", thought: "Vielleicht will dort niemand gesehen werden." },
        "reasonable": { label: "Vernünftig bleiben", response: "Du wartest. Nichts hindert dich offen daran, wieder zu warten." },
      },
    },
    "invisible-tone": {
      prompt: "Ein Kollege sagt, deine Wortwahl könne den künftigen Zugang zu Informationen gefährden.", detail: "Du hast noch Zugang. Schon die Möglichkeit, ihn zu verlieren, prägt deinen Ton.",
      choices: {
        "direct": { label: "Die direkte Frage beibehalten", response: "Die Frage bleibt, aber du gehst die Folgen öfter durch als die Fakten.", thought: "Werden sie meine Anrufe nicht mehr annehmen?" },
        "neutral": { label: "Neutral formulieren", response: "Aus Verantwortung wird eine Situation, für die niemand verantwortlich ist.", thought: "Neutral klingt sicherer." },
        "private": { label: "Unter vier Augen fragen", response: "Dir wird Verständnis entgegengebracht, ohne dass es öffentlich festgehalten wird.", thought: "Wenigstens hört mir jemand zu." },
        "reasonable": { label: "Vernünftig bleiben", response: "Du ersetzt die Forderung durch eine Bitte um Klärung." },
      },
    },
    "invisible-moment": {
      prompt: "Die Beweise liegen bereit, aber die Öffentlichkeit interessiert sich inzwischen für etwas anderes.", detail: "Es gibt keine Frist. Dadurch wirkt jeder spätere Zeitpunkt günstiger.",
      choices: {
        "now": { label: "Jetzt veröffentlichen", response: "Die Beweise gelangen an die Öffentlichkeit, bevor der Moment verstreicht.", thought: "Vielleicht ist der falsche Zeitpunkt der einzige, den ich habe." },
        "context": { label: "Mehr Hintergrund liefern", response: "Das Dokument wächst, während die Entscheidung voranschreitet.", thought: "Niemand soll es abtun können." },
        "moment": { label: "Den richtigen Moment abwarten", response: "Der richtige Moment wird zu einem Horizont ohne festes Datum.", thought: "Ich sollte auf den richtigen Moment warten." },
        "reasonable": { label: "Vernünftig bleiben", response: "Du legst den Entwurf unter einem sorgfältig gewählten Dateinamen ab." },
      },
    },
    "invisible-others": {
      prompt: "Mehrere Menschen stimmen dir unter vier Augen zu, vermeiden es aber, das öffentlich zu sagen.", detail: "Alle deuten das Schweigen der anderen als Hinweis.",
      choices: {
        "invite": { label: "Sie öffentlich einladen", response: "Einige antworten. Die Einladung zeigt, dass Schweigen keine Zustimmung war.", thought: "Jemand muss den ersten Schritt machen." },
        "small": { label: "Eine kleine private Gruppe bilden", response: "Die Gruppe entsteht, doch ihre Forderung dringt nicht nach außen.", thought: "Im kleinen Kreis ist es vorerst sicherer." },
        "assume": { label: "Davon ausgehen, dass sie nicht kommen", response: "Du sagst eine Veranstaltung ab, die keine Behörde verbieten musste.", thought: "Es wird sich sowieso nichts ändern." },
        "reasonable": { label: "Vernünftig bleiben", response: "Du beschließt, niemanden in eine unangenehme Lage zu bringen." },
      },
    },
    "invisible-demand": {
      prompt: "Du formulierst die endgültige öffentliche Forderung.", detail: "Der Cursor wartet an der Stelle, an der der stärkste Satz stehen sollte.",
      choices: {
        "name": { label: "Benennen, was sich ändern muss", response: "Die Forderung bleibt konkret genug, um Verantwortung einzufordern.", thought: "Klarheit ist keine Übertreibung." },
        "suggest": { label: "Einen Vorschlag daraus machen", response: "Der Text wird begrüßt, weil er keine Antwort mehr verlangt.", thought: "Ein Vorschlag kommt vielleicht weiter." },
        "remove": { label: "Den stärksten Satz streichen", response: "Das Dokument ist leichter zu veröffentlichen, aber schwerer in die Tat umzusetzen.", thought: "Die Leute werden verstehen, was ich meinte." },
        "reasonable": { label: "Vernünftig bleiben", response: "Du veröffentlichst eine Erklärung, die das System selbst hätte schreiben können." },
      },
    },
  },
};
