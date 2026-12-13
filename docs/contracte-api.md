# AssaigHub · Contrato entre frontend y backend

Versión 0.3 · implementado en `backend/api/`; ejemplos en `frontend/public/mock/`. Complementa las secciones «Modelo de datos» y «API» de [especificacio.md](especificacio.md).

La regla de trabajo en paralelo: **el backend devuelve exactamente estas formas y el frontend solo lee estas formas.** Cada llamada tiene su JSON de ejemplo en `frontend/public/mock/` (sección 8).

---

## 1. Convenciones

| Tema | Acuerdo |
| --- | --- |
| URL | El backend sirve las rutas en la raíz (`/studies`). El frontend llama a `/api/studies` y Vite lo redirige al puerto 8000. |
| Rol | Cabecera `X-Role`: `coord`, `section:<section_id>` (p. ej. `section:neuropsicologia`) o `participant:<participant_id>` (p. ej. `participant:P001`). Sin cabecera → `403`. |
| Fechas y horas | Fecha `"2027-02-01"`, hora `"09:00"`, fecha y hora `"2027-02-01T09:00"`. Siempre hora local de Madrid, sin zona horaria. |
| «Hoy» | La demo vive en una fecha fija (`planning_start` del catálogo, 2027-01-31). El frontend la lee de `GET /meta`; no usa la fecha del ordenador. |
| IDs | Los mismos que en los CSV: `P001`, `AP001`, `NEU01`, `A05`, `S`, `W4`, `E01`, `R04`… Los objetos que crea el sistema usan prefijo: `PR-` propuesta, `AL-` alerta, `SOL-` solicitud, `LOG-` historial, `NOT-` notificación. |
| Códigos | Los valores de estado y tipo son **códigos en inglés y snake_case** (`pending`, `critical`). El texto visible sale de `ca.json`. Ver la sección 4. |
| Listas | Siempre `{ "items": [...] }`, aunque estén vacías. Sin paginación (hay pocos datos). |
| Errores | Código HTTP + `{ "error": { "code": "proposal_not_pending", "message": "Text llegible en català" } }`. `400` datos mal formados · `403` el rol no puede · `404` no existe · `409` conflicto de estado (p. ej. validar una propuesta ya validada) · `501` `engine_unavailable`: el motor aún no está y no hay resultado precalculado. A veces `error.details` trae más información (campos erróneos, reglas incumplidas). |
| Texto para la usuaria | Los campos `text`, `cause`, `message`, `label` y `suggestions` vienen ya redactados en catalán desde el backend, porque los genera el motor. Todo lo demás lo traduce el frontend. |

---

## 2. Qué se guarda y dónde

**El frontend no guarda nada**, salvo el rol elegido en el selector (en `localStorage`). Todo lo demás vive en el backend.

| Capa | Qué | Dónde (backend) | Quién lo cambia |
| --- | --- | --- | --- |
| 1 · Catálogo | Grupos de recursos, recursos, franjas FREE/BUSY/RESERVED, cierres, traslados | SQLite, cargado de `data/generated/catalog.json` | Coordinación y secciones (franjas); incidencias |
| 2 · Protocolo | Un JSON por estudio y versión (borradores y publicados) | `protocols/*.json` + tabla de versiones | Coordinación (asistente) |
| 3 · Participantes | Datos, rango de D0, atributos, disponibilidad | SQLite, cargado de `data/generated/participants.json` | Coordinación |
| 4 · Operación | Citas, propuestas, incidencias, solicitudes, alertas, historial, notificaciones | SQLite | El motor propone; solo cambia al validar |

`make reset-demo` vuelve a dejar la base de datos como al principio.

---

## 3. Objetos que viajan por la API

Estos son los «ladrillos». Las respuestas de la sección 5 se componen con ellos.

### Appointment (cita)
```json
{
  "id": "AP001",
  "participant_id": "P001",
  "visit_id": "S",
  "activity_id": "A01",
  "activity_name": "Consentiment informat",
  "date": "2027-02-01", "start": "09:00", "end": "09:30",
  "resource_ids": ["NEU01"],
  "location": { "building": "A", "room": "Neurologia 1" },
  "status": "confirmed",
  "provisional": false
}
```

