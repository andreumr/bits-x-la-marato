# AssaigHub — Especificación de la herramienta

Dec 12, 2026 · @Anna

## Visión y contexto

AssaigHub es una plataforma web que centraliza la gestión de ensayos clínicos de la Unitat de Memòria de Sant Pau y planifica las visitas de todos los participantes a la vez, respetando cada regla del protocolo. Reto: *Plan Better, Research Better* (BitsxLaMarató 2026). Entrega: repositorio y demo de 5 minutos el domingo 13 de diciembre a las 12:00.

**Problema.** La unidad gestiona unos 12 ensayos activos, cada uno con su protocolo y menos de 10 participantes. La información vive en Outlook, Excel, REDCap, SAP y papel, y la coordinación es manual: una persona cruza a mano protocolo, disponibilidad del participante, profesionales y equipos.

**Objetivo.** Que la coordinadora tenga una visión única de todos los estudios, reciba agendas válidas ya calculadas, resuelva imprevistos comparando alternativas y valide cada cambio antes de que llegue a nadie. Los participantes consultan y gestionan sus citas desde la misma plataforma.

**Principios de diseño**

- **El protocolo es un input, no código.** Un estudio nuevo se da de alta desde un asistente, sin tocar el software.
- **Válido primero, óptimo después.** Las reglas duras nunca se relajan; las preferencias solo ordenan alternativas.
- **Equidad.** Todos los participantes se planifican juntos, para que ninguno cargue con la peor agenda.
- **Humano en el bucle.** El sistema propone; la coordinadora valida. Nada cambia en una agenda sin su aprobación.
- **Honestidad.** Si no hay solución, se muestra la causa y el recurso que la bloquea, nunca una cita inválida.
- **Trazabilidad.** Cada cambio guarda quién, cuándo, qué, por qué y su estado de validación.

**Fuera de alcance:** la vía 03 (captura de datos en la visita y cursos clínicos), integración real con SAP o REDCap, login real y envío real de SMS. Se mencionan como trabajo futuro.

**Idioma de la interfaz:** catalán, con los textos en ficheros aparte para poder traducirlos. Todos los datos son sintéticos (NEURO-RUTA 02 v2.1).

## Usuarios y roles

Hay una sola plataforma con vistas por rol. En la demo se cambia de rol con un selector, sin login real. La coordinadora es la usuaria principal y también la que da de alta los protocolos.

| Rol | Qué hace en AssaigHub | Permisos | Dispositivo | Nivel en la demo |
| --- | --- | --- | --- | --- |
| Coordinación | Da de alta protocolos y participantes, lanza la planificación, compara alternativas, valida cambios, gestiona alertas | Ve y edita todo; único rol que valida | Ordenador | Completo |
| Responsable de sección (neurología, neuropsicología, enfermería, imagen) | Mantiene la disponibilidad de su equipo y espacios; ve el impacto antes de guardar | Edita solo sus recursos; los cambios que afectan citas quedan pendientes de validación | Ordenador | Ligero (E07, E08) |
| Participante y acompañante | Ve sus citas e instrucciones, confirma, cancela o pide cambio, contacta con el equipo | Solo su información; sus solicitudes no cambian nada hasta que coordinación valida | Móvil | Ligero (E10) |
| Profesional | Consulta su agenda del día y qué toca en cada visita | Solo su actividad asignada | Ordenador o tablet | Mockup estático |
| Promotor / monitor | Audita cumplimiento de ventanas e historial de cambios | Solo lectura del estudio que monitoriza | Ordenador | Mención o mockup |
| Investigador/a principal | Sigue el estado de su estudio | Solo lectura de su estudio | Ordenador | Mención |

La vista del participante es móvil primero: letra grande, pocas opciones, lenguaje sencillo y la opción de que el acompañante gestione las citas. Las notificaciones (SMS o correo) se simulan en una bandeja visible en la demo.

## Arquitectura del sistema

Tres fuentes de datos alimentan un único motor, que entrega propuestas a través de la API. Cada rol ve su parte en la misma web.

