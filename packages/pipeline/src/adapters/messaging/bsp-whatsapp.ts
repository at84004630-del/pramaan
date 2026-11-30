// packages/pipeline/src/adapters/messaging/bsp-whatsapp.ts
import type {
  MessagingProvider,
  WhatsAppMessagePayload,
  WhatsAppSendResult,
} from '../../interfaces.js';

export class BspWhatsApp implements MessagingProvider {
  name = 'BspWhatsApp';
  private apiKey: string;
  private phoneNumberId: string;

  constructor() {
    this.apiKey = process.env.WHATSAPP_API_KEY || '';
    this.phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID || '';
  }

  async sendChallan(payload: WhatsAppMessagePayload): Promise<WhatsAppSendResult> {
    if (!this.apiKey || !this.phoneNumberId) {
      throw new Error(
        'BspWhatsApp error: WHATSAPP_API_KEY or WHATSAPP_PHONE_NUMBER_ID not set. Please configure in .env or switch to MESSAGING_PROVIDER=console.'
      );
    }

    try {
      const response = await fetch(
        `https://graph.facebook.com/v21.0/${this.phoneNumberId}/messages`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            messaging_product: 'whatsapp',
            recipient_type: 'individual',
            to: payload.toPhone.replace(/[^0-9]/g, ''),
            type: 'interactive',
            interactive: {
              type: 'button',
              body: {
                text: `*Pramaan Delivery Challan #${payload.challanNo}*\n\nBuyer: ${payload.buyerName}\nVehicle: ${payload.vehiclePlate}\nMaterial: ${payload.quantity} ${payload.unit} ${payload.materialSummary}\nTotal: ₹${payload.amountPaise / 100}\n\nDelivery challan. Not a tax invoice.`,
              },
              action: {
                buttons: [
                  {
                    type: 'reply',
                    reply: {
                      id: `CONFIRM_${payload.challanNo}`,
                      title: '✅ Confirm Delivery',
                    },
                  },
                  {
                    type: 'reply',
                    reply: {
                      id: `DISPUTE_${payload.challanNo}`,
                      title: '⚠️ Report Short/Issue',
                    },
                  },
                ],
              },
            },
          }),
        }
      );

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error?.message || `HTTP ${response.status}`);
      }

      return {
        messageId: data.messages?.[0]?.id || `wa-real-${Date.now()}`,
        status: 'SENT',
        channel: 'BSP_API',
        recipient: payload.toPhone,
        timestamp: new Date().toISOString(),
      };
    } catch (err: any) {
      return {
        messageId: `failed-${Date.now()}`,
        status: 'FAILED',
        channel: 'BSP_API',
        recipient: payload.toPhone,
        timestamp: new Date().toISOString(),
        error: err.message,
      };
    }
  }
}
