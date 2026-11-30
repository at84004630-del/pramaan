// apps/dashboard/src/app/api/export/tally/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { MockDatabase, LUCKNOW_YARD_ID, LUCKNOW_USERS } from '@pramaan/db';

const globalForDb = globalThis as unknown as { pramaanDb: MockDatabase };
const db = globalForDb.pramaanDb || new MockDatabase();
if (process.env.NODE_ENV !== 'production') globalForDb.pramaanDb = db;

export async function GET(request: Request) {
  const userId = LUCKNOW_USERS[1].id;
  const yardId = LUCKNOW_YARD_ID;

  const url = request?.url ? new URL(request.url) : null;
  const format = url?.searchParams.get('format') || 'csv';
  const lang = url?.searchParams.get('lang') || 'en';
  const statusFilter = url?.searchParams.get('status') || 'ALL';

  let challans = Array.from(db.challans.values())
    .map((c) => db.getChallan(userId, yardId, c.id))
    .filter(Boolean);

  if (statusFilter !== 'ALL') {
    challans = challans.filter((c: any) => c.status === statusFilter);
  }

  const escapeCsv = (val: any) => {
    if (val === null || val === undefined) return '""';
    const str = String(val).replace(/"/g, '""');
    return `"${str}"`;
  };

  // If formatted Excel is requested
  if (format === 'excel') {
    const totalVolume = challans.reduce((acc, c: any) => acc + (c.lines?.[0]?.qty || 6), 0);
    const totalPaise = challans.reduce((acc, c: any) => acc + (c.total_paise || 3120000), 0);

    const isBilingual = lang === 'bilingual';
    const isHi = lang === 'hi';

    const colHeaders = {
      date: isHi ? 'तारीख' : isBilingual ? 'Date / तारीख' : 'Dispatch Date',
      challanNo: isHi ? 'चालान संख्या' : isBilingual ? 'Challan No. / चालान संख्या' : 'Challan Number',
      plate: isHi ? 'गाड़ी नंबर' : isBilingual ? 'Vehicle Plate / गाड़ी नंबर' : 'Vehicle Plate',
      party: isHi ? 'खरीदार पार्टी' : isBilingual ? 'Buyer Party / खरीदार पार्टी' : 'Buyer Party',
      site: isHi ? 'साइट पता' : isBilingual ? 'Delivery Site / डिलीवरी साइट' : 'Delivery Site',
      material: isHi ? 'सामग्री विवरण' : isBilingual ? 'Material / सामग्री' : 'Material Description',
      qty: isHi ? 'मात्रा' : isBilingual ? 'Quantity / मात्रा' : 'Quantity',
      unit: isHi ? 'इकाई' : isBilingual ? 'Unit / इकाई' : 'Unit',
      rate: isHi ? 'दर (रुपये)' : isBilingual ? 'Rate (INR) / दर (₹)' : 'Rate (INR)',
      amount: isHi ? 'कुल राशि (रुपये)' : isBilingual ? 'Total Amount (INR) / कुल राशि (₹)' : 'Total Amount (INR)',
      advance: isHi ? 'चालक अग्रिम (रु.)' : isBilingual ? 'Driver Bhatta / चालक भत्ता (₹)' : 'Driver Advance (INR)',
      status: isHi ? 'स्थिति' : isBilingual ? 'Status / स्थिति' : 'Lifecycle Status',
      hash: isHi ? 'डिजिटल प्रमाण हैश' : isBilingual ? 'Proof Hash / प्रमाण हैश' : 'Cryptographic SHA256',
      statutory: isHi ? 'वैधानिक घोषणा' : isBilingual ? 'Statutory Note / वैधानिक घोषणा' : 'Statutory Note',
    };

    const rowsHtml = challans
      .map((c: any, idx: number) => {
        const line = c.lines?.[0];
        const latestEvent = db.challanEvents
          .filter((e) => e.challan_id === c.id)
          .slice(-1)[0];
        const advance = Array.from(db.driverAdvances.values()).find(
          (a) => a.challan_id === c.id
        );

        const bgColor = idx % 2 === 0 ? '#FFFFFF' : '#F8FAFC';
        const statusColor =
          c.status === 'CONFIRMED' || c.status === 'AUTO_CONFIRMED'
            ? '#DCFCE7; color: #166534;'
            : c.status === 'DISPUTED'
            ? '#FEE2E2; color: #991B1B;'
            : '#FEF3C7; color: #92400E;';

        return `
          <tr style="background-color: ${bgColor};">
            <td style="padding: 8px; border: 1px solid #CBD5E1; text-align: center;">${new Date(c.created_at).toISOString().split('T')[0]}</td>
            <td style="padding: 8px; border: 1px solid #CBD5E1; font-weight: bold; text-align: center;">${c.challan_no}</td>
            <td style="padding: 8px; border: 1px solid #CBD5E1; font-weight: bold; text-align: center;">${c.vehicle_plate}</td>
            <td style="padding: 8px; border: 1px solid #CBD5E1; font-weight: 600;">${c.party_name}</td>
            <td style="padding: 8px; border: 1px solid #CBD5E1; color: #475569;">${c.site_name || 'N/A'}</td>
            <td style="padding: 8px; border: 1px solid #CBD5E1; text-align: center;">${line?.material_code || 'M25'} Concrete</td>
            <td style="padding: 8px; border: 1px solid #CBD5E1; text-align: right; font-weight: 600;">${(line?.qty || 6).toFixed(1)}</td>
            <td style="padding: 8px; border: 1px solid #CBD5E1; text-align: center;">${line?.unit || 'cum'}</td>
            <td style="padding: 8px; border: 1px solid #CBD5E1; text-align: right;">${((line?.rate_paise || 520000) / 100).toFixed(2)}</td>
            <td style="padding: 8px; border: 1px solid #CBD5E1; text-align: right; font-weight: bold;">${((c.total_paise || 3120000) / 100).toFixed(2)}</td>
            <td style="padding: 8px; border: 1px solid #CBD5E1; text-align: right; color: #475569;">${advance ? (advance.amount_paise / 100).toFixed(2) : '500.00'}</td>
            <td style="padding: 8px; border: 1px solid #CBD5E1; text-align: center; font-weight: bold; background-color: ${statusColor}">${c.status}</td>
            <td style="padding: 8px; border: 1px solid #CBD5E1; font-family: monospace; font-size: 8pt; color: #64748B;">${latestEvent?.hash || 'N/A'}</td>
            <td style="padding: 8px; border: 1px solid #CBD5E1; font-size: 9pt; color: #475569;">Delivery challan. Not a tax invoice. (Rule 55, CGST Rules 2017)</td>
          </tr>
        `;
      })
      .join('');

    const excelHtml = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
      <head>
        <meta http-equiv="Content-Type" content="text/html; charset=utf-8">
        <style>
          body { font-family: Calibri, 'Segoe UI', Arial, sans-serif; font-size: 11pt; }
        </style>
      </head>
      <body>
        <table border="0" cellpadding="0" cellspacing="0" style="width: 100%; border-collapse: collapse;">
          <tr>
            <td colspan="14" style="background-color: #0F172A; color: #FBBF24; font-size: 16pt; font-weight: bold; text-align: center; padding: 14px;">
              Gomti ReadyMix & Aggregates Pvt. Ltd. (गोमती रेडीमिक्स)
            </td>
          </tr>
          <tr>
            <td colspan="14" style="background-color: #1E293B; color: #F8FAFC; font-size: 11pt; text-align: center; padding: 6px;">
              Shaheed Path Facility, Lucknow &bull; Delivery Challan Register
            </td>
          </tr>
          <tr><td colspan="14" style="height: 10px;"></td></tr>
          <thead>
            <tr>
              <th style="background-color: #0F172A; color: #FBBF24; padding: 10px; border: 1px solid #334155;">${colHeaders.date}</th>
              <th style="background-color: #0F172A; color: #FBBF24; padding: 10px; border: 1px solid #334155;">${colHeaders.challanNo}</th>
              <th style="background-color: #0F172A; color: #FBBF24; padding: 10px; border: 1px solid #334155;">${colHeaders.plate}</th>
              <th style="background-color: #0F172A; color: #FBBF24; padding: 10px; border: 1px solid #334155;">${colHeaders.party}</th>
              <th style="background-color: #0F172A; color: #FBBF24; padding: 10px; border: 1px solid #334155;">${colHeaders.site}</th>
              <th style="background-color: #0F172A; color: #FBBF24; padding: 10px; border: 1px solid #334155;">${colHeaders.material}</th>
              <th style="background-color: #0F172A; color: #FBBF24; padding: 10px; border: 1px solid #334155;">${colHeaders.qty}</th>
              <th style="background-color: #0F172A; color: #FBBF24; padding: 10px; border: 1px solid #334155;">${colHeaders.unit}</th>
              <th style="background-color: #0F172A; color: #FBBF24; padding: 10px; border: 1px solid #334155;">${colHeaders.rate}</th>
              <th style="background-color: #0F172A; color: #FBBF24; padding: 10px; border: 1px solid #334155;">${colHeaders.amount}</th>
              <th style="background-color: #0F172A; color: #FBBF24; padding: 10px; border: 1px solid #334155;">${colHeaders.advance}</th>
              <th style="background-color: #0F172A; color: #FBBF24; padding: 10px; border: 1px solid #334155;">${colHeaders.status}</th>
              <th style="background-color: #0F172A; color: #FBBF24; padding: 10px; border: 1px solid #334155;">${colHeaders.hash}</th>
              <th style="background-color: #0F172A; color: #FBBF24; padding: 10px; border: 1px solid #334155;">${colHeaders.statutory}</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml}
          </tbody>
          <tfoot>
            <tr style="background-color: #FEF3C7; font-weight: bold; border-top: 2px solid #D97706; border-bottom: 2px solid #D97706;">
              <td colspan="6" style="padding: 10px; text-align: center; color: #92400E;">TOTAL / कुल योग (${challans.length} Dispatches)</td>
              <td style="padding: 10px; text-align: right; color: #92400E;">${totalVolume.toFixed(1)}</td>
              <td style="padding: 10px; text-align: center; color: #92400E;">cum</td>
              <td style="padding: 10px; text-align: right; color: #92400E;">-</td>
              <td style="padding: 10px; text-align: right; color: #92400E; font-size: 12pt;">₹${(totalPaise / 100).toFixed(2)}</td>
              <td colspan="4" style="padding: 10px; color: #92400E;">Rule 55 CGST Compliant</td>
            </tr>
          </tfoot>
        </table>
      </body>
      </html>
    `;

    return new NextResponse('\uFEFF' + excelHtml, {
      status: 200,
      headers: {
        'Content-Type': 'application/vnd.ms-excel; charset=utf-8',
        'Content-Disposition': 'attachment; filename="pramaan_delivery_challans.xls"',
      },
    });
  }

  // Default Standard Tally CSV (Compatible with unit tests and direct Tally ERP import)
  const isBilingual = lang === 'bilingual';
  const isHi = lang === 'hi';

  const headers = isHi
    ? [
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
      ]
    : isBilingual
    ? [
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
      ]
    : [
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

  // Adding \uFEFF UTF-8 BOM so Excel automatically recognizes UTF-8 characters without garbling
  const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\r\n');

  return new NextResponse(csvContent, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="pramaan_delivery_challans_tally.csv"',
    },
  });
}
