-- 001_initial_schema.sql
-- Base schema for Pramaan (Delivery Challan & Proof-of-Delivery Platform)

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Yards (Multi-tenant partition)
CREATE TABLE IF NOT EXISTS yards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  code TEXT NOT NULL UNIQUE,
  location TEXT NOT NULL,
  address TEXT,
  phone TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Users
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  phone TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Memberships with RBAC
CREATE TYPE yard_role AS ENUM ('CLERK', 'OWNER', 'ACCOUNTANT', 'DRIVER');

CREATE TABLE IF NOT EXISTS memberships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  yard_id UUID NOT NULL REFERENCES yards(id) ON DELETE CASCADE,
  role yard_role NOT NULL DEFAULT 'CLERK',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, yard_id)
);

-- Drivers
CREATE TABLE IF NOT EXISTS drivers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  yard_id UUID NOT NULL REFERENCES yards(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  license_no TEXT,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Parties (Buyers / Contractors)
CREATE TABLE IF NOT EXISTS parties (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  yard_id UUID NOT NULL REFERENCES yards(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  credit_limit_paise BIGINT NOT NULL DEFAULT 50000000, -- 5 Lakh default
  auto_confirm_window_hours INT NOT NULL DEFAULT 4,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Delivery Sites
CREATE TABLE IF NOT EXISTS sites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  yard_id UUID NOT NULL REFERENCES yards(id) ON DELETE CASCADE,
  party_id UUID NOT NULL REFERENCES parties(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  address TEXT NOT NULL,
  lat NUMERIC(10, 7),
  lng NUMERIC(10, 7),
  contact_name TEXT,
  contact_phone TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Vehicles (Plates unique PER YARD)
CREATE TABLE IF NOT EXISTS vehicles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  yard_id UUID NOT NULL REFERENCES yards(id) ON DELETE CASCADE,
  plate TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'TRANSIT_MIXER', -- TRANSIT_MIXER, TIPPER, FLATBED
  max_capacity NUMERIC(10, 3) NOT NULL,
  unit TEXT NOT NULL DEFAULT 'cum', -- cum or ton
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_vehicle_yard_plate UNIQUE (yard_id, plate)
);

-- Materials / Product Grades
CREATE TABLE IF NOT EXISTS materials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  yard_id UUID NOT NULL REFERENCES yards(id) ON DELETE CASCADE,
  code TEXT NOT NULL, -- M20, M25, M30, 12MM_TMT
  name TEXT NOT NULL,
  unit TEXT NOT NULL DEFAULT 'cum',
  default_rate_paise BIGINT NOT NULL, -- in paise
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_material_yard_code UNIQUE (yard_id, code)
);

-- Challans
CREATE TYPE challan_status AS ENUM (
  'DRAFT',
  'SENT',
  'SEND_FAILED',
  'CONFIRMED',
  'AUTO_CONFIRMED',
  'DISPUTED',
  'RESOLVED',
  'VOID'
);

CREATE TABLE IF NOT EXISTS challans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  yard_id UUID NOT NULL REFERENCES yards(id) ON DELETE CASCADE,
  challan_no TEXT NOT NULL,
  party_id UUID NOT NULL REFERENCES parties(id),
  site_id UUID REFERENCES sites(id),
  vehicle_id UUID NOT NULL REFERENCES vehicles(id),
  driver_id UUID REFERENCES drivers(id),
  status challan_status NOT NULL DEFAULT 'DRAFT',
  total_paise BIGINT NOT NULL DEFAULT 0,
  client_request_id TEXT NOT NULL UNIQUE,
  void_reason TEXT,
  created_by UUID REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_yard_challan_no UNIQUE (yard_id, challan_no)
);

-- Challan Line Items
CREATE TABLE IF NOT EXISTS challan_lines (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  challan_id UUID NOT NULL REFERENCES challans(id) ON DELETE CASCADE,
  material_id UUID NOT NULL REFERENCES materials(id),
  qty NUMERIC(10, 3) NOT NULL,
  unit TEXT NOT NULL,
  rate_paise BIGINT NOT NULL,
  amount_paise BIGINT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Append-Only Event Store (Cryptographically Chained)
CREATE TABLE IF NOT EXISTS challan_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  yard_id UUID NOT NULL REFERENCES yards(id) ON DELETE CASCADE,
  challan_id UUID NOT NULL REFERENCES challans(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  media_url TEXT,
  geo JSONB, -- { "lat": 26.85, "lng": 80.95, "accuracy_m": 5 }
  actor JSONB NOT NULL DEFAULT '{"role": "SYSTEM"}'::jsonb,
  occurred_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  prev_hash TEXT,
  hash TEXT NOT NULL
);

-- Driver Bhatta / Advances (Separate financial ledger, NOT a challan column)
CREATE TABLE IF NOT EXISTS driver_advances (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  yard_id UUID NOT NULL REFERENCES yards(id) ON DELETE CASCADE,
  challan_id UUID REFERENCES challans(id) ON DELETE SET NULL,
  driver_id UUID NOT NULL REFERENCES drivers(id) ON DELETE CASCADE,
  amount_paise BIGINT NOT NULL, -- e.g. 50000 = Rs 500
  payment_mode TEXT NOT NULL DEFAULT 'CASH', -- CASH, UPI
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Overrides Log (Capacity, rate, credit limit overrides)
CREATE TABLE IF NOT EXISTS overrides (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  yard_id UUID NOT NULL REFERENCES yards(id) ON DELETE CASCADE,
  challan_id UUID NOT NULL REFERENCES challans(id) ON DELETE CASCADE,
  rule TEXT NOT NULL, -- CAPACITY_EXCEEDED, RATE_SANITY, CREDIT_LIMIT
  reason_code TEXT NOT NULL, -- DENSE_MIX, WEIGHBRIDGE_VARIANCE, OWNER_SPECIAL_RATE
  notes TEXT,
  approved_by UUID REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Buyer WhatsApp & Auto-Confirm Consents
CREATE TABLE IF NOT EXISTS consents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  yard_id UUID NOT NULL REFERENCES yards(id) ON DELETE CASCADE,
  party_id UUID NOT NULL REFERENCES parties(id) ON DELETE CASCADE,
  kind TEXT NOT NULL DEFAULT 'AUTO_CONFIRM', -- AUTO_CONFIRM, WHATSAPP_DELIVERY
  accepted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  channel TEXT NOT NULL DEFAULT 'WHATSAPP_OPTIN',
  text_version TEXT NOT NULL DEFAULT 'v1.0'
);

-- Create index on search and foreign keys
CREATE INDEX IF NOT EXISTS idx_challans_yard_created ON challans(yard_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_challans_status ON challans(yard_id, status);
CREATE INDEX IF NOT EXISTS idx_events_challan ON challan_events(challan_id, occurred_at ASC);
