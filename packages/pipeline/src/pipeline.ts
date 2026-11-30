// packages/pipeline/src/pipeline.ts
// Core voice-to-challan deterministic pipeline
import type {
  YardContext,
  PipelineDraft,
  TranscriptResult,
  FieldProvenance,
  ResolvedEntities,
} from './interfaces.js';
import { getSttProvider } from './adapters/stt/index.js';
import { getExtractionProvider } from './adapters/extraction/index.js';
import { validateDraftChallan } from './validator.js';
import { findBestMatch } from './fuzzy.js';
import { snapPlateToYardFleet } from './normalizers/plates.js';

export interface PipelineOptions {
  sttAudioInput?: ArrayBuffer | Blob | string;
  directTranscript?: string;
  recentChallans?: Array<{
    vehiclePlate: string;
    partyName: string;
    quantity: number;
    createdAt: string;
  }>;
}

/**
 * Finds the word timestamps matching a substring in the transcript
 */
export function findFieldTimestamps(
  needle: string | number | undefined,
  transcript: TranscriptResult
): { startMs?: number; endMs?: number } {
  if (needle === undefined || needle === null || !transcript.words || transcript.words.length === 0) {
    return {};
  }

  const str = needle.toString().toLowerCase().trim();
  const searchTokens = str.split(/\s+/).filter(Boolean);

  for (let i = 0; i < transcript.words.length; i++) {
    const word = transcript.words[i].word.toLowerCase();
    if (word.includes(searchTokens[0]) || searchTokens[0].includes(word)) {
      const startMs = transcript.words[i].startMs;
      const lastTokenIdx = Math.min(transcript.words.length - 1, i + searchTokens.length - 1);
      const endMs = transcript.words[lastTokenIdx].endMs;
      return { startMs, endMs };
    }
  }

  return {};
}