&#91;embedded content: arquitectura de AssaigHub · 3 fuentes, 1 motor, 3 vistas\]

Las vistas no cambian las agendas directamente: las solicitudes de participantes y secciones, y las incidencias, se convierten en propuestas que solo se aplican cuando coordinación las valida. Stack: Python con FastAPI, OR-Tools y SQLite en el backend; Vite con React en el frontend.

## Modelo de datos

Los datos se separan en cuatro capas. El catálogo es compartido por todos los estudios; cada protocolo solo hace referencia a grupos de recursos, y así se detectan los conflictos entre estudios (E11). Los IDs son estables y coinciden con los de los CSV de NEURO-RUTA 02.

### Capa 1 · Catálogo del hospital (compartido)

| Entidad | Campos principales | Origen en los CSV |
| --- | --- | --- |
| ResourceGroup | `id` (NEU, PET…), nombre | `recursos.csv` |
| Resource | `id`, `group_id`, nombre, `edificio` (A/B), días y horario habitual, `section` responsable | `recursos.csv` |
| CalendarSlot | `resource_id`, fecha, inicio, fin, `status` FREE / BUSY / RESERVED, `reference` | `calendaris_2027.csv` |
| Closure | fecha, motivo (bloquea todo) | `tancaments.csv` |
| BuildingTransfer | de, a, minutos (A↔A 5, B↔B 5, A↔B 15) | regla R08 |

### Capa 2 · Protocolo (por estudio, versionado)

| Entidad | Campos principales | Origen en los CSV |
| --- | --- | --- |
| Study | `id`, nombre, promotor, estado | `participants.csv` (study\_id) |
| ProtocolVersion | `study_id`, `version` (p. ej. 2.1), fecha, estado borrador / publicado, `anchor` (D0) | protocolo PDF |
| Visit | `id` (S, B, W4…), nombre, `order`, `window` \[día mín, día máx\] respecto al ancla | `visites.csv` |
| Activity | `id`, nombre, `duration_min`, `resource_groups` (todos a la vez), `rest_after_min`, `result_delay` {días, hora}, servicio | `activitats.csv` |
| SoAEntry | `visit_id`, `activity_id`, `mode` X / O / –, `condition` si es O | `schedule_of_activities.csv` |
| Rule | `id`, `type`, parámetros (sección Vocabulario de reglas), `hard` sí/no, texto legible | `regles.csv` |
| ParticipantAttribute | `key` (accepta\_tau…), tipo, etiqueta | `participants.csv` |

### Capa 3 · Participantes (por estudio)

| Entidad | Campos principales | Origen en los CSV |
| --- | --- | --- |
| Participant | `id`, `study_id`, `d0_preferred`, `d0_min`, `d0_max`, `max_active_min_day`, `needs_companion_nps`, atributos (accepta\_tau, elegible\_tau), estado, contacto simulado | `participants.csv` |
| ParticipantAvailability | `participant_id`, día ISO 1–7, inicio, fin | `disponibilitat_participants.csv` |

### Capa 4 · Operación (lo que produce y cambia el sistema)

| Entidad | Campos principales |
| --- | --- |
| Appointment | `id`, participante, visita, actividad, fecha, inicio, fin, `resource_ids`, `status` propuesta / confirmada / realizada / cancelada, `provisional` sí/no |
| ScheduleProposal | `id`, motivo (planificación inicial, incidencia, solicitud), perfil (antes posible, menos días, menos cambios), lista de citas nuevas / movidas / anuladas, métricas, `status` pendiente / validada / rechazada |
| Incident | `id` (E01…), tipo (BLOCK\_RESOURCE, CANCEL\_APPOINTMENT, RESULT\_DELAY, LIMIT\_AVAILABILITY, BLOCK\_GROUP), objetivo, periodo, estado abierta / pendiente de validación / resuelta |
| Request | solicitud del participante: confirmar, cancelar, pedir cambio, consulta; estado |
| Alert | `type` informativa / preventiva / operativa / conflicto / crítica / pendiente de validación, prioridad, causa, recursos y participantes afectados, estado |
| ChangeLog | `id`, actor, rol, fecha y hora, entidad, valor anterior, valor nuevo, motivo, estado de validación |
| Notification | destinatario, canal simulado (SMS, correo), texto, fecha |