### Proposal (propuesta) — pantalla C7
```json
{
  "id": "PR-012",
  "created_at": "2027-02-01T12:05",
  "reason": { "type": "incident", "id": "E01", "text": "Avaria RM01 el 2027-02-02 de 09:00 a 13:00" },
  "status": "pending",
  "feasible": true,
  "alternatives": [
    {
      "profile": "min_changes",
      "label": "Menys canvis",
      "recommended": true,
      "metrics": {
        "changed": 1,
        "participants_affected": 1,
        "resources_affected": 2,
        "max_days": 5, "avg_days": 3.4, "total_days": 34,
        "avg_wait_min": 35,
        "in_window_pct": 100,
        "max_d0_deviation_days": 0,
        "per_participant": [
          { "participant_id": "P001", "days": 3, "wait_min": 40, "d0": "2027-02-15" }
        ]
      },
      "diff": [
        { "appointment_id": "AP002", "participant_id": "P001", "visit_id": "S", "activity_id": "A05", "action": "move",
          "before": { "date": "2027-02-02", "start": "09:00", "end": "09:50", "resource_ids": ["RM01", "RM_SALA"] },
          "after":  { "date": "2027-02-03", "start": "10:20", "end": "11:10", "resource_ids": ["RM01", "RM_SALA"] } }
      ]
    }
  ],
  "infeasibility": null,
  "resolved": null
}
```
- `reason.type`: `initial_plan` · `incident` · `request` · `slot_change`. En `initial_plan`, `reason.id` son los estudios planificados unidos con `+` (`"MEMO-LITE+NEURO-RUTA-02"`).
- `diff[].action`: `create` (`before: null`; `appointment_id` lo asigna el backend al validar) · `move` · `cancel` (`after: null`). `after` puede llevar `provisional: true`: los seguimientos provisionales también reservan recurso (no se solapan con nada) mientras caigan dentro del calendario cargado.
- `unscheduled` (en cada alternativa, puede ser `[]`): visitas de seguimiento que no caben con recursos reales ni reordenando los participantes (hasta 3 pasadas). **No se inventan citas**: esas visitas quedan sin programar y se explica por qué:
  ```json
  { "participant_id": "P007", "study_id": "NEURO-RUTA-02", "visit_id": "W8", "from": "2027-05-01", "to": "2027-05-09",
    "kind": "busy", "title": "No s'ha pogut programar la visita W8 (Setmana 8) de P007",
    "cause": "Entre l'1 i el 9 de maig, P007 només pot fer RM cerebral el dj 6 de maig. …",
    "suggestions": ["Obrir franges extraordinàries de Neurologia …"] }
  ```
  `kind`: `participant` (el participante no puede venir ningún día de la ventana) · `availability` (un grupo de recursos no tiene horas libres, o solo en días que el participante no puede) · `busy` (cabría sin las reservas de otros participantes) · `rules` (lo impiden las reglas: esperas de resultados, minutos máximos por día).
- Los textos de `validation.violations[].message` y de los `warnings` son catalán legible: nombres de actividad y recurso, fechas como «dl 3 de maig a les 08:35».
- `metrics.per_participant` alimenta el gráfico de equidad de C4.
- `validation` (lo añade el motor): `{ ok, violations, solver, plan }`. `ok: false` indicaría que el validador independiente encuentra infracciones nuevas; `plan: "sequential"` si se usó el plan B.
- Si `feasible` es `false`: `alternatives: []` e `infeasibility`:
  ```json
  { "cause": "No hi ha cap franja de PET…", "blocking": { "resources": ["PET01"], "rules": ["R02"] },
    "affected": ["P001", "P002"], "suggestions": ["Habilitar franges extraordinàries de PET"] }
  ```
  Si la detecta la comprobación previa de capacidad (E09, sin ejecutar el motor), lleva además `check`:
  `{ "kind": "capacity", "group": "PET", "studies": ["NEURO-RUTA-02"], "from": "…", "to": "…", "tasks": 14, "demand_min": 1820, "capacity_min": 0 }`.
  Se trata igual que cualquier propuesta inviable: alerta `critical` con la misma `cause`.
