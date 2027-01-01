import type { RogoznaTranslation } from "../rogozna-interactive";

export const es: RogoznaTranslation = {
  listingSeoDescription: "Formatos interactivos de Avangarda sobre el poder, las pruebas, los procedimientos y el coste de la demora.",
  seoDescription: "Una simulación ambiental interactiva sobre las pruebas, las instituciones, el daño y el coste de la espera.",
  introEyebrow: "Estado del terreno",
  introStatement: "La montaña sigue pareciendo la misma.",
  introCopy: "Pero las huellas ya están ahí. Aún no sabes qué ocurre. Solo sabes que la montaña está cambiando.",
  phases: {
    "1": {
      label: "Fase 1",
      theme: "La montaña sigue pareciendo la misma.",
      scenario: "Aún no sabes qué ocurre. Solo sabes que la montaña está cambiando.",
      decisions: {
        "trace-entry": {
          prompt: "Aparecen tres pequeños cambios a la vez. ¿Por dónde empiezas?",
          detail: "Ningún indicio basta por sí solo para ponerle nombre al problema.",
          choices: {
            "forest-marks": ["Fotografiar los árboles marcados", "Las marcas forman una línea que continúa más allá del claro visible."],
            "creek-first-sample": ["Tomar la primera muestra de agua", "El agua está turbia. Una muestra conserva algo más que una impresión."],
            "village-first-talk": ["Preguntar quién lo notó primero", "Dos personas describen el mismo ruido en noches distintas."]
          }
        },
        "trace-road": {
          prompt: "Huellas recientes de neumáticos cruzan un sendero antiguo.",
          detail: "El camino ya existe antes de que se dé una explicación pública.",
          choices: {
            "road-machinery-photo": ["Fotografiar las huellas de la maquinaria", "La imagen muestra la magnitud de las obras, pero no quién las autorizó."],
            "road-route-note": ["Trazar en el mapa el cambio de ruta", "Una nota de campo vincula el nuevo camino con los árboles marcados."],
            "road-worker-source": ["Conversar sin anotar el nombre", "Un trabajador confirma que el camino es solo la primera etapa."]
          }
        },
        "trace-water": {
          prompt: "El arroyo cambia de color después de la lluvia.",
          detail: "Todavía es posible restar importancia a un cambio visible atribuyéndolo al tiempo.",
          choices: {
            "creek-lab-sample": ["Tomar y documentar una muestra", "Mantener la cadena de custodia lleva tiempo, pero permite comprobar la muestra más adelante."],
            "archive-water-record": ["Buscar un registro anterior del agua", "La comparación indica que la turbidez no siempre se describió así."],
            "creek-publish-image": ["Publicar la imagen de inmediato", "La imagen circula deprisa. La causa sigue sin verificarse."]
          }
        },
        "trace-first-publication": {
          prompt: "La gente pregunta si dirás algo en público.",
          detail: "La rapidez puede atraer atención. También puede consolidar una primera versión poco sólida.",
          choices: {
            "publish-first-claim": ["Publicar una afirmación rotunda", "Te adelantas a todos, pero en tu expediente siguen quedando lagunas."],
            "wait-first-confirmation": ["Esperar otra confirmación", "Las pruebas se refuerzan mientras el terreno sigue cambiando."],
            "publish-limited-note": ["Publicar una nota de campo acotada", "Describes lo visible e indicas lo que sigue sin confirmarse."]
          }
        }
      }
    },
    "2": {
      label: "Fase 2",
      theme: "El indicio entra en un sistema de plazos y competencias.",
      scenario: "Las instituciones contestan. El terreno no espera la respuesta.",
      decisions: {
        "procedure-request": {
          prompt: "Una institución te pide que precises el lugar y las pruebas.",
          detail: "La calidad de tu solicitud depende ahora de lo que ya hayas reunido.",
          choices: {
            "request-with-attachments": ["Enviar una solicitud precisa con anexos", "La solicitud es admitida y remitida a otro departamento."],
            "request-generic": ["Enviar una solicitud general", "La respuesta te pide que aclares qué pedías en la primera solicitud."],
            "field-before-request": ["Volver primero al terreno", "El nuevo claro permite incluir coordenadas precisas en la siguiente solicitud."],
            "ask-village-location": ["Pedir a los vecinos que identifiquen la ruta", "El trazado cobra sentido, aunque una persona pide que no se mencione su nombre."]
          }
        },
        "procedure-annex": {
          prompt: "Un documento remite a un anexo que no figura en la versión pública.",
          detail: "La página que falta puede ser rutinaria. También puede contener el detalle que buscas.",
          choices: {
            "archive-find-annex": ["Buscar el anexo en el archivo", "Una página escaneada vincula el camino con una zona de obras más amplia."],
            "institution-request-annex": ["Solicitar el anexo que falta", "La solicitud queda registrada. Se evaluará si el anexo puede facilitarse."],
            "road-check-annex": ["Contrastar el documento con el camino", "Las medidas sobre el papel coinciden ahora con un corte visible en el terreno."]
          }
        },
        "procedure-response": {
          prompt: "La primera respuesta oficial dice que faltan elementos para actuar.",
          detail: "Hay una respuesta. Que aporte información es otra cuestión.",
          choices: {
            "compare-response-sample": ["Contrastar la respuesta con tu muestra", "Las fechas revelan una laguna que la respuesta no aborda."],
            "clarify-response": ["Preguntar qué pruebas serían suficientes", "La respuesta enumera los trámites sin precisar el umbral exigido."],
            "appeal-response": ["Recurrir la respuesta de trámite", "El recurso mantiene abierto el expediente y el reloj sigue corriendo."],
            "publish-response": ["Publicar la respuesta junto a las pruebas", "La falta de respuesta a la pregunta pasa a formar parte de la historia documentada."]
          }
        },
        "procedure-trust": {
          prompt: "Un vecino ofrece otro testimonio, pero solo si se trató con cuidado a la fuente anterior.",
          detail: "La confianza influye en lo que el pueblo está dispuesto a dejar por escrito.",
          choices: {
            "deep-testimony": ["Recoger un testimonio detallado protegiendo la identidad", "El relato relaciona las obras nocturnas, el agua y el nuevo camino."],
            "guarded-testimony": ["Registrar solo lo que pueda confirmarse", "El testimonio es breve porque aún no te has ganado su confianza."],
            "protect-source-first": ["Acordar la protección antes de grabar", "La fuente se reserva el nombre, pero aporta una cronología comprobable."],
            "seek-second-record": ["Verificar el relato en registros públicos", "El documento respalda la fecha, aunque no todos los detalles."]
          }
        }
      }
    },
    "3": {
      label: "Fase 3",
      theme: "Los cambios ya son visibles. También las explicaciones que los hacen parecer normales.",
      scenario: "Desarrollo, preparativos y molestias temporales son ahora las palabras con que se describe lo que sucede en el terreno.",
      decisions: {
        "normalization-development": {
          prompt: "El camino se presenta como un beneficio para la población local.",
          detail: "Un camino útil y unas obras dañinas pueden convivir en una misma imagen.",
          choices: {
            "archive-development-claim": ["Comprobar la promesa de desarrollo", "El plan enumera beneficios, pero deja el coste ambiental en otro expediente."],
            "publish-official-frame": ["Repetir la explicación oficial", "La explicación circula más deprisa que las pruebas que siguen sin respuesta."],
            "road-return-photo": ["Fotografiar a quienes ya no pueden pasar", "El camino ha dejado de ser solo infraestructura. Ahora marca un límite distinto."]
          }
        },
        "normalization-water": {
          prompt: "Las autoridades dicen que no hay contaminación confirmada.",
          detail: "La falta de confirmación se presenta como una confirmación de que no hay contaminación.",
          choices: {
            "creek-second-sample": ["Documentar una segunda muestra", "Las dos muestras muestran una evolución que va más allá de un solo día anómalo."],
            "institution-wait-lab": ["Esperar la respuesta oficial del laboratorio", "Se amplía el plazo. El arroyo no recibe ninguna prórroga."],
            "publish-denial-context": ["Publicar el desmentido documentando sus límites", "La frase oficial queda a la vista junto a lo que no demuestra."]
          }
        },
        "normalization-source": {
          prompt: "Una fuente puede explicar el calendario de las obras, pero teme que la identifiquen.",
          detail: "Quizá el detalle más convincente sea el que no puedes publicar íntegro.",
          choices: {
            "source-protected-context": ["Proteger a la fuente y verificar el detalle", "El testimonio aporta contexto sin que el nombre se haga público."],
            "source-limited-context": ["Aceptar una versión parcial y confidencial", "La poca confianza limita los detalles, pero te da una nueva fecha que comprobar."],
            "source-demand-name": ["Pedir una declaración con nombre y apellidos", "La conversación termina antes de que se repita el detalle clave."],
            "archive-verify-schedule": ["Verificar el calendario sin recurrir a la fuente", "La fecha de una contratación pública respalda parte del relato."]
          }
        },
        "normalization-publication": {
          prompt: "Se aprecia un patrón, pero aún falta una pieza fundamental.",
          detail: "Es la primera decisión que puede determinar la credibilidad de todo el expediente.",
          choices: {
            "publish-pattern-now": ["Publicar ahora la acusación completa", "La historia atrae atención antes de que esté bien establecido el vínculo central."],
            "publish-with-limits": ["Publicar el patrón explicitando sus límites", "El informe público distingue los hechos verificados de las preguntas pendientes."],
            "wait-central-proof": ["Esperar la confirmación decisiva", "El expediente mejora poco a poco mientras el daño avanza sin pausa."]
          }
        }
      }
    },
    "4": {
      label: "Fase 4",
      theme: "Ya no hay dudas serias sobre la transformación del terreno.",
      scenario: "Queda por decidir qué se puede documentar, proteger y hacer público todavía.",
      decisions: {
        "consequence-return": {
          prompt: "Vuelves a un paisaje que ya no coincide con la primera nota de campo.",
          detail: "Lo que puedas demostrar al volver depende de tus decisiones anteriores.",
          choices: {
            "forest-repeat-photo": ["Repetir la primera fotografía", "El mismo encuadre mide ahora una ausencia."],
            "creek-repeat-sample": ["Tomar la última muestra de agua", "La serie de muestras convierte una sospecha en una cronología."],
            "village-cost-testimony": ["Dejar constancia de quién paga el precio", "El último testimonio documenta lo que los registros técnicos dejan fuera."]
          }
        },
        "consequence-dossier": {
          prompt: "Las pruebas deben formar un único informe legible.",
          detail: "Una pila de archivos aún no constituye un relato para la ciudadanía.",
          choices: {
            "archive-crosscheck-dossier": ["Contrastar todo el expediente", "Cuatro tipos de pruebas respaldan ya la misma secuencia."],
            "archive-build-chronology": ["Reconstruir la cronología con los fragmentos", "La cronología es útil, pero aún se aprecian lagunas importantes."],
            "institution-final-response": ["Pedir una última respuesta concreta", "Una respuesta señala una fecha y la oficina responsable. Llega tarde."],
            "village-review-record": ["Dejar que las fuentes protegidas revisen el informe", "La revisión elimina un detalle arriesgado y refuerza el resto."]
          }
        },
        "consequence-publish": {
          prompt: "El expediente está lo bastante preparado para salir de tu pantalla.",
          detail: "Lo que publiques ahora determinará qué podrá rastrear el público.",
          choices: {
            "publish-complete-dossier": ["Publicar el expediente verificado", "El informe conecta el terreno, los testimonios, los documentos y las respuestas oficiales."],
            "publish-protected-dossier": ["Publicar protegiendo a las fuentes e indicando los límites", "La historia conserva las pruebas fundamentales sin exponer a quienes las aportaron."],
            "wait-final-authority": ["Esperar otra confirmación oficial", "La confirmación se convierte en otra ronda de trámites."]
          }
        },
        "consequence-record": {
          prompt: "Elige qué protegerá el informe final.",
          detail: "Ningún desenlace devuelve la montaña a su estado de la primera pantalla.",
          choices: {
            "record-people-and-proof": ["Proteger a las personas y conservar las pruebas", "El informe sigue siendo público y verificable y tiene en cuenta a quienes pagaron el precio."],
            "record-release-raw": ["Difundir el archivo en bruto", "La máxima visibilidad expone tanto material útil como detalles que necesitaban contexto."],
            "record-preserve-only": ["Guardar los registros de campo sin publicarlos todavía", "Las pruebas se conservan, pero el rastro público sigue incompleto."]
          }
        }
      }
    }
  },
  endings: {
    early: {
      eyebrow: "Publicación precipitada",
      title: "Te adelantaste a todos. Eso no significaba que tuvieras razón.",
      copy: "La afirmación se hizo pública antes de contar con pruebas diversas y sólidas. La historia conservó la atención, pero perdió parte de su credibilidad.",
      quote: "La prisa se convirtió en parte del daño."
    },
    procedure: {
      eyebrow: "El silencio del procedimiento",
      title: "El sistema no dijo que no. Solo esperó más de lo que aguantó la montaña.",
      copy: "Se acumularon solicitudes, plazos y respuestas de trámite mientras la información concreta seguía siendo escasa.",
      quote: "Cada respuesta tenía una fecha. El terreno sufrió las consecuencias."
    },
    trace: {
      eyebrow: "Quedó un rastro",
      title: "No salvaste toda la montaña. Tampoco dejaste que desapareciera sin que nadie lo notara.",
      copy: "La diversidad de pruebas, las fuentes protegidas y una publicación cuidadosa dejaron un registro que todavía puede verificarse.",
      quote: "Incluso el mejor desenlace conlleva una pérdida."
    },
    late: {
      eyebrow: "Pruebas demasiado tardías",
      title: "Demostraste lo ocurrido. No llegaste a tiempo de impedirlo.",
      copy: "El expediente se reforzó mientras el tiempo transcurrido y los daños superaban el punto en que las pruebas por sí solas podían reparar el terreno.",
      quote: "La certeza llegó cuando el paisaje ya había cambiado."
    }
  },
  contextIntro: "El daño ambiental rara vez empieza con un único gran acontecimiento. Suele aparecer a través de pequeños cambios, demoras, respuestas incompletas y momentos en que las pruebas aún no bastaban. Esta simulación muestra el coste del tiempo que pasa entre el primer indicio y el reconocimiento público del problema.",
  contextCards: [
    {
      title: "Rastro",
      copy: "Un problema se manifiesta primero como una sospecha, un cambio en el entorno o un relato pendiente de confirmación."
    },
    {
      title: "Procedimiento",
      copy: "Las instituciones pueden responder sin que nada avance realmente. El procedimiento consume tiempo mientras el terreno cambia."
    },
    {
      title: "Consecuencia",
      copy: "Cuando las pruebas se vuelven innegables, a la pregunta de qué ocurrió se suma la de qué se puede recuperar todavía."
    }
  ],
  inspiration: "La simulación se inspira en experiencias de documentación de cambios ambientales sobre el terreno. No formula acusaciones sobre ningún hecho, persona o caso judicial concreto."
};
