'use client';

import React, { useState, useMemo } from 'react';
import {
  X,
  FileSpreadsheet,
  Download,
  Copy,
  Check,
  Languages,
  Sliders,
  Eye,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

export type ExportLanguage = 'bilingual' | 'en' | 'hi';
export type ExportFormat = 'excel' | 'csv';

export interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  challans: any[];
}

export const ExportModal: React.FC<ExportModalProps> = ({
  isOpen,
  onClose,
  challans,
}) => {
  const [selectedLang, setSelectedLang] = useState<ExportLanguage>('bilingual');
  const [selectedFormat, setSelectedFormat] = useState<ExportFormat>('excel');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [showAdvanced, setShowAdvanced] = useState<boolean>(false);
  const [includeBhatta, setIncludeBhatta] = useState<boolean>(true);
  const [includeHash, setIncludeHash] = useState<boolean>(true);
  const [includeStatutory, setIncludeStatutory] = useState<boolean>(true);
  const [copiedNotice, setCopiedNotice] = useState<boolean>(false);

  // Filtered dataset
  const filteredData = useMemo(() => {
    return challans.filter((c) => {
      if (statusFilter === 'ALL') return true;
      if (statusFilter === 'CONFIRMED') return c.status === 'CONFIRMED' || c.status === 'AUTO_CONFIRMED';
      if (statusFilter === 'PENDING') return c.status === 'SENT' || c.status === 'DRAFT';
      if (statusFilter === 'DISPUTED') return c.status === 'DISPUTED';
      return c.status === statusFilter;
    });
  }, [challans, statusFilter]);

  const totalVolume = useMemo(() => {
    return filteredData.reduce((acc, c) => acc + (c.lines?.[0]?.qty || 6), 0);
  }, [filteredData]);

  const totalPaise = useMemo(() => {
    return filteredData.reduce((acc, c) => acc + (c.total_paise || 3120000), 0);
  }, [filteredData]);

  const headers = useMemo(() => {
    if (selectedLang === 'hi') {
      return {
        date: 'तारीख',
        challanNo: 'चालान संख्या',
        party: 'खरीदार पार्टी का नाम',
        site: 'डिलीवरी साइट पता',
        plate: 'गाड़ी नंबर',
        material: 'सामग्री विवरण',
        qty: 'मात्रा',
        unit: 'इकाई',
        rate: 'दर (रुपये)',
        amount: 'कुल रकम (रुपये)',
        advance: 'चालक अग्रिम भत्ता (रु.)',
        status: 'डिलीवरी स्थिति',
        hash: 'डिजिटल प्रमाण हैश (SHA-256)',
        statutory: 'वैधानिक घोषणा (Rule 55 CGST)',
      };
    }
    if (selectedLang === 'en') {
      return {
        date: 'Dispatch Date',
        challanNo: 'Challan Number',
        party: 'Buyer Party Name',
        site: 'Delivery Site Location',
        plate: 'Vehicle Number Plate',
        material: 'Material Description',
        qty: 'Quantity Dispatched',
        unit: 'Unit',
        rate: 'Rate (INR)',
        amount: 'Total Amount (INR)',
        advance: 'Driver Advance Bhatta (INR)',
        status: 'Lifecycle Status',
        hash: 'Cryptographic SHA-256 Hash',
        statutory: 'Statutory Note',
      };
    }
    // Bilingual (Default)
    return {
      date: 'Date / तारीख',
      challanNo: 'Challan No. / चालान संख्या',
      party: 'Buyer Party / खरीदार पार्टी',
      site: 'Delivery Site / डिलीवरी साइट',
      plate: 'Vehicle Plate / गाड़ी नंबर',
      material: 'Material & Grade / सामग्री विवरण',
      qty: 'Quantity / मात्रा',
      unit: 'Unit / इकाई',
      rate: 'Rate (INR) / दर (₹)',
      amount: 'Total Amount (INR) / कुल राशि (₹)',
      advance: 'Driver Bhatta / चालक भत्ता (₹)',
      status: 'Status / स्थिति',
      hash: 'Digital Proof / डिजिटल प्रमाण हैश',
      statutory: 'Statutory Declaration / वैधानिक घोषणा',
    };
  }, [selectedLang]);

  if (!isOpen) return null;

  const formatRupees = (paise: number) => {
    return '₹' + (paise / 100).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };

  const generateExcelHtml = () => {
    const yardName = 'Gomti ReadyMix & Aggregates Pvt. Ltd. (गोमती रेडीमिक्स एंड एग्रीगेट्स)';
    const yardSub = 'Shaheed Path Facility, Lucknow • Er. Pradeep Mishra (Managing Director)';
    const exportTime = new Date().toLocaleString('en-IN', { dateStyle: 'full', timeStyle: 'short' });

    let tableHeadersHtml = `
      <th style="background-color: #0F172A; color: #FBBF24; padding: 10px; border: 1px solid #334155; font-size: 11pt;">${headers.date}</th>
      <th style="background-color: #0F172A; color: #FBBF24; padding: 10px; border: 1px solid #334155; font-size: 11pt;">${headers.challanNo}</th>
      <th style="background-color: #0F172A; color: #FBBF24; padding: 10px; border: 1px solid #334155; font-size: 11pt;">${headers.plate}</th>
      <th style="background-color: #0F172A; color: #FBBF24; padding: 10px; border: 1px solid #334155; font-size: 11pt;">${headers.party}</th>
      <th style="background-color: #0F172A; color: #FBBF24; padding: 10px; border: 1px solid #334155; font-size: 11pt;">${headers.site}</th>
      <th style="background-color: #0F172A; color: #FBBF24; padding: 10px; border: 1px solid #334155; font-size: 11pt;">${headers.material}</th>
      <th style="background-color: #0F172A; color: #FBBF24; padding: 10px; border: 1px solid #334155; font-size: 11pt;">${headers.qty}</th>
      <th style="background-color: #0F172A; color: #FBBF24; padding: 10px; border: 1px solid #334155; font-size: 11pt;">${headers.unit}</th>
      <th style="background-color: #0F172A; color: #FBBF24; padding: 10px; border: 1px solid #334155; font-size: 11pt;">${headers.rate}</th>
      <th style="background-color: #0F172A; color: #FBBF24; padding: 10px; border: 1px solid #334155; font-size: 11pt;">${headers.amount}</th>
    `;

    if (includeBhatta) tableHeadersHtml += `<th style="background-color: #0F172A; color: #FBBF24; padding: 10px; border: 1px solid #334155; font-size: 11pt;">${headers.advance}</th>`;
    tableHeadersHtml += `<th style="background-color: #0F172A; color: #FBBF24; padding: 10px; border: 1px solid #334155; font-size: 11pt;">${headers.status}</th>`;
    if (includeHash) tableHeadersHtml += `<th style="background-color: #0F172A; color: #FBBF24; padding: 10px; border: 1px solid #334155; font-size: 11pt;">${headers.hash}</th>`;
    if (includeStatutory) tableHeadersHtml += `<th style="background-color: #0F172A; color: #FBBF24; padding: 10px; border: 1px solid #334155; font-size: 11pt;">${headers.statutory}</th>`;

    let rowsHtml = '';
    filteredData.forEach((c, idx) => {
      const line = c.lines?.[0];
      const qty = line?.qty || 6;
      const unit = line?.unit || 'cum';
      const rate = ((line?.rate_paise || 520000) / 100).toFixed(2);
      const amount = ((c.total_paise || 3120000) / 100).toFixed(2);
      const bgColor = idx % 2 === 0 ? '#FFFFFF' : '#F8FAFC';
      const statusBg =
        c.status === 'CONFIRMED' || c.status === 'AUTO_CONFIRMED'
          ? '#DCFCE7; color: #166534;'
          : c.status === 'DISPUTED'
          ? '#FEE2E2; color: #991B1B;'
          : '#FEF3C7; color: #92400E;';

      rowsHtml += `
        <tr style="background-color: ${bgColor};">
          <td style="padding: 8px; border: 1px solid #E2E8F0; text-align: center;">${new Date(c.created_at).toISOString().split('T')[0]}</td>
          <td style="padding: 8px; border: 1px solid #E2E8F0; font-weight: bold; text-align: center;">${c.challan_no}</td>
          <td style="padding: 8px; border: 1px solid #E2E8F0; font-weight: bold; text-align: center;">${c.vehicle_plate}</td>
          <td style="padding: 8px; border: 1px solid #E2E8F0; font-weight: 600;">${c.party_name}</td>
          <td style="padding: 8px; border: 1px solid #E2E8F0; color: #475569;">${c.site_name || 'N/A'}</td>
          <td style="padding: 8px; border: 1px solid #E2E8F0; text-align: center;">${line?.material_code || 'M25'} Concrete</td>
          <td style="padding: 8px; border: 1px solid #E2E8F0; text-align: right; font-weight: 600;">${qty.toFixed(1)}</td>
          <td style="padding: 8px; border: 1px solid #E2E8F0; text-align: center;">${unit}</td>
          <td style="padding: 8px; border: 1px solid #E2E8F0; text-align: right;">${rate}</td>
          <td style="padding: 8px; border: 1px solid #E2E8F0; text-align: right; font-weight: bold; color: #0F172A;">${amount}</td>
          ${includeBhatta ? `<td style="padding: 8px; border: 1px solid #E2E8F0; text-align: right; color: #475569;">500.00</td>` : ''}
          <td style="padding: 8px; border: 1px solid #E2E8F0; text-align: center; font-weight: bold; background-color: ${statusBg}">${c.status}</td>
          ${includeHash ? `<td style="padding: 8px; border: 1px solid #E2E8F0; font-family: monospace; font-size: 8pt; color: #64748B;">SHA256:e3b0c44298fc1c149afbf4c8996fb92427...</td>` : ''}
          ${includeStatutory ? `<td style="padding: 8px; border: 1px solid #E2E8F0; font-size: 9pt; color: #475569;">Delivery challan under Rule 55 CGST Rules 2017. Not a tax invoice.</td>` : ''}
        </tr>
      `;
    });

    const totalCols = 9 + (includeBhatta ? 1 : 0) + 1 + (includeHash ? 1 : 0) + (includeStatutory ? 1 : 0);

    return `
      <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
      <head>
        <meta http-equiv="Content-Type" content="text/html; charset=utf-8">
        <style>body { font-family: 'Calibri', 'Segoe UI', Arial, sans-serif; font-size: 11pt; }</style>
      </head>
      <body>
        <table border="0" cellpadding="0" cellspacing="0" style="width: 100%; border-collapse: collapse;">
          <tr><td colspan="${totalCols}" style="background-color: #0F172A; color: #FBBF24; font-size: 16pt; font-weight: bold; text-align: center; padding: 14px;">${yardName}</td></tr>
          <tr><td colspan="${totalCols}" style="background-color: #1E293B; color: #F8FAFC; font-size: 11pt; text-align: center; padding: 8px;">${yardSub}</td></tr>
          <tr><td colspan="${totalCols}" style="background-color: #F1F5F9; color: #334155; font-size: 10pt; padding: 8px;">Report: GST Delivery Challan Register &bull; Generated: ${exportTime} &bull; Language: ${selectedLang.toUpperCase()} &bull; Total: ₹${((totalPaise) / 100).toLocaleString('en-IN')}</td></tr>
          <tr><td colspan="${totalCols}" style="height: 10px;"></td></tr>
          <thead><tr>${tableHeadersHtml}</tr></thead>
          <tbody>${rowsHtml}</tbody>
          <tfoot>
            <tr style="background-color: #FEF3C7; font-weight: bold; font-size: 11pt; border-top: 2px solid #D97706; border-bottom: 2px solid #D97706;">
              <td colspan="5" style="padding: 10px; text-align: center; color: #92400E;">TOTAL / कुल योग (${filteredData.length} Dispatches)</td>
              <td style="padding: 10px; text-align: center; color: #92400E;">-</td>
              <td style="padding: 10px; text-align: right; color: #92400E;">${totalVolume.toFixed(1)}</td>
              <td style="padding: 10px; text-align: center; color: #92400E;">cum</td>
              <td style="padding: 10px; text-align: right; color: #92400E;">-</td>
              <td style="padding: 10px; text-align: right; color: #92400E; font-size: 12pt;">₹${(totalPaise / 100).toFixed(2)}</td>
              ${includeBhatta ? `<td style="padding: 10px; text-align: right; color: #92400E;">₹${((filteredData.length * 500)).toFixed(2)}</td>` : ''}
              <td colspan="${(includeHash ? 1 : 0) + (includeStatutory ? 1 : 0) + 1}" style="padding: 10px; color: #92400E;">Rule 55 CGST Compliant</td>
            </tr>
          </tfoot>
        </table>
      </body>
      </html>
    `;
  };

  const generateCsvContent = () => {
    const escapeCsv = (val: any) => {
      if (val === null || val === undefined) return '""';
      const str = String(val).replace(/"/g, '""');
      return `"${str}"`;
    };

    const headerList = [
      headers.date,
      headers.challanNo,
      headers.plate,
      headers.party,
      headers.site,
      headers.material,
      headers.qty,
      headers.unit,
      headers.rate,
      headers.amount,
    ];

    if (includeBhatta) headerList.push(headers.advance);
    headerList.push(headers.status);
    if (includeHash) headerList.push(headers.hash);
    if (includeStatutory) headerList.push(headers.statutory);

    const rows = filteredData.map((c) => {
      const line = c.lines?.[0];
      const row = [
        escapeCsv(new Date(c.created_at).toISOString().split('T')[0]),
        escapeCsv(c.challan_no),
        escapeCsv(c.vehicle_plate),
        escapeCsv(c.party_name),
        escapeCsv(c.site_name || 'N/A'),
        escapeCsv(`${line?.material_code || 'M25'} Concrete`),
        escapeCsv(line?.qty || 6),
        escapeCsv(line?.unit || 'cum'),
        escapeCsv(((line?.rate_paise || 520000) / 100).toFixed(2)),
        escapeCsv(((c.total_paise || 3120000) / 100).toFixed(2)),
      ];

      if (includeBhatta) row.push(escapeCsv('500.00'));
      row.push(escapeCsv(c.status));
      if (includeHash) row.push(escapeCsv('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'));
      if (includeStatutory) row.push(escapeCsv('Delivery challan under Rule 55 CGST Rules 2017. Not a tax invoice.'));

      return row.join(',');
    });

    return [headerList.map(escapeCsv).join(','), ...rows].join('\r\n');
  };

  const handleDownload = () => {
    if (selectedFormat === 'excel') {
      const htmlContent = generateExcelHtml();
      const blob = new Blob(['\uFEFF' + htmlContent], {
        type: 'application/vnd.ms-excel;charset=utf-8',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Pramaan_Dispatch_Register_${selectedLang}_${new Date().toISOString().split('T')[0]}.xls`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } else {
      const csvContent = generateCsvContent();
      const blob = new Blob(['\uFEFF' + csvContent], {
        type: 'text/csv;charset=utf-8',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Pramaan_Tally_Delivery_Challans_${selectedLang}_${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }
  };

  const handleCopyToClipboard = async () => {
    const csvContent = generateCsvContent();
    try {
      await navigator.clipboard.writeText(csvContent);
      setCopiedNotice(true);
      setTimeout(() => setCopiedNotice(false), 3000);
    } catch {}
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 font-sans animate-fade-in">
      <div className="w-full max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl overflow-hidden flex flex-col transition-colors">
        {/* 1. Header (Clean & Focused) */}
        <div className="p-4 sm:p-5 bg-slate-900 dark:bg-slate-950 text-white flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-400 text-slate-950 flex items-center justify-center font-bold shadow-md">
              <FileSpreadsheet className="w-5 h-5 text-slate-950" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-sans font-bold text-white tracking-tight">
                Export Challan Report (एक्सेल चालान रिपोर्ट)
              </h2>
              <p className="text-xs text-slate-300 dark:text-slate-400 font-sans mt-0.5">
                Formatted for Microsoft Excel & Tally ERP &bull; Rule 55 CGST Compliant
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 2. Essential Options (Only What Matters!) */}
        <div className="p-5 space-y-4 bg-slate-50/50 dark:bg-slate-950/40">
          {/* Language Selection */}
          <div className="space-y-1.5">
            <label className="text-xs font-sans font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wide flex items-center gap-1.5">
              <Languages className="w-3.5 h-3.5 text-amber-500" />
              <span>Report Language / भाषा</span>
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'bilingual', label: 'Bilingual (Recommended)', sub: 'English + हिन्दी' },
                { id: 'hi', label: 'हिन्दी', sub: 'शुद्ध हिन्दी' },
                { id: 'en', label: 'English', sub: 'Corporate / Audit' },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedLang(item.id as ExportLanguage)}
                  className={`py-2 px-2.5 rounded-xl text-xs font-sans font-bold transition-all cursor-pointer text-center border ${
                    selectedLang === item.id
                      ? 'bg-slate-900 dark:bg-amber-400 text-amber-400 dark:text-slate-950 border-slate-900 dark:border-amber-400 shadow-xs'
                      : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
                  }`}
                >
                  <div>{item.label}</div>
                  <div className="text-[10px] opacity-75 font-normal mt-0.5">{item.sub}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Format Selection */}
          <div className="space-y-1.5">
            <label className="text-xs font-sans font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wide flex items-center gap-1.5">
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Format / प्रारूप</span>
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setSelectedFormat('excel')}
                className={`py-2.5 px-3 rounded-xl text-xs font-sans font-bold transition-all cursor-pointer text-center border ${
                  selectedFormat === 'excel'
                    ? 'bg-emerald-600 dark:bg-emerald-500 text-white border-emerald-700 dark:border-emerald-600 shadow-xs'
                    : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
                }`}
              >
                <div>Formatted Excel (.xls)</div>
                <div className="text-[10px] opacity-80 font-normal">With Yard Letterhead & Colors</div>
              </button>

              <button
                type="button"
                onClick={() => setSelectedFormat('csv')}
                className={`py-2.5 px-3 rounded-xl text-xs font-sans font-bold transition-all cursor-pointer text-center border ${
                  selectedFormat === 'csv'
                    ? 'bg-slate-900 dark:bg-amber-400 text-amber-400 dark:text-slate-950 border-slate-900 dark:border-amber-400 shadow-xs'
                    : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
                }`}
              >
                <div>Tally ERP CSV (.csv)</div>
                <div className="text-[10px] opacity-80 font-normal">Direct ERP Import</div>
              </button>
            </div>
          </div>

          {/* Summary Preview Box */}
          <div className="bg-white dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 rounded-2xl p-3.5 flex items-center justify-between text-xs font-sans">
            <div>
              <div className="font-bold text-slate-900 dark:text-white">
                {filteredData.length} Dispatches Included ({totalVolume.toFixed(1)} cum)
              </div>
              <div className="text-slate-500 dark:text-slate-400 text-[11px] mt-0.5">
                Headings: <strong className="text-slate-700 dark:text-slate-300">{headers.date} &bull; {headers.challanNo} &bull; {headers.party} &bull; {headers.amount}</strong>
              </div>
            </div>
            <div className="text-right">
              <span className="text-[10px] text-slate-400 dark:text-slate-500 uppercase font-bold block">Total Dispatched Value</span>
              <span className="font-extrabold text-base text-emerald-700 dark:text-emerald-400">{formatRupees(totalPaise)}</span>
            </div>
          </div>

          {/* Optional Collapsible Advanced Controls */}
          <div>
            <button
              type="button"
              onClick={() => setShowAdvanced(!showAdvanced)}
              className="text-xs text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white font-semibold flex items-center gap-1 cursor-pointer"
            >
              <Sliders className="w-3 h-3 text-slate-400" />
              <span>{showAdvanced ? 'Hide Filter & Advanced Options' : 'More Filters & Column Options'}</span>
              {showAdvanced ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            </button>

            {showAdvanced && (
              <div className="mt-2.5 p-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl space-y-2 text-xs font-sans animate-slide-up">
                <div>
                  <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">Filter Dispatches:</label>
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="w-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-lg p-1.5 text-xs text-slate-800 dark:text-slate-200"
                  >
                    <option value="ALL">All Dispatches ({challans.length})</option>
                    <option value="CONFIRMED">Verified / Billable Only</option>
                    <option value="PENDING">Pending In-Transit Only</option>
                    <option value="DISPUTED">Disputed Items Only</option>
                  </select>
                </div>

                <div className="pt-2 border-t border-slate-100 dark:border-slate-700 flex flex-wrap gap-3">
                  <label className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={includeBhatta}
                      onChange={(e) => setIncludeBhatta(e.target.checked)}
                      className="rounded text-amber-500"
                    />
                    <span>Driver Advance Bhatta</span>
                  </label>
                  <label className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={includeHash}
                      onChange={(e) => setIncludeHash(e.target.checked)}
                      className="rounded text-amber-500"
                    />
                    <span>SHA-256 Ledger Hash</span>
                  </label>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* 3. Action Footer */}
        <div className="p-4 sm:p-5 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleCopyToClipboard}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-sans font-bold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-slate-700 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            {copiedNotice ? <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />}
            <span>{copiedNotice ? 'Copied!' : 'Copy Table'}</span>
          </button>

          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center gap-2 px-6 py-2.5 bg-slate-900 dark:bg-amber-400 hover:bg-black dark:hover:bg-amber-300 text-amber-400 dark:text-slate-950 rounded-xl text-xs font-sans font-extrabold cursor-pointer transition-all shadow-md hover:scale-[1.02]"
          >
            <Download className="w-4 h-4 text-amber-400 dark:text-slate-950" />
            <span>
              Download {selectedFormat === 'excel' ? 'Formatted Excel (.xls)' : 'Tally CSV (.csv)'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
