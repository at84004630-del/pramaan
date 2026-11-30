// packages/db/src/types.ts
// TypeScript definitions for Pramaan data model

export type YardRole = 'CLERK' | 'OWNER' | 'ACCOUNTANT' | 'DRIVER';

export type ChallanStatus =
  | 'DRAFT'
  | 'SENT'
  | 'SEND_FAILED'
  | 'CONFIRMED'
  | 'AUTO_CONFIRMED'
  | 'DISPUTED'
  | 'RESOLVED'
  | 'VOID';

export type EventType =
  | 'DISPATCH_AUDIO'
  | 'TRANSCRIPT'
  | 'EXTRACTED'
  | 'OVERRIDE'
  | 'SENT'
  | 'SEND_FAILED'
  | 'BUYER_TAP'
  | 'BUYER_VOICE'
  | 'DRIVER_PHOTO'
  | 'AUTO_CONFIRM'
  | 'DISPUTE'
  | 'RESOLVE'
  | 'VOID';

export interface Yard {
  id: string;
  name: string;
  code: string;
  location: string;
  address?: string;
  phone?: string;
  created_at: string;
}

export interface User {
  id: string;
  phone: string;
  name: string;
  created_at: string;
}

export interface Membership {
  id: string;
  user_id: string;
  yard_id: string;
  role: YardRole;
  created_at: string;
}

export interface Driver {
  id: string;
  yard_id: string;
  name: string;
  phone: string;
  license_no?: string;
  active: boolean;
  created_at: string;
}

export interface Party {
  id: string;
  yard_id: string;
  name: string;
  phone: string;
  credit_limit_paise: number;
  auto_confirm_window_hours: number;
  created_at: string;
}

export interface Site {
  id: string;
  yard_id: string;
  party_id: string;
  name: string;
  address: string;
  lat?: number;
  lng?: number;
  contact_name?: string;
  contact_phone?: string;
  created_at: string;
}

export interface Vehicle {
  id: string;
  yard_id: string;
  plate: string;
  type: string;
  max_capacity: number;
  unit: string;
  created_at: string;
}

export interface Material {
  id: string;
  yard_id: string;
  code: string;
  name: string;
  unit: string;
  default_rate_paise: number;
  created_at: string;
}

export interface Challan {
  id: string;
  yard_id: string;
  challan_no: string;
  party_id: string;
  site_id?: string;
  vehicle_id: string;
  driver_id?: string;
  status: ChallanStatus;
  total_paise: number;
  client_request_id: string;
  void_reason?: string;
  created_by?: string;
  created_at: string;
  updated_at: string;
  // Resolved display fields
  party_name?: string;
  site_name?: string;
  vehicle_plate?: string;
  driver_name?: string;
  lines?: ChallanLine[];
}

export interface ChallanLine {
  id: string;
  challan_id: string;
  material_id: string;
  qty: number;
  unit: string;
  rate_paise: number;
  amount_paise: number;
  created_at: string;
  material_code?: string;
  material_name?: string;
}

export interface GeoLocation {
  lat: number;
  lng: number;
  accuracy_m?: number;
}

export interface EventActor {
  id?: string;
  role: string;
  name?: string;
}

export interface ChallanEvent {
  id: string;
  yard_id: string;
  challan_id: string;
  event_type: EventType;
  payload: Record<string, any>;
  media_url?: string;
  geo?: GeoLocation;
  actor: EventActor;
  occurred_at: string;
  prev_hash: string | null;
  hash: string;
}

export interface DriverAdvance {
  id: string;
  yard_id: string;
  challan_id?: string;
  driver_id: string;
  amount_paise: number;
  payment_mode: string;
  notes?: string;
  created_at: string;
}

export interface OverrideLog {
  id: string;
  yard_id: string;
  challan_id: string;
  rule: string;
  reason_code: string;
  notes?: string;
  approved_by?: string;
  created_at: string;
}

export interface Consent {
  id: string;
  yard_id: string;
  party_id: string;
  kind: string;
  accepted_at: string;
  channel: string;
  text_version: string;
}
