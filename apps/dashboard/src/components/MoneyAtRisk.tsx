// apps/dashboard/src/components/MoneyAtRisk.tsx
import React from 'react';
import { AlertTriangle, Clock, ShieldCheck, Flame, TrendingDown, ArrowUpRight } from 'lucide-react';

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
    <section className={`bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs font-sans ${className}`}>
      {/* 1. Risk Banner Top Tier */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-5 mb-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse" />
            <h2 className="text-xs font-sans font-bold uppercase tracking-wider text-rose-600">
              MONEY AT RISK (जोखिम में फंसी राशि)
            </h2>
          </div>
          <div className="text-3xl sm:text-4xl font-extrabold font-sans tracking-tight text-slate-900 mt-1">
            {formatRupees(totalAtRisk)}
          </div>
          <p className="text-xs text-slate-500 font-sans mt-0.5">
            Total unconfirmed dispatches & active site disputes across Lucknow pilot
          </p>
        </div>

        {/* Verified vs Billable Unacknowledged Stack */}
        <div className="flex flex-wrap gap-2.5">
          <div className="bg-emerald-50 border border-emerald-200/80 px-3.5 py-2 rounded-xl">
            <div className="text-[11px] text-emerald-800 font-semibold uppercase flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>Verified Billable</span>
            </div>
            <div className="text-base font-bold text-emerald-950 mt-0.5">
              {formatRupees(verifiedValue)}
            </div>
          </div>

          <div className="bg-teal-50 border border-teal-200/80 px-3.5 py-2 rounded-xl">
            <div className="text-[11px] text-teal-800 font-semibold uppercase flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-teal-600" />
              <span>Auto-Confirmed (Unacknowledged)</span>
            </div>
            <div className="text-base font-bold text-teal-950 mt-0.5">
              {formatRupees(autoConfirmedValue)}
            </div>
          </div>
        </div>
      </div>

      {/* 2. Stacked Risk Aging Visual Strip */}
      <div className="mb-5">
        <div className="text-xs font-sans font-bold uppercase text-slate-500 mb-2 flex justify-between">
          <span>Unconfirmed Exposure Aging Breakdown</span>
          <span>{totalAtRisk > 0 ? '100% of Exposure' : '0% Risk'}</span>
        </div>

        <div className="h-3 w-full bg-slate-100 rounded-full overflow-hidden flex border border-slate-200">
          {totalAtRisk > 0 ? (
            <>
              {riskUnder2h > 0 && (
                <div
                  style={{ width: `${(riskUnder2h / totalAtRisk) * 100}%` }}
                  className="bg-amber-400 h-full transition-all"
                  title={`<2h (In Transit): ${formatRupees(riskUnder2h)}`}
                />
              )}
              {risk2to24h > 0 && (
                <div
                  style={{ width: `${(risk2to24h / totalAtRisk) * 100}%` }}
                  className="bg-orange-500 h-full transition-all"
                  title={`2-24h (Attention): ${formatRupees(risk2to24h)}`}
                />
              )}
              {riskOver24h > 0 && (
                <div
                  style={{ width: `${(riskOver24h / totalAtRisk) * 100}%` }}
                  className="bg-rose-600 h-full transition-all"
                  title={`>24h (Critical Aged): ${formatRupees(riskOver24h)}`}
                />
              )}
              {totalDisputed > 0 && (
                <div
                  style={{ width: `${(totalDisputed / totalAtRisk) * 100}%` }}
                  className="bg-purple-700 h-full transition-all"
                  title={`Disputed: ${formatRupees(totalDisputed)}`}
                />
              )}
            </>
          ) : (
            <div className="w-full bg-emerald-100 flex items-center justify-center text-[11px] font-sans font-bold text-emerald-800">
              Zero Money at Risk — All Dispatches Verified
            </div>
          )}
        </div>
      </div>

      {/* 3. Aging Buckets & Disputes Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs font-sans">
        {/* Bucket 1: Under 2h */}
        <div className="p-3.5 bg-amber-50/80 border border-amber-200/90 rounded-xl">
          <div className="text-[11px] text-amber-900 font-bold uppercase flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-amber-600" />
            <span>&lt;2 Hours (In Transit)</span>
          </div>
          <div className="text-xl font-bold font-sans text-amber-950 mt-1">{formatRupees(riskUnder2h)}</div>
          <div className="text-[11px] text-amber-800 mt-0.5">Trucks on road</div>
        </div>

        {/* Bucket 2: 2-24h */}
        <div className="p-3.5 bg-orange-50/80 border border-orange-200/90 rounded-xl">
          <div className="text-[11px] text-orange-900 font-bold uppercase flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 text-orange-600" />
            <span>2-24 Hours (Attention)</span>
          </div>
          <div className="text-xl font-bold font-sans text-orange-950 mt-1">{formatRupees(risk2to24h)}</div>
          <div className="text-[11px] text-orange-800 mt-0.5">Unconfirmed by buyer</div>
        </div>

        {/* Bucket 3: Over 24h */}
        <div className="p-3.5 bg-rose-50/80 border border-rose-200/90 rounded-xl">
          <div className="text-[11px] text-rose-900 font-bold uppercase flex items-center gap-1.5">
            <Flame className="w-3.5 h-3.5 text-rose-600" />
            <span>&gt;24 Hours (Critical)</span>
          </div>
          <div className="text-xl font-bold font-sans text-rose-950 mt-1">{formatRupees(riskOver24h)}</div>
          <div className="text-[11px] text-rose-800 mt-0.5">Severe payment risk</div>
        </div>

        {/* Bucket 4: Active Disputes */}
        <div className="p-3.5 bg-purple-50/80 border border-purple-200/90 rounded-xl">
          <div className="text-[11px] text-purple-900 font-bold uppercase flex items-center gap-1.5">
            <TrendingDown className="w-3.5 h-3.5 text-purple-600" />
            <span>Active Disputes</span>
          </div>
          <div className="text-xl font-bold font-sans text-purple-950 mt-1">{formatRupees(totalDisputed)}</div>
          <div className="text-[11px] text-purple-800 mt-0.5">
            {Object.keys(disputesByParty).length} parties disputed
          </div>
        </div>
      </div>

      {/* 4. Disputes by Party List */}
      {Object.keys(disputesByParty).length > 0 && (
        <div className="mt-4 pt-3.5 border-t border-slate-100">
          <div className="text-xs font-sans font-bold uppercase text-rose-700 mb-2">
            Disputed Value by Contractor / Buyer:
          </div>
          <div className="space-y-1.5 text-xs font-sans">
            {Object.entries(disputesByParty).map(([party, d]) => (
              <div
                key={party}
                className="flex justify-between items-center bg-slate-50 px-3 py-2 rounded-xl border border-slate-200"
              >
                <span className="font-semibold text-slate-900">{party}</span>
                <div className="text-right">
                  <span className="text-rose-600 font-bold mr-2">
                    {formatRupees(d.totalPaise)}
                  </span>
                  <span className="text-[11px] text-slate-500">({d.count} dispatches)</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};
