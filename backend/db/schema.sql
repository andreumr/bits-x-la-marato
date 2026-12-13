-- AssaigHub · esquema SQLite. Formes: docs/contracte-api.md.
-- Dates 'YYYY-MM-DD', hores 'HH:MM' (hora local de Madrid). Les columnes *_json guarden JSON.
-- Les taules de tipus document (propostes, alertes…) tenen columnes per filtrar i el cos sencer a body_json.

PRAGMA foreign_keys = ON;

-- ------------------------------------------------------------------ demo
CREATE TABLE settings (
    key   TEXT PRIMARY KEY,
    value TEXT NOT NULL            -- JSON
);

-- ------------------------------------------------------------------ capa 1 · catàleg
CREATE TABLE resource_groups (
    id      TEXT PRIMARY KEY,
    name    TEXT NOT NULL,
    section TEXT
);

CREATE TABLE resources (
    id                  TEXT PRIMARY KEY,
    group_id            TEXT NOT NULL REFERENCES resource_groups(id),
    name                TEXT NOT NULL,
    building            TEXT NOT NULL,
    capacity            INTEGER NOT NULL DEFAULT 1,
    usual_weekdays_json TEXT NOT NULL,
    usual_start         TEXT,
    usual_end           TEXT,
    section             TEXT
);

-- Només la disponibilitat de l'hospital. Les reserves surten de appointments (no es dupliquen aquí).
CREATE TABLE calendar_slots (
    id          INTEGER PRIMARY KEY,
    resource_id TEXT NOT NULL REFERENCES resources(id),
    date        TEXT NOT NULL,
    start       TEXT NOT NULL,
    end         TEXT NOT NULL,
    status      TEXT NOT NULL CHECK (status IN ('FREE', 'BUSY')),
    reference   TEXT
);
CREATE INDEX idx_slots_resource_date ON calendar_slots(resource_id, date);
CREATE INDEX idx_slots_date ON calendar_slots(date);

CREATE TABLE closures (
    date   TEXT PRIMARY KEY,
    reason TEXT NOT NULL
);

-- ------------------------------------------------------------------ capa 2 · protocol
CREATE TABLE studies (
    id      TEXT PRIMARY KEY,
    name    TEXT NOT NULL,
    sponsor TEXT,
    status  TEXT NOT NULL CHECK (status IN ('draft', 'active', 'closed'))
);