- `notice` (opcional, multiestudio · E11): un plan inicial que no cabe con las citas en firme de los demás participantes (de cualquier estudio) se vuelve a intentar dejándolas mover, con el mínimo de cambios. Si así hay agenda, la propuesta es viable, recomienda `min_changes` y lo explica:
  ```json
  { "kind": "moves_other_participants",
    "text": "No hi ha agenda per a MEMO-LITE sense moure cites ja planificades. No hi ha prou capacitat d'Equip PET: … Aquesta proposta mou 1 cita en ferm d'altres participants per fer-hi lloc: NEURO-RUTA-02 (P001). La resta de cites i els D0 ja validats no canvien.",
    "planned_studies": ["MEMO-LITE"], "moved_appointments": 1, "moved_participants": { "NEURO-RUTA-02": ["P001"] } }
  ```
  Su `text` es la `cause` de la alerta `pending_validation`. Las citas movidas de los otros van en el mismo `diff` (`action: "move"`). Con `move_others: false` se devuelve la inviabilidad tal cual.
- `stopped`: `true` si se paró el motor antes de acabar de optimizar (`POST /jobs/{id}/stop`): las alternativas son válidas pero quizá no las mejores.
- `resolved` (cuando ya no está pendiente): `{ "at": "…", "by": "coord", "profile": "min_changes", "reason": null }`.

### Alert (alerta)
```json
{ "id": "AL-1", "type": "critical", "priority": 1,
  "title": "No hi ha agenda vàlida per al PET", "cause": "PET bloquejat de l'1/2 al 31/3",
  "resource_ids": ["PET01"], "participant_ids": ["P001"],
  "proposal_id": "PR-013", "created_at": "2027-02-01T12:00", "status": "open" }
```
- **Aviso de calendario sin actualizar (E08):** alerta `type: "info"` **sin propuesta** (`proposal_id: null`) y con
  `kind: "calendar_outdated"`. No hay nada que validar ni alternativas: solo informa. Una por recurso:
  ```json
  { "id": "AL-7", "type": "info", "priority": 4, "kind": "calendar_outdated",
    "title": "Disponibilitat sense actualitzar: Neuropsicologia 1",
    "cause": "Neuropsicologia 1 (NPS01) només té la disponibilitat carregada fins al 9 de febrer; la planificació la necessita fins al 22 de març.",
    "resource_ids": ["NPS01"], "participant_ids": ["P001", "…"], "section": "neuropsicologia",
    "loaded_until": "2027-02-09", "needed_until": "2027-03-22",
    "proposal_id": null, "created_at": "…", "status": "open" }
  ```
  Sale al planificar (la planificación sigue igual), no se duplica y se cierra sola cuando la sección carga la
  disponibilidad hasta `needed_until`. La ve coordinación y la sección del recurso.

### Request (solicitud del participante)
```json
{ "id": "SOL-1", "participant_id": "P001", "type": "change", "appointment_id": "AP001",
  "message": "No puc venir dilluns al matí", "created_at": "2027-01-31T18:20",
  "status": "pending", "proposal_id": "PR-014" }
```

### ChangeLogEntry (historial)
```json
{ "id": "LOG-7", "at": "2027-02-01T12:10", "actor": "coord", "role": "coord",
  "entity": { "type": "appointment", "id": "AP002" },
  "before": { "date": "2027-02-02", "start": "09:00" }, "after": { "date": "2027-02-03", "start": "10:20" },
  "reason": "E01 · Avaria RM01", "validation": "approved", "proposal_id": "PR-012" }
```

### Notification (notificación simulada)
```json
{ "id": "NOT-2", "to": "P001", "channel": "sms", "text": "AssaigHub: la teva RM s'ha mogut al dimecres 3/2 a les 10:20 (edifici B).", "at": "2027-02-01T12:10" }
```

---

## 4. Códigos (enums)

