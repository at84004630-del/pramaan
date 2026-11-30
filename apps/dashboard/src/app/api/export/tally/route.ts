// apps/dashboard/src/app/api/export/tally/route.ts
import { NextResponse } from 'next/server';
import { MockDatabase, LUCKNOW_YARD_ID, LUCKNOW_USERS } from '@pramaan/db';

const globalForDb = globalThis as unknown as { pramaanDb: MockDatabase };
const db = globalForDb.pramaanDb || new MockDatabase();
if (process.env.NODE_ENV !== 'production') globalForDb.pramaanDb = db;

export async function GET() {
  const userId = LUCKNOW_USERS[1].id;
  const yardId = LUCKNOW_YARD_ID;

  const challans = Array.from(db.challans.values())
    .map((c) => db.getChallan(userId, yardId, c.id))
    .filter(Boolean);

  // CSV Headers
  const headers = [
    'Dispatch_Date',
    'Challan_Number',
    'Buyer_Party',
    'Delivery_Site',
    'Vehicle_Plate',
    'Material_Code',
    'Material_Description',
    'Quantity',
    'Unit',
    'Rate_INR',
    'Amount_INR',
    'Driver_Advance_Bhatta_INR',
    'Lifecycle_Status',
    'Cryptographic_SHA256',
    'Statutory_Classification',
  ];

  const escapeCsv = (val: any) => {
    if (val === null || val === undefined) return '""';
    const str = String(val).replace(/"/g, '""');
    return `"${str}"`;
  };

  const rows = challans.map((c: any) => {
    const line = c.lines?.[0];
    const latestEvent = db.challanEvents
      .filter((e) => e.challan_id === c.id)
      .slice(-1)[0];

    const advance = Array.from(db.driverAdvances.values()).find(
      (a) => a.challan_id === c.id
    );

    return [
      escapeCsv(new Date(c.created_at).toISOString().split('T')[0]),
      escapeCsv(c.challan_no),
      escapeCsv(c.party_name),
      escapeCsv(c.site_name || 'N/A'),
      escapeCsv(c.vehicle_plate),
      escapeCsv(line?.material_code || 'M25'),
      escapeCsv(line?.material_name || 'Ready-Mix Concrete'),
      escapeCsv(line?.qty || 6),
      escapeCsv(line?.unit || 'cum'),
      escapeCsv(((line?.rate_paise || 520000) / 100).toFixed(2)),
      escapeCsv(((c.total_paise || 3120000) / 100).toFixed(2)),
      escapeCsv(advance ? (advance.amount_paise / 100).toFixed(2) : '0.00'),
      escapeCsv(c.status),
      escapeCsv(latestEvent?.hash || 'N/A'),
      escapeCsv('Delivery challan. Not a tax invoice. (Rule 55, CGST Rules 2017)'),
    ].join(',');
  });

  const csvContent = [headers.join(','), ...rows].join('\r\n');

  return new NextResponse(csvContent, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="pramaan_delivery_challans_tally.csv"',
    },
  });
}