### Estados (del protocolo, sección 07)

- **Participante:** en selección · pendiente de elegibilidad · elegible · no elegible · activo · finalizado · retirado.
- **Visita:** pendiente · parcialmente programada · programada · en curso · completada · cancelada.
- **Procedimiento:** pendiente · programado · realizado · cancelado · pendiente de resultado.

### Formato

El protocolo se guarda como un JSON (`protocols/neuro-ruta-02_v2.1.json`) generado desde los CSV con un script de importación. El asistente de alta edita ese mismo JSON. Ejemplo abreviado:

```json
{
  "study_id": "NEURO-RUTA-02",
  "version": "2.1",
  "anchor": { "name": "D0", "defined_by": { "visit": "B", "activity": "A09" } },
  "visits": [
    { "id": "S", "order": 1, "window": [-28, -1] },
    { "id": "B", "order": 2, "window": [-2, 2] }
  ],
  "activities": [
    { "id": "A05", "name": "RM cerebral", "duration_min": 50,
      "resource_groups": ["RM", "SALA_RM"], "rest_after_min": 0,
      "result_delay": { "days": 1, "at": "08:00" } }
  ],
  "soa": [ { "visit": "S", "activity": "A07", "mode": "O",
             "condition": "accepta_tau && elegible_tau" } ],
  "rules": [
    { "id": "R03a", "type": "order", "before": "A03", "after": "A02", "scope": "same_visit" }
  ]
}
```

## Vocabulario de reglas

Las reglas R01–R12 se reparten en tres niveles. Solo el tercero lo configura la coordinadora, y cabe en 6 tipos de regla con la misma forma. Así un protocolo nuevo es solo configuración: el motor tiene una función por tipo que la traduce a restricciones del solver.

### Nivel 1 · Reglas globales del motor (nadie las configura)

- Sin solapamiento de participante ni de recurso; capacidad 1 por recurso (R07).
- Reserva solo dentro de franjas FREE, más 10 min de preparación posterior por recurso (R07).
- Cierres generales y disponibilidad del participante y del acompañante (R09).
- Traslado entre edificios y descanso: se toma el máximo, no la suma (R08).
- Las visitas siguen el orden del protocolo; una no empieza hasta cerrar la anterior (R12).
- Al reprogramar: conservar lo realizado, liberar lo cancelado, mantener lo confirmado si es posible y validar siempre (R10).
- Sin solución: informar de la causa; nunca ampliar ventanas ni omitir obligatorias (R11).

### Nivel 2 · Propiedades de la actividad (en su ficha)

Duración, grupos de recursos simultáneos, descanso posterior (A04: 15 min), disponibilidad del resultado (A03: 08:00 del día +2; A05 y A06: 08:00 del día +1) y edificio del recurso. Con esto, R08 y R09 dejan de ser reglas sueltas.

### Nivel 3 · Reglas del protocolo (6 tipos)

| Tipo | Frase en el editor | Parámetros | Ejemplos en NEURO-RUTA 02 |
| --- | --- | --- | --- |
| `window` · Ventana | \[Visita\] entre el día \[X\] y el \[Y\] respecto a \[ancla\] | visita, mín, máx, ancla | S −28..−1, B −2..+2, W4 +24..+32 (R02) |
| `anchor` · Día fijo | \[Actividad\] de \[visita\] define el día 0 | visita, actividad | A09 en B = D0, dentro del rango del participante (R02) |
| `order` · Orden | \[A\] antes de \[B\] \[en la misma visita / en todas\] | antes, después, ámbito; comodines «todas» y «última» | A01 primero en S (R01); A03 → A02; A02 → A08; A08 → A09; A10 última (R03, R05) |
| `needs_result` · Requiere resultado | \[B\] solo cuando esté el resultado de \[A\] | actividad, requisitos, visitas | S: A08 tras informes de A03, A05, A06 (R04); W8 y W16: A08 tras informe de A05 (R05) |
| `day_relation` · Mismo o distinto día | \[A\] y \[B\] en días \[distintos / el mismo\] | A, B, relación | PET amiloide y PET tau en días distintos (R06) |
| `condition` · Condición | \[Actividad\] solo si \[atributo\] | actividad, expresión sobre atributos | A07 solo si acepta\_tau y elegible\_tau (R06) |

