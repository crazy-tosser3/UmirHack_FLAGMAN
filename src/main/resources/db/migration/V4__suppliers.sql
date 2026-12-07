ALTER TABLE users DROP CONSTRAINT users_role_check;
ALTER TABLE users ADD CONSTRAINT users_role_check
    CHECK (role IN ('ADMIN', 'MANAGER', 'EMPLOYEE', 'SUPPLIER'));

CREATE TABLE supplier_api_keys (
    id           uuid         NOT NULL,
    user_id      uuid         NOT NULL,
    name         varchar(100) NOT NULL,
    key_hash     varchar(64)  NOT NULL,
    created_at   timestamp(6) with time zone NOT NULL,
    last_used_at timestamp(6) with time zone,
    revoked_at   timestamp(6) with time zone,
    CONSTRAINT supplier_api_keys_pkey PRIMARY KEY (id),
    CONSTRAINT supplier_api_keys_key_hash_unique UNIQUE (key_hash),
    CONSTRAINT supplier_api_keys_user_fk FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE INDEX supplier_api_keys_user_idx ON supplier_api_keys (user_id);

CREATE TABLE supply_plans (
    id          uuid         NOT NULL,
    supplier_id uuid         NOT NULL,
    planned_at  timestamp(6) with time zone NOT NULL,
    status      varchar(32)  NOT NULL,
    comment     varchar(500),
    created_at  timestamp(6) with time zone NOT NULL,
    updated_at  timestamp(6) with time zone,
    CONSTRAINT supply_plans_pkey PRIMARY KEY (id),
    CONSTRAINT supply_plans_status_check CHECK (status IN ('PLANNED', 'CANCELLED')),
    CONSTRAINT supply_plans_supplier_fk FOREIGN KEY (supplier_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE INDEX supply_plans_supplier_planned_idx ON supply_plans (supplier_id, planned_at);
CREATE INDEX supply_plans_status_planned_idx ON supply_plans (status, planned_at);

CREATE TABLE supply_plan_items (
    id            uuid           NOT NULL,
    plan_id       uuid           NOT NULL,
    ingredient_id uuid           NOT NULL,
    quantity      numeric(14, 3) NOT NULL,
    CONSTRAINT supply_plan_items_pkey PRIMARY KEY (id),
    CONSTRAINT supply_plan_items_plan_ingredient_unique UNIQUE (plan_id, ingredient_id),
    CONSTRAINT supply_plan_items_quantity_check CHECK (quantity > 0),
    CONSTRAINT supply_plan_items_plan_fk FOREIGN KEY (plan_id) REFERENCES supply_plans (id) ON DELETE CASCADE,
    CONSTRAINT supply_plan_items_ingredient_fk FOREIGN KEY (ingredient_id) REFERENCES ingredients (id)
);

CREATE INDEX supply_plan_items_plan_idx ON supply_plan_items (plan_id);
