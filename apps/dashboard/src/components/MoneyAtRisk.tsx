// apps/dashboard/src/components/MoneyAtRisk.tsx
import React from 'react';
import { AlertTriangle, Clock, ShieldCheck, Flame, TrendingDown } from 'lucide-react';

export interface MoneyAtRiskProps {
  challans: any[];
  className?: string;
}

export const MoneyAtRisk: React.FC<MoneyAtRiskProps> = ({ challans, className = '' }) => {
  const now = Date.now();

  let riskUnder2h = 0;
  let risk2to24h = 0;
  let riskOver24h = 0;
  let totalDisputed = 0;
  let autoConfirmedValue = 0;
  let verifiedValue = 0;

  const disputesByParty: Record<string, { count: number; totalPaise: number }> = {};

  challans.forEach((c) => {
    const ageHours = (now - new Date(c.created_at).getTime()) / (1000 * 60 * 60);

    if (c.status === 'SENT' || c.status === 'DRAFT') {
      if (ageHours < 2) {
        riskUnder2h += c.total_paise;
      } else if (ageHours < 24) {
        risk2to24h += c.total_paise;
      } else {
        riskOver24h += c.total_paise;
      }
    } else if (c.status === 'DISPUTED') {
      totalDisputed += c.total_paise;
      const party = c.party_name || 'Unknown Buyer';
      if (!disputesByParty[party]) {
        disputesByParty[party] = { count: 0, totalPaise: 0 };
      }
      disputesByParty[party].count += 1;
      disputesByParty[party].totalPaise += c.total_paise;
    } else if (c.status === 'AUTO_CONFIRMED') {
      // Must remain a SEPARATE bucket: Billable, unacknowledged
      autoConfirmedValue += c.total_paise;
    } else if (c.status === 'CONFIRMED' || c.status === 'RESOLVED') {
      verifiedValue += c.total_paise;
    }
  });

  const totalAtRisk = riskUnder2h + risk2to24h + riskOver24h + totalDisputed;

  const formatRupees = (paise: number) => {
    return '₹' + (paise / 100).toLocaleString('en-IN');
  };

  return (
    <div className={`bg-white border-2 border-[#111315] rounded-sm p-4 sm:p-5 shadow-sm font-sans ${className}`}>
      {/* Risk Banner Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-dashed border-[#111315]/20 pb-4 mb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-[#DC2626] animate-pulse" />
            <h2 className="text-xs font-mono font-black uppercase tracking-wider text-[#DC2626]">
              MONEY AT RISK (जोखिम में फंसी राशि)
            </h2>
          </div>
          <div className="text-3xl sm:text-4xl font-black font-mono tracking-tight text-[#111315] mt-1">
            {formatRupees(totalAtRisk)}
          </div>
          <div className="text-xs text-[#48525B] font-mono mt-0.5">
            Total unconfirmed dispatches & active site disputes
          </div>
        </div>

        {/* Verified vs Billable Unacknowledged Stack */}
        <div className="flex flex-wrap gap-2 text-xs font-mono">
          <div className="bg-[#059669]/10 border border-[#059669] p-2.5 rounded">
            <div className="text-[10px] text-[#059669] font-bold uppercase flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" /> VERIFIED BILLABLE
            </div>
            <div className="text-base font-black text-[#059669] mt-0.5">
              {formatRupees(verifiedValue)}
            </div>
          </div>

          <div className="bg-[#0D9488]/10 border border-[#0D9488] p-2.5 rounded">
            <div className="text-[10px] text-[#0D9488] font-bold uppercase flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" /> AUTO-CONFIRMED (UNACKNOWLEDGED)
            </div>
            <div className="text-base font-black text-[#0D9488] mt-0.5">
              {formatRupees(autoConfirmedValue)}
            </div>
          </div>
        </div>
      </div>

      {/* Stacked Risk Aging Visual Strip */}
      <div className="mb-4">
        <div className="text-[11px] font-mono font-bold uppercase text-[#48525B] mb-2 flex justify-between">
          <span>Unconfirmed Exposure Aging</span>
          <span>{totalAtRisk > 0 ? '100% of Exposure' : '0% Exposure'}</span>
        </div>

        <div className="h-6 w-full bg-gray-100 rounded-sm overflow-hidden flex border border-[#111315]">
          {totalAtRisk > 0 ? (
            <>
              {riskUnder2h > 0 && (
                <div
                  style={{ width: `${(riskUnder2h / totalAtRisk) * 100}%` }}
                  className="bg-[#FBBF24] h-full"
                  title={`<2h (In Transit): ${formatRupees(riskUnder2h)}`}
                />
              )}
              {risk2to24h > 0 && (
                <div
                  style={{ width: `${(risk2to24h / totalAtRisk) * 100}%` }}
                  className="bg-[#F97316] h-full"
                  title={`2-24h (Attention): ${formatRupees(risk2to24h)}`}
                />
              )}
              {riskOver24h > 0 && (
                <div
                  style={{ width: `${(riskOver24h / totalAtRisk) * 100}%` }}
                  className="bg-[#DC2626] h-full"
                  title={`>24h (Critical Aged): ${formatRupees(riskOver24h)}`}
                />
              )}
              {totalDisputed > 0 && (
                <div
                  style={{ width: `${(totalDisputed / totalAtRisk) * 100}%` }}
                  className="bg-[#7F1D1D] h-full"
                  title={`Disputed: ${formatRupees(totalDisputed)}`}
                />
              )}
            </>
          ) : (
            <div className="w-full bg-[#059669]/20 flex items-center justify-center text-[10px] font-mono text-[#059669]">
              Zero Money at Risk
            </div>
          )}
        </div>
      </div>

      {/* 3 Aging Buckets & Disputes Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs font-mono">
        <div className="p-3 bg-[#FEF3C7] border border-[#F59E0B] rounded">
          <div className="text-[10px] text-[#92400E] font-bold uppercase flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" /> &lt;2 HOURS (IN TRANSIT)
          </div>
          <div className="text-lg font-black text-[#78350F] mt-1">{formatRupees(riskUnder2h)}</div>
          <div className="text-[10px] text-[#92400E] mt-0.5">Trucks on road</div>
        </div>

        <div className="p-3 bg-[#FFEDD5] border border-[#F97316] rounded">
          <div className="text-[10px] text-[#9A3412] font-bold uppercase flex items-center gap-1">
            <AlertTriangle className="w-3.5 h-3.5" /> 2-24 HOURS (ATTENTION)
          </div>
          <div className="text-lg font-black text-[#7C2D12] mt-1">{formatRupees(risk2to24h)}</div>
          <div className="text-[10px] text-[#9A3412] mt-0.5">Unconfirmed by buyer</div>
        </div>

        <div className="p-3 bg-[#FEE2E2] border border-[#DC2626] rounded">
          <div className="text-[10px] text-[#991B1B] font-bold uppercase flex items-center gap-1">
            <Flame className="w-3.5 h-3.5" /> &gt;24 HOURS (CRITICAL)
          </div>
          <div className="text-lg font-black text-[#7F1D1D] mt-1">{formatRupees(riskOver24h)}</div>
          <div className="text-[10px] text-[#991B1B] mt-0.5">Severe payment risk</div>
        </div>

        <div className="p-3 bg-[#F3E8FF] border border-[#9333EA] rounded">
          <div className="text-[10px] text-[#6B21A8] font-bold uppercase flex items-center gap-1">
            <TrendingDown className="w-3.5 h-3.5" /> ACTIVE DISPUTES
          </div>
          <div className="text-lg font-black text-[#581C87] mt-1">{formatRupees(totalDisputed)}</div>
          <div className="text-[10px] text-[#6B21A8] mt-0.5">
            {Object.keys(disputesByParty).length} parties disputed
          </div>
        </div>
      </div>

      {/* Disputes by Party List */}
      {Object.keys(disputesByParty).length > 0 && (
        <div className="mt-4 pt-3 border-t border-gray-200">
          <div className="text-[11px] font-mono font-bold uppercase text-[#7F1D1D] mb-1.5">
            Disputed Value by Contractor / Buyer:
          </div>
          <div className="space-y-1 text-xs">
            {Object.entries(disputesByParty).map(([party, d]) => (
              <div
                key={party}
                className="flex justify-between items-center bg-gray-50 p-2 rounded border"
              >
                <span className="font-semibold text-[#111315]">{party}</span>
                <div className="font-mono text-right">
                  <span className="text-[#DC2626] font-bold mr-2">
                    {formatRupees(d.totalPaise)}
                  </span>
                  <span className="text-[10px] text-[#48525B]">({d.count} dispatches)</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