-- El protocol sencer com a JSON (la mateixa forma que protocols/*.json). Un sol esborrany per estudi.
CREATE TABLE protocol_versions (
    study_id     TEXT NOT NULL REFERENCES studies(id),
    version      TEXT NOT NULL,              -- '2.1' o 'draft'
    status       TEXT NOT NULL CHECK (status IN ('draft', 'published')),
    created_at   TEXT NOT NULL,
    published_at TEXT,
    body_json    TEXT NOT NULL,
    PRIMARY KEY (study_id, version)
);

-- ------------------------------------------------------------------ capa 3 · participants
CREATE TABLE participants (
    id                  TEXT PRIMARY KEY,
    study_id            TEXT NOT NULL REFERENCES studies(id),
    status              TEXT NOT NULL CHECK (status IN ('screening', 'pending_eligibility', 'eligible',
                                                        'not_eligible', 'active', 'finished', 'withdrawn')),
    d0_preferred        TEXT,
    d0_min              TEXT,
    d0_max              TEXT,
    d0                  TEXT,                -- D0 real, quan s'ha fixat
    max_active_min_day  INTEGER,
    needs_companion_nps INTEGER NOT NULL DEFAULT 0,
    attributes_json     TEXT NOT NULL DEFAULT '{}',
    preference          TEXT,
    contact_json        TEXT
);
CREATE INDEX idx_participants_study ON participants(study_id);

CREATE TABLE participant_availability (
    participant_id TEXT NOT NULL REFERENCES participants(id),
    weekday        INTEGER NOT NULL CHECK (weekday BETWEEN 1 AND 7),
    start          TEXT NOT NULL,
    end            TEXT NOT NULL
);
CREATE INDEX idx_availability_participant ON participant_availability(participant_id);

-- ------------------------------------------------------------------ capa 4 · operació
CREATE TABLE appointments (
    id                TEXT PRIMARY KEY,
    participant_id    TEXT NOT NULL REFERENCES participants(id),
    visit_id          TEXT NOT NULL,
    activity_id       TEXT NOT NULL,
    date              TEXT NOT NULL,
    start             TEXT NOT NULL,
    end               TEXT NOT NULL,
    resource_ids_json TEXT NOT NULL,
    status            TEXT NOT NULL CHECK (status IN ('proposed', 'confirmed', 'done', 'cancelled')),
    provisional       INTEGER NOT NULL DEFAULT 0,
    proposal_id       TEXT                   -- proposta que la va crear o moure per última vegada
);
CREATE INDEX idx_appointments_date ON appointments(date);
CREATE INDEX idx_appointments_participant ON appointments(participant_id);

CREATE TABLE proposals (
    id         TEXT PRIMARY KEY,
    status     TEXT NOT NULL CHECK (status IN ('pending', 'approved', 'rejected')),
    created_at TEXT NOT NULL,
    body_json  TEXT NOT NULL
);

CREATE TABLE incidents (
    id          TEXT PRIMARY KEY,
    type        TEXT NOT NULL,
    status      TEXT NOT NULL,
    proposal_id TEXT,
    body_json   TEXT NOT NULL
);

-- Incidències de prova (E01…E06) tal com vénen dels CSV, per registrar-les des de la demo.
CREATE TABLE incident_scenarios (
    id        TEXT PRIMARY KEY,
    body_json TEXT NOT NULL
);

CREATE TABLE requests (
    id             TEXT PRIMARY KEY,
    participant_id TEXT NOT NULL REFERENCES participants(id),
    status         TEXT NOT NULL CHECK (status IN ('pending', 'resolved', 'rejected')),
    created_at     TEXT NOT NULL,
    body_json      TEXT NOT NULL
);

CREATE TABLE alerts (
    id         TEXT PRIMARY KEY,
    status     TEXT NOT NULL CHECK (status IN ('open', 'resolved')),
    priority   INTEGER NOT NULL,
    created_at TEXT NOT NULL,
    body_json  TEXT NOT NULL
);

CREATE TABLE changelog (
    id          TEXT PRIMARY KEY,
    at          TEXT NOT NULL,
    actor       TEXT NOT NULL,
    entity_type TEXT NOT NULL,
    entity_id   TEXT NOT NULL,
    body_json   TEXT NOT NULL
);
CREATE INDEX idx_changelog_entity ON changelog(entity_type, entity_id);

CREATE TABLE notifications (
    id        TEXT PRIMARY KEY,
    recipient TEXT NOT NULL,
    at        TEXT NOT NULL,
    body_json TEXT NOT NULL
);
CREATE INDEX idx_notifications_recipient ON notifications(recipient);

-- ------------------------------------------------------------------ captura de dades de visita (backend/clinic)
CREATE TABLE IF NOT EXISTS visit_records (
    id             TEXT PRIMARY KEY,
    participant_id TEXT NOT NULL,
    visit_id       TEXT NOT NULL,
    section        TEXT NOT NULL,
    status         TEXT NOT NULL CHECK (status IN ('draft', 'validated')),
    updated_at     TEXT NOT NULL,
    body_json      TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_visit_records_participant ON visit_records(participant_id);
CREATE TABLE IF NOT EXISTS clinical_items (
    id             TEXT PRIMARY KEY,
    participant_id TEXT NOT NULL,
    kind           TEXT NOT NULL CHECK (kind IN ('ae', 'med')),
    status         TEXT NOT NULL,
    body_json      TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_clinical_items_participant ON clinical_items(participant_id);
