-- Account ID is the global identity; users.id stays the local primary key.
ALTER TABLE users ADD COLUMN account_id uuid;
ALTER TABLE users ADD COLUMN org_id uuid;
ALTER TABLE users ADD COLUMN status_source varchar(16) NOT NULL DEFAULT 'LOCAL';
ALTER TABLE users ADD COLUMN status_version bigint NOT NULL DEFAULT 0;
ALTER TABLE users ADD COLUMN blocked_reason varchar(64);
ALTER TABLE users ADD COLUMN blocked_at timestamp(6) with time zone;

UPDATE users SET account_id = id WHERE account_id IS NULL;
ALTER TABLE users ALTER COLUMN account_id SET NOT NULL;

CREATE UNIQUE INDEX users_account_id_uq ON users (account_id);

ALTER TABLE users ADD CONSTRAINT users_status_source_check
    CHECK (status_source IN ('LOCAL', 'REGISTRY'));

-- Exactly one deployment row describes this instance.
CREATE TABLE deployment (
    id                  boolean      PRIMARY KEY DEFAULT true CHECK (id),
    instance_id         uuid         NOT NULL UNIQUE,
    restaurant_id       uuid,
    org_id              uuid,
    mode                varchar(16)  NOT NULL,
    activation_state    varchar(24)  NOT NULL,
    registry_url        varchar(255),
    instance_token_enc  text,
    last_sync_at        timestamp(6) with time zone,
    last_status_version bigint       NOT NULL DEFAULT 0,
    grace_until         timestamp(6) with time zone,
    restaurant_status   varchar(16),
    instance_status     varchar(24)  NOT NULL DEFAULT 'ACTIVE',
    created_at          timestamp(6) with time zone NOT NULL,
    updated_at          timestamp(6) with time zone,
    CONSTRAINT deployment_mode_check CHECK (mode IN ('SELF_HOSTED', 'CLOUD')),
    CONSTRAINT deployment_activation_check
        CHECK (activation_state IN ('UNACTIVATED', 'ACTIVE', 'SUSPENDED')),
    CONSTRAINT deployment_instance_status_check
        CHECK (instance_status IN ('ACTIVE', 'SUSPENDED', 'REVOKED')),
    CONSTRAINT deployment_restaurant_status_check
        CHECK (restaurant_status IS NULL OR restaurant_status IN ('ACTIVE', 'SUSPENDED'))
);

-- Signed status mirror. Rows are a projection of a verified snapshot, not the source of truth.
CREATE TABLE account_status (
    account_id     uuid         PRIMARY KEY,
    org_id         uuid,
    status         varchar(16)  NOT NULL,
    status_version bigint       NOT NULL,
    reason_code    varchar(64),
    blocked_at     timestamp(6) with time zone,
    updated_at     timestamp(6) with time zone NOT NULL,
    CONSTRAINT account_status_value_check CHECK (status IN ('ACTIVE', 'BLOCKED'))
);

CREATE TABLE org_status (
    org_id         uuid         PRIMARY KEY,
    status         varchar(16)  NOT NULL,
    status_version bigint       NOT NULL,
    reason_code    varchar(64),
    blocked_at     timestamp(6) with time zone,
    updated_at     timestamp(6) with time zone NOT NULL,
    CONSTRAINT org_status_value_check CHECK (status IN ('ACTIVE', 'BLOCKED'))
);

CREATE TABLE registry_snapshot (
    id          bigint       PRIMARY KEY,
    jws         text         NOT NULL,
    sha256      varchar(64)  NOT NULL,
    prev_sha256 varchar(64),
    issued_at   timestamp(6) with time zone NOT NULL,
    fetched_at  timestamp(6) with time zone NOT NULL,
    verified_at timestamp(6) with time zone
);

CREATE INDEX registry_snapshot_fetched_idx ON registry_snapshot (fetched_at DESC);
