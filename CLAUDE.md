Vamos a construir el MVP de Mores, una plataforma impulsada por IA que cierra el loop entre la medición de cultura (encuestas) y la acción sostenida — que es justo donde hoy fallan los equipos de People y los managers. No es otra herramienta de encuestas: se monta encima de la medición que la empresa ya hace y se encarga de lo que viene después.

IMPORTANTE — lee toda esta definición antes de proponer o escribir nada. No escribas código hasta que yo apruebe tu plan (ver la sección final).

El problema que resolvemos

El ciclo de cultura de un equipo de People es: medir → analizar → planear acciones → ejecutar → comunicar → volver a medir. El sistema se rompe casi siempre en el mismo punto: el salto del dato a la acción. Una encuesta sin acción posterior queda como datos en una planilla.

En empresas con cultura fuerte ya existe ownership — hay responsables de cultura y managers que se hacen cargo. Mores no llena un vacío de responsabilidad: le hace la vida más fácil a quien ya la tiene. Es un acelerador, no un parche.

El caso real de uso: el manager de un equipo es responsable de analizar los resultados de SU equipo y volverlos accionables. Ese es nuestro usuario central. Mores le quita el trabajo pesado en las dos partes donde más sufre: interpretar los resultados y traducirlos en comportamientos concretos.

El loop de Mores (las 5 fases del producto completo)


Input (medición): Mores importa resultados de encuestas existentes (CSV/export — anual, trimestral o por equipo) Y puede generar encuestas simples propias ancladas a los valores. No reemplaza la encuesta; la consume. Se combina con el Marco Cultural (valores + valores en acción + tono).
Diagnóstico robusto (IA) — la pieza que más debe brillar: NO es solo "matchear valores con la encuesta y listar brechas". Eso detecta síntomas, no causas. Las encuestas de cultura miden mucho más que alineación con valores: liderazgo y confianza, comunicación, reconocimiento y feedback, crecimiento, inclusión y pertenencia, seguridad psicológica, alineación con la misión, etc. (algunas organizan ~75 preguntas en ~15 drivers). El diagnóstico robusto:

Cruza TODAS las dimensiones de la encuesta, no solo "¿entiendes los valores?".
Distingue síntoma de causa raíz (ej.: una brecha en un valor de "franqueza" puede tener su raíz en baja seguridad psicológica).
Separa lo sistémico (toda la empresa) de lo local (un equipo).
Mira el nivel de equipo/manager, no solo el promedio global (las subculturas importan).
Prioriza dónde actuar primero para mayor impacto.



Orquestación (IA) — el corazón: para la brecha priorizada, identifica/sugiere un responsable ("focal point", a menudo ya existente, rotativo cuando se quiere distribuir) y le genera 3-4 acciones periódicas concretas sacadas de un catálogo de prácticas con respaldo de evidencia (NO inventadas): rituales de reconocimiento, prácticas de seguridad psicológica, momentos de calibración, etc. Programa y recuerda esas acciones.
Ejecución (el manager): el manager recibe el diagnóstico de su equipo ya interpretado (la brecha + el porqué, no scores en crudo) y ejecuta las acciones apoyado por un copiloto de momentos (reconocer, dar feedback, comunicar un cambio) que redacta borradores anclados en los valores reales.
Re-medición: al cargar la siguiente encuesta/pulso, Mores compara y muestra si la brecha se cerró. Cierra el loop que hoy nadie cierra.


EL RECORTE DEL MVP — esto es lo único que construimos ahora

El MVP prueba el loop COMPLETO end-to-end, pero en su versión MÍNIMA: un input → una brecha → un responsable → 3-4 acciones → seguimiento. Una línea delgada que atraviesa las 5 fases. NO construimos ninguna fase a escala.

Dentro del MVP


Cargar el Marco Cultural de una empresa (ya tengo un ejemplo de prueba: el de "Quipu").
Input: importar UN resultado de encuesta vía CSV + poder generar UNA encuesta simple (5-6 preguntas ancladas a valores).
Diagnóstico robusto de UNA brecha priorizada (un valor, un equipo): no solo el score bajo, sino la causa raíz probable cruzando dimensiones.
Orquestación: sugerir UN responsable + generar 3-4 acciones de un catálogo inicial acotado.
Ejecución: el copiloto de momentos (reconocimiento / feedback / comunicar cambio) como herramienta para ejecutar las acciones.
Seguimiento: marcar acciones como hechas + comparación simple al cargar una segunda medición.


