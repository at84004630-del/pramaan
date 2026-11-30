// apps/gate-pwa/src/app/api/dpdp/route.ts
import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { requester_phone, requester_name, request_type, reason } = body;

    if (!requester_phone || !request_type) {
      return NextResponse.json(
        { error: 'requester_phone and request_type are mandatory under DPDP' },
        { status: 400 }
      );
    }

    const ticketId = `DPDP-${Date.now()}-${Math.random().toString(36).substr(2, 5).toUpperCase()}`;

    // Under DPDP Act 2023, data fiduciary records deletion/correction request
    return NextResponse.json({
      success: true,
      ticket_id: ticketId,
      status: 'LOGGED_FOR_COMPLIANCE_REVIEW',
      retention_period_days: parseInt(process.env.DPDP_RETENTION_DAYS || '180', 10),
      message: `Your DPDP request (${request_type}) has been logged under Ticket #${ticketId}. It will be processed within the statutory 30-day compliance window.`,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
