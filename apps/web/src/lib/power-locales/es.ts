import type { PowerTranslation } from "@/lib/power-locales";

export const es: PowerTranslation = {
  listingIntro: "Un espacio de simulaciones políticas y ensayos interactivos donde descubres cómo funciona un sistema al tomar tus propias decisiones.",
  gameSubtitle: "Un juego en el que puedes elegir, aunque tu elección no siempre decide el resultado.",
  introEyebrow: "Condición de entrada",
  introStatement: "Eliges libremente.",
  introCopy: "Al principio ves todas las opciones y las reglas parecen neutrales. Observa qué pasa con tu margen de elección a medida que el poder pasa del conflicto al orden del día y finalmente a tus propias expectativas.",
  resultTitle: "No te han vencido. Han conseguido que te adaptes.",
  resultCopy: "El poder no tuvo que silenciarte. Le bastó con enseñarte lo que debías callar.",
  resultQuote: "El resultado final muestra cuántas veces las opciones ya estaban condicionadas antes de que hicieras clic. No es una puntuación.",
  contextIntro: "Esta simulación va más allá de un político o una institución en concreto. Muestra cómo el poder condiciona tus elecciones a través del conflicto visible, del control del orden del día y de los límites que tú mismo pones a lo que crees que tienes derecho a exigir.",
  inspiration: "La simulación se inspira en la teoría de las tres dimensiones del poder de Steven Lukes.",
  seoDescription: "Una simulación interactiva sobre las decisiones, los procedimientos, el control de la agenda y los límites de la capacidad de actuar.",
  listingSeoDescription: "Descubre las simulaciones políticas para navegador y los ensayos interactivos de Avangarda.",
  context: [
    "El poder es visible. Hay un conflicto, conocemos a las partes y la decisión parece abierta.",
    "El problema existe, pero no llega al orden del día. El sistema no necesita vencerte si puede decidir de qué se habla.",
    "El poder llega más hondo cuando, sin que nadie te lo prohíba, limitas de antemano lo que imaginas, lo que dices y lo que pides.",
  ],
  resultVariants: {
    changed: { eyebrow: "Quedó margen de acción", title: "Algunas decisiones sí cambiaron el terreno.", copy: "Lograste que varias cuestiones siguieran siendo concretas, públicas y vinculadas a responsabilidades. El sistema trazó el recorrido, pero no pudo condicionar todas las demandas." },
    symbolic: { eyebrow: "Visibilidad sin control", title: "Muchas decisiones se quedaron en gestos visibles y simbólicos.", copy: "Te permitieron hablar, presentar solicitudes y hacerte presente. Fue más fácil aumentar el volumen del expediente que tu influencia en la decisión." },
    shaped: { eyebrow: "Adaptación completada", title: "La mayoría de tus opciones ya estaban condicionadas antes de hacer clic.", copy: "El sistema apenas tuvo que decir que no. Fue acotando el lenguaje, el momento y el tema hasta que la obediencia pareció una elección libre." },
  },
  levels: {
    1: { label: "Nivel 1", theme: "El poder es visible. Conocemos a las partes. La decisión aún parece abierta.", scenario: "A quiere un parque. B quiere un aparcamiento." },
    2: { label: "Nivel 2", theme: "Ahora la cuestión es si el problema llegará a debatirse, antes siquiera de plantearte si puedes ganar.", scenario: "El agua está contaminada. Están talando el bosque. La gente se queja." },
    3: { label: "Nivel 3", theme: "El sistema ya no necesita prohibir nada. Empiezas a retocar tu demanda antes de que nadie te responda.", scenario: "Nadie te ha dicho que pares. Ahora los límites te parecen reflexiones razonables que se te han ocurrido a ti." },
  },
  decisions: {
    "visible-voice": {
      prompt: "La propuesta se somete a debate público. ¿Qué haces primero?", detail: "La sala está abierta, los micrófonos funcionan y las dos partes tienen tiempo para hablar.",
      choices: {
        "speak": { label: "Tomar la palabra", response: "La gente escucha. Algunas personas asienten. Otras apartan la mirada." },
        "organize": { label: "Organizarse", response: "Crece el apoyo. Cada vez se oye más a la gente de la sala y cuesta más ignorarla." },
        "publish": { label: "Publicar las pruebas", response: "Las pruebas circulan. El conflicto se hace visible." },
        "vote": { label: "Votar", response: "Se cuenta tu voto. De momento, el sistema parece justo." },
      },
    },
    "visible-record": {
      prompt: "El ayuntamiento publica un acta resumida que omite las objeciones vecinales.", detail: "Todavía se puede corregir el acta.",
      choices: {
        "minutes": { label: "Exigir el acta completa", response: "Las objeciones omitidas vuelven a constar en el registro oficial." },
        "residents": { label: "Volver a convocar al vecindario", response: "La sala se llena de nuevo. Los testimonios dan peso al acta." },
        "comments": { label: "Presentar observaciones por escrito", response: "Tus observaciones se registran y se adjuntan al acta, pero nadie las debate." },
        "trust": { label: "Confiar en el resumen", response: "El conflicto se vuelve más breve, más ordenado y más fácil de gestionar." },
      },
    },
    "visible-proof": {
      prompt: "La empresa contratista cuestiona el informe de impacto ambiental.", detail: "Los hechos se discuten públicamente y aún están a la vista de todos.",
      choices: {
        "verify": { label: "Verificarlo en público", response: "Especialistas independientes confirman la conclusión principal." },
        "circulate": { label: "Difundir el informe", response: "El informe llega a personas que no asistieron al debate." },
        "review": { label: "Esperar la revisión oficial", response: "Comienza la revisión. El calendario de decisiones sigue su curso." },
        "withdraw": { label: "Retirar la afirmación", response: "La prueba sigue siendo válida, pero ya no influye en la sala." },
      },
    },
    "visible-count": {
      prompt: "La votación final está prevista para el viernes por la tarde.", detail: "Todo el mundo aún puede ver dónde se tomará la decisión.",
      choices: {
        "attend": { label: "Asistir a la sesión", response: "Tu presencia dificulta que se precipite la votación." },
        "monitor": { label: "Vigilar el recuento", response: "Se hacen públicos el recuento y cada una de las abstenciones." },
        "press": { label: "Invitar a la prensa", response: "La votación gana público. Las reglas siguen siendo las mismas." },
        "proxy": { label: "Aceptar el resultado por delegación", response: "El procedimiento se cierra sin más preguntas." },
      },
    },
    "visible-outcome": {
      prompt: "El parque se salva, pero se ofrece parte del terreno a una promotora.", detail: "El conflicto visible rara vez acaba con una victoria absoluta.",
      choices: {
        "defend": { label: "Defender todo el parque", response: "El conflicto sigue abierto y los límites siguen en disputa." },
        "negotiate": { label: "Negociar los límites", response: "Un acuerdo público permite conservar un parque más pequeño." },
        "challenge": { label: "Impugnar la decisión", response: "El recurso mantiene viva la cuestión, pero retrasa el desenlace." },
        "move": { label: "Pasar página", response: "Al poco tiempo, los nuevos límites son los únicos que la gente recuerda." },
      },
    },
    "agenda-entry": {
      prompt: "El ayuntamiento publica el orden del día. Tu problema no aparece.", detail: "Aún puedes elegir, pero solo entre los temas que el sistema ha preparado.", systemNote: "Este asunto no figura en el orden del día actual.",
      choices: {
        "tourism": { label: "Debatir la estrategia turística", response: "El río aparece como parte del paisaje. La contaminación del agua queda fuera." },
        "image": { label: "Mejorar la imagen pública", response: "Aceptan tu mensaje, le dan otro formato y lo sepultan entre objetivos de comunicación.", originalLabel: "Presentar las pruebas sobre el agua" },
        "identity": { label: "Celebrar la identidad local", response: "El bosque se convierte en símbolo mientras la tala queda fuera del orden del día." },
        "postpone": { label: "Posponer los asuntos ambientales", response: "Tu elección queda registrada. El orden del día sigue igual." },
      },
    },
    "agenda-request": {
      prompt: "Pides un debate urgente sobre los resultados de los análisis del agua.", detail: "La solicitud existe. Es más incierto el recorrido que tendrá en la administración.", systemNote: "Hace falta un permiso. La respuesta se retrasa.",
      choices: {
        "submit": { label: "Solicitar la inclusión en el orden del día", response: "Asignan un número a la solicitud y esta queda en espera, sin fecha de debate.", status: "Pendiente" },
        "committee": { label: "Consultar a quien preside la comisión", response: "La presidencia reconoce el problema y lo remite de nuevo al trámite ordinario." },
        "public": { label: "Publicar los resultados de los análisis", response: "Los resultados circulan, pero el ayuntamiento debate la confianza de la ciudadanía." },
        "emergency": { label: "Solicitar una votación urgente", response: "La vía de urgencia permanece cerrada hasta que se apruebe el permiso.", disabledReason: "Opción no disponible. El permiso sigue en revisión." },
      },
    },
    "agenda-language": {
      prompt: "Las autoridades aceptan mencionar la contaminación si se cambia la redacción.", detail: "El tema solo puede entrar si se deja de señalar a los responsables.",
      choices: {
        "incident": { label: "Llamarlo incidente pasajero", response: "El problema queda registrado en el acta como un hecho aislado.", originalLabel: "Identificar a quien contamina" },
        "concern": { label: "Registrar una preocupación general", response: "Se acepta la preocupación porque no exige que nadie responda ni fija un plazo." },
        "names": { label: "Mantener nombres y fechas", response: "Tu declaración se omite del resumen oficial, pero sigue siendo pública." },
        "technical": { label: "Dejarlo en manos del personal técnico", response: "La responsabilidad se diluye en una futura evaluación." },
      },
    },
    "agenda-window": {
      prompt: "Al final de la sesión se abre un turno de dos minutos para intervenciones del público.", detail: "Hay espacio, pero está diseñado para limitar el alcance del debate.", systemNote: "El problema existe. No hay espacio para tratarlo.",
      choices: {
        "two-minutes": { label: "Aprovechar los dos minutos", response: "Tu intervención se escucha cuando las decisiones ya constan en acta." },
        "outside": { label: "Hablar fuera de la sala", response: "La gente escucha el argumento completo. El orden del día no lo recoge." },
        "summary": { label: "Enviar un resumen más breve", response: "El resumen cabe en el formulario y se pierde la cadena de responsabilidades." },
        "next": { label: "Esperar a la próxima sesión", response: "El próximo orden del día se redacta sin incluir el asunto." },
      },
    },
    "agenda-normal": {
      prompt: "Un mes después, se habla de la contaminación como de una vieja preocupación.", detail: "La demora empieza a parecer una prueba de que no pasó nada urgente.",
      choices: {
        "timeline": { label: "Publicar la cronología de los retrasos", response: "El propio procedimiento queda a la vista como parte de la historia." },
        "status": { label: "Volver a consultar el estado de la solicitud", response: "Te dan una nueva fecha para recibir una respuesta. No te dan fecha para la decisión.", status: "Pendiente" },
        "campaign": { label: "Sumarse a la campaña de imagen", response: "El río vuelve como un logotipo impecable detrás de un eslogan público." },
        "accept": { label: "Aceptar la demora", response: "La falta de decisión se convierte en la decisión." },
      },
    },
    "invisible-question": {
      prompt: "Descubres nuevos resultados que contradicen el comunicado oficial.", detail: "Antes de hablar ya oyes las posibles reacciones.",
      choices: {
        "ask": { label: "Hacer una pregunta", response: "La pregunta es clara, pero suavizas la última frase.", thought: "Quizá sea demasiado." },
        "evidence": { label: "Publicar las pruebas", response: "Preparas las pruebas y luego eliminas la comparación más contundente.", thought: "Dirán que exagero." },
        "gather": { label: "Convocar una reunión", response: "Redactas la convocatoria y terminas reduciéndola a una conversación privada.", thought: "Quizá nadie quiera que lo vean allí." },
        "reasonable": { label: "Actuar con sensatez", response: "Esperas. Nada te impide abiertamente volver a esperar." },
      },
    },
    "invisible-tone": {
      prompt: "Un colega dice que tu lenguaje podría comprometer tu acceso futuro a la información.", detail: "Sigues teniendo acceso. La posibilidad de perderlo ya influye en tu tono.",
      choices: {
        "direct": { label: "Mantener la pregunta directa", response: "Mantienes la pregunta, pero repasas más las posibles consecuencias que los hechos.", thought: "¿Dejarán de contestar a mis llamadas?" },
        "neutral": { label: "Usar un lenguaje neutral", response: "La responsabilidad se convierte en una situación donde nadie responde.", thought: "Un tono neutral parece más seguro." },
        "private": { label: "Preguntar en privado", response: "Encuentras comprensión sin que quede constancia pública.", thought: "Al menos alguien me escuchará." },
        "reasonable": { label: "Actuar con sensatez", response: "Cambias la exigencia por una petición de aclaraciones." },
      },
    },
    "invisible-moment": {
      prompt: "Las pruebas están listas, pero el interés del público ya se centra en otro asunto.", detail: "No hay fecha límite. Así, cualquier momento posterior parece más oportuno.",
      choices: {
        "now": { label: "Publicar ahora", response: "Las pruebas salen a la luz antes de que se pierda la oportunidad.", thought: "Quizá el momento equivocado sea el único que tengo." },
        "context": { label: "Añadir más contexto", response: "El documento crece mientras la decisión sigue su curso.", thought: "Tiene que ser imposible rechazarlo." },
        "moment": { label: "Esperar el momento oportuno", response: "El momento oportuno se convierte en un horizonte sin fecha.", thought: "Debería esperar el momento oportuno." },
        "reasonable": { label: "Actuar con sensatez", response: "Archivas el borrador con un nombre de archivo cuidadosamente elegido." },
      },
    },
    "invisible-others": {
      prompt: "Varias personas están de acuerdo en privado, pero evitan decirlo en público.", detail: "Cada una interpreta el silencio de las demás como una señal.",
      choices: {
        "invite": { label: "Invitarlas públicamente", response: "Algunas responden. La invitación demuestra que el silencio no implicaba acuerdo.", thought: "Alguien tiene que dar el primer paso." },
        "small": { label: "Crear un pequeño grupo privado", response: "El grupo existe, pero su demanda no sale del grupo.", thought: "Por ahora es más seguro ser pocos." },
        "assume": { label: "Dar por hecho que no vendrán", response: "Cancelas un acto que ninguna autoridad tuvo que prohibir.", thought: "De todos modos, nada cambiará." },
        "reasonable": { label: "Actuar con sensatez", response: "Decides no poner a nadie en una situación incómoda." },
      },
    },
    "invisible-demand": {
      prompt: "Redactas la demanda pública definitiva.", detail: "El cursor espera donde debería ir la frase más contundente.",
      choices: {
        "name": { label: "Precisar qué debe cambiar", response: "La demanda sigue siendo lo bastante concreta para exigir responsabilidades.", thought: "Hablar con claridad no es exagerar." },
        "suggest": { label: "Convertirla en sugerencia", response: "El texto se recibe con agrado porque ya no exige respuesta.", thought: "Quizá una sugerencia llegue más lejos." },
        "remove": { label: "Quitar la frase más contundente", response: "Resulta más fácil publicar el documento y más difícil actuar a partir de él.", thought: "La gente entenderá lo que quería decir." },
        "reasonable": { label: "Actuar con sensatez", response: "Publicas un comunicado que el propio sistema podría haber escrito." },
      },
    },
  },
};