Explícitamente FUERA del MVP (NO lo construyas; si algo se acerca, avísame antes)


Integraciones nativas con Culture Amp / CultureMonkey / HRIS (en el MVP es CSV).
Diagnóstico multi-valor / multi-equipo simultáneo a escala.
Rotación automática de cohortes de focal points / gestión de red completa.
Catálogo de prácticas extenso y personalizable por la empresa (en el MVP es acotado).
Dashboards de adopción a nivel organización, analítica longitudinal, benchmarking.
Cualquier envío automático de mensajes a terceros.


Principios de diseño — no negociables, deben verse en el comportamiento del producto


Orquestar no es vigilar. La IA propone, recuerda y facilita; el manager es el dueño humano de cada acción. Si el producto se siente como vigilancia o como tareas impuestas, falla. La cultura se modela, no se impone.
Diagnóstico de causa raíz, no de síntoma. Nunca devolver solo "el valor X está bajo". Siempre intentar el porqué cruzando dimensiones. Este es el diferenciador del producto; si se queda en superficie, es reemplazable.
Acciones con respaldo, no inventadas. Toda acción orquestada sale del catálogo de prácticas con evidencia, no de improvisación del modelo.
Acelerador, no reemplazo. Mores le hace la vida más fácil al manager que ya tiene el ownership; no lo sustituye ni le quita el criterio.
Humano en el loop + anclaje real. Nada se envía solo. Todo borrador/diagnóstico se ancla en el Marco Cultural específico de la empresa, nunca en consejos genéricos.


Dos modelos de datos que son el verdadero corazón (préstales atención especial)


Mapeo de diagnóstico: un modelo que conecte las dimensiones/preguntas de la encuesta → valores del Marco Cultural → posibles causas raíz. Sin esto, el diagnóstico es superficial. Es tan central como el catálogo.
Catálogo de prácticas: biblioteca de acciones culturales con respaldo de evidencia, etiquetadas por qué brecha/dimensión atienden, para que la orquestación elija de aquí.


Estos dos no son "datos de relleno": son la inteligencia del producto. Quiero discutir su esquema contigo antes de construir.

Preferencias técnicas y de forma de trabajo


Trabajo en Windows, Claude Code desde terminal.
Es un MVP: prioriza simplicidad. Evalúa qué necesitas de verdad (¿basta SQLite/JSON + contexto inyectado en prompts, o se justifica algo más?).
Usa variables de entorno para API keys; nunca hardcodees credenciales.
Prefiero respuestas estructuradas (bullets/headers), no párrafos largos, para las propuestas de arquitectura.


Qué espero de ti ANTES de escribir código

No escribas código todavía. Primero dame un plan con:


Stack recomendado para este MVP y por qué.
Esquema de datos de las piezas clave: Marco Cultural, resultado de encuesta importado, mapeo de diagnóstico, catálogo de prácticas, focal point/responsable, acciones, y registro de seguimiento.
El modelo del diagnóstico: cómo, conceptualmente, vas de "resultados de encuesta + marco cultural" a "una brecha priorizada con causa raíz". Este es el punto que más quiero revisar contigo.
Estructura de carpetas/archivos.
El flujo end-to-end de las 5 fases en su versión mínima.
Preguntas abiertas que tengas.


Espera mi aprobación explícita del plan —en especial del punto 3— antes de generar código.

Definición de "listo" del MVP


Un manager carga el resultado de encuesta de su equipo y, en <15 min, Mores le devuelve: la brecha prioritaria CON su causa raíz probable (no solo el score), un responsable sugerido, y un plan de 3-4 acciones periódicas con respaldo.
El manager puede ejecutar la primera acción ese mismo día con ayuda del copiloto.
Al cargar una segunda medición, Mores muestra si la brecha se movió.
Ningún diagnóstico se queda en el síntoma; ninguna acción es genérica o inventada fuera del catálogo.



Primer paso esperado: tu plan (stack + esquemas + modelo de diagnóstico + estructura + flujo + preguntas). No escribas código hasta que lo apruebe