| Campo | Valores |
| --- | --- |
| Retirar el consentimiento (`POST /participants/{id}/withdraw`) | Anula sus citas futuras, rechaza sus solicitudes pendientes y cierra (con su aviso) las propuestas pendientes de esas solicitudes o que solo le afectaban a él. Un participante retirado, no elegible o que ha terminado nunca se planifica |
| Participante `status` | `screening` · `pending_eligibility` · `eligible` · `not_eligible` · `active` · `finished` · `withdrawn` |
| Visita `status` | `pending` · `partially_scheduled` · `scheduled` · `in_progress` · `completed` · `cancelled` |
| Cita `status` | `proposed` · `confirmed` · `done` · `cancelled` (+ `provisional: true/false`) |
| Franja `status` | `FREE` · `BUSY` · `RESERVED` (como en el CSV) |
| Propuesta `status` | `pending` · `approved` · `rejected` |
| Perfil | `earliest` («Lo antes posible») · `min_days` («Menos días en el hospital») · `min_changes` («Menos cambios») |
| Alerta `type` | `info` · `preventive` · `operational` · `conflict` · `critical` · `pending_validation` |
| Alerta `status` | `open` · `resolved` |
| Incidencia `type` | `BLOCK_RESOURCE` · `CANCEL_APPOINTMENT` · `RESULT_DELAY` · `LIMIT_AVAILABILITY` · `BLOCK_GROUP` (como en el CSV) |
| Solicitud `type` | `confirm` · `cancel` · `change` · `question` |
| Solicitud `status` | `pending` · `resolved` · `rejected` |
| Canal | `sms` · `email` |

---

## 5. Llamadas

Orden por pantalla. **P1** = imprescindible para la demo.

### General

| Llamada | Rol | Envía | Devuelve | Prio |
| --- | --- | --- | --- | --- |
| `GET /meta` | todos | — | `{ "today": "2027-01-31", "roles": [{ "id": "coord", "label": "…" }, { "id": "section:neuropsicologia", … }, { "id": "participant:P001", … }] }` para el selector de rol | P1 |
| `POST /demo/reset` | coord | — | `{ "ok": true }` — vuelve al estado inicial (plan B en directo) | P2 |

### C1 · Inicio

| Llamada | Rol | Envía | Devuelve | Prio |
| --- | --- | --- | --- | --- |
| `GET /alerts?status=open` | coord, section | — | `{ items: [Alert] }` ordenadas por `priority` (una sección solo ve las de sus recursos) | P1 |
| `GET /proposals?status=pending` | coord | — | `{ items: [Proposal resumida] }`: sin `diff` ni `per_participant` | P1 |
| `GET /appointments?from&to` | coord | — | `{ items: [Appointment] }` — actividad de hoy y de la semana | P1 |

### C2 · Estudios

| Llamada | Rol | Envía | Devuelve | Prio |
| --- | --- | --- | --- | --- |
| `GET /studies` | coord | — | `{ items: [{ id, name, sponsor, protocol_version, status, participants_total, participants_by_status: { screening: 10 }, next_visit, open_alerts }] }` | P1 |
| `GET /studies/{id}` | coord | — | un estudio, con la misma forma | P2 |
| `POST /studies` | coord | `{ id, name, sponsor }` | el estudio creado, con un borrador de protocolo vacío (E11) | P1 |

### C3 · Asistente de protocolo

El protocolo es **el mismo JSON** que `protocols/neuro-ruta-02_v2.1.json`. El asistente lo descarga entero, lo edita en memoria y lo envía entero.

| Llamada | Rol | Envía | Devuelve | Prio |
| --- | --- | --- | --- | --- |
| `GET /studies/{id}/protocol` | coord | `?version=draft` opcional | Protocolo JSON (el publicado por defecto) | P1 |
| `GET /resource-groups` | coord | — | `{ items: [{ id, name, section, resources: ["NEU01", …] }] }` para elegir grupos en las fichas de actividad | P1 |
| `POST /studies/{id}/protocol/drafts` | coord | Protocolo JSON | `{ "version": "draft", "saved_at": "…" }` | P1 |
| `POST /studies/{id}/protocol/validate` | coord | Protocolo JSON | `{ "ok": false, "checks": [{ "level": "error", "code": "order_cycle", "text": "…", "refs": ["R03a", "R03b"] }], "test_route": { "feasible": true, "appointments": [Appointment] } }` | P1 |
| `POST /studies/{id}/protocol/publish` | coord | `{ "version": "2.2" }` | `{ "version": "2.2", "published_at": "…" }` · `409` si `validate` da errores | P1 |

### C4 · Participantes del estudio

