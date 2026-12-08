-- SaaS-контур: организации, рестораны и членство сотрудников.
-- Установка self-hosted продолжает работать: миграция создаёт для неё
-- фиксированный "локальный" ресторан и привязывает к нему все данные.

CREATE TABLE organizations (
    id         uuid         NOT NULL,
    name       varchar(150) NOT NULL,
    status     varchar(16)  NOT NULL,
    created_at timestamp(6) with time zone NOT NULL,
    CONSTRAINT organizations_pkey PRIMARY KEY (id),
    CONSTRAINT organizations_status_check CHECK (status IN ('ACTIVE', 'SUSPENDED'))
);

CREATE TABLE restaurants (
    id         uuid         NOT NULL,
    org_id     uuid         NOT NULL,
    name       varchar(150) NOT NULL,
    status     varchar(16)  NOT NULL,
    created_by uuid,
    created_at timestamp(6) with time zone NOT NULL,
    updated_at timestamp(6) with time zone,
    CONSTRAINT restaurants_pkey PRIMARY KEY (id),
    CONSTRAINT restaurants_org_fk FOREIGN KEY (org_id) REFERENCES organizations (id),
    CONSTRAINT restaurants_status_check CHECK (status IN ('ACTIVE', 'SUSPENDED'))
);

CREATE INDEX restaurants_org_idx ON restaurants (org_id);

CREATE TABLE restaurant_memberships (
    id            uuid        NOT NULL,
    restaurant_id uuid        NOT NULL,
    user_id       uuid        NOT NULL,
    role          varchar(32) NOT NULL,
    status        varchar(16) NOT NULL,
    created_at    timestamp(6) with time zone NOT NULL,
    updated_at    timestamp(6) with time zone,
    CONSTRAINT restaurant_memberships_pkey PRIMARY KEY (id),
    CONSTRAINT restaurant_memberships_restaurant_fk
        FOREIGN KEY (restaurant_id) REFERENCES restaurants (id) ON DELETE CASCADE,
    CONSTRAINT restaurant_memberships_user_fk
        FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT restaurant_memberships_uq UNIQUE (restaurant_id, user_id),
    CONSTRAINT restaurant_memberships_role_check CHECK (role IN ('ADMIN', 'MANAGER', 'EMPLOYEE')),
    CONSTRAINT restaurant_memberships_status_check CHECK (status IN ('ACTIVE', 'DISABLED'))
);

CREATE INDEX restaurant_memberships_user_idx ON restaurant_memberships (user_id);

-- Локальный tenant для self-hosted. Cloud-рестораны получают собственные id.
INSERT INTO organizations (id, name, status, created_at)
VALUES ('00000000-0000-0000-0000-0000000000a1', 'Локальная организация', 'ACTIVE', now());

INSERT INTO restaurants (id, org_id, name, status, created_at)
VALUES ('00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-0000000000a1',
        'Локальный ресторан', 'ACTIVE', now());

-- Данные ресторана: всё существующее уходит локальному tenant-у.
ALTER TABLE ingredients ADD COLUMN restaurant_id uuid NOT NULL DEFAULT '00000000-0000-0000-0000-0000000000b1'
    REFERENCES restaurants (id);
ALTER TABLE dishes ADD COLUMN restaurant_id uuid NOT NULL DEFAULT '00000000-0000-0000-0000-0000000000b1'
    REFERENCES restaurants (id);
ALTER TABLE dish_ingredients ADD COLUMN restaurant_id uuid NOT NULL DEFAULT '00000000-0000-0000-0000-0000000000b1'
    REFERENCES restaurants (id);
ALTER TABLE deliveries ADD COLUMN restaurant_id uuid NOT NULL DEFAULT '00000000-0000-0000-0000-0000000000b1'
    REFERENCES restaurants (id);
ALTER TABLE stock_batches ADD COLUMN restaurant_id uuid NOT NULL DEFAULT '00000000-0000-0000-0000-0000000000b1'
    REFERENCES restaurants (id);
ALTER TABLE orders ADD COLUMN restaurant_id uuid NOT NULL DEFAULT '00000000-0000-0000-0000-0000000000b1'
    REFERENCES restaurants (id);
ALTER TABLE order_items ADD COLUMN restaurant_id uuid NOT NULL DEFAULT '00000000-0000-0000-0000-0000000000b1'
    REFERENCES restaurants (id);
ALTER TABLE stock_movements ADD COLUMN restaurant_id uuid NOT NULL DEFAULT '00000000-0000-0000-0000-0000000000b1'
    REFERENCES restaurants (id);
ALTER TABLE stock_deficits ADD COLUMN restaurant_id uuid NOT NULL DEFAULT '00000000-0000-0000-0000-0000000000b1'
    REFERENCES restaurants (id);

ALTER TABLE ingredients ALTER COLUMN restaurant_id DROP DEFAULT;
ALTER TABLE dishes ALTER COLUMN restaurant_id DROP DEFAULT;
ALTER TABLE dish_ingredients ALTER COLUMN restaurant_id DROP DEFAULT;
ALTER TABLE deliveries ALTER COLUMN restaurant_id DROP DEFAULT;
ALTER TABLE stock_batches ALTER COLUMN restaurant_id DROP DEFAULT;
ALTER TABLE orders ALTER COLUMN restaurant_id DROP DEFAULT;
ALTER TABLE order_items ALTER COLUMN restaurant_id DROP DEFAULT;
ALTER TABLE stock_movements ALTER COLUMN restaurant_id DROP DEFAULT;
ALTER TABLE stock_deficits ALTER COLUMN restaurant_id DROP DEFAULT;

-- Уникальные имена теперь в границах ресторана.
ALTER TABLE ingredients DROP CONSTRAINT ukj6tsl15xx76y4kv41yxr4uxab;
ALTER TABLE ingredients ADD CONSTRAINT ingredients_restaurant_name_uq UNIQUE (restaurant_id, name);

ALTER TABLE dishes DROP CONSTRAINT ukg9v3f8f18je2t2ou8fvwse3kq;
ALTER TABLE dishes ADD CONSTRAINT dishes_restaurant_name_uq UNIQUE (restaurant_id, name);

ALTER TABLE deliveries DROP CONSTRAINT uk667lysacjsrsb1r6ppswku1rx;
ALTER TABLE deliveries ADD CONSTRAINT deliveries_restaurant_number_uq UNIQUE (restaurant_id, delivery_number);

ALTER TABLE orders DROP CONSTRAINT ukl3gv3ksl0ru29cvo8xsoow6eo;
ALTER TABLE orders ADD CONSTRAINT orders_restaurant_external_uq UNIQUE (restaurant_id, external_order_id);

CREATE INDEX ingredients_restaurant_idx ON ingredients (restaurant_id);
CREATE INDEX dishes_restaurant_idx ON dishes (restaurant_id);
CREATE INDEX deliveries_restaurant_idx ON deliveries (restaurant_id);
CREATE INDEX orders_restaurant_idx ON orders (restaurant_id);
CREATE INDEX stock_batches_restaurant_idx ON stock_batches (restaurant_id);
CREATE INDEX stock_movements_restaurant_idx ON stock_movements (restaurant_id);
CREATE INDEX stock_deficits_restaurant_idx ON stock_deficits (restaurant_id);
