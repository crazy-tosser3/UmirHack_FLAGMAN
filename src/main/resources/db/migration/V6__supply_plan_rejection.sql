ALTER TABLE supply_plans ADD COLUMN rejection_reason varchar(500);

ALTER TABLE supply_plans DROP CONSTRAINT supply_plans_status_check;
ALTER TABLE supply_plans ADD CONSTRAINT supply_plans_status_check
    CHECK (status IN ('PLANNED', 'CANCELLED', 'FULFILLED', 'REJECTED'));