| Llamada | Rol | Envía | Devuelve | Prio |
| --- | --- | --- | --- | --- |
| `GET /studies/{id}/participants` | coord | — | `{ items: [{ id, code, status, d0_preferred, d0_range: [min, max], d0, current_visit, next_appointment: Appointment \| null, alerts, days_in_hospital }] }` | P1 |
| `POST /studies/{id}/participants` | coord | Participante como en `participants.json`; `id` es el **código dentro del estudio** (P001…) | el participante creado, con `id` (global, el que usan las demás llamadas) y `code`. Cada estudio tiene sus códigos: `id` es siempre `«ESTUDIO»-«código»` (p. ej. `MEMO-LITE-P001`); solo los 10 participantes originales de NEURO-RUTA-02 conservan `P001`…`P010` como id. `409 participant_exists` si el estudio ya tiene ese código | P2 |
| `POST /studies/{id}/plan` | coord | `{ "participant_ids": [...], "move_others": true }` (ids vacío = todos los activos del estudio) | `Proposal` con `reason.type = "initial_plan"` y `action: "create"`. Síncrona, máx. ~60 s; si hay resultado precalculado lo devuelve al momento. Tiene en cuenta las citas de **todos** los estudios (recursos compartidos) y, si no cabe, puede mover las de otros (`notice`) | P1 |
| `POST /plan` | coord | `{ "study_ids": [...], "participant_ids": [...], "move_others": true }` (`study_ids` vacío = todos los estudios con protocolo publicado) | Igual, pero planifica varios estudios a la vez, cada participante con el protocolo de su estudio | P2 |

**Con progreso (polling):** añadiendo `?async=true` a cualquiera de las dos, responde `202` con un `Job` y el motor trabaja en segundo plano. Los errores de las comprobaciones (los de abajo) siguen saliendo al momento. Si el resultado es inmediato (precalculado), el `Job` ya viene en `done` con la `proposal`. En `comu.js`, `planificaAmbProgres(ruta, cuerpo, título)` hace todo esto y pinta el progreso.

| Llamada | Rol | Envía | Devuelve | Prio |
| --- | --- | --- | --- | --- |
| `GET /jobs/{id}` | coord | — | `Job` (cada ~0,7 s mientras `status` sea `queued` o `running`) | P1 |
| `POST /jobs/{id}/stop` | coord | — | `Job` con `stopping: true`: el motor acaba cada búsqueda en cuanto tiene una agenda, sin seguir mejorándola. La propuesta sale válida y con `stopped: true`. `409 job_finished` si ya había acabado; en cola → `cancelled` | P2 |
| `GET /jobs?status=running` | coord | — | `{ items: [Job sin proposal] }`, para retomar la pantalla si se recarga | P2 |

```json
{ "id": "JOB-003", "kind": "plan", "label": "Planificació conjunta de selecció i basal (9 participants)",
  "status": "running", "created_at": "2027-01-31T10:02:11", "elapsed_s": 22.4,
  "stage": { "id": "days", "label": "Perfil «Menys dies a l'hospital»: triant els dies", "step": 2, "of": 37 },
  "feasible_found": true, "first_solution_s": 6.8, "solutions": 24,
  "current": { "max_days": 5, "total_days": 43, "changes": 0 }, "stopping": false }
```
- `status`: `queued` (hay otra planificación en marcha; se hacen de una en una) · `running` · `done` (lleva `proposal`) · `failed` (lleva `error: { code, message }`) · `cancelled`.
- `stage.id`: `prechecks` · `days` (1ª pasada de un perfil) · `wait` (2ª pasada, espera) · `followups` (seguimientos de un participante) · `validate` · `move_others` (E11) · `diagnose` (no hay agenda). `of` es una estimación y puede crecer.
- `current`: métricas de la mejor agenda **del paso en curso** (se vacía al cambiar de paso): `max_days`, `total_days`, `changes` en los pasos `days`; `span_min` (minutos en el hospital, sumando todos los días) en `wait` y `followups`.
- Los jobs viven en memoria: si se reinicia la API se pierden (la propuesta, si ya se había creado, está en la BD).

Errores de las dos: `404 not_found` (estudio desconocido) · `409 no_protocol` (estudio sin protocolo publicado) · `400 invalid_participants` con `details: { "ids": [...] }` (ids que no son participantes activos de esos estudios) · `409 no_participants`. Los participantes de un estudio en borrador no se planifican nunca, tampoco en las replanificaciones por incidencia.

### C5 · Ficha del participante · P1 · Mis citas

