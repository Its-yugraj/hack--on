-- ============================================================================
-- IT INFINITUM HACKATHON PLATFORM - POSTGRESQL SCHEMA (V1)
-- Multi-edition, CMS-driven hackathon management schema
-- ============================================================================

CREATE TABLE admin_roles (
    id              BIGSERIAL PRIMARY KEY,
    role_key        VARCHAR(50) NOT NULL UNIQUE,
    display_name    VARCHAR(100) NOT NULL,
    description     VARCHAR(255),
    permissions_json TEXT NOT NULL,
    created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE users (
    id              BIGSERIAL PRIMARY KEY,
    email           VARCHAR(180) NOT NULL UNIQUE,
    full_name       VARCHAR(150) NOT NULL,
    password_hash   VARCHAR(255) NOT NULL,
    role_id         BIGINT REFERENCES admin_roles(id),
    active          BOOLEAN NOT NULL DEFAULT TRUE,
    last_login_at   TIMESTAMP,
    created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_users_email ON users(email);

CREATE TABLE events (
    id              BIGSERIAL PRIMARY KEY,
    slug            VARCHAR(100) NOT NULL UNIQUE,
    edition_year    INTEGER NOT NULL,
    name            VARCHAR(200) NOT NULL,
    tagline         VARCHAR(300) NOT NULL,
    description     TEXT NOT NULL,
    event_start_at  TIMESTAMP NOT NULL,
    event_end_at    TIMESTAMP NOT NULL,
    countdown_at    TIMESTAMP NOT NULL,
    venue           VARCHAR(255) NOT NULL,
    location        VARCHAR(255) NOT NULL,
    total_prize_pool VARCHAR(100) NOT NULL DEFAULT '₹50,000',
    status          VARCHAR(30) NOT NULL DEFAULT 'PUBLISHED',
    is_default      BOOLEAN NOT NULL DEFAULT FALSE,
    cms_version     BIGINT NOT NULL DEFAULT 1,
    published_at    TIMESTAMP,
    created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_events_slug ON events(slug);
CREATE INDEX idx_events_default ON events(is_default);

CREATE TABLE event_settings (
    id                      BIGSERIAL PRIMARY KEY,
    event_id                BIGINT NOT NULL UNIQUE REFERENCES events(id) ON DELETE CASCADE,
    fee_per_participant     INTEGER NOT NULL DEFAULT 100,
    currency                VARCHAR(10) NOT NULL DEFAULT 'INR',
    min_team_size           INTEGER NOT NULL DEFAULT 1,
    max_team_size           INTEGER NOT NULL DEFAULT 4,
    max_teams_capacity      INTEGER NOT NULL DEFAULT 150,
    registration_open       BOOLEAN NOT NULL DEFAULT TRUE,
    registration_start_at   TIMESTAMP,
    registration_end_at     TIMESTAMP,
    require_problem_statement BOOLEAN NOT NULL DEFAULT TRUE,
    allow_participant_edits BOOLEAN NOT NULL DEFAULT TRUE,
    certificates_enabled    BOOLEAN NOT NULL DEFAULT FALSE,
    leaderboard_enabled     BOOLEAN NOT NULL DEFAULT FALSE,
    check_in_enabled        BOOLEAN NOT NULL DEFAULT TRUE,
    razorpay_test_mode      BOOLEAN NOT NULL DEFAULT TRUE,
    team_id_prefix          VARCHAR(20) NOT NULL DEFAULT 'ITI27',
    updated_at              TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE cms_sections (
    id                   BIGSERIAL PRIMARY KEY,
    event_id             BIGINT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    section_key          VARCHAR(80) NOT NULL,
    title                VARCHAR(200) NOT NULL,
    display_order        INTEGER NOT NULL DEFAULT 0,
    is_enabled           BOOLEAN NOT NULL DEFAULT TRUE,
    draft_content        TEXT NOT NULL,
    published_content    TEXT,
    workflow_status      VARCHAR(30) NOT NULL DEFAULT 'PUBLISHED',
    scheduled_publish_at TIMESTAMP,
    updated_by           VARCHAR(180),
    created_at           TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at           TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_cms_section_event_key UNIQUE (event_id, section_key)
);

CREATE INDEX idx_cms_sections_event ON cms_sections(event_id, display_order);

CREATE TABLE cms_versions (
    id              BIGSERIAL PRIMARY KEY,
    event_id        BIGINT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    version_number  BIGINT NOT NULL,
    snapshot_json   TEXT NOT NULL,
    change_summary  VARCHAR(500),
    created_by      VARCHAR(180) NOT NULL,
    created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_cms_version_event UNIQUE (event_id, version_number)
);

CREATE TABLE tracks (
    id                   BIGSERIAL PRIMARY KEY,
    event_id             BIGINT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    name                 VARCHAR(150) NOT NULL,
    slug                 VARCHAR(120) NOT NULL,
    icon                 VARCHAR(60) NOT NULL DEFAULT 'Cpu',
    short_description    VARCHAR(500) NOT NULL,
    detailed_description TEXT,
    color_accent         VARCHAR(30) DEFAULT '#E11D48',
    display_order        INTEGER NOT NULL DEFAULT 0,
    is_published         BOOLEAN NOT NULL DEFAULT TRUE,
    created_at           TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at           TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_track_event_slug UNIQUE (event_id, slug)
);

CREATE INDEX idx_tracks_event ON tracks(event_id, display_order);

CREATE TABLE problem_statements (
    id              BIGSERIAL PRIMARY KEY,
    event_id        BIGINT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    track_id        BIGINT REFERENCES tracks(id) ON DELETE SET NULL,
    code            VARCHAR(40) NOT NULL,
    title           VARCHAR(255) NOT NULL,
    description     TEXT NOT NULL,
    difficulty      VARCHAR(40) NOT NULL DEFAULT 'INTERMEDIATE',
    deliverables    TEXT,
    is_published    BOOLEAN NOT NULL DEFAULT TRUE,
    display_order   INTEGER NOT NULL DEFAULT 0,
    created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_ps_event_code UNIQUE (event_id, code)
);

CREATE INDEX idx_ps_event_track ON problem_statements(event_id, track_id);

CREATE TABLE timeline_events (
    id              BIGSERIAL PRIMARY KEY,
    event_id        BIGINT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    title           VARCHAR(200) NOT NULL,
    phase_label     VARCHAR(80) NOT NULL,
    description     TEXT NOT NULL,
    starts_at       TIMESTAMP NOT NULL,
    ends_at         TIMESTAMP,
    location        VARCHAR(200),
    display_order   INTEGER NOT NULL DEFAULT 0,
    is_published    BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_timeline_event ON timeline_events(event_id, display_order);

CREATE TABLE prizes (
    id              BIGSERIAL PRIMARY KEY,
    event_id        BIGINT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    title           VARCHAR(150) NOT NULL,
    rank_order      INTEGER NOT NULL DEFAULT 1,
    amount_display  VARCHAR(100) NOT NULL,
    amount_value    INTEGER NOT NULL DEFAULT 0,
    category        VARCHAR(40) NOT NULL DEFAULT 'MAIN',
    description     TEXT,
    perks           TEXT,
    is_published    BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_prizes_event ON prizes(event_id, rank_order);

CREATE TABLE sponsors (
    id              BIGSERIAL PRIMARY KEY,
    event_id        BIGINT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    name            VARCHAR(180) NOT NULL,
    tier            VARCHAR(50) NOT NULL DEFAULT 'GOLD',
    logo_url        VARCHAR(500),
    website_url     VARCHAR(500),
    benefits        TEXT,
    display_order   INTEGER NOT NULL DEFAULT 0,
    is_published    BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_sponsors_event ON sponsors(event_id, display_order);

CREATE TABLE faqs (
    id              BIGSERIAL PRIMARY KEY,
    event_id        BIGINT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    question        VARCHAR(500) NOT NULL,
    answer          TEXT NOT NULL,
    category        VARCHAR(80) DEFAULT 'General',
    display_order   INTEGER NOT NULL DEFAULT 0,
    is_published    BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_faqs_event ON faqs(event_id, display_order);

CREATE TABLE announcements (
    id                   BIGSERIAL PRIMARY KEY,
    event_id             BIGINT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    title                VARCHAR(200) NOT NULL,
    message              TEXT NOT NULL,
    priority             VARCHAR(30) NOT NULL DEFAULT 'INFO',
    target_audience      VARCHAR(30) NOT NULL DEFAULT 'ALL',
    is_published         BOOLEAN NOT NULL DEFAULT TRUE,
    scheduled_publish_at TIMESTAMP,
    published_at         TIMESTAMP,
    created_by           VARCHAR(180),
    created_at           TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at           TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_announcements_event ON announcements(event_id, is_published);

CREATE TABLE media_assets (
    id                BIGSERIAL PRIMARY KEY,
    event_id          BIGINT REFERENCES events(id) ON DELETE SET NULL,
    original_filename VARCHAR(255) NOT NULL,
    stored_filename   VARCHAR(255) NOT NULL UNIQUE,
    content_type      VARCHAR(120) NOT NULL,
    size_bytes        BIGINT NOT NULL,
    category          VARCHAR(60) NOT NULL DEFAULT 'GENERAL',
    public_url        VARCHAR(500) NOT NULL,
    uploaded_by       VARCHAR(180),
    created_at        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE teams (
    id                   BIGSERIAL PRIMARY KEY,
    event_id             BIGINT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    team_code            VARCHAR(40) NOT NULL UNIQUE,
    team_name            VARCHAR(150) NOT NULL,
    leader_name          VARCHAR(150) NOT NULL,
    leader_email         VARCHAR(180) NOT NULL,
    leader_mobile        VARCHAR(20) NOT NULL,
    track_id             BIGINT REFERENCES tracks(id) ON DELETE SET NULL,
    problem_statement_id BIGINT REFERENCES problem_statements(id) ON DELETE SET NULL,
    team_size            INTEGER NOT NULL,
    registration_status  VARCHAR(40) NOT NULL DEFAULT 'PENDING_PAYMENT',
    access_code_hash     VARCHAR(255) NOT NULL,
    qr_token             VARCHAR(120) NOT NULL UNIQUE,
    checked_in           BOOLEAN NOT NULL DEFAULT FALSE,
    checked_in_at        TIMESTAMP,
    checked_in_by        VARCHAR(180),
    score                DOUBLE PRECISION DEFAULT 0,
    rank_position        INTEGER,
    created_at           TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at           TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_team_event_name UNIQUE (event_id, team_name)
);

CREATE INDEX idx_teams_event_status ON teams(event_id, registration_status);
CREATE INDEX idx_teams_leader_email ON teams(leader_email);
CREATE INDEX idx_teams_qr_token ON teams(qr_token);

CREATE TABLE participants (
    id              BIGSERIAL PRIMARY KEY,
    team_id         BIGINT NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
    event_id        BIGINT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    full_name       VARCHAR(150) NOT NULL,
    email           VARCHAR(180) NOT NULL,
    mobile          VARCHAR(20) NOT NULL,
    college         VARCHAR(250) NOT NULL,
    department      VARCHAR(150) NOT NULL,
    year_of_study   VARCHAR(50) NOT NULL,
    is_leader       BOOLEAN NOT NULL DEFAULT FALSE,
    checked_in      BOOLEAN NOT NULL DEFAULT FALSE,
    checked_in_at   TIMESTAMP,
    created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_participants_team ON participants(team_id);
CREATE INDEX idx_participants_event_email ON participants(event_id, email);
CREATE INDEX idx_participants_event_mobile ON participants(event_id, mobile);

CREATE TABLE registrations (
    id                      BIGSERIAL PRIMARY KEY,
    event_id                BIGINT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    team_id                 BIGINT NOT NULL UNIQUE REFERENCES teams(id) ON DELETE CASCADE,
    registration_number     VARCHAR(50) NOT NULL UNIQUE,
    status                  VARCHAR(40) NOT NULL DEFAULT 'PENDING_PAYMENT',
    calculated_amount_paise BIGINT NOT NULL,
    currency                VARCHAR(10) NOT NULL DEFAULT 'INR',
    participant_count       INTEGER NOT NULL,
    confirmed_at            TIMESTAMP,
    notes                   TEXT,
    created_at              TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at              TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_registrations_event_status ON registrations(event_id, status);

CREATE TABLE payments (
    id                   BIGSERIAL PRIMARY KEY,
    event_id             BIGINT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    registration_id      BIGINT NOT NULL REFERENCES registrations(id) ON DELETE CASCADE,
    team_id              BIGINT NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
    razorpay_order_id    VARCHAR(100) NOT NULL UNIQUE,
    razorpay_payment_id  VARCHAR(100),
    razorpay_signature   VARCHAR(255),
    amount_paise         BIGINT NOT NULL,
    currency             VARCHAR(10) NOT NULL DEFAULT 'INR',
    status               VARCHAR(40) NOT NULL DEFAULT 'CREATED',
    payment_method       VARCHAR(60),
    failure_reason       VARCHAR(500),
    receipt_number       VARCHAR(80) NOT NULL UNIQUE,
    verified_at          TIMESTAMP,
    created_at           TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at           TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_payments_team ON payments(team_id);
CREATE INDEX idx_payments_order ON payments(razorpay_order_id);
CREATE INDEX idx_payments_status ON payments(event_id, status);

CREATE TABLE payment_webhooks (
    id                  BIGSERIAL PRIMARY KEY,
    webhook_event_id    VARCHAR(120) NOT NULL UNIQUE,
    event_type          VARCHAR(80) NOT NULL,
    razorpay_order_id   VARCHAR(100),
    razorpay_payment_id VARCHAR(100),
    signature           VARCHAR(255) NOT NULL,
    payload_json        TEXT NOT NULL,
    verified            BOOLEAN NOT NULL DEFAULT FALSE,
    processed_at        TIMESTAMP,
    created_at          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE certificates (
    id                  BIGSERIAL PRIMARY KEY,
    event_id            BIGINT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    team_id             BIGINT NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
    participant_id      BIGINT NOT NULL REFERENCES participants(id) ON DELETE CASCADE,
    certificate_code    VARCHAR(80) NOT NULL UNIQUE,
    certificate_type    VARCHAR(40) NOT NULL DEFAULT 'PARTICIPATION',
    issued_at           TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    download_count      INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT uq_cert_participant_type UNIQUE (participant_id, certificate_type)
);

CREATE TABLE audit_logs (
    id              BIGSERIAL PRIMARY KEY,
    event_id        BIGINT REFERENCES events(id) ON DELETE SET NULL,
    actor_user_id   BIGINT,
    actor_email     VARCHAR(180) NOT NULL,
    actor_role      VARCHAR(60) NOT NULL,
    action          VARCHAR(120) NOT NULL,
    entity_type     VARCHAR(80) NOT NULL,
    entity_id       VARCHAR(80),
    details_json    TEXT,
    ip_address      VARCHAR(64),
    created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_audit_event_created ON audit_logs(event_id, created_at DESC);
