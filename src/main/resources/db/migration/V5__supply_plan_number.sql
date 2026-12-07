ALTER TABLE supply_plans ADD COLUMN plan_number varchar(64);
ALTER TABLE supply_plans ADD COLUMN delivery_id uuid;

UPDATE supply_plans
SET plan_number = 'SP-' || to_char(created_at, 'YYYYMMDD') || '-' || upper(substr(replace(id::text, '-', ''), 1, 4))
WHERE plan_number IS NULL;

ALTER TABLE supply_plans ALTER COLUMN plan_number SET NOT NULL;
ALTER TABLE supply_plans ADD CONSTRAINT supply_plans_plan_number_unique UNIQUE (plan_number);
ALTER TABLE supply_plans ADD CONSTRAINT supply_plans_delivery_fk FOREIGN KEY (delivery_id) REFERENCES deliveries (id);

ALTER TABLE supply_plans DROP CONSTRAINT supply_plans_status_check;
ALTER TABLE supply_plans ADD CONSTRAINT supply_plans_status_check
    CHECK (status IN ('PLANNED', 'CANCELLED', 'FULFILLED'));

CREATE INDEX supply_plans_delivery_idx ON supply_plans (delivery_id);
