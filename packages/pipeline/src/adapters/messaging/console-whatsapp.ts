// packages/pipeline/src/adapters/messaging/console-whatsapp.ts
import type {
  MessagingProvider,
  WhatsAppMessagePayload,
  WhatsAppSendResult,
} from '../../interfaces.js';

export interface SimulatedWhatsAppMessage {
  id: string;
  payload: WhatsAppMessagePayload;
  timestamp: string;
  status: 'DELIVERED' | 'READ' | 'CONFIRMED' | 'DISPUTED';
}

// Global in-memory thread store for Buyer Simulator
export const simulatedWhatsAppMessages: SimulatedWhatsAppMessage[] = [];

export class ConsoleWhatsApp implements MessagingProvider {
  name = 'ConsoleWhatsApp';

  async sendChallan(payload: WhatsAppMessagePayload): Promise<WhatsAppSendResult> {
    const id = `wa-msg-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`;
    const now = new Date().toISOString();

    const record: SimulatedWhatsAppMessage = {
      id,
      payload,
      timestamp: now,
      status: 'DELIVERED',
    };

    simulatedWhatsAppMessages.unshift(record);

    // Keep last 50 messages in simulator buffer
    if (simulatedWhatsAppMessages.length > 50) {
      simulatedWhatsAppMessages.pop();
    }

    console.log(`[SIMULATED WHATSAPP TO ${payload.toPhone}]`);
    console.log(`Pramaan Delivery Challan #${payload.challanNo}`);
    console.log(`Buyer: ${payload.buyerName} | Vehicle: ${payload.vehiclePlate}`);
    console.log(`Item: ${payload.quantity} ${payload.unit} ${payload.materialSummary}`);
    console.log(`Total: ₹${payload.amountPaise / 100}`);
    console.log(`[Confirm Link]: ${payload.confirmUrl}`);
    console.log(`[Dispute Link]: ${payload.disputeUrl}`);

    return {
      messageId: id,
      status: 'SENT',
      channel: 'CONSOLE_SIMULATOR',
      recipient: payload.toPhone,
      timestamp: now,
    };
  }
}
