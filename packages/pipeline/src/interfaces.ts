// packages/pipeline/src/interfaces.ts
import type { Vehicle, Party, Site, Material, Driver } from '@pramaan/db';
export type { Vehicle, Party, Site, Material, Driver };

export interface WordTimestamp {
  word: string;
  startMs: number;
  endMs: number;
  confidence?: number;
}

export interface TranscriptResult {
  text: string;
  words: WordTimestamp[];
  language?: string;
  audioDurationMs?: number;
}

export interface SttProvider {
  name: string;
  transcribe(audio: ArrayBuffer | Blob | string, vocabularyHints?: string[]): Promise<TranscriptResult>;
}

export interface ExtractedEntities {
  rawPlate?: string;
  rawMaterial?: string;
  rawQuantity?: number;
  rawUnit?: string;
  rawParty?: string;
  rawSite?: string;
  rawDriver?: string;
  rawAdvanceBhatta?: number;
  correctionsDetected: string[];
}

export interface ExtractionProvider {
  name: string;
  extract(transcript: string, context: YardContext): Promise<ExtractedEntities>;
}

export interface WhatsAppMessagePayload {
  toPhone: string;
  challanNo: string;
  buyerName: string;
  vehiclePlate: string;
  materialSummary: string;
  quantity: number;
  unit: string;
  amountPaise: number;
  pdfUrl?: string;
  imageUrl?: string;
  confirmUrl: string;
  disputeUrl: string;
}

export interface WhatsAppSendResult {
  messageId: string;
  status: 'SENT' | 'FAILED';
  channel: 'CONSOLE_SIMULATOR' | 'BSP_API';
  recipient: string;
  timestamp: string;
  error?: string;
}

export interface MessagingProvider {
  name: string;
  sendChallan(payload: WhatsAppMessagePayload): Promise<WhatsAppSendResult>;
}

export interface TtsProvider {
  name: string;
  synthesize(text: string, lang?: string): Promise<{ audioUrl?: string; speechText: string }>;
}

export interface YardContext {
  yardId: string;
  yardName: string;
  vehicles: Vehicle[];
  parties: Party[];
  sites: Site[];
  materials: Material[];
  drivers: Driver[];
}

export type OverrideReasonCode =
  | 'DENSE_MIX'
  | 'WEIGHBRIDGE_VARIANCE'
  | 'AUTHORIZED_SPILL'
  | 'CUSTOMER_REQUEST'
  | 'EMERGENCY_DISPATCH'
  | 'OWNER_SPECIAL_RATE';

export interface ValidationWarning {
  field: 'vehicle' | 'quantity' | 'party' | 'site' | 'material' | 'rate' | 'driver' | 'duplicate';
  severity: 'WARNING' | 'SOFT_BLOCK' | 'INFO';
  code: string;
  message: string;
  messageHi: string;
  requiresReason?: boolean;
}

export interface ResolvedEntities {
  vehicle?: Vehicle;
  party?: Party;
  site?: Site;
  material?: Material;
  driver?: Driver;
  quantity?: number;
  unit?: string;
  ratePaise?: number;
  totalPaise?: number;
  driverAdvancePaise?: number;
}

export interface FieldProvenance {
  field: string;
  value: any;
  confidence: number;
  startMs?: number;
  endMs?: number;
  matchedText?: string;
}

export interface PipelineDraft {
  resolved: ResolvedEntities;
  raw: ExtractedEntities;
  transcript: TranscriptResult;
  provenance: Record<string, FieldProvenance>;
  warnings: ValidationWarning[];
  candidateSites?: Site[];
  readyToApprove: boolean;
  needsOverride: boolean;
  needsSiteDisambiguation: boolean;
}
