import type { RogoznaTranslation } from "../rogozna-interactive";

export const fr: RogoznaTranslation = {
  listingSeoDescription: "Les formats interactifs d’Avangarda sur le pouvoir, les preuves, les procédures et le coût des retards.",
  seoDescription: "Une simulation environnementale interactive sur les preuves, les institutions, les dégâts et le prix de l’attente.",
  introEyebrow: "État du terrain",
  introStatement: "La montagne semble toujours la même.",
  introCopy: "Pourtant, les traces sont déjà là. Tu ignores encore ce qui se passe. Tu sais seulement que la montagne change.",
  phases: {
    "1": {
      label: "Phase 1",
      theme: "La montagne semble toujours la même.",
      scenario: "Tu ignores encore ce qui se passe. Tu sais seulement que la montagne change.",
      decisions: {
        "trace-entry": {
          prompt: "Trois petits changements apparaissent en même temps. Par où commencer ?",
          detail: "Aucun indice ne suffit à lui seul pour nommer le problème.",
          choices: {
            "forest-marks": ["Photographier les arbres marqués", "Les marques forment une ligne qui se poursuit au-delà de la clairière visible."],
            "creek-first-sample": ["Prélever le premier échantillon d’eau", "L’eau est trouble. Un échantillon garde davantage qu’une impression."],
            "village-first-talk": ["Demander qui s’en est aperçu en premier", "Deux personnes décrivent le même bruit entendu deux nuits différentes."]
          }
        },
        "trace-road": {
          prompt: "Des traces de pneus fraîches coupent un ancien sentier.",
          detail: "La route existe déjà, avant toute explication publique.",
          choices: {
            "road-machinery-photo": ["Photographier les traces des engins", "L’image montre l’ampleur des travaux, sans dire qui les a autorisés."],
            "road-route-note": ["Cartographier le tracé modifié", "Une note de terrain relie la nouvelle route aux arbres marqués."],
            "road-worker-source": ["Parler sans noter de nom", "Un ouvrier confirme que la route ne constitue que la première étape."]
          }
        },
        "trace-water": {
          prompt: "Le ruisseau change de couleur après la pluie.",
          detail: "On peut encore attribuer ce changement visible au temps qu’il fait.",
          choices: {
            "creek-lab-sample": ["Documenter un prélèvement", "Consigner chaque étape de la conservation prend du temps, mais permettra de vérifier l’échantillon plus tard."],
            "archive-water-record": ["Trouver un ancien relevé sur l’eau", "La comparaison révèle que la turbidité n’a pas toujours été décrite ainsi."],
            "creek-publish-image": ["Publier aussitôt la photo", "La photo circule vite. La cause reste à vérifier."]
          }
        },
        "trace-first-publication": {
          prompt: "On te demande si tu vas prendre la parole en public.",
          detail: "La rapidité peut attirer l’attention. Elle peut aussi figer une première version fragile.",
          choices: {
            "publish-first-claim": ["Publier une affirmation catégorique", "Tu as la primeur de l’information, mais ton dossier a encore des lacunes."],
            "wait-first-confirmation": ["Attendre une autre confirmation", "Le dossier se consolide pendant que le terrain continue de changer."],
            "publish-limited-note": ["Publier une note de terrain limitée", "Tu décris ce qui est visible et précises ce qui reste à confirmer."]
          }
        }
      }
    },
    "2": {
      label: "Phase 2",
      theme: "L’indice entre dans un système de délais et de compétences administratives.",
      scenario: "Les institutions répondent. Le terrain n’attend pas leur réponse.",
      decisions: {
        "procedure-request": {
          prompt: "Une institution te demande de préciser le lieu et les preuves.",
          detail: "La qualité de ta demande dépend désormais de ce que tu as déjà recueilli.",
          choices: {
            "request-with-attachments": ["Envoyer une demande précise avec des pièces jointes", "La demande est acceptée et transmise à un autre service."],
            "request-generic": ["Envoyer une demande générale", "On te répond en te demandant de préciser l’objet de ta première demande."],
            "field-before-request": ["Retourner d’abord sur place", "La nouvelle clairière permettra de joindre des coordonnées précises à ta prochaine demande."],
            "ask-village-location": ["Demander aux habitants de situer le tracé", "Le tracé prend sens, mais une personne demande à garder l’anonymat."]
          }
        },
        "procedure-annex": {
          prompt: "Un document renvoie à une annexe absente de la version publique.",
          detail: "La page manquante est peut-être banale. Elle peut aussi contenir le détail utile.",
          choices: {
            "archive-find-annex": ["Chercher l’annexe dans les archives", "Une page numérisée relie la route à une zone de travaux plus vaste."],
            "institution-request-annex": ["Demander l’annexe manquante", "La demande est enregistrée. La possibilité de communiquer l’annexe sera étudiée."],
            "road-check-annex": ["Comparer le document à la route", "Les mesures sur le papier correspondent désormais à une entaille visible sur le terrain."]
          }
        },
        "procedure-response": {
          prompt: "La première réponse officielle estime les éléments insuffisants pour intervenir.",
          detail: "Une réponse existe. Reste à savoir ce qu’elle nous apprend.",
          choices: {
            "compare-response-sample": ["Comparer la réponse à ton échantillon", "Les dates révèlent un intervalle dont la réponse ne dit rien."],
            "clarify-response": ["Demander quelles preuves suffiraient", "La réponse énumère les étapes de la procédure sans préciser le seuil requis."],
            "appeal-response": ["Contester la réponse de pure forme", "Le recours garde le dossier ouvert. Le temps continue de passer."],
            "publish-response": ["Publier la réponse avec le dossier", "La question restée sans réponse fait désormais partie du récit documenté."]
          }
        },
        "procedure-trust": {
          prompt: "Un habitant propose un autre témoignage si la première source a été traitée avec précaution.",
          detail: "La confiance change ce que le village accepte de consigner.",
          choices: {
            "deep-testimony": ["Recueillir un témoignage détaillé en protégeant la source", "Le récit établit un lien entre les travaux de nuit, l’eau et la nouvelle route."],
            "guarded-testimony": ["Ne consigner que les éléments vérifiables", "Faute de confiance, le récit reste bref."],
            "protect-source-first": ["Convenir des protections avant d’enregistrer", "La source tait son nom mais te donne une chronologie vérifiable."],
            "seek-second-record": ["Vérifier le récit dans les registres publics", "Le document confirme la date, sans établir chaque détail."]
          }
        }
      }
    },
    "3": {
      label: "Phase 3",
      theme: "Les changements sont visibles. Les explications qui les banalisent aussi.",
      scenario: "Pour évoquer le terrain, on parle maintenant de développement, de préparatifs et de désagréments temporaires.",
      decisions: {
        "normalization-development": {
          prompt: "La route est présentée comme un avantage pour la population locale.",
          detail: "Une route utile et des travaux nuisibles peuvent figurer sur la même photo.",
          choices: {
            "archive-development-claim": ["Vérifier les promesses de développement", "Le plan cite les avantages mais renvoie le coût environnemental à un autre dossier."],
            "publish-official-frame": ["Répéter l’explication officielle", "L’explication se diffuse plus vite que les preuves laissées sans réponse."],
            "road-return-photo": ["Photographier les personnes qui ne peuvent plus passer", "La route devient aussi une frontière qui a changé de place."]
          }
        },
        "normalization-water": {
          prompt: "Les autorités affirment qu’aucune pollution n’est confirmée.",
          detail: "L’absence de confirmation est présentée comme la certitude qu’il n’y a pas de pollution.",
          choices: {
            "creek-second-sample": ["Documenter un second prélèvement", "Les deux échantillons témoignent d’une évolution qui dépasse le cadre d’une seule journée inhabituelle."],
            "institution-wait-lab": ["Attendre la réponse officielle du laboratoire", "Le délai est prolongé. Le ruisseau, lui, n’obtient aucun sursis."],
            "publish-denial-context": ["Publier le démenti en documentant ses limites", "La phrase officielle reste visible à côté de ce qu’elle ne permet pas d’établir."]
          }
        },
        "normalization-source": {
          prompt: "Une source peut expliquer le calendrier du chantier mais craint d’être identifiée.",
          detail: "Le détail le plus convaincant est peut-être celui que tu ne peux publier en entier.",
          choices: {
            "source-protected-context": ["Protéger la source et vérifier le détail", "Le témoignage éclaire le contexte sans rendre le nom public."],
            "source-limited-context": ["Accepter quelques confidences hors publication", "La méfiance limite les précisions, mais tu obtiens une nouvelle date à vérifier."],
            "source-demand-name": ["Demander une déclaration signée", "La conversation s’arrête avant que le détail essentiel ne soit répété."],
            "archive-verify-schedule": ["Vérifier le calendrier sans la source", "La date d’un marché public étaye une partie du témoignage."]
          }
        },
        "normalization-publication": {
          prompt: "Un schéma se dégage, mais il manque encore un fait central.",
          detail: "Pour la première fois, une décision peut déterminer la crédibilité de tout le dossier.",
          choices: {
            "publish-pattern-now": ["Publier immédiatement l’accusation complète", "L’article attire l’attention avant que son lien central ne soit établi."],
            "publish-with-limits": ["Décrire le schéma en précisant les limites", "La version publique distingue les faits vérifiés des questions ouvertes."],
            "wait-central-proof": ["Attendre la confirmation décisive", "Le dossier progresse lentement tandis que les dégâts se poursuivent."]
          }
        }
      }
    },
    "4": {
      label: "Phase 4",
      theme: "Le changement du paysage ne fait plus guère de doute.",
      scenario: "Il reste à décider ce qui peut encore être documenté, protégé et rendu public.",
      decisions: {
        "consequence-return": {
          prompt: "Tu retrouves un paysage qui ne correspond plus à ta première note de terrain.",
          detail: "Tes choix précédents déterminent ce que ce retour peut prouver.",
          choices: {
            "forest-repeat-photo": ["Reprendre la première photo à l’identique", "Le même cadrage mesure désormais ce qui a disparu."],
            "creek-repeat-sample": ["Prélever le dernier échantillon d’eau", "La série d’échantillons transforme un soupçon en chronologie."],
            "village-cost-testimony": ["Consigner qui en paie le prix", "Le dernier témoignage décrit ce que les relevés techniques omettent."]
          }
        },
        "consequence-dossier": {
          prompt: "Les preuves doivent former un dossier lisible.",
          detail: "Un amas de fichiers ne suffit pas à informer le public.",
          choices: {
            "archive-crosscheck-dossier": ["Recouper l’ensemble du dossier", "Quatre types de preuves confirment désormais le même enchaînement."],
            "archive-build-chronology": ["Reconstituer la chronologie à partir des fragments", "La chronologie est utile mais des lacunes importantes restent visibles."],
            "institution-final-response": ["Demander une dernière réponse concrète", "Une réponse indique une date et un service responsable. Elle arrive tard."],
            "village-review-record": ["Faire relire le dossier par les sources protégées", "La relecture élimine un détail risqué et consolide le reste."]
          }
        },
        "consequence-publish": {
          prompt: "Le dossier est assez solide pour quitter ton écran.",
          detail: "Ce que tu publies maintenant déterminera ce que le public pourra encore retracer.",
          choices: {
            "publish-complete-dossier": ["Publier le dossier vérifié", "Le dossier relie les observations de terrain, les témoignages, les documents et les réponses officielles."],
            "publish-protected-dossier": ["Publier en protégeant les sources et en précisant les limites", "Le récit garde ses preuves essentielles sans exposer les personnes qui les ont fournies."],
            "wait-final-authority": ["Attendre une confirmation officielle de plus", "La confirmation se transforme en un nouveau cycle de démarches."]
          }
        },
        "consequence-record": {
          prompt: "Choisis ce que le dossier final protégera.",
          detail: "Aucune fin ne rend à la montagne son état du premier écran.",
          choices: {
            "record-people-and-proof": ["Protéger les personnes et préserver les preuves", "Le dossier reste public, vérifiable et attentif aux personnes qui en ont payé le prix."],
            "record-release-raw": ["Diffuser les archives brutes", "La visibilité maximale dévoile autant les éléments utiles que les détails qui exigeaient du contexte."],
            "record-preserve-only": ["Conserver les relevés sans les publier pour l’instant", "Les preuves subsistent, mais la trace publique reste incomplète."]
          }
        }
      }
    }
  },
  endings: {
    early: {
      eyebrow: "Publication prématurée",
      title: "Tu as publié avant les autres. Cela ne te donnait pas forcément raison.",
      copy: "L’affirmation a été rendue publique avant que les preuves soient assez diverses et solides. L’article a gardé l’attention du public mais perdu une partie de sa crédibilité.",
      quote: "La précipitation a aggravé les dégâts."
    },
    procedure: {
      eyebrow: "Le silence de la procédure",
      title: "Le système n’a pas dit non. Il a simplement attendu plus longtemps que la montagne.",
      copy: "Les demandes, les échéances et les réponses de procédure se sont accumulées tandis que les informations concrètes restaient rares.",
      quote: "Chaque réponse portait une date. Le terrain en portait les conséquences."
    },
    trace: {
      eyebrow: "Une trace subsiste",
      title: "Tu n’as pas sauvé toute la montagne. Tu ne l’as pas laissée disparaître dans l’indifférence.",
      copy: "Des preuves variées, des sources protégées et une publication rigoureuse ont laissé un dossier qu’on peut encore vérifier.",
      quote: "Même la meilleure fin comporte une perte."
    },
    late: {
      eyebrow: "La preuve arrive trop tard",
      title: "Tu as prouvé ce qui s’est passé. Tu n’es pas arrivé à temps pour l’empêcher.",
      copy: "Le dossier s’est renforcé, mais le temps et les dégâts ont dépassé le point où les preuves seules auraient pu permettre de réparer le terrain.",
      quote: "La certitude est venue après la transformation du paysage."
    }
  },
  contextIntro: "Les atteintes à l’environnement commencent rarement par un seul événement majeur. Elles se dessinent plus souvent au fil de petits changements, de retards, de réponses incomplètes et de moments où les preuves manquaient encore. Cette simulation montre le coût du temps écoulé entre la première trace et la reconnaissance publique du problème.",
  contextCards: [
    {
      title: "Trace",
      copy: "Le problème se manifeste d’abord par un soupçon, une modification des lieux ou un témoignage encore à confirmer."
    },
    {
      title: "Procédure",
      copy: "Les institutions peuvent répondre sans qu’il y ait de progrès concret. La procédure prend du temps et le terrain change."
    },
    {
      title: "Conséquence",
      copy: "Quand les preuves deviennent incontestables, il faut se demander à la fois ce qui s’est passé et ce qu’on peut encore restaurer."
    }
  ],
  inspiration: "Cette simulation s’inspire d’expériences de terrain où des changements de l’environnement ont été documentés. Elle ne formule aucune allégation concernant un événement, une personne ou une affaire judiciaire en particulier."
};
