// packages/db/src/seed.ts
// Lucknow Pilot Master Dataset for Gomti ReadyMix & Aggregates Pvt. Ltd.
import type {
  Yard,
  User,
  Membership,
  Driver,
  Party,
  Site,
  Vehicle,
  Material,
  Consent,
} from './types.js';

export const LUCKNOW_YARD_ID = 'a0000000-0000-0000-0000-000000000001';

export const LUCKNOW_YARD: Yard = {
  id: LUCKNOW_YARD_ID,
  name: 'Gomti ReadyMix & Aggregates Pvt. Ltd.',
  code: 'GOMTI_LKO',
  location: 'Lucknow, Uttar Pradesh',
  address: 'Plot 42, Transport Nagar, Kanpur Road, Lucknow, UP 226012',
  phone: '+919876500000',
  created_at: '2026-01-01T00:00:00.000Z',
};

export const LUCKNOW_USERS: User[] = [
  {
    id: 'b0000000-0000-0000-0000-000000000001',
    phone: '+919876500091',
    name: 'Ram Ashray (Clerk)',
    created_at: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'b0000000-0000-0000-0000-000000000002',
    phone: '+919876500092',
    name: 'Er. Pradeep Mishra (Owner)',
    created_at: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'b0000000-0000-0000-0000-000000000003',
    phone: '+919876500093',
    name: 'Vinod Gupta (Accountant)',
    created_at: '2026-01-01T00:00:00.000Z',
  },
];

export const LUCKNOW_MEMBERSHIPS: Membership[] = [
  {
    id: 'c0000000-0000-0000-0000-000000000001',
    user_id: 'b0000000-0000-0000-0000-000000000001',
    yard_id: LUCKNOW_YARD_ID,
    role: 'CLERK',
    created_at: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'c0000000-0000-0000-0000-000000000002',
    user_id: 'b0000000-0000-0000-0000-000000000002',
    yard_id: LUCKNOW_YARD_ID,
    role: 'OWNER',
    created_at: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'c0000000-0000-0000-0000-000000000003',
    user_id: 'b0000000-0000-0000-0000-000000000003',
    yard_id: LUCKNOW_YARD_ID,
    role: 'ACCOUNTANT',
    created_at: '2026-01-01T00:00:00.000Z',
  },
];

export const LUCKNOW_DRIVERS: Driver[] = [
  {
    id: 'd0000000-0000-0000-0000-000000000001',
    yard_id: LUCKNOW_YARD_ID,
    name: 'Ramesh Kumar',
    phone: '+919876500011',
    license_no: 'UP32-2018-004521',
    active: true,
    created_at: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'd0000000-0000-0000-0000-000000000002',
    yard_id: LUCKNOW_YARD_ID,
    name: 'Suresh Yadav',
    phone: '+919876500012',
    license_no: 'UP32-2019-008912',
    active: true,
    created_at: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'd0000000-0000-0000-0000-000000000003',
    yard_id: LUCKNOW_YARD_ID,
    name: 'Pappu Singh',
    phone: '+919876500013',
    license_no: 'UP78-2015-001249',
    active: true,
    created_at: '2026-01-01T00:00:00.000Z',
  },
];

export const LUCKNOW_PARTIES: Party[] = [
  {
    id: 'e0000000-0000-0000-0000-000000000001',
    yard_id: LUCKNOW_YARD_ID,
    name: 'Verma Constructions',
    phone: '+919876500001',
    credit_limit_paise: 100000000, // 10 Lakh
    auto_confirm_window_hours: 4,
    created_at: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'e0000000-0000-0000-0000-000000000002',
    yard_id: LUCKNOW_YARD_ID,
    name: 'Shree Balaji Infra',
    phone: '+919876500002',
    credit_limit_paise: 80000000, // 8 Lakh
    auto_confirm_window_hours: 4,
    created_at: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'e0000000-0000-0000-0000-000000000003',
    yard_id: LUCKNOW_YARD_ID,
    name: 'Apex Builders',
    phone: '+919876500003',
    credit_limit_paise: 50000000, // 5 Lakh
    auto_confirm_window_hours: 4,
    created_at: '2026-01-01T00:00:00.000Z',
  },
];