| Llamada | Rol | Envía | Devuelve | Prio |
| --- | --- | --- | --- | --- |
| `GET /participants/{id}` | coord; participant (solo el suyo) | — | `{ participant, d0, windows: [{ visit_id, name, from, to, status }], appointments: [Appointment], pending_results: [{ activity_id, available_at }], requests: [Request], history: [ChangeLogEntry] }` (forma de `route_P001.json`). Al participante no se le envía `history` ni datos clínicos | P1 |
| `POST /appointments/{id}/done` | coord | — | la cita con `status: "done"` | P2 |
| `POST /appointments/check` | coord | `{ "diff": [diff como en Proposal] }` (los `create` pueden llevar un `appointment_id` provisional del frontend) | `{ ok, violations: [violation] }` — pasa por el **validador** la agenda que quedaría, **sin guardar nada**; solo las infracciones nuevas. Es la única fuente de avisos de C4·Planificar: el frontend no comprueba reglas | P1 |
| `PUT /appointments/{id}` | coord | `{ date, start, end, resource_ids? }` | la cita movida + `warnings: [violation]` del validador (nunca bloquea) | P1 |
| `PUT /participants/{id}` | coord | campos editables (`availability`, `d0_*`, …) | `{ participant, changed, affected_appointments }`: citas futuras que el validador marca fuera de la nueva disponibilidad | P2 |

### C6 · Agenda y recursos · R1 · Mi sección

| Llamada | Rol | Envía | Devuelve | Prio |
| --- | --- | --- | --- | --- |
| `GET /resources` | coord, section | — | `{ items: [Resource] }` como en `catalog.json` | P1 |
| `GET /resources/calendar?from&to&group` | coord, section | — | `{ from, to, resources: [{ id, name, group_id, building, slots: [{ date, start, end, status, appointment_id, participant_id }], occupancy: [{ date, pct }] }] }` | P1 |
| `PUT /resources/{id}/slots?dry_run=true` | coord, section | `{ date, slots: [{ start, end, status }] }` | `{ affected_appointments: [Appointment], requires_validation: true }` — **no guarda nada** (E07, impacto antes de guardar) | P2 |
| `PUT /resources/{id}/slots` | coord, section | ídem | Si no afecta a ninguna cita: `{ saved: true, proposal_id: null }`. Si afecta: `{ saved: false, proposal_id: "PR-…" }` — no se guarda hasta validar la propuesta | P2 |
| `GET /incidents/scenarios` | coord | — | `{ items: [...] }` — E01…E06 tal como vienen de los CSV, para botones de la demo | P1 |
| `POST /incidents` | coord | `{ scenario: "E01" }` o `{ type, target_id, date_from, date_to, start, end, reference, description }` | `{ incident: { id, type, target_id, date_from, date_to, start, end, description, status, proposal_id }, proposal: Proposal }`. Si el motor no responde (`501`) no se guarda nada | P1 |
| `GET /incidents?status` | coord | — | `{ items: [incident] }` | P2 |

### C7 · Propuestas

| Llamada | Rol | Envía | Devuelve | Prio |
| --- | --- | --- | --- | --- |
| `GET /proposals/{id}` | coord | — | `Proposal` completa | P1 |
| `POST /proposals/{id}/approve` | coord | `{ "profile": "min_changes" }` | `{ proposal: Proposal (approved), notifications: [Notification], changelog: [ChangeLogEntry] }` · `409` si ya no está pendiente · `409 proposal_stale` si ya no se puede aplicar (una cita que mueve ha cambiado o una que crea ya existe). Al validar, las **otras** propuestas pendientes que ya no se pueden aplicar se rechazan solas (`resolved.by: "system"`, `resolved.reason: "Obsoleta després de validar PR-…: …"`) y se cierra su alerta | P1 |
| `POST /proposals/{id}/reject` | coord | `{ "reason": "…" }` | `Proposal` (rejected) | P1 |

### Solicitudes (E10)

| Llamada | Rol | Envía | Devuelve | Prio |
| --- | --- | --- | --- | --- |
| `POST /requests` | participant | `{ type, appointment_id, message }` | `Request`. `confirm` se aplica al momento (`status: "resolved"`). Para `change` y `cancel` la solicitud llega al momento a la bandeja con `proposal_id: null`; la cita no cambia | P1 |
| `POST /requests/{id}/propose` (`?async=true`) | coord | — | Calcula las alternativas y enlaza la propuesta en `proposal_id`. Si ya hay una pendiente viable, la devuelve; si la pendiente es **inviable**, la cierra (sin tocar la solicitud, que sigue `pending`) y vuelve a calcular: así, tras cambiar el D0 o la disponibilidad del participante, se puede reintentar. Al aprobar o rechazar la propuesta (`/proposals/{id}/approve` · `/reject`) la solicitud se resuelve y el participante recibe un mensaje en el chat (con el motivo, si se rechaza) | P1 |
| `GET /requests?status=pending` | coord | — | `{ items: [Request] }` — bandeja de coordinación | P1 |

