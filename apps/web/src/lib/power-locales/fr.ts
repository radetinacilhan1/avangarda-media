import type { PowerTranslation } from "@/lib/power-locales";

export const fr: PowerTranslation = {
  listingIntro: "Un espace de simulations politiques et d’essais interactifs où l’on découvre les rouages d’un système à travers ses propres choix.",
  gameSubtitle: "Un jeu où tu peux choisir sans toujours avoir le dernier mot.",
  introEyebrow: "Condition de départ",
  introStatement: "Tu es libre de choisir.",
  introCopy: "Au départ, toutes les options sont visibles et les règles semblent neutres. Observe ce qui arrive à ta marge de manœuvre quand le pouvoir passe du conflit à l’ordre du jour, puis jusque dans tes propres attentes.",
  resultTitle: "Tu n’as pas perdu. On t’a appris à t’adapter.",
  resultCopy: "Le pouvoir n’a pas eu besoin de te faire taire. Il lui a suffi de t’apprendre ce qu’il fallait taire.",
  resultQuote: "Le résultat final retrace toutes les fois où les choix possibles étaient déjà façonnés avant ton clic. Il n’y a pas de score.",
  contextIntro: "Cette simulation dépasse le cas d’une personnalité politique ou d’une institution. Elle montre comment le pouvoir façonne nos choix à travers le conflit visible, la maîtrise de l’ordre du jour et les limites que l’on finit par se fixer quant à ce qu’on s’autorise à réclamer.",
  inspiration: "Cette simulation s’inspire de la théorie des trois dimensions du pouvoir de Steven Lukes.",
  seoDescription: "Une simulation interactive sur les choix, les procédures, le contrôle de l’ordre du jour et les limites de la capacité d’agir.",
  listingSeoDescription: "Découvrez les simulations politiques sur navigateur et les essais interactifs d’Avangarda.",
  context: [
    "Le pouvoir se voit. Il y a un conflit, les parties sont connues et la décision semble encore ouverte.",
    "Le problème existe, mais il n’arrive pas à l’ordre du jour. Si le système peut décider des sujets à débattre, il n’a pas besoin de l’emporter sur toi.",
    "Le pouvoir s’exerce le plus profondément quand, sans qu’on t’interdise rien, tu limites à l’avance ton imagination, tes mots et tes revendications.",
  ],
  resultVariants: {
    changed: { eyebrow: "Une marge de manœuvre subsiste", title: "Certains choix ont tout de même changé la donne.", copy: "Tu as maintenu plusieurs questions dans le débat public avec des faits précis et des responsabilités identifiables. Le système a tracé le parcours sans parvenir à façonner toutes les revendications." },
    symbolic: { eyebrow: "Visibilité sans contrôle", title: "Bien des choix sont restés visibles et symboliques.", copy: "Tu as pu parler, déposer des demandes et te montrer. Le dossier s’est étoffé plus facilement que ton influence sur la décision." },
    shaped: { eyebrow: "Adaptation achevée", title: "La plupart des choix étaient déjà façonnés avant ton clic.", copy: "Le système a rarement dû dire non. Il a restreint le vocabulaire, les délais et le sujet jusqu’à donner à l’obéissance les apparences d’un choix libre." },
  },
  levels: {
    1: { label: "Niveau 1", theme: "Le pouvoir se voit. Les parties sont connues. La décision semble encore ouverte.", scenario: "A veut un parc. B veut un parking." },
    2: { label: "Niveau 2", theme: "Avant même de savoir si tu peux gagner, il faut savoir si le sujet pourra entrer dans la salle.", scenario: "L’eau est polluée. On abat les arbres de la forêt. Les habitants se plaignent." },
    3: { label: "Niveau 3", theme: "Le système n’a plus besoin d’interdire. Tu commences à remanier ta demande avant même de recevoir une réponse.", scenario: "Personne ne t’a dit d’arrêter. Les limites prennent désormais la forme de tes propres réflexions, en apparence raisonnables." },
  },
  decisions: {
    "visible-voice": {
      prompt: "La proposition est soumise à une consultation publique. Que fais-tu en premier ?", detail: "La salle est ouverte, les micros fonctionnent et chaque partie a du temps de parole.",
      choices: {
        "speak": { label: "Prendre la parole", response: "Les gens écoutent. Certains approuvent. D’autres détournent le regard." },
        "organize": { label: "S’organiser", response: "Les soutiens se multiplient. Le ton monte dans la salle et il devient plus difficile de l’ignorer." },
        "publish": { label: "Publier les preuves", response: "Les preuves circulent. Le conflit devient visible." },
        "vote": { label: "Voter", response: "Ta voix est comptée. Pour l’instant, le système semble équitable." },
      },
    },
    "visible-record": {
      prompt: "La mairie publie un bref compte rendu qui omet les objections des habitants.", detail: "Il est encore possible de rectifier le compte rendu.",
      choices: {
        "minutes": { label: "Exiger le procès-verbal intégral", response: "Les objections omises réintègrent le dossier officiel." },
        "residents": { label: "Faire revenir les habitants", response: "La salle se remplit à nouveau. Les témoignages donnent du poids au compte rendu." },
        "comments": { label: "Envoyer des observations écrites", response: "Tes remarques sont enregistrées et jointes au dossier, mais elles ne sont pas débattues." },
        "trust": { label: "Se fier au résumé", response: "Le conflit devient plus court, plus net et plus facile à gérer." },
      },
    },
    "visible-proof": {
      prompt: "L’entreprise chargée des travaux conteste l’étude d’impact environnemental.", detail: "Les faits sont débattus en public et restent encore visibles.",
      choices: {
        "verify": { label: "Faire vérifier l’étude en public", response: "Des spécialistes indépendants confirment la principale conclusion." },
        "circulate": { label: "Diffuser le rapport", response: "Le rapport parvient à des personnes qui n’ont pas assisté à la consultation." },
        "review": { label: "Attendre l’examen officiel", response: "L’examen commence. Le calendrier des décisions n’attend pas." },
        "withdraw": { label: "Retirer l’affirmation", response: "La preuve reste valable, mais elle ne pèse plus dans la salle." },
      },
    },
    "visible-count": {
      prompt: "Le vote final est prévu vendredi après-midi.", detail: "Chacun peut encore voir où se prendra la décision.",
      choices: {
        "attend": { label: "Assister à la séance", response: "Ta présence rend plus difficile un vote précipité." },
        "monitor": { label: "Surveiller le dépouillement", response: "Le décompte des voix et chaque abstention deviennent publics." },
        "press": { label: "Inviter la presse", response: "Le vote gagne un public. Les règles restent les mêmes." },
        "proxy": { label: "Accepter le résultat par procuration", response: "La procédure se clôt sans autre question." },
      },
    },
    "visible-outcome": {
      prompt: "Le parc est sauvé, mais une partie du terrain reste proposée à un promoteur.", detail: "Un conflit visible se solde rarement par une victoire sans partage.",
      choices: {
        "defend": { label: "Défendre l’ensemble du parc", response: "Le conflit reste ouvert et le périmètre reste contesté." },
        "negotiate": { label: "Négocier le périmètre", response: "Un compromis public permet de préserver un parc plus petit." },
        "challenge": { label: "Contester la décision", response: "Le recours maintient la question ouverte, mais retarde l’issue." },
        "move": { label: "Passer à autre chose", response: "Très vite, les nouvelles limites sont les seules dont les gens se souviennent." },
      },
    },
    "agenda-entry": {
      prompt: "La municipalité publie l’ordre du jour. Ton problème n’y figure pas.", detail: "Tu peux encore choisir, mais seulement parmi les sujets préparés par le système.", systemNote: "Cette question ne figure pas à l’ordre du jour actuel.",
      choices: {
        "tourism": { label: "Débattre de la stratégie touristique", response: "La rivière sert de décor. La pollution de l’eau disparaît du débat." },
        "image": { label: "Améliorer l’image publique", response: "Ton message est accepté, remanié et enfoui sous les objectifs de communication.", originalLabel: "Déposer les preuves sur l’eau" },
        "identity": { label: "Célébrer l’identité locale", response: "La forêt devient un symbole tandis que les coupes restent absentes de l’ordre du jour." },
        "postpone": { label: "Reporter les questions écologiques", response: "Choix enregistré. Ordre du jour inchangé." },
      },
    },
    "agenda-request": {
      prompt: "Tu réclames un débat d’urgence sur les résultats des analyses de l’eau.", detail: "La demande existe. Son parcours administratif est moins certain.", systemNote: "Autorisation nécessaire. Réponse différée.",
      choices: {
        "submit": { label: "Demander l’inscription à l’ordre du jour", response: "Ta demande reçoit un numéro puis reste en attente, sans date de débat.", status: "En attente" },
        "committee": { label: "Interroger la présidence de la commission", response: "La présidence reconnaît le problème et le renvoie à la procédure ordinaire." },
        "public": { label: "Publier les résultats des analyses", response: "Les résultats circulent, mais le conseil municipal débat de la confiance du public." },
        "emergency": { label: "Demander un vote d’urgence", response: "La voie d’urgence reste fermée jusqu’à l’octroi de l’autorisation.", disabledReason: "Option indisponible. La demande d’autorisation est en cours d’examen." },
      },
    },
    "agenda-language": {
      prompt: "Les responsables acceptent d’évoquer la pollution si la formulation change.", detail: "Le sujet pourra entrer à condition de ne plus désigner les responsables.",
      choices: {
        "incident": { label: "Parler d’un incident passager", response: "Le problème est consigné au procès-verbal comme un événement isolé.", originalLabel: "Nommer le pollueur" },
        "concern": { label: "Faire état d’une inquiétude générale", response: "L’inquiétude est acceptée car elle ne désigne aucun responsable et ne fixe aucun délai." },
        "names": { label: "Conserver les noms et les dates", response: "La déclaration est écartée du résumé officiel, mais reste publique." },
        "technical": { label: "S’en remettre au service technique", response: "La responsabilité se dilue dans une évaluation à venir." },
      },
    },
    "agenda-window": {
      prompt: "En fin de séance, le public dispose de deux minutes pour s’exprimer.", detail: "Un espace existe, mais il est conçu pour limiter la portée du sujet.", systemNote: "Le sujet existe. Il manque une place pour en parler.",
      choices: {
        "two-minutes": { label: "Utiliser les deux minutes", response: "On t’écoute alors que les décisions sont déjà consignées." },
        "outside": { label: "Parler devant la salle", response: "Les gens entendent tout l’argumentaire. L’ordre du jour n’en garde aucune trace." },
        "summary": { label: "Envoyer un résumé plus court", response: "Le résumé tient dans le formulaire, au prix de la chaîne des responsabilités." },
        "next": { label: "Attendre la prochaine séance", response: "Le prochain ordre du jour est rédigé sans mentionner le sujet." },
      },
    },
    "agenda-normal": {
      prompt: "Un mois plus tard, on présente la pollution comme une vieille inquiétude.", detail: "Le retard commence à passer pour la preuve qu’il n’y avait aucune urgence.",
      choices: {
        "timeline": { label: "Publier la chronologie des reports", response: "La procédure elle-même apparaît au grand jour comme une partie de l’histoire." },
        "status": { label: "Redemander où en est le dossier", response: "Tu obtiens une nouvelle date de réponse. La date de décision reste inconnue.", status: "En attente" },
        "campaign": { label: "Rejoindre la campagne de communication", response: "La rivière réapparaît sous forme de logo immaculé derrière un slogan public." },
        "accept": { label: "Accepter le report", response: "L’absence de décision devient la décision." },
      },
    },
    "invisible-question": {
      prompt: "Tu découvres de nouveaux résultats qui contredisent la déclaration officielle.", detail: "Avant même de parler, tu entends déjà les réactions possibles.",
      choices: {
        "ask": { label: "Poser une question", response: "La question est claire, mais tu atténues la dernière phrase.", thought: "C’est peut-être trop." },
        "evidence": { label: "Publier les preuves", response: "Tu prépares les preuves, puis tu retires la comparaison la plus frappante.", thought: "On dira que j’exagère." },
        "gather": { label: "Appeler à un rassemblement", response: "Tu rédiges l’appel, puis tu le réduis à une conversation privée.", thought: "Peut-être que personne ne veut qu’on le voie là-bas." },
        "reasonable": { label: "Rester raisonnable", response: "Tu attends. Rien ne t’empêche ouvertement d’attendre encore." },
      },
    },
    "invisible-tone": {
      prompt: "Un collègue te dit que tes mots pourraient compromettre ton accès futur à l’information.", detail: "Tu y as encore accès. La possibilité de le perdre influe déjà sur ta façon de parler.",
      choices: {
        "direct": { label: "Garder la question directe", response: "La question subsiste, mais tu repasses davantage les conséquences en tête que les faits.", thought: "Vont-ils cesser de répondre à mes appels ?" },
        "neutral": { label: "Employer un langage neutre", response: "La responsabilité devient une situation dont personne n’est responsable.", thought: "La neutralité semble plus sûre." },
        "private": { label: "Poser la question en privé", response: "Tu trouves une oreille compréhensive sans qu’il en reste de trace publique.", thought: "Au moins, quelqu’un m’écoutera." },
        "reasonable": { label: "Rester raisonnable", response: "Tu remplaces la revendication par une demande de précisions." },
      },
    },
    "invisible-moment": {
      prompt: "Les preuves sont prêtes, mais le public s’intéresse désormais à autre chose.", detail: "Il n’y a pas d’échéance. Du coup, tout moment ultérieur semble plus opportun.",
      choices: {
        "now": { label: "Publier maintenant", response: "Les preuves sont rendues publiques avant que l’occasion ne se dérobe.", thought: "Le mauvais moment est peut-être le seul dont je dispose." },
        "context": { label: "Ajouter du contexte", response: "Le document s’allonge pendant que le processus de décision se poursuit.", thought: "Il faut que personne ne puisse l’écarter." },
        "moment": { label: "Attendre le bon moment", response: "Le bon moment devient un horizon sans date.", thought: "Je devrais attendre le bon moment." },
        "reasonable": { label: "Rester raisonnable", response: "Tu archives le brouillon sous un nom de fichier choisi avec soin." },
      },
    },
    "invisible-others": {
      prompt: "Plusieurs personnes sont d’accord en privé, mais évitent de le dire en public.", detail: "Chacun interprète le silence des autres comme un indice.",
      choices: {
        "invite": { label: "Les inviter publiquement", response: "Quelques personnes répondent. L’invitation montre que le silence ne valait pas accord.", thought: "Il faut bien que quelqu’un fasse le premier pas." },
        "small": { label: "Créer un petit groupe privé", response: "Le groupe existe, mais sa revendication ne sort pas du groupe.", thought: "Pour l’instant, c’est plus sûr en petit comité." },
        "assume": { label: "Supposer qu’elles ne viendront pas", response: "Tu annules un événement qu’aucune autorité n’a eu à interdire.", thought: "De toute façon, rien ne changera." },
        "reasonable": { label: "Rester raisonnable", response: "Tu décides de ne mettre personne dans une position inconfortable." },
      },
    },
    "invisible-demand": {
      prompt: "Tu rédiges la revendication publique finale.", detail: "Le curseur attend à l’endroit où devrait figurer la phrase la plus forte.",
      choices: {
        "name": { label: "Préciser ce qui doit changer", response: "La revendication reste assez précise pour que l’on puisse demander des comptes.", thought: "Être clair, ce n’est pas exagérer." },
        "suggest": { label: "En faire une suggestion", response: "Le texte est bien accueilli car il n’exige plus de réponse.", thought: "Une suggestion ira peut-être plus loin." },
        "remove": { label: "Retirer la phrase la plus forte", response: "Le document devient plus facile à publier et plus difficile à traduire en actes.", thought: "Les gens comprendront ce que je voulais dire." },
        "reasonable": { label: "Rester raisonnable", response: "Tu publies un communiqué que le système aurait pu rédiger lui-même." },
      },
    },
  },
};