Los límites por participante (máximo de minutos activos al día) son un atributo del participante, no una regla. Las preferencias de P01 son perfiles de optimización que se eligen al comparar alternativas.

Si un estudio futuro necesita un tipo nuevo, se añade una función al motor y un widget al editor; el resto de la herramienta no cambia.

### Comprobaciones al publicar un protocolo

- Ventanas de visitas consecutivas que no permiten el orden (por ejemplo, una visita que acaba antes de que empiece la anterior).
- Ciclos en las reglas de orden (A antes que B y B antes que A).
- Actividades del SoA sin grupos de recursos o con grupos sin ningún recurso.
- Actividades opcionales sin condición, y condiciones sobre atributos que no existen.
- Una ruta de prueba con un participante ficticio, para ver que el protocolo es planificable.

## Pantallas por rol

La coordinadora tiene ocho pantallas; el resto de roles, una o dos. Las marcadas con P1 son imprescindibles para la demo.

### Coordinación

| # | Pantalla | Qué muestra | Acciones principales | Escenarios | Prioridad |
| --- | --- | --- | --- | --- | --- |
| C1 | Inicio | Alertas priorizadas, propuestas pendientes de validar, actividad de hoy y de la semana, estudios activos | Abrir alerta o propuesta, ir a estudio | E08, E09 | P1 |
| C2 | Estudios | Lista de estudios con versión de protocolo, nº de participantes por estado y próximas visitas | Crear estudio, abrir estudio | E11 | P1 |
| C3 | Asistente de protocolo | 6 pasos: datos básicos, visitas (ventanas en línea temporal), actividades (fichas), SoA (matriz clicable), reglas (constructor de frases con sugerencias), revisión (comprobaciones y ruta de prueba) | Guardar borrador, publicar versión, duplicar protocolo | E11 | P1 (pasos 2, 4 y 5 funcionales) |
| C4 | Participantes del estudio | Tabla con estado, D0, visita actual, próxima cita y avisos; gráfico de días en el hospital por participante (equidad) | Alta de participante, lanzar planificación conjunta, abrir ficha | Planificación inicial | P1 |
| C5 | Ficha del participante | Ruta en línea temporal: ventanas de cada visita, citas (confirmadas o provisionales), resultados pendientes, historial | Proponer cambio, marcar realizada, ver solicitudes | E02, E04, E10 | P1 |
| C6 | Agenda y recursos | Calendario por recurso y por día, con mapa de calor de ocupación y ventanas que dependen de cada recurso | Registrar incidencia (avería, cierre), editar franjas | E01, E03, E06, E09 | P1 |
| C7 | Propuestas | Bandeja de propuestas; cada una con su antes y después, citas afectadas, 3 perfiles comparados con métricas y la causa si es inviable | Validar, rechazar, elegir perfil | E01–E07, E10 | P1 |
| C8 | Historial | Registro de cambios filtrable por estudio, participante, recurso o actor | Exportar | Trazabilidad | P2 |

**Detalle de C7 (pantalla clave de la demo).** Arriba, la incidencia y su causa. En el centro, tres tarjetas de alternativa («Lo antes posible», «Menos días en el hospital», «Menos cambios»), cada una con: nº de citas cambiadas, participantes afectados, días en el hospital, espera media y si las ventanas siguen dentro. Debajo, la línea temporal con las citas antes (tachadas) y después (resaltadas). Botón «Validar y notificar». Si no hay solución, la tarjeta única explica la causa («No hay franjas de PET del 1 de febrero al 31 de marzo; afecta a P001–P010») y sugiere acciones a valorar por coordinación: habilitar franjas extraordinarias o repartir las pruebas en más días.

### Responsable de sección

