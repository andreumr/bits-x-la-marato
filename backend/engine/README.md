# Motor

| Fitxer | Què fa |
| --- | --- |
| `solver.py` | `propose(state, reason, ...)`: orquestra la planificació, el diff, les mètriques, la comprovació i el diagnòstic |
| `model.py` | model CP-SAT: col·loca tasques (participant, visita, activitat) respectant totes les regles |
| `incidents.py` | aplica una incidència, un canvi de franges o una sol·licitud sobre una còpia de l'estat |
| `prechecks.py` | comprovacions prèvies, sense CP-SAT: calendaris sense actualitzar (E08) i capacitat (E09) |
| `validator.py` | `validate(state)`: infraccions regla a regla, independent del solver |
| `protocol_checks.py` | `check_protocol(protocol, resource_groups)`: comprovacions en publicar un protocol |
| `precalc.py` | precalcula els escenaris de la demo a `data/scenarios/` (`make precalc`) |

## Com planifica

Pipeline: **comprovacions prèvies → motor → validador**.

- **Comprovacions prèvies** (`prechecks.py`, mil·lisegons, sobre l'estat amb la incidència ja aplicada):
  - *Capacitat (E09) — bloqueja.* Per a cada grup de recursos i interval de dies, les proves que per força hi han
    d'anar (durada + marge) no poden superar el temps lliure dels recursos, descomptant les cites que no es mouen. És
    una condició necessària: si falla, segur que no hi ha agenda, i no s'executa el motor. Es retorna una inviabilitat
    amb el mateix format que el diagnòstic (la API en fa una proposta inviable amb alerta crítica). E06 també surt aquí.
  - *Calendari sense actualitzar (E08) — només avisa.* Un recurs que cal no té franges carregades (ni lliures ni
    ocupades) a partir d'una data dins del període a planificar; els dies buits enmig del calendari són dies que no
    treballa. La planificació continua; `propose` retorna `warnings` i la API en fa alertes `info` sense proposta.
- **Motor** (CP-SAT, a sota) i **validador** per a cada alternativa.

- **Multiestudi:** cada participant es planifica amb el protocol del seu estudi (`model.Proto`: activitats, regles,
  finestres, àncora, ordre de visites); els recursos són compartits i les cites de qui no es planifica ara, de
  qualsevol estudi, ocupen els recursos. Els participants d'un estudi sense protocol publicat no entren mai.
- **Selecció i basal** (les visites fins a la de l'àncora) en ferm i de tots els participants alhora.
- **Seguiments** com a cites provisionals: un model petit per participant, per ordre de D0, **amb recursos
  reals**: franges lliures, cites en ferm (les noves i les dels altres) i els seguiments ja col·locats dels
  anteriors, de manera que cap recurs queda ocupat dues vegades. Primer totes les visites del participant
  juntes i, si no, visita a visita. Si alguna no hi cap, es repeteix (fins a 3 passades) posant primer els
  participants que han fallat i es queda la passada amb menys visites pendents. Una visita que tot i així no
  hi cap **no s'inventa**: queda a `alternative.unscheduled` amb el motiu (`participant`, `availability`,
  `busy`, `rules`) i suggeriments. Només les visites que cauen després de l'última franja carregada d'un
  recurs es col·loquen sense recursos, i el validador no comprova aquells recursos fins que hi hagi calendari.
  Els textos (motius i avisos del validador) es formen amb `textos.py`. Les cites provisionals d'altres participants també ocupen recurs quan
  es planifica en ferm.
- **Temps:** eix absolut en blocs de 5 min des de «avui». Cada activitat té inici, dia i un recurs de cada grup
  (intervals opcionals amb els 10 min de preparació). Les hores no `FREE` dels recursos i les hores en què el
  participant no pot venir (disponibilitat, tancaments) són intervals fixos dins dels `NoOverlap`.
- **Participant:** cada parell d'activitats va en un ordre o l'altre amb el buit mínim (el màxim entre descans i
  trasllat); les regles d'ordre i l'ordre de visites fixen l'ordre.
- **D0** és una variable dins del rang del participant (fixa si ja s'ha validat) i és el dia d'A09.
- **Objectiu lexicogràfic per perfil:**
  - `min_days`: pitjor agenda (màx. dies), total de dies, canvis, desviació de D0;
  - `min_changes`: canvis (moure una cita confirmada pesa 3), màx. dies, total de dies, desviació de D0;
  - `earliest`: màx. dies, canvis, inicis més aviat.
- **Segona passada: l'espera** (`model.compact`, 4 s per perfil). Amb els dies i el D0 de la primera passada
  fixats, es tornen a col·locar les hores (i la sala, si cal) per minimitzar, per a cada participant i dia, el
  temps entre l'inici de la primera prova i el final de l'última. Les cites que la primera passada deixava on
  eren no es toquen, així que no hi ha més canvis. També s'aplica als seguiments. Va en una passada a part
  perquè afegir-ho al model principal l'alentiria, i els dies d'hospital pesen més que l'espera.
  Efecte mesurat (pla inicial, perfil recomanat): espera mitjana per participant de ~190 a ~85 min (suma de
  tots els dies de S i B); la major part del que queda és obligatori (descansos del protocol i trasllats).
- **Replanificació** (incidència, sol·licitud, canvi de franges): tots els participants junts, amb la
  incidència aplicada a una còpia; les cites fetes o passades no es mouen.
- **Moure els altres (E11):** si un pla inicial no té solució amb les cites en ferm dels altres participants
  fixades (o la comprovació de capacitat el bloqueja), es torna a resoldre amb aquests participants inclosos
  i el perfil `min_changes`: es mouen el mínim de cites seves, sense canviar els D0 ja validats. La proposta porta
  `notice` amb el motiu (la causa de la inviabilitat) i qui es mou, per estudi. `move_others=False` ho desactiva.
- **Pla B:** si la resolució conjunta no troba res a temps, es resol un participant cada vegada per ordre de D0.
- Cada alternativa es comprova amb `validator.py` (`alternative.validation`).

## Progrés i parar

`propose(..., progress=Progress())` (`progress.py`) informa de l'etapa (prèvies, cada perfil amb la 1a i la 2a
passada, seguiments de cada participant, validador) i, amb un callback de CP-SAT (`model._Watch`), de cada
solució nova: dies màxims i totals comptats de les variables de dia de cada tasca (les `y` de l'objectiu poden
sobrar fins que el solver les ajusta), canvis i, a la 2a passada, minuts a l'hospital. `progress.stop()` fa que
cada cerca (la d'ara i les que queden) s'acabi en tenir la primera solució; no se'ls retalla el temps, perquè
sense cap solució el motor cauria al pla B. Amb la API: `?async=true` i `GET /jobs/{id}` (`backend/api/jobs.py`).

## Si no hi ha solució

Abans del motor, les comprovacions prèvies ja descarten els casos de capacitat clara i de calendaris sense
carregar (vegeu a dalt). Si el motor no troba agenda, diagnòstic de més concret a més general (mai s'aplica cap
relaxació):
1. activitats sense cap dia possible: per un grup de recursos (E06) o per la disponibilitat del participant;
2. un participant que no té solució ni tot sol (E05);
3. cites d'altres participants fixades que ho impedeixen;
4. relaxar un grup de recursos cada vegada (capacitat).

## Temps (portàtil, 8 fils)

Planificació inicial de 10 participants ~67 s (3 perfils × (15 s + 4 s d'espera) + seguiments amb recursos); replanificació
~30 s. Amb menys de ~15 s per perfil a la primera passada, el màxim de dies empitjora clarament (de 5 a 9);
casos inviables < 1 s. Per a la demo: `make precalc` i `make demo` (`ASSAIGHUB_PRECALC=1`): la API fa servir
els precalculats si encara quadren amb les cites actuals; si no, calcula en directe.

## Incidències sobre l'estat

- `BLOCK_RESOURCE`, `BLOCK_GROUP` (E01, E03, E06): treuen el període de les franges `FREE`.
- `CANCEL_APPOINTMENT` (E02): el participant no pot venir a l'hora de la cita.
- `RESULT_DELAY` (E04): `state["result_delay_extra"]`, limitat a la primera visita amb aquella activitat.
- `LIMIT_AVAILABILITY` (E05): substitueix la disponibilitat (s'entén el text «dimarts i divendres 08:00-12:00»).
- Sol·licitud de canvi o anul·lació (E10): el participant no pot venir aquell dia.

Quan coordinació valida una proposta d'incidència, l'efecte durador (franges bloquejades, nova disponibilitat)
passa també a la base de dades.
