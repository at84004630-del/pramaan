// packages/pipeline/src/adapters/messaging/index.ts
import type { MessagingProvider } from '../../interfaces.js';
import { ConsoleWhatsApp } from './console-whatsapp.js';
import { BspWhatsApp } from './bsp-whatsapp.js';

export * from './console-whatsapp.js';
export * from './bsp-whatsapp.js';

export function getMessagingProvider(): MessagingProvider {
  const provider = (process.env.MESSAGING_PROVIDER || 'console').toLowerCase();
  if (provider === 'bsp') {
    return new BspWhatsApp();
  }
  return new ConsoleWhatsApp();
}