| # | Pantalla | Qué muestra | Acciones | Escenarios | Prioridad |
| --- | --- | --- | --- | --- | --- |
| R1 | Mi sección | Calendario de sus recursos, aviso si el mes siguiente no está actualizado | Editar franjas; antes de guardar ve qué citas afecta; si afecta a alguna, el cambio queda pendiente de validación | E07, E08 | P2 |

### Participante (móvil)

| # | Pantalla | Qué muestra | Acciones | Escenarios | Prioridad |
| --- | --- | --- | --- | --- | --- |
| P1 | Mis citas | Próxima cita grande (día, hora, lugar, duración, qué llevar), lista de las siguientes, avisos de cambios | Confirmar, cancelar, pedir cambio | E10 | P1 |
| P2 | Contacto | Preguntas frecuentes autorizadas y botón para hablar con el equipo | Enviar consulta | — | P2 |

### Profesional, promotor e IP

Una pantalla estática cada uno si sobra tiempo: «Mi agenda de hoy» (profesional), «Cumplimiento de ventanas e historial» (promotor) y «Estado del estudio» (IP).

## Motor de planificación

El motor planifica a todos los participantes juntos con OR-Tools CP-SAT y minimiza primero la peor agenda (equidad). El detalle de su formulación se cerrará en una sesión aparte; esta sección fija el comportamiento esperado.

### Qué planifica

- **Selección y basal**, en firme y de todos los participantes a la vez, porque dependen del mismo D0 y compiten por el PET.
- **Seguimientos W4–W24**, como citas provisionales dentro de su ventana. Se confirman más cerca de la fecha, sin bloquear recursos meses antes.

### Cómo funciona

1. **Cargar** catálogo, protocolo publicado, participantes y citas existentes.
2. **Compilar** cada regla del protocolo con su función de tipo, más las reglas globales.
3. **Resolver** con un límite de tiempo (30–60 s) y bloques de 5 minutos.
4. **Optimizar** por perfil: «lo antes posible», «menos días en el hospital» o «menos cambios». En todos, primero se minimiza el máximo de días de cualquier participante, y después el total.
5. **Validar** el resultado con un validador independiente que comprueba cada regla, regla a regla.
6. **Devolver** una propuesta con citas, métricas y, si no hay solución, la causa.

### Reprogramación ante incidencias

- Se aplica la incidencia sobre una copia del estado (las incidencias son independientes entre sí).
- Se vuelve a resolver con las citas realizadas fijas y una penalización alta por mover citas confirmadas.
- Se generan las 3 alternativas y quedan pendientes de validación; el calendario real no cambia hasta que coordinación valida.

### Inviabilidad y saturación

- **Diagnóstico de causa:** si no hay solución, el motor relaja una regla o un recurso cada vez para encontrar cuál bloquea, y lo explica en lenguaje claro. Nunca aplica esa relajación; solo la usa para explicar.
- **Alerta preventiva de capacidad:** antes de resolver, compara la demanda de cada recurso dentro de las ventanas con las franjas libres (por ejemplo, 14 PET de selección frente a las sesiones de PET disponibles) y avisa del recurso, el periodo y los participantes en riesgo (E09).

### Métricas de cada propuesta

| Métrica | Definición |
| --- | --- |
| Obligatorias dentro de ventana | nº y % de actividades X programadas dentro de su ventana |
| Días en el hospital | por participante: máximo, media y total |
| Espera | minutos entre actividades del mismo día, por participante |
| Cambios | citas confirmadas movidas o anuladas |
| Recursos afectados | recursos con reservas cambiadas |
| Desviación de D0 | días entre el D0 elegido y el preferido |

### Plan B

Si la resolución conjunta no termina a tiempo, el motor usa la solución secuencial por orden de D0 como punto de partida y, en último caso, como resultado. Los resultados de los escenarios de la demo se guardan precalculados.

## API backend-frontend

Backend en FastAPI con SQLite; todas las respuestas en JSON. El rol se envía en la cabecera `X-Role` (`coord`, `section:<id>`, `participant:<id>`) y el backend filtra lo que cada rol puede ver y hacer. Mientras el backend no esté listo, el frontend trabaja con ficheros JSON de ejemplo con esta misma forma.