export const LUCKNOW_SITES: Site[] = [
  {
    id: 'f0000000-0000-0000-0000-000000000001',
    yard_id: LUCKNOW_YARD_ID,
    party_id: 'e0000000-0000-0000-0000-000000000001',
    name: 'Vibhuti Khand',
    address: 'Tower B, Cyber Heights, Vibhuti Khand, Gomti Nagar, Lucknow',
    lat: 26.8654,
    lng: 80.9981,
    contact_name: 'Er. Alok Verma',
    contact_phone: '+919876500001',
    created_at: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'f0000000-0000-0000-0000-000000000002',
    yard_id: LUCKNOW_YARD_ID,
    party_id: 'e0000000-0000-0000-0000-000000000001',
    name: 'Gomti Nagar Extension',
    address: 'Sector 7, Near Ekana Stadium, Gomti Nagar Ext, Lucknow',
    lat: 26.8122,
    lng: 81.0145,
    contact_name: 'Er. Sachin Yadav',
    contact_phone: '+919876500004',
    created_at: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'f0000000-0000-0000-0000-000000000003',
    yard_id: LUCKNOW_YARD_ID,
    party_id: 'e0000000-0000-0000-0000-000000000002',
    name: 'Shaheed Path',
    address: 'Plot 18, Commercial Belt, Shaheed Path, Lucknow',
    lat: 26.8329,
    lng: 81.0024,
    contact_name: 'Er. Rajesh Pandey',
    contact_phone: '+919876500002',
    created_at: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'f0000000-0000-0000-0000-000000000004',
    yard_id: LUCKNOW_YARD_ID,
    party_id: 'e0000000-0000-0000-0000-000000000002',
    name: 'Sultanpur Road',
    address: 'Balaji Enclave Phase 2, Sultanpur Road, Lucknow',
    lat: 26.7891,
    lng: 81.0341,
    contact_name: 'Er. Mayank Tripathi',
    contact_phone: '+919876500005',
    created_at: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'f0000000-0000-0000-0000-000000000005',
    yard_id: LUCKNOW_YARD_ID,
    party_id: 'e0000000-0000-0000-0000-000000000003',
    name: 'Hazratganj',
    address: 'Heritage Plaza Site, Ashok Marg, Hazratganj, Lucknow',
    lat: 26.8467,
    lng: 80.9462,
    contact_name: 'Er. Vikram Singh',
    contact_phone: '+919876500003',
    created_at: '2026-01-01T00:00:00.000Z',
  },
];

export const LUCKNOW_VEHICLES: Vehicle[] = [
  {
    id: '10000000-0000-0000-0000-000000000001',
    yard_id: LUCKNOW_YARD_ID,
    plate: 'UP32 KT 4412',
    type: 'TRANSIT_MIXER',
    max_capacity: 6.0,
    unit: 'cum',
    created_at: '2026-01-01T00:00:00.000Z',
  },
  {
    id: '10000000-0000-0000-0000-000000000002',
    yard_id: LUCKNOW_YARD_ID,
    plate: 'UP32 MN 8810',
    type: 'TRANSIT_MIXER',
    max_capacity: 7.0,
    unit: 'cum',
    created_at: '2026-01-01T00:00:00.000Z',
  },
  {
    id: '10000000-0000-0000-0000-000000000003',
    yard_id: LUCKNOW_YARD_ID,
    plate: 'UP78 BR 2109',
    type: 'TIPPER',
    max_capacity: 15.0,
    unit: 'ton',
    created_at: '2026-01-01T00:00:00.000Z',
  },
];

export const LUCKNOW_MATERIALS: Material[] = [
  {
    id: '20000000-0000-0000-0000-000000000001',
    yard_id: LUCKNOW_YARD_ID,
    code: 'M20',
    name: 'Ready-Mix Concrete M20 Grade',
    unit: 'cum',
    default_rate_paise: 480000, // Rs 4,800
    created_at: '2026-01-01T00:00:00.000Z',
  },
  {
    id: '20000000-0000-0000-0000-000000000002',
    yard_id: LUCKNOW_YARD_ID,
    code: 'M25',
    name: 'Ready-Mix Concrete M25 Grade',
    unit: 'cum',
    default_rate_paise: 520000, // Rs 5,200
    created_at: '2026-01-01T00:00:00.000Z',
  },
  {
    id: '20000000-0000-0000-0000-000000000003',
    yard_id: LUCKNOW_YARD_ID,
    code: 'M30',
    name: 'Ready-Mix Concrete M30 Grade',
    unit: 'cum',
    default_rate_paise: 560000, // Rs 5,600
    created_at: '2026-01-01T00:00:00.000Z',
  },
  {
    id: '20000000-0000-0000-0000-000000000004',
    yard_id: LUCKNOW_YARD_ID,
    code: '12MM_TMT',
    name: 'Fe 550D TMT Rebars 12mm',
    unit: 'ton',
    default_rate_paise: 5800000, // Rs 58,000
    created_at: '2026-01-01T00:00:00.000Z',
  },
];

export const LUCKNOW_CONSENTS: Consent[] = [
  {
    id: '30000000-0000-0000-0000-000000000001',
    yard_id: LUCKNOW_YARD_ID,
    party_id: 'e0000000-0000-0000-0000-000000000001', // Verma Constructions
    kind: 'AUTO_CONFIRM',
    accepted_at: '2026-01-01T00:00:00.000Z',
    channel: 'WHATSAPP_OPTIN',
    text_version: 'v1.0',
  },
];