### C8 · Historial · Notificaciones

| Llamada | Rol | Envía | Devuelve | Prio |
| --- | --- | --- | --- | --- |
| `GET /changelog?study&participant&resource&actor` | coord | — | `{ items: [ChangeLogEntry] }`, la más reciente primero | P2 |
| `GET /notifications?to=P001` | todos (las suyas) | — | `{ items: [Notification] }` — bandeja simulada de la demo | P1 |

---

## 6. Flujos de la demo (qué llamada va detrás de cuál)

1. **Planificación conjunta:** `POST /studies/NEURO-RUTA-02/plan` → C7 con la propuesta → `POST /proposals/{id}/approve` → C4 se recarga con `GET /studies/{id}/participants`.
2. **E01 avería RM:** `POST /incidents` → abre C7 con `proposal` → elegir perfil → `approve` → `GET /notifications?to=P001`.
3. **E06 PET bloqueado:** `POST /incidents` → `proposal.feasible = false` → C7 muestra `infeasibility`; aparece una alerta `critical` en `GET /alerts`.
4. **E10 desde el móvil:** (rol `participant:P001`) `POST /requests` → (rol `coord`) aparece en `GET /requests` y `GET /proposals?status=pending` → `approve` → (rol `participant:P001`) `GET /participants/P001` muestra la cita nueva.
5. **E11 estudio nuevo:** `POST /studies` → `GET /resource-groups` → `drafts` → `validate` → `publish`.

---

## 7. Decisiones tomadas

1. Códigos en inglés en la API (sección 4); el texto visible sale de `ca.json`.
2. Planificar (`POST /studies/{id}/plan`, `POST /plan`) es síncrono, con límite de tiempo y resultados precalculados (`data/scenarios/plan_<estudios>.json`).
3. «Confirmar cita» se aplica al momento; cancelar y cambiar pasan por propuesta.
4. Los textos de causa y sugerencias los redacta el backend en catalán.
5. Toda incidencia crea una propuesta, aunque sea con `diff: []`.

---

## 8. JSON de ejemplo (`frontend/public/mock/`)

Los genera `make mocks` (`backend/importer/make_mocks.py`): **no se editan a mano.** Usan participantes, recursos, franjas e incidencias reales de los CSV, pero las agendas y las métricas son inventadas. Representan este momento: el plan inicial (PR-011) ya validado y pendientes E01 (PR-012), E06 (PR-013) y E10 (PR-014). `frontend/src/api.js` elige el fichero de cada llamada.

| Llamada | Fichero |
| --- | --- |
| `GET /meta` | `meta.json` |
| `GET /studies` · `POST /studies` | `studies.json` · `study_created.json` |
| `GET /studies/{id}/protocol` · `GET /resource-groups` | `protocol.json` · `resource_groups.json` |
| `POST …/protocol/drafts` · `…/validate` · `…/publish` | `protocol_draft_saved.json` · `protocol_validate_ok.json` o `protocol_validate_errors.json` · `protocol_published.json` |
| `GET /studies/{id}/participants` | `participants.json` |
| `POST /studies/{id}/plan` | `proposal_plan.json` |
| `GET /participants/P001` | `participant_P001.json` (coord) · `participant_P001_self.json` (participant) |
| `GET /appointments?from&to` | `appointments_week.json` |
| `GET /resources` · `GET /resources/calendar` | `resources.json` · `resources_calendar.json` (semana del 1 al 7 de febrero) |
| `PUT /resources/{id}/slots` | `slots_dry_run.json` (`?dry_run=true`) · `slots_saved.json` |
| `GET /incidents/scenarios` · `POST /incidents` | (sin ejemplo) · `incident_E01_created.json`, `incident_E06_created.json` (inviable) |
| `GET /proposals?status=pending` · `GET /proposals/{id}` | `proposals_pending.json` · `proposal_PR-012.json`, `proposal_PR-013.json`, `proposal_PR-014.json` |
| `POST /proposals/{id}/approve` · `…/reject` | `proposal_approved.json` · `proposal_rejected.json` |
| `GET /alerts` | `alerts.json` |
| `GET /requests` · `POST /requests` | `requests.json` · `request_created.json` |
| `GET /changelog` · `GET /notifications` | `changelog.json` · `notifications.json` |