| Método y ruta | Para qué | Rol | Pantallas |
| --- | --- | --- | --- |
| `GET /studies` | Lista de estudios con resumen | coord | C2 |
| `GET /studies/{id}/protocol` | Versión publicada del protocolo | coord | C3 |
| `POST /studies/{id}/protocol/drafts` | Guardar borrador del asistente | coord | C3 |
| `POST /studies/{id}/protocol/validate` | Comprobaciones y ruta de prueba | coord | C3 |
| `POST /studies/{id}/protocol/publish` | Publicar nueva versión | coord | C3 |
| `GET /studies/{id}/participants` | Participantes con estado y próxima cita | coord | C4 |
| `GET /participants/{id}` | Ficha y ruta del participante | coord, participante (el suyo) | C5, P1 |
| `POST /studies/{id}/plan` | Lanzar planificación conjunta; devuelve una propuesta | coord | C4 |
| `GET /resources/calendar?from&to&group` | Calendario y ocupación por recurso | coord, sección | C6, R1 |
| `PUT /resources/{id}/slots` | Editar franjas de un recurso | coord, sección (los suyos) | C6, R1 |
| `POST /incidents` | Registrar incidencia; genera propuesta | coord | C6 |
| `GET /proposals?status=pending` | Bandeja de propuestas | coord | C1, C7 |
| `GET /proposals/{id}` | Detalle con alternativas, diff y métricas | coord | C7 |
| `POST /proposals/{id}/approve` | Validar un perfil; aplica cambios, notifica, registra | coord | C7 |
| `POST /proposals/{id}/reject` | Rechazar con motivo | coord | C7 |
| `GET /alerts` | Alertas priorizadas | coord, sección | C1, R1 |
| `POST /requests` | Solicitud del participante (confirmar, cancelar, cambio, consulta) | participante | P1, P2 |
| `GET /changelog?entity&actor` | Historial de cambios | coord | C8 |
| `GET /notifications?to` | Bandeja de notificaciones simuladas | todos (las suyas) | demo |

Forma de una propuesta (la que diseño necesita para C7):

```json
{
  "id": "PR-012",
  "reason": { "type": "incident", "id": "E01", "text": "Avería RM01 el 2027-02-02 de 09:00 a 13:00" },
  "status": "pending",
  "feasible": true,
  "alternatives": [
    {
      "profile": "min_changes",
      "label": "Menys canvis",
      "metrics": { "changed": 1, "participants_affected": 1, "max_days": 4, "avg_wait_min": 35, "in_window_pct": 100 },
      "diff": [
        { "appointment": "AP002", "action": "move",
          "before": { "date": "2027-02-02", "start": "09:00", "resources": ["RM01", "RM_SALA"] },
          "after":  { "date": "2027-02-04", "start": "09:00", "resources": ["RM01", "RM_SALA"] } }
      ]
    }
  ],
  "infeasibility": null
}
```

Cuando `feasible` es `false`, `infeasibility` contiene `cause` (texto), `blocking` (recursos o reglas), `affected` (participantes) y `suggestions` (acciones a valorar).

## Alcance de la demo y entrega

La demo dura 5 minutos con un guion cerrado y cubre cinco momentos imprescindibles: el protocolo como input, la planificación conjunta de los 10 participantes, E01 validado, E06 explicado y E10 desde el móvil.

### Cobertura de escenarios

