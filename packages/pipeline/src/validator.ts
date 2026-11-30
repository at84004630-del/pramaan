// packages/pipeline/src/validator.ts
// Deterministic business rules, soft blocks, and site disambiguation
import type {
  YardContext,
  ResolvedEntities,
  ValidationWarning,
  Site,
} from './interfaces.js';

export function validateDraftChallan(
  resolved: ResolvedEntities,
  context: YardContext,
  recentChallans: Array<{ vehiclePlate: string; partyName: string; quantity: number; createdAt: string }> = []
): {
  warnings: ValidationWarning[];
  candidateSites?: Site[];
  needsOverride: boolean;
  needsSiteDisambiguation: boolean;
  readyToApprove: boolean;
} {
  const warnings: ValidationWarning[] = [];
  let needsOverride = false;
  let needsSiteDisambiguation = false;
  let candidateSites: Site[] | undefined;

  // 1. Vehicle Fleet Match
  if (!resolved.vehicle) {
    warnings.push({
      field: 'vehicle',
      severity: 'WARNING',
      code: 'UNREGISTERED_VEHICLE',
      message: 'Vehicle is not registered in the yard fleet.',
      messageHi: 'वाहन यार्ड बेड़े में पंजीकृत नहीं है।',
    });
  }

  // 2. Capacity Soft Block
  if (resolved.vehicle && resolved.quantity) {
    if (resolved.quantity > resolved.vehicle.max_capacity) {
      needsOverride = true;
      warnings.push({
        field: 'quantity',
        severity: 'SOFT_BLOCK',
        code: 'CAPACITY_EXCEEDED',
        message: `Quantity (${resolved.quantity} ${resolved.unit}) exceeds vehicle capacity (${resolved.vehicle.max_capacity} ${resolved.vehicle.unit}). Reason code required to override.`,
        messageHi: `मात्रा (${resolved.quantity} ${resolved.unit}) गाड़ी की क्षमता (${resolved.vehicle.max_capacity} ${resolved.vehicle.unit}) से अधिक है। ओवरराइड कारण आवश्यक है।`,
        requiresReason: true,
      });
    }
  }

  // 3. Site Disambiguation
  if (resolved.party) {
    const partySites = context.sites.filter((s) => s.party_id === resolved.party!.id);
    if (!resolved.site) {
      if (partySites.length > 0) {
        needsSiteDisambiguation = true;
        candidateSites = partySites;
        warnings.push({
          field: 'site',
          severity: 'WARNING',
          code: 'SITE_MISSING_DISAMBIGUATION',
          message: `Delivery site missing. ${resolved.party.name} has ${partySites.length} registered sites. Select one.`,
          messageHi: `डिलीवरी साइट गायब है। ${resolved.party.name} की ${partySites.length} साइटें हैं। एक चुनें।`,
        });
      }
    }
  }

  // 4. Duplicate Detection (within 10-minute window)
  if (resolved.vehicle && resolved.party && resolved.quantity) {
    const tenMinAgo = new Date(Date.now() - 10 * 60 * 1000).toISOString();
    const duplicate = recentChallans.find((c) => {
      return (
        c.vehiclePlate === resolved.vehicle?.plate &&
        c.partyName === resolved.party?.name &&
        c.quantity === resolved.quantity &&
        c.createdAt >= tenMinAgo
      );
    });

    if (duplicate) {
      warnings.push({
        field: 'duplicate',
        severity: 'WARNING',
        code: 'POSSIBLE_DUPLICATE_CHALLAN',
        message: `Duplicate dispatch detected! Identical plate (${resolved.vehicle.plate}) and quantity (${resolved.quantity}) dispatched recently.`,
        messageHi: `डुप्लिकेट डिस्पैच चेतावनी! समान गाड़ी और मात्रा हाल ही में डिस्पैच की गई है।`,
      });
    }
  }

  // 5. Credit Limit Warning
  if (resolved.party && resolved.totalPaise) {
    if (resolved.totalPaise > resolved.party.credit_limit_paise) {
      warnings.push({
        field: 'party',
        severity: 'WARNING',
        code: 'CREDIT_LIMIT_EXCEEDED',
        message: `Challan value (₹${resolved.totalPaise / 100}) exceeds party credit limit (₹${resolved.party.credit_limit_paise / 100}).`,
        messageHi: `पर्ची की राशि खरीदार की क्रेडिट सीमा से अधिक है।`,
      });
    }
  }

  // 6. Rate Sanity Check (>15% variance from default rate)
  if (resolved.material && resolved.ratePaise) {
    const defaultRate = resolved.material.default_rate_paise;
    const variance = Math.abs(resolved.ratePaise - defaultRate) / defaultRate;
    if (variance > 0.15) {
      warnings.push({
        field: 'rate',
        severity: 'WARNING',
        code: 'RATE_SANITY_VARIANCE',
        message: `Dispatched rate deviates ${(variance * 100).toFixed(0)}% from standard grade rate card.`,
        messageHi: `दर मानक रेट कार्ड से ${(variance * 100).toFixed(0)}% भिन्न है।`,
      });
    }
  }

  // 7. Ready to approve calculation
  // A challan is ready to approve if:
  // - Vehicle, Party, Material, Quantity exist
  // - No unresolved site ambiguity
  // - If capacity is exceeded, user must supply override
  const hasCoreFields = !!(
    resolved.vehicle &&
    resolved.party &&
    resolved.material &&
    resolved.quantity &&
    resolved.quantity > 0
  );

  const readyToApprove = hasCoreFields && !needsSiteDisambiguation;

  return {
    warnings,
    candidateSites,
    needsOverride,
    needsSiteDisambiguation,
    readyToApprove,
  };
}
