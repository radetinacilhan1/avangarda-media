import type { RogoznaTranslation } from "../rogozna-interactive";

export const de: RogoznaTranslation = {
  listingSeoDescription: "Interaktive Formate von Avangarda über Macht, Belege, Verfahren und den Preis des Wartens.",
  seoDescription: "Eine interaktive Umweltsimulation über Beweise, Behörden, Schäden und die Folgen von Verzögerungen.",
  introEyebrow: "Lage vor Ort",
  introStatement: "Der Berg sieht noch genauso aus.",
  introCopy: "Doch die Spuren sind schon da. Du weißt noch nicht, was passiert. Du weißt nur, dass der Berg sich verändert.",
  phases: {
    "1": {
      label: "Phase 1",
      theme: "Der Berg sieht noch genauso aus.",
      scenario: "Du weißt noch nicht, was passiert. Du weißt nur, dass der Berg sich verändert.",
      decisions: {
        "trace-entry": {
          prompt: "Drei kleine Veränderungen fallen dir gleichzeitig auf. Wo fängst du an?",
          detail: "Keine Spur reicht für sich allein aus, um das Problem zu benennen.",
          choices: {
            "forest-marks": ["Markierte Bäume fotografieren", "Die Markierungen bilden eine Linie, die über die sichtbare Lichtung hinausführt."],
            "creek-first-sample": ["Die erste Wasserprobe nehmen", "Das Wasser ist trüb. Eine Probe hält mehr fest als einen Eindruck."],
            "village-first-talk": ["Fragen, wem es zuerst aufgefallen ist", "Zwei Menschen beschreiben dasselbe Geräusch in unterschiedlichen Nächten."]
          }
        },
        "trace-road": {
          prompt: "Frische Reifenspuren kreuzen einen alten Pfad.",
          detail: "Die Straße ist schon da, ehe jemand öffentlich erklärt, wozu sie dient.",
          choices: {
            "road-machinery-photo": ["Maschinenspuren fotografieren", "Das Bild zeigt das Ausmaß der Arbeiten. Wer sie genehmigt hat, bleibt offen."],
            "road-route-note": ["Die geänderte Strecke einzeichnen", "Eine Feldnotiz stellt einen Zusammenhang zwischen der neuen Straße und den markierten Bäumen her."],
            "road-worker-source": ["Ein Gespräch führen, ohne den Namen festzuhalten", "Ein Arbeiter bestätigt, dass die Straße erst der erste Schritt ist."]
          }
        },
        "trace-water": {
          prompt: "Nach dem Regen ändert der Bach seine Farbe.",
          detail: "Noch lässt sich die sichtbare Veränderung mit dem Wetter abtun.",
          choices: {
            "creek-lab-sample": ["Eine Probe nehmen und den Ablauf dokumentieren", "Die lückenlose Dokumentation der Probenkette kostet Zeit, ermöglicht aber eine spätere Überprüfung."],
            "archive-water-record": ["Eine frühere Wasseruntersuchung suchen", "Der Vergleich zeigt, dass die Trübung früher anders beschrieben wurde."],
            "creek-publish-image": ["Das Bild sofort veröffentlichen", "Das Bild verbreitet sich rasch. Die Ursache ist weiter ungeklärt."]
          }
        },
        "trace-first-publication": {
          prompt: "Man fragt dich, ob du dich öffentlich äußern wirst.",
          detail: "Schnelligkeit kann Aufmerksamkeit schaffen. Sie kann auch eine schwach belegte erste Fassung verfestigen.",
          choices: {
            "publish-first-claim": ["Eine klare Behauptung veröffentlichen", "Du bist zuerst dran, aber dein Dossier hat noch Lücken."],
            "wait-first-confirmation": ["Auf eine weitere Bestätigung warten", "Die Beweislage verbessert sich, während sich das Gelände weiter verändert."],
            "publish-limited-note": ["Eine begrenzte Feldnotiz veröffentlichen", "Du beschreibst das Sichtbare und kennzeichnest, was noch nicht bestätigt ist."]
          }
        }
      }
    },
    "2": {
      label: "Phase 2",
      theme: "Die Spur gerät in ein Geflecht von Fristen und Zuständigkeiten.",
      scenario: "Die Behörden antworten. Die Veränderungen vor Ort warten nicht auf die Antwort.",
      decisions: {
        "procedure-request": {
          prompt: "Eine Behörde bittet um genauere Angaben zum Ort und zu den Belegen.",
          detail: "Die Qualität der Anfrage hängt jetzt davon ab, was du schon gesammelt hast.",
          choices: {
            "request-with-attachments": ["Eine präzise Anfrage mit Anlagen schicken", "Die Anfrage wird angenommen und an eine andere Abteilung weitergeleitet."],
            "request-generic": ["Eine allgemeine Anfrage stellen", "Die Antwort bittet dich um eine genauere Erklärung, was du mit der ersten Anfrage wissen wolltest."],
            "field-before-request": ["Zuerst ins Gelände zurückkehren", "Die neue Lichtung liefert genaue Koordinaten für eine spätere Anfrage."],
            "ask-village-location": ["Anwohner nach dem Verlauf der Strecke fragen", "Der Verlauf wird verständlicher. Eine Person bittet darum, ihren Namen nicht zu nennen."]
          }
        },
        "procedure-annex": {
          prompt: "Ein Dokument verweist auf eine Anlage, die in der öffentlichen Fassung fehlt.",
          detail: "Die fehlende Seite kann reine Routine sein. Vielleicht enthält sie aber das entscheidende Detail.",
          choices: {
            "archive-find-annex": ["Die Anlage im Archiv suchen", "Eine eingescannte Seite verbindet die Straße mit einem größeren Baugebiet."],
            "institution-request-annex": ["Die fehlende Anlage anfordern", "Die Anfrage wurde registriert. Ob die Anlage zugänglich gemacht werden kann, wird geprüft."],
            "road-check-annex": ["Das Dokument mit der Straße abgleichen", "Die Maße auf dem Papier passen jetzt zu einem sichtbaren Einschnitt im Gelände."]
          }
        },
        "procedure-response": {
          prompt: "Laut erster offizieller Antwort reichen die Anhaltspunkte nicht zum Eingreifen aus.",
          detail: "Eine Antwort liegt vor. Wie viel Information sie enthält, ist eine andere Frage.",
          choices: {
            "compare-response-sample": ["Die Antwort mit deiner Probe vergleichen", "Die Daten zeigen eine Lücke, auf die die Antwort nicht eingeht."],
            "clarify-response": ["Fragen, welche Beweise ausreichen würden", "Die Antwort zählt Verfahrensschritte auf und lässt die nötige Beweisschwelle offen."],
            "appeal-response": ["Gegen die formale Antwort Einspruch einlegen", "Durch den Einspruch bleibt die Akte offen und die Zeit läuft weiter."],
            "publish-response": ["Die Antwort zusammen mit den Belegen veröffentlichen", "Die unbeantwortete Frage wird selbst zum Teil der dokumentierten Geschichte."]
          }
        },
        "procedure-trust": {
          prompt: "Ein Dorfbewohner will mehr erzählen, sofern die frühere Quelle sorgsam behandelt wurde.",
          detail: "Das Vertrauen bestimmt, was die Menschen im Dorf zu Protokoll geben.",
          choices: {
            "deep-testimony": ["Eine ausführliche Aussage unter Quellenschutz aufnehmen", "Der Bericht verknüpft Nachtarbeit, Wasser und die neue Straße."],
            "guarded-testimony": ["Nur Bestätigtes festhalten", "Weil das Vertrauen noch fehlt, fällt die Aussage knapp aus."],
            "protect-source-first": ["Vor der Aufnahme den Schutz vereinbaren", "Die Quelle nennt keinen Namen, liefert aber einen überprüfbaren zeitlichen Ablauf."],
            "seek-second-record": ["Die Aussage anhand öffentlicher Unterlagen prüfen", "Das Dokument stützt das Datum, jedoch nicht jedes Detail."]
          }
        }
      }
    },
    "3": {
      label: "Phase 3",
      theme: "Die Veränderungen sind jetzt sichtbar. Ebenso die Erklärungen, die sie alltäglich erscheinen lassen.",
      scenario: "Wenn vom Gelände die Rede ist, spricht man von Entwicklung, Vorbereitungen und vorübergehenden Unannehmlichkeiten.",
      decisions: {
        "normalization-development": {
          prompt: "Die Straße wird als Vorteil für die Bevölkerung vor Ort dargestellt.",
          detail: "Eine nützliche Straße und schädliche Arbeiten können im selben Bild zu sehen sein.",
          choices: {
            "archive-development-claim": ["Das Entwicklungsversprechen prüfen", "Der Plan nennt Vorteile, verlagert die Umweltkosten aber in eine andere Akte."],
            "publish-official-frame": ["Die offizielle Erklärung wiederholen", "Die Erklärung verbreitet sich schneller als die Belege, auf die niemand eingeht."],
            "road-return-photo": ["Fotografieren, wer nicht mehr durchkommt", "Die Straße ist mehr als Infrastruktur. Sie verschiebt die Grenze für den Zugang."]
          }
        },
        "normalization-water": {
          prompt: "Laut Behörden ist keine Verschmutzung bestätigt.",
          detail: "Die fehlende Bestätigung wird als Beweis dafür dargestellt, dass es keine Verschmutzung gibt.",
          choices: {
            "creek-second-sample": ["Eine zweite Probe dokumentieren", "Die beiden Proben zeigen eine Veränderung über die Zeit, die über einen einzelnen ungewöhnlichen Tag hinausgeht."],
            "institution-wait-lab": ["Auf die offizielle Laborantwort warten", "Die Frist wird verlängert. Der Bach bekommt keinen Aufschub."],
            "publish-denial-context": ["Das Dementi mit seinen belegten Grenzen veröffentlichen", "Neben dem offiziellen Wortlaut steht nun, was er offenlässt."]
          }
        },
        "normalization-source": {
          prompt: "Eine Quelle kennt den Arbeitsplan, fürchtet aber, erkannt zu werden.",
          detail: "Das aussagekräftigste Detail ist womöglich gerade das, das du nicht vollständig veröffentlichen kannst.",
          choices: {
            "source-protected-context": ["Die Quelle schützen und das Detail prüfen", "Die Aussage hilft bei der Einordnung und der Name bleibt geschützt."],
            "source-limited-context": ["Ein begrenztes vertrauliches Gespräch akzeptieren", "Mangels Vertrauen bleiben Details lückenhaft, doch du erhältst ein neues Datum zum Prüfen."],
            "source-demand-name": ["Um eine namentliche Aussage bitten", "Das Gespräch endet, bevor das entscheidende Detail wiederholt wird."],
            "archive-verify-schedule": ["Den Zeitplan unabhängig von der Quelle prüfen", "Ein Vergabedatum stützt einen Teil der Aussage."]
          }
        },
        "normalization-publication": {
          prompt: "Ein Muster ist erkennbar, doch eine zentrale Tatsache bleibt unvollständig geklärt.",
          detail: "Das ist die erste Entscheidung, die über die Glaubwürdigkeit des gesamten Dossiers entscheiden kann.",
          choices: {
            "publish-pattern-now": ["Den Vorwurf jetzt vollständig veröffentlichen", "Die Geschichte findet Beachtung, bevor der zentrale Zusammenhang gesichert ist."],
            "publish-with-limits": ["Das Muster mit klaren Einschränkungen beschreiben", "Der öffentliche Bericht unterscheidet zwischen geprüften Fakten und offenen Fragen."],
            "wait-central-proof": ["Auf die entscheidende Bestätigung warten", "Das Dossier gewinnt langsam an Substanz. Der Schaden wächst ungebremst."]
          }
        }
      }
    },
    "4": {
      label: "Phase 4",
      theme: "Es besteht kaum noch Zweifel daran, dass sich das Gelände verändert hat.",
      scenario: "Jetzt ist zu entscheiden, was noch dokumentiert, geschützt und veröffentlicht werden kann.",
      decisions: {
        "consequence-return": {
          prompt: "Du kehrst in eine Landschaft zurück, die nicht mehr zur ersten Feldnotiz passt.",
          detail: "Frühere Entscheidungen bestimmen, was sich bei dieser Rückkehr beweisen lässt.",
          choices: {
            "forest-repeat-photo": ["Das erste Foto aus derselben Perspektive wiederholen", "Derselbe Bildausschnitt macht jetzt messbar, was fehlt."],
            "creek-repeat-sample": ["Die letzte Wasserprobe nehmen", "Aus einem Verdacht wird durch die Probenreihe ein zeitlicher Verlauf."],
            "village-cost-testimony": ["Festhalten, wer den Preis zahlt", "Die letzte Aussage dokumentiert, was die technischen Aufzeichnungen auslassen."]
          }
        },
        "consequence-dossier": {
          prompt: "Die Belege müssen zu einem lesbaren Bericht werden.",
          detail: "Ein Stapel Akten erklärt der Öffentlichkeit noch nichts.",
          choices: {
            "archive-crosscheck-dossier": ["Das ganze Dossier abgleichen", "Vier Arten von Belegen stützen jetzt denselben Ablauf."],
            "archive-build-chronology": ["Aus Bruchstücken eine Chronologie erstellen", "Die Chronologie hilft, aber wichtige Lücken bleiben sichtbar."],
            "institution-final-response": ["Eine letzte konkrete Antwort anfordern", "Eine Antwort nennt ein Datum und die zuständige Stelle. Sie kommt spät."],
            "village-review-record": ["Geschützte Quellen den Bericht prüfen lassen", "Die Prüfung entfernt ein riskantes Detail und stärkt den Rest."]
          }
        },
        "consequence-publish": {
          prompt: "Das Dossier ist weit genug, um deinen Bildschirm zu verlassen.",
          detail: "Was du jetzt veröffentlichst, bestimmt, was öffentlich nachvollziehbar bleibt.",
          choices: {
            "publish-complete-dossier": ["Das überprüfte Dossier veröffentlichen", "Der Bericht verbindet Beobachtungen vor Ort, Aussagen, Dokumente und Behördenantworten."],
            "publish-protected-dossier": ["Mit Quellenschutz und klaren Einschränkungen veröffentlichen", "Die Beweisgrundlage bleibt erhalten, ohne die Menschen bloßzustellen, die sie geliefert haben."],
            "wait-final-authority": ["Auf eine weitere behördliche Bestätigung warten", "Aus der Bestätigung wird eine weitere Verfahrensrunde."]
          }
        },
        "consequence-record": {
          prompt: "Entscheide, was der Abschlussbericht schützen soll.",
          detail: "Kein Ausgang bringt den Berg aus dem ersten Bild zurück.",
          choices: {
            "record-people-and-proof": ["Menschen schützen und Beweise sichern", "Der Bericht bleibt öffentlich und überprüfbar und nimmt Rücksicht auf die Menschen, die den Preis dafür gezahlt haben."],
            "record-release-raw": ["Das unbearbeitete Archiv freigeben", "Maximale Sichtbarkeit legt nützliches Material und auch Details offen, die eine Einordnung gebraucht hätten."],
            "record-preserve-only": ["Feldaufzeichnungen vorerst ohne Veröffentlichung sichern", "Die Beweise bleiben erhalten, doch die öffentliche Spur bleibt lückenhaft."]
          }
        }
      }
    }
  },
  endings: {
    early: {
      eyebrow: "Zu früh veröffentlicht",
      title: "Du warst zuerst da. Das hieß noch lange nicht, dass du recht hattest.",
      copy: "Die Behauptung wurde öffentlich, bevor die Belege vielfältig und belastbar genug waren. Die Geschichte behielt die Aufmerksamkeit, verlor aber einen Teil ihrer Glaubwürdigkeit.",
      quote: "Die Eile wurde selbst zum Teil des Schadens."
    },
    procedure: {
      eyebrow: "Das Schweigen des Verfahrens",
      title: "Das System sagte nicht Nein. Es wartete einfach länger, als der Berg es konnte.",
      copy: "Anfragen, Fristen und formale Antworten häuften sich. Konkrete Auskünfte blieben selten.",
      quote: "Jede Antwort trug ein Datum. Das Gelände trug die Folgen."
    },
    trace: {
      eyebrow: "Eine Spur blieb",
      title: "Du hast nicht den ganzen Berg gerettet. Du hast ihn auch nicht unbemerkt verschwinden lassen.",
      copy: "Verschiedene Belege, geschützte Quellen und eine sorgfältige Veröffentlichung hinterließen einen Bericht, der sich noch immer überprüfen lässt.",
      quote: "Auch der beste Ausgang enthält einen Verlust."
    },
    late: {
      eyebrow: "Zu spät bewiesen",
      title: "Du hast bewiesen, was passiert ist. Um es zu verhindern, kamst du zu spät.",
      copy: "Die Beweislage wurde belastbar, während Zeit und Schäden den Punkt überschritten, an dem Belege allein das Gelände hätten wiederherstellen können.",
      quote: "Die Gewissheit kam, als sich die Landschaft schon verändert hatte."
    }
  },
  contextIntro: "Umweltschäden beginnen selten mit einem einzigen großen Ereignis. Häufiger zeigen sie sich in kleinen Veränderungen, Verzögerungen, unvollständigen Antworten und Momenten, in denen die Belege noch nicht reichten. Die Simulation zeigt, was die Zeit zwischen der ersten Spur und der öffentlichen Anerkennung eines Problems kostet.",
  contextCards: [
    {
      title: "Spur",
      copy: "Ein Problem erscheint zuerst als Verdacht, Veränderung vor Ort oder noch unbestätigte Aussage."
    },
    {
      title: "Verfahren",
      copy: "Behörden können antworten, ohne dass sich tatsächlich etwas bewegt. Das Verfahren kostet Zeit, während das Gelände sich verändert."
    },
    {
      title: "Folge",
      copy: "Wenn die Beweise unwiderlegbar werden, stellt sich neben der Frage nach dem Geschehen auch die, was noch wiederhergestellt werden kann."
    }
  ],
  inspiration: "Die Simulation beruht auf Erfahrungen bei der Dokumentation von Umweltveränderungen vor Ort. Sie erhebt keine Behauptung zu einem konkreten Ereignis, einer Person oder einem Rechtsfall."
};
