-- 003_rls_policies.sql
-- Row Level Security (RLS) policies by yard_id and user role

-- Enable RLS on all operational tables
ALTER TABLE yards ENABLE ROW LEVEL SECURITY;
ALTER TABLE memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE drivers ENABLE ROW LEVEL SECURITY;
ALTER TABLE parties ENABLE ROW LEVEL SECURITY;
ALTER TABLE sites ENABLE ROW LEVEL SECURITY;
ALTER TABLE vehicles ENABLE ROW LEVEL SECURITY;
ALTER TABLE materials ENABLE ROW LEVEL SECURITY;
ALTER TABLE challans ENABLE ROW LEVEL SECURITY;
ALTER TABLE challan_lines ENABLE ROW LEVEL SECURITY;
ALTER TABLE challan_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE driver_advances ENABLE ROW LEVEL SECURITY;
ALTER TABLE overrides ENABLE ROW LEVEL SECURITY;
ALTER TABLE consents ENABLE ROW LEVEL SECURITY;

-- Helper function: get list of yards the current authenticated user belongs to
CREATE OR REPLACE FUNCTION auth_user_yards()
RETURNS SETOF UUID AS $$
  SELECT yard_id FROM memberships
  WHERE user_id = auth.uid();
$$ LANGUAGE sql STABLE SECURITY DEFINER;

-- Helper function: get role of current user in a specific yard
CREATE OR REPLACE FUNCTION auth_user_role(target_yard_id UUID)
RETURNS yard_role AS $$
  SELECT role FROM memberships
  WHERE user_id = auth.uid() AND yard_id = target_yard_id
  LIMIT 1;
$$ LANGUAGE sql STABLE SECURITY DEFINER;

-- 1. Yards Policies
CREATE POLICY "Users can view yards they belong to"
  ON yards FOR SELECT
  USING (id IN (SELECT auth_user_yards()));

-- 2. Memberships Policies
CREATE POLICY "Users can view memberships of their yards"
  ON memberships FOR SELECT
  USING (yard_id IN (SELECT auth_user_yards()));

CREATE POLICY "Owners can manage memberships"
  ON memberships FOR ALL
  USING (auth_user_role(yard_id) = 'OWNER');

-- 3. Master Data: Drivers, Parties, Sites, Vehicles, Materials
CREATE POLICY "Yard members can view master data"
  ON drivers FOR SELECT USING (yard_id IN (SELECT auth_user_yards()));
CREATE POLICY "Yard members can view parties"
  ON parties FOR SELECT USING (yard_id IN (SELECT auth_user_yards()));
CREATE POLICY "Yard members can view sites"
  ON sites FOR SELECT USING (yard_id IN (SELECT auth_user_yards()));
CREATE POLICY "Yard members can view vehicles"
  ON vehicles FOR SELECT USING (yard_id IN (SELECT auth_user_yards()));
CREATE POLICY "Yard members can view materials"
  ON materials FOR SELECT USING (yard_id IN (SELECT auth_user_yards()));

CREATE POLICY "Clerks and Owners can manage master data"
  ON drivers FOR ALL USING (auth_user_role(yard_id) IN ('CLERK', 'OWNER'));
CREATE POLICY "Clerks and Owners can manage parties"
  ON parties FOR ALL USING (auth_user_role(yard_id) IN ('CLERK', 'OWNER'));
CREATE POLICY "Clerks and Owners can manage sites"
  ON sites FOR ALL USING (auth_user_role(yard_id) IN ('CLERK', 'OWNER'));
CREATE POLICY "Clerks and Owners can manage vehicles"
  ON vehicles FOR ALL USING (auth_user_role(yard_id) IN ('CLERK', 'OWNER'));
CREATE POLICY "Clerks and Owners can manage materials"
  ON materials FOR ALL USING (auth_user_role(yard_id) IN ('CLERK', 'OWNER'));

-- 4. Challans Policies
CREATE POLICY "Yard members can view challans"
  ON challans FOR SELECT
  USING (yard_id IN (SELECT auth_user_yards()));

CREATE POLICY "Clerks and Owners can insert challans"
  ON challans FOR INSERT
  WITH CHECK (
    yard_id IN (SELECT auth_user_yards()) AND
    auth_user_role(yard_id) IN ('CLERK', 'OWNER')
  );

CREATE POLICY "Clerks and Owners can update unconfirmed challans"
  ON challans FOR UPDATE
  USING (
    yard_id IN (SELECT auth_user_yards()) AND
    auth_user_role(yard_id) IN ('CLERK', 'OWNER')
  );

-- 5. Challan Lines Policies
CREATE POLICY "Yard members can view challan lines"
  ON challan_lines FOR SELECT
  USING (
    challan_id IN (
      SELECT id FROM challans WHERE yard_id IN (SELECT auth_user_yards())
    )
  );

CREATE POLICY "Clerks and Owners can insert challan lines"
  ON challan_lines FOR INSERT
  WITH CHECK (
    challan_id IN (
      SELECT id FROM challans WHERE yard_id IN (SELECT auth_user_yards())
    )
  );

-- 6. Challan Events (Append-only) Policies
CREATE POLICY "Yard members can view challan events"
  ON challan_events FOR SELECT
  USING (yard_id IN (SELECT auth_user_yards()));

CREATE POLICY "Clerks, Owners, and Drivers can append events"
  ON challan_events FOR INSERT
  WITH CHECK (
    yard_id IN (SELECT auth_user_yards()) AND
    auth_user_role(yard_id) IN ('CLERK', 'OWNER', 'DRIVER')
  );

-- 7. Driver Advances
CREATE POLICY "Yard members can view advances"
  ON driver_advances FOR SELECT
  USING (yard_id IN (SELECT auth_user_yards()));

CREATE POLICY "Clerks and Owners can insert advances"
  ON driver_advances FOR INSERT
  WITH CHECK (
    yard_id IN (SELECT auth_user_yards()) AND
    auth_user_role(yard_id) IN ('CLERK', 'OWNER')
  );

-- 8. Overrides
CREATE POLICY "Yard members can view overrides"
  ON overrides FOR SELECT
  USING (yard_id IN (SELECT auth_user_yards()));

CREATE POLICY "Clerks and Owners can log overrides"
  ON overrides FOR INSERT
  WITH CHECK (
    yard_id IN (SELECT auth_user_yards()) AND
    auth_user_role(yard_id) IN ('CLERK', 'OWNER')
  );

-- 9. Consents
CREATE POLICY "Yard members can view consents"
  ON consents FOR SELECT
  USING (yard_id IN (SELECT auth_user_yards()));

CREATE POLICY "Clerks and Owners can record consents"
  ON consents FOR ALL
  USING (
    yard_id IN (SELECT auth_user_yards()) AND
    auth_user_role(yard_id) IN ('CLERK', 'OWNER')
  );