| Escenario | Qué ocurre | Respuesta de AssaigHub | Prioridad |
| --- | --- | --- | --- |
| Base | 10 participantes en selección | Planificación conjunta con equidad | P1 |
| E01 | Avería de RM01; se anula AP002 | Propuesta con 3 alternativas, validar y notificar | P1 |
| E02 | P001 cancela el consentimiento (AP001) | Replanifica A01 antes de cualquier otra prueba | P2 |
| E03 | PET fuera de servicio todo el 3 de febrero | Propuesta de reprogramación | P2 |
| E04 | Informe de RM de selección con 3 días más | Mueve A08 y lo que dependa | P2 |
| E05 | P003 solo martes y viernes 08:00–12:00 | Replanifica o explica la inviabilidad | P2 |
| E06 | Todas las franjas PET bloqueadas del 1 de febrero al 31 de marzo | Alerta crítica con causa, recurso y participantes | P1 |
| E07 | Neuropsicología cambia una franja con cita | Impacto antes de guardar; pendiente de validación | P2 |
| E08 | Disponibilidad del mes siguiente sin actualizar | Recordatorio a la sección y aviso a coordinación | P3 |
| E09 | Demanda de PET por encima de la capacidad | Alerta preventiva | P2 |
| E10 | P001 pide cambiar una cita desde el móvil | Solicitud en la bandeja; cita intacta hasta validar | P1 |
| E11 | Nuevo estudio que comparte recursos | Alta con el asistente; conflictos entre estudios | P1 (estudio pequeño) |
| E12 | Visita con un AE activo y otro cerrado | Fuera de alcance (vía 03) | — |

### Guion de 5 minutos

1. **El problema** (30 s): 12 ensayos, 5 herramientas, papel.
2. **El protocolo es un input** (45 s): el asistente con NEURO-RUTA 02 y un estudio nuevo pequeño.
3. **Planificación conjunta** (1 min): panel con los 10 participantes y el gráfico de equidad.
4. **Imprevisto** (1 min): avería de la RM, alternativas, validar y notificar.
5. **Caso imposible** (45 s): PET bloqueado, alerta con la causa explicada.
6. **El participante** (45 s): pide un cambio desde el móvil y llega a la bandeja.
7. **Cierre** (15 s): «Menys gestions, més temps per als pacients».

### Plan B

- Resultados de los escenarios precalculados en JSON; la demo funciona aunque el solver tarde.
- Vídeo grabado de la demo completa, por si falla algo en directo.
- Datos de demo fijos: se reinician con un comando antes de presentar.

### Repositorio

- `README.md`: qué es, capturas, cómo ejecutarlo con un solo comando, arquitectura, cómo añadir un protocolo, limitaciones conocidas.
- `backend/`: API, motor (`engine/`), validador, importador de CSV.
- `frontend/`: aplicación web (Vite + React), textos en catalán en `i18n/ca.json`.
- `protocols/`: JSON de NEURO-RUTA 02 y del estudio de ejemplo de E11.
- `data/`: CSV originales y escenarios.
- `docs/`: esta especificación y las diapositivas.

### Limitaciones a explicar

Datos sintéticos, sin login real, notificaciones simuladas, sin integración con SAP ni REDCap, y la factibilidad conjunta de los 10 participantes solo está comprobada por nuestro motor.

## Reparto y calendario

Ingeniería construye el motor y la API; diseño construye la interfaz y la narrativa. El contrato entre los dos es el modelo de datos y la forma de las respuestas de la API. Se congelan funcionalidades el domingo a las 9:30.

| Bloque | Ingeniería | Diseño |
| --- | --- | --- |
| Sábado 9:30–13:30 | Importador CSV → JSON del protocolo; validador; primera agenda válida de 1 participante | Identidad de AssaigHub; wireframes de C1, C4, C5, C6, C7 y P1 |
| Sábado 15:30–20:00 | Planificación conjunta de los 10; API básica; E01 y E06 | Alta fidelidad con los JSON de ejemplo; asistente de protocolo (pasos 2, 4 y 5) |
| Sábado 21:00–22:30 | Integración: el frontend lee la API | Integración; primera demo de punta a punta |
| Domingo 8:30–10:30 | E10, E11, alertas de capacidad; resultados precalculados | Pulido, vista móvil, diapositivas |
| Domingo 10:30–11:30 | README y vídeo de respaldo | Ensayo de la demo con cronómetro |
| Domingo 12:00 | Entrega del repositorio | Presentación |

### Pendiente de decidir

- Formulación detallada del solver (variables, granularidad, objetivo de equidad).
- Datos del estudio de ejemplo para E11.
- Detalle del guion de demo y de las diapositivas.
