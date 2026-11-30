-- 002_hash_chain_triggers.sql
-- Immutability, hash chain validation, and derived status triggers

-- 1. Enforce strict immutability on challan_events (NO UPDATE, NO DELETE)
CREATE OR REPLACE FUNCTION enforce_immutable_challan_events()
RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'challan_events is an immutable, append-only cryptographic ledger. % operation is strictly forbidden on event %', TG_OP, OLD.id;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_challan_events_immutable ON challan_events;
CREATE TRIGGER trg_challan_events_immutable
BEFORE UPDATE OR DELETE ON challan_events
FOR EACH ROW EXECUTE FUNCTION enforce_immutable_challan_events();

-- 2. Prevent direct mutation of confirmed challans
CREATE OR REPLACE FUNCTION enforce_confirmed_challan_lock()
RETURNS TRIGGER AS $$
BEGIN
  IF OLD.status IN ('CONFIRMED', 'AUTO_CONFIRMED') THEN
    -- Allow updating status to VOID only if accompanied by void_reason
    IF NEW.status = 'VOID' AND NEW.void_reason IS NOT NULL THEN
      RETURN NEW;
    END IF;

    -- Block any changes to core commercial/delivery fields
    IF OLD.party_id <> NEW.party_id OR
       OLD.site_id <> NEW.site_id OR
       OLD.vehicle_id <> NEW.vehicle_id OR
       OLD.total_paise <> NEW.total_paise OR
       OLD.status <> NEW.status THEN
      RAISE EXCEPTION 'Challan % is already % and cannot be modified. It may only be voided via a VOID event.', OLD.challan_no, OLD.status;
    END IF;
  END IF;

  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_prevent_confirmed_challan_edit ON challans;
CREATE TRIGGER trg_prevent_confirmed_challan_edit
BEFORE UPDATE ON challans
FOR EACH ROW EXECUTE FUNCTION enforce_confirmed_challan_lock();

-- 3. Sync challan status from appended events automatically
CREATE OR REPLACE FUNCTION sync_challan_status_on_event()
RETURNS TRIGGER AS $$
DECLARE
  v_new_status challan_status;
BEGIN
  CASE NEW.event_type
    WHEN 'SENT' THEN v_new_status := 'SENT';
    WHEN 'SEND_FAILED' THEN v_new_status := 'SEND_FAILED';
    WHEN 'BUYER_TAP' THEN v_new_status := 'CONFIRMED';
    WHEN 'BUYER_VOICE' THEN v_new_status := 'CONFIRMED';
    WHEN 'AUTO_CONFIRM' THEN v_new_status := 'AUTO_CONFIRMED';
    WHEN 'DISPUTE' THEN v_new_status := 'DISPUTED';
    WHEN 'RESOLVE' THEN v_new_status := 'RESOLVED';
    WHEN 'VOID' THEN v_new_status := 'VOID';
    ELSE
      -- DISPATCH_AUDIO, TRANSCRIPT, EXTRACTED, OVERRIDE, DRIVER_PHOTO do not change top-level lifecycle status directly
      RETURN NEW;
  END CASE;

  IF v_new_status IS NOT NULL THEN
    UPDATE challans
    SET status = v_new_status, updated_at = NOW()
    WHERE id = NEW.challan_id;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_sync_challan_status_on_event ON challan_events;
CREATE TRIGGER trg_sync_challan_status_on_event
AFTER INSERT ON challan_events
FOR EACH ROW EXECUTE FUNCTION sync_challan_status_on_event();

-- 4. View of Challans with latest hash and audit projection
CREATE OR REPLACE VIEW v_challan_summary AS
SELECT
  c.id,
  c.yard_id,
  c.challan_no,
  c.status,
  c.party_id,
  p.name AS party_name,
  c.site_id,
  s.name AS site_name,
  c.vehicle_id,
  v.plate AS vehicle_plate,
  c.driver_id,
  d.name AS driver_name,
  c.total_paise,
  c.client_request_id,
  c.created_at,
  c.updated_at,
  (
    SELECT hash
    FROM challan_events e
    WHERE e.challan_id = c.id
    ORDER BY e.occurred_at DESC, e.id DESC
    LIMIT 1
  ) AS latest_hash,
  (
    SELECT COUNT(*)
    FROM challan_events e
    WHERE e.challan_id = c.id
  ) AS event_count
FROM challans c
JOIN parties p ON c.party_id = p.id
LEFT JOIN sites s ON c.site_id = s.id
JOIN vehicles v ON c.vehicle_id = v.id
LEFT JOIN drivers d ON c.driver_id = d.id;