Algunas listas llevan campos de contexto además de `items` (p. ej. `from` y `to` en `appointments_week.json`, `study_id` en `participants.json`). El frontend puede ignorarlos.

---

## 9. Siguientes pasos

1. Backend: rutas FastAPI que primero devuelven estos mismos JSON y después datos reales.
2. Frontend: pantallas sobre los JSON de ejemplo; poner `USE_MOCK = false` en `api.js` cuando la API esté lista.
3. Si una forma cambia: este documento, `make_mocks.py` y el código, en el mismo commit.

## Captura de dades de visita (repte 03) · `backend/clinic`

Prototipo con datos simulados: no sustituye ni modifica ningún sistema clínico. Pantalla: `professional.html` (agenda del día por sección → registro de la visita). Rol: `coord` (la vista de profesional habla como coordinación) o `section:<id>`.

- **En el protocolo**, cada actividad puede llevar `record_template` (tipo de prueba: `GET /record-templates`; si falta, se deduce del nombre y de los recursos), `instructions` (guion para el profesional, una línea por paso) y `extra_fields: [{label, type, required}]` (resultados propios del estudio). La sección del profesional sale de `service` o, si está vacío, de los recursos de la actividad.
- **Plantilla** = actividades que el SoA pone en la visita y que hace el servicio del profesional (`section`: `neurologia` · `infermeria` · `neuropsicologia` · `imatge`), con el catálogo de campos de cada actividad (`backend/clinic/templates.py`). Campo: `{ id, label, type: number|text|textarea|bool|select|date|time, required, unit?, min?, max?, options?, default?, hint?, when? }`. `when`: `{visit_from}` / `{visits}` (ya filtrados por el backend) o `{field, equals}` (condicional: el frontend lo muestra según el valor). Cada sección lleva `script` (guion para el profesional) y `blocks` (`adverse_events`, `medications`: de la basal en adelante).
- **Registro** (uno por participante · visita · sección): `{ id, status: draft|validated, activities: { A02: { status: done|not_done, values, reason?, reason_text? } }, adverse_events, medications, course, amendments }`.

| Endpoint | Body | Respuesta |
| --- | --- | --- |
| `GET /participants/{pid}/visits/{visit}/record?section=` | — | `{ template, record, continuity, appointments: {activity_id: Appointment}, date, missing: [texto], simulation }`. `continuity`: `adverse_events {active, resolved}`, `medications {active, stopped}`, `previous {activity: {campo: {value, visit_id}}}`, `scores` (neuropsicología), `pending_results`, `earlier_visits` |
| `PUT …/record?section=` | `{ activities, adverse_events, medications, course }` | Guarda el borrador (no cambia nada de gestión). `409 record_validated` si ya está validado |
| `POST …/record/draft?section=` | igual | `{ course }`: borrador del curso clínico generado a partir de los campos (no se guarda) |
| `POST …/record/validate?section=` | igual | Valida y vuelve a gestión: citas `done`; las actividades `not_done` crean una solicitud `type: change, origin: professional` para coordinación (sale en Avisos como «Activitat no realitzada» y pasa por el motor); los AE y la medicación pasan al participante; un AE nuevo crea un aviso. `400 record_incomplete` con `details.missing`. Devuelve la vista + `effects { done_appointments, replan_requests, new_adverse_events, pending_results }` |
| `POST …/record/reopen?section=` | `{ reason }` | Enmienda: vuelve a borrador con el motivo (queda en el registro y en el historial) |
| `GET /visit-records?section=` | — | Estado de los registros (para la agenda) |
| `GET /participants/{pid}/clinical` | — | Retorno a gestión: `adverse_events {active, resolved}`, `medications`, `pending_results`, `tasks` (resultados pendientes, AE activos, actividades por reprogramar), `records` |

Los AE resueltos se conservan en el historial pero no salen como pendientes. Al aprobar la reprogramación de una actividad no realizada, el participante recibe en el chat la nueva cita.