export async function processDispatchVoice(
  context: YardContext,
  options: PipelineOptions
): Promise<PipelineDraft> {
  // 1. Transcribe voice audio
  const stt = getSttProvider();
  let transcript: TranscriptResult;

  if (options.directTranscript) {
    transcript = await stt.transcribe(options.directTranscript);
  } else if (options.sttAudioInput) {
    transcript = await stt.transcribe(options.sttAudioInput);
  } else {
    // Fallback default fixture
    transcript = await stt.transcribe('scenario_a');
  }

  // 2. Extract structured entities
  const extractor = getExtractionProvider();
  const raw = await extractor.extract(transcript.text, context);

  // 3. Resolve entities against yard context
  const resolved: ResolvedEntities = {};

  // Resolve Vehicle: first check yard fleet snap (supports 4-digit terminal, Hindi phonetics)
  const plateSnap = snapPlateToYardFleet(transcript.text, context.vehicles);
  if (plateSnap.matchedVehicle) {
    resolved.vehicle = plateSnap.matchedVehicle;
  } else if (raw.rawPlate) {
    const compactRaw = raw.rawPlate.replace(/[^A-Z0-9]/gi, '').toUpperCase();
    const vehicle = context.vehicles.find(
      (v) => v.plate.replace(/[^A-Z0-9]/gi, '').toUpperCase() === compactRaw
    );
    if (vehicle) {
      resolved.vehicle = vehicle;
    } else {
      // Dynamic vehicle creation so spoken plate is never lost
      resolved.vehicle = {
        id: `v-custom-${Date.now()}`,
        yard_id: context.yardId,
        plate: raw.rawPlate,
        type: 'MIXER',
        max_capacity: 6.0,
        unit: 'cum',
        created_at: new Date().toISOString(),
      };
    }
  }

  // Resolve Party
  if (raw.rawParty) {
    const partyMatch = findBestMatch(raw.rawParty, context.parties, (p) => p.name, 0.55);
    if (partyMatch) {
      resolved.party = partyMatch.item;
    } else {
      // Custom spoken party
      resolved.party = {
        id: `p-custom-${Date.now()}`,
        yard_id: context.yardId,
        name: raw.rawParty,
        phone: '+919876543210',
        credit_limit_paise: 50000000,
        auto_confirm_window_hours: 4,
        created_at: new Date().toISOString(),
      };
    }
  }

  // Resolve Site
  if (raw.rawSite) {
    const siteMatch = findBestMatch(raw.rawSite, context.sites, (s) => s.name, 0.55);
    if (siteMatch) {
      resolved.site = siteMatch.item;
    } else if (resolved.party) {
      resolved.site = {
        id: `s-custom-${Date.now()}`,
        yard_id: context.yardId,
        party_id: resolved.party.id,
        name: raw.rawSite,
        address: `${raw.rawSite}, Lucknow`,
        created_at: new Date().toISOString(),
      };
    }
  } else if (resolved.party) {
    const sitesForParty = context.sites.filter((s) => s.party_id === resolved.party!.id);
    if (sitesForParty.length === 1) {
      resolved.site = sitesForParty[0];
    } else if (sitesForParty.length > 1) {
      resolved.site = sitesForParty[0];
    }
  }

  // Resolve Material
  if (raw.rawMaterial) {
    const materialMatch = findBestMatch(
      raw.rawMaterial,
      context.materials,
      (m) => `${m.code} ${m.name}`,
      0.55
    );
    if (materialMatch) {
      resolved.material = materialMatch.item;
    } else {
      const isSteel = /tmt|steel|saria|rebar/i.test(raw.rawMaterial);
      resolved.material = {
        id: `m-custom-${Date.now()}`,
        yard_id: context.yardId,
        code: raw.rawMaterial,
        name: isSteel ? '12mm TMT Rebar' : `${raw.rawMaterial} Ready-Mix`,
        unit: isSteel ? 'ton' : 'cum',
        default_rate_paise: isSteel ? 6500000 : 520000,
        created_at: new Date().toISOString(),
      };
    }
  }

  // Resolve Driver
  if (raw.rawDriver) {
    const driverMatch = findBestMatch(raw.rawDriver, context.drivers, (d) => d.name, 0.6);
    if (driverMatch) {
      resolved.driver = driverMatch.item;
    } else {
      resolved.driver = {
        id: `d-custom-${Date.now()}`,
        yard_id: context.yardId,
        name: raw.rawDriver,
        phone: '+919988776655',
        license_no: 'UP3220180012345',
        active: true,
        created_at: new Date().toISOString(),
      };
    }
  }

  // Resolve Quantity & Unit
  if (raw.rawQuantity !== undefined) {
    resolved.quantity = raw.rawQuantity;
    resolved.unit = raw.rawUnit || resolved.material?.unit || resolved.vehicle?.unit || 'cum';
  } else if (resolved.vehicle) {
    resolved.quantity = resolved.vehicle.max_capacity;
    resolved.unit = resolved.vehicle.unit;
  }

  // Commercial Calculation
  if (resolved.material && resolved.quantity) {
    resolved.ratePaise = resolved.material.default_rate_paise;
    resolved.totalPaise = Math.round(resolved.quantity * resolved.ratePaise);
  }

  // Driver Advance
  if (raw.rawAdvanceBhatta !== undefined) {
    resolved.driverAdvancePaise = raw.rawAdvanceBhatta * 100; // Rs to paise
  }

  // 4. Validate and check soft blocks / disambiguations
  const validation = validateDraftChallan(resolved, context, options.recentChallans || []);

  // 5. Build Audio-to-Field Provenance Map
  const provenance: Record<string, FieldProvenance> = {};

  if (resolved.vehicle) {
    const ts = findFieldTimestamps(raw.rawPlate, transcript);
    provenance.vehicle = {
      field: 'vehicle',
      value: resolved.vehicle.plate,
      confidence: 0.98,
      startMs: ts.startMs,
      endMs: ts.endMs,
      matchedText: raw.rawPlate,
    };
  }

  if (resolved.party) {
    const ts = findFieldTimestamps(raw.rawParty, transcript);
    provenance.party = {
      field: 'party',
      value: resolved.party.name,
      confidence: 0.95,
      startMs: ts.startMs,
      endMs: ts.endMs,
      matchedText: raw.rawParty,
    };
  }

  if (resolved.quantity) {
    const ts = findFieldTimestamps(resolved.quantity, transcript);
    provenance.quantity = {
      field: 'quantity',
      value: resolved.quantity,
      confidence: 0.99,
      startMs: ts.startMs,
      endMs: ts.endMs,
      matchedText: `${resolved.quantity} ${resolved.unit}`,
    };
  }

  if (resolved.material) {
    const ts = findFieldTimestamps(raw.rawMaterial, transcript);
    provenance.material = {
      field: 'material',
      value: resolved.material.code,
      confidence: 0.96,
      startMs: ts.startMs,
      endMs: ts.endMs,
      matchedText: raw.rawMaterial,
    };
  }

  return {
    resolved,
    raw,
    transcript,
    provenance,
    warnings: validation.warnings,
    candidateSites: validation.candidateSites,
    readyToApprove: validation.readyToApprove,
    needsOverride: validation.needsOverride,
    needsSiteDisambiguation: validation.needsSiteDisambiguation,
  };
}
