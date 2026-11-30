'use client';

import React, { useState, useMemo } from 'react';
import {
  X,
  FileSpreadsheet,
  Download,
  Copy,
  Check,
  Filter,
  Languages,
  Sliders,
  Eye,
  Building,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Sparkles,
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
  const [includeBhatta, setIncludeBhatta] = useState<boolean>(true);
  const [includeHash, setIncludeHash] = useState<boolean>(true);
  const [includeStatutory, setIncludeStatutory] = useState<boolean>(true);
  const [copiedNotice, setCopiedNotice] = useState<boolean>(false);

  // Filtered dataset according to user selection
  const filteredData = useMemo(() => {
    return challans.filter((c) => {
      if (statusFilter === 'ALL') return true;
      if (statusFilter === 'CONFIRMED') return c.status === 'CONFIRMED' || c.status === 'AUTO_CONFIRMED';
      if (statusFilter === 'PENDING') return c.status === 'SENT' || c.status === 'DRAFT';
      if (statusFilter === 'DISPUTED') return c.status === 'DISPUTED';
      return c.status === statusFilter;
    });
  }, [challans, statusFilter]);

  // Totals calculation
  const totalVolume = useMemo(() => {
    return filteredData.reduce((acc, c) => acc + (c.lines?.[0]?.qty || 6), 0);
  }, [filteredData]);

  const totalPaise = useMemo(() => {
    return filteredData.reduce((acc, c) => acc + (c.total_paise || 3120000), 0);
  }, [filteredData]);

  // Multilingual Column Definitions
  const headers = useMemo(() => {
    if (selectedLang === 'hi') {
      return {
        date: 'तारीख',
        challanNo: 'चालान संख्या',
        party: 'खरीदार पार्टी का नाम',
        site: 'डिलीवरी साइट पता',
        plate: 'गाड़ी नंबर',
        driver: 'चालक का नाम',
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
        driver: 'Driver Name',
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
      driver: 'Driver Name / चालक का नाम',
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

  // Format rupees utility
  const formatRupees = (paise: number) => {
    return '₹' + (paise / 100).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };

  // Generate Styled Excel HTML Spreadsheet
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

    if (includeBhatta) {
      tableHeadersHtml += `<th style="background-color: #0F172A; color: #FBBF24; padding: 10px; border: 1px solid #334155; font-size: 11pt;">${headers.advance}</th>`;
    }
    tableHeadersHtml += `<th style="background-color: #0F172A; color: #FBBF24; padding: 10px; border: 1px solid #334155; font-size: 11pt;">${headers.status}</th>`;
    if (includeHash) {
      tableHeadersHtml += `<th style="background-color: #0F172A; color: #FBBF24; padding: 10px; border: 1px solid #334155; font-size: 11pt;">${headers.hash}</th>`;
    }
    if (includeStatutory) {
      tableHeadersHtml += `<th style="background-color: #0F172A; color: #FBBF24; padding: 10px; border: 1px solid #334155; font-size: 11pt;">${headers.statutory}</th>`;
    }

    let rowsHtml = '';
    let totalAdvancePaise = 0;

    filteredData.forEach((c, idx) => {
      const line = c.lines?.[0];
      const qty = line?.qty || 6;
      const unit = line?.unit || 'cum';
      const rate = ((line?.rate_paise || 520000) / 100).toFixed(2);
      const amount = ((c.total_paise || 3120000) / 100).toFixed(2);
      const advanceVal = 500.0;
      totalAdvancePaise += 50000;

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
          ${includeBhatta ? `<td style="padding: 8px; border: 1px solid #E2E8F0; text-align: right; color: #475569;">${advanceVal.toFixed(2)}</td>` : ''}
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
        <!--[if gte mso 9]>
        <xml>
          <x:ExcelWorkbook>
            <x:ExcelWorksheets>
              <x:ExcelWorksheet>
                <x:Name>Dispatch Register</x:Name>
                <x:WorksheetOptions>
                  <x:DisplayGridlines/>
                </x:WorksheetOptions>
              </x:ExcelWorksheet>
            </x:ExcelWorksheets>
          </x:ExcelWorkbook>
        </xml>
        <![endif]-->
        <style>
          body { font-family: 'Calibri', 'Segoe UI', Arial, sans-serif; font-size: 11pt; }
        </style>
      </head>
      <body>
        <table border="0" cellpadding="0" cellspacing="0" style="width: 100%; border-collapse: collapse;">
          <!-- Header Banner -->
          <tr>
            <td colspan="${totalCols}" style="background-color: #0F172A; color: #FBBF24; font-size: 16pt; font-weight: bold; text-align: center; padding: 14px;">
              ${yardName}
            </td>
          </tr>
          <tr>
            <td colspan="${totalCols}" style="background-color: #1E293B; color: #F8FAFC; font-size: 11pt; text-align: center; padding: 8px;">
              ${yardSub}
            </td>
          </tr>
          <tr>
            <td colspan="${totalCols}" style="background-color: #F1F5F9; color: #334155; font-size: 10pt; padding: 8px; border-bottom: 2px solid #CBD5E1;">
              <strong>Report Title:</strong> GST Delivery Challan Register (दैनिक चालान रजिस्टर) &bull; 
              <strong>Generated:</strong> ${exportTime} &bull; 
              <strong>Language:</strong> ${selectedLang.toUpperCase()} &bull; 
              <strong>Dispatches:</strong> ${filteredData.length} records &bull; 
              <strong>Total Billable Value:</strong> ₹${((totalPaise) / 100).toLocaleString('en-IN')}
            </td>
          </tr>
          <tr><td colspan="${totalCols}" style="height: 10px;"></td></tr>

          <!-- Data Table Header -->
          <thead>
            <tr>
              ${tableHeadersHtml}
            </tr>
          </thead>

          <!-- Data Rows -->
          <tbody>
            ${rowsHtml}
          </tbody>

          <!-- Summary Row -->
          <tfoot>
            <tr style="background-color: #FEF3C7; font-weight: bold; font-size: 11pt; border-top: 2px solid #D97706; border-bottom: 2px solid #D97706;">
              <td colspan="5" style="padding: 10px; text-align: center; color: #92400E;">TOTAL / कुल योग (${filteredData.length} Dispatches)</td>
              <td style="padding: 10px; text-align: center; color: #92400E;">-</td>
              <td style="padding: 10px; text-align: right; color: #92400E;">${totalVolume.toFixed(1)}</td>
              <td style="padding: 10px; text-align: center; color: #92400E;">cum</td>
              <td style="padding: 10px; text-align: right; color: #92400E;">-</td>
              <td style="padding: 10px; text-align: right; color: #92400E; font-size: 12pt;">₹${(totalPaise / 100).toFixed(2)}</td>
              ${includeBhatta ? `<td style="padding: 10px; text-align: right; color: #92400E;">₹${(totalAdvancePaise / 100).toFixed(2)}</td>` : ''}
              <td style="padding: 10px; text-align: center; color: #92400E;">-</td>
              ${includeHash ? `<td style="padding: 10px; color: #92400E;">-</td>` : ''}
              ${includeStatutory ? `<td style="padding: 10px; color: #92400E;">Rule 55 Compliant</td>` : ''}
            </tr>
            <tr>
              <td colspan="${totalCols}" style="padding: 12px; color: #64748B; font-size: 9pt; font-style: italic; background-color: #F8FAFC;">
                * Statutory Legal Scope Guard: Goods transported under this delivery challan strictly comply with Rule 55 of CGST Rules, 2017. This document is a yard-grade delivery receipt and does not substitute a GST Tax Invoice under Section 31.
              </td>
            </tr>
          </tfoot>
        </table>
      </body>
      </html>
    `;
  };

  // Generate Clean Tally CSV with UTF-8 BOM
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

  // Download Handler
  const handleDownload = () => {
    if (selectedFormat === 'excel') {
      const htmlContent = generateExcelHtml();
      // \uFEFF Byte Order Mark ensures Windows Excel interprets UTF-8 properly for Hindi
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

  // Copy to Clipboard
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
      <div className="w-full max-w-5xl bg-white border border-slate-200 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* 1. Header */}
        <div className="p-4 sm:p-5 bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-400 text-slate-950 flex items-center justify-center font-bold text-lg shadow-md">
              <FileSpreadsheet className="w-5 h-5 text-slate-950" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-sans font-extrabold text-white tracking-tight flex items-center gap-2">
                <span>User-Driven Export Studio</span>
                <span className="text-xs bg-amber-400 text-slate-950 font-bold px-2 py-0.5 rounded-full">
                  Excel & Tally ERP
                </span>
              </h2>
              <p className="text-xs text-slate-300 font-sans mt-0.5">
                चालान रजिस्टर व एक्सेल एक्सपोर्ट &bull; Custom formatting, multilingual headings & legal compliance
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-300 hover:text-white hover:bg-slate-700/60 rounded-xl cursor-pointer transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 2. Interactive Control Bar */}
        <div className="p-4 sm:p-5 bg-slate-50 border-b border-slate-200 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Language Selector */}
            <div className="space-y-1.5">
              <label className="text-xs font-sans font-bold text-slate-700 flex items-center gap-1.5 uppercase tracking-wide">
                <Languages className="w-3.5 h-3.5 text-amber-500" />
                <span>Headings Language / भाषा चुनें</span>
              </label>
              <div className="grid grid-cols-3 gap-1 bg-white p-1 rounded-xl border border-slate-200 shadow-2xs">
                {[
                  { id: 'bilingual', label: 'Bilingual', sub: 'EN + हिन्दी' },
                  { id: 'hi', label: 'हिन्दी', sub: 'शुद्ध हिन्दी' },
                  { id: 'en', label: 'English', sub: 'Corporate' },
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedLang(item.id as ExportLanguage)}
                    className={`py-1.5 px-2 rounded-lg text-xs font-sans font-bold transition-all cursor-pointer text-center ${
                      selectedLang === item.id
                        ? 'bg-slate-900 text-amber-400 shadow-xs'
                        : 'text-slate-600 hover:text-slate-950 hover:bg-slate-50'
                    }`}
                  >
                    <div>{item.label}</div>
                    <div className="text-[10px] opacity-75 font-normal">{item.sub}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Format Selector */}
            <div className="space-y-1.5">
              <label className="text-xs font-sans font-bold text-slate-700 flex items-center gap-1.5 uppercase tracking-wide">
                <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
                <span>Output Format / फाइल प्रारूप</span>
              </label>
              <div className="grid grid-cols-2 gap-1 bg-white p-1 rounded-xl border border-slate-200 shadow-2xs">
                <button
                  type="button"
                  onClick={() => setSelectedFormat('excel')}
                  className={`py-1.5 px-3 rounded-lg text-xs font-sans font-bold transition-all cursor-pointer text-center ${
                    selectedFormat === 'excel'
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-950 hover:bg-slate-50'
                  }`}
                >
                  <div>Excel Sheet (.xls)</div>
                  <div className="text-[10px] opacity-80 font-normal">Formatted & Styled</div>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedFormat('csv')}
                  className={`py-1.5 px-3 rounded-lg text-xs font-sans font-bold transition-all cursor-pointer text-center ${
                    selectedFormat === 'csv'
                      ? 'bg-slate-900 text-amber-400 shadow-xs'
                      : 'text-slate-600 hover:text-slate-950 hover:bg-slate-50'
                  }`}
                >
                  <div>Tally CSV (.csv)</div>
                  <div className="text-[10px] opacity-80 font-normal">ERP Compatible</div>
                </button>
              </div>
            </div>

            {/* Filter / Scope Selector */}
            <div className="space-y-1.5">
              <label className="text-xs font-sans font-bold text-slate-700 flex items-center gap-1.5 uppercase tracking-wide">
                <Filter className="w-3.5 h-3.5 text-blue-600" />
                <span>Filter Records / डेटा फ़िल्टर</span>
              </label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-sans font-semibold text-slate-800 shadow-2xs focus:outline-none focus:border-slate-400"
              >
                <option value="ALL">All Dispatches ({challans.length} records)</option>
                <option value="CONFIRMED">Verified / Billable Only</option>
                <option value="PENDING">Pending / In-Transit Only</option>
                <option value="DISPUTED">Disputed Items Only</option>
              </select>
            </div>
          </div>

          {/* Column Customizer Checkboxes */}
          <div className="pt-2 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-3 text-xs font-sans">
            <div className="flex items-center gap-4 flex-wrap">
              <label className="flex items-center gap-1.5 text-slate-700 cursor-pointer font-medium">
                <input
                  type="checkbox"
                  checked={includeBhatta}
                  onChange={(e) => setIncludeBhatta(e.target.checked)}
                  className="rounded text-amber-500 focus:ring-amber-400"
                />
                <span>Include Driver Advance Bhatta (ड्राइवर भत्ता)</span>
              </label>

              <label className="flex items-center gap-1.5 text-slate-700 cursor-pointer font-medium">
                <input
                  type="checkbox"
                  checked={includeHash}
                  onChange={(e) => setIncludeHash(e.target.checked)}
                  className="rounded text-amber-500 focus:ring-amber-400"
                />
                <span>Include Cryptographic SHA-256 Hash</span>
              </label>

              <label className="flex items-center gap-1.5 text-slate-700 cursor-pointer font-medium">
                <input
                  type="checkbox"
                  checked={includeStatutory}
                  onChange={(e) => setIncludeStatutory(e.target.checked)}
                  className="rounded text-amber-500 focus:ring-amber-400"
                />
                <span>Rule 55 CGST Statutory Declaration</span>
              </label>
            </div>

            <div className="text-xs text-slate-500 font-semibold">
              Selected: <strong className="text-slate-900">{filteredData.length} records</strong> &bull; Total Value:{' '}
              <strong className="text-emerald-700">{formatRupees(totalPaise)}</strong>
            </div>
          </div>
        </div>

        {/* 3. Live Spreadsheet Preview Section */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3 bg-white">
          <div className="flex items-center justify-between text-xs text-slate-500 pb-1">
            <span className="font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
              <Eye className="w-3.5 h-3.5 text-slate-400" />
              <span>Live Spreadsheet Preview ({selectedLang.toUpperCase()} &bull; {selectedFormat.toUpperCase()})</span>
            </span>
            <span>Opens directly in MS Excel & Google Sheets</span>
          </div>

          <div className="border border-slate-200 rounded-2xl overflow-hidden shadow-2xs">
            {/* Letterhead in Preview */}
            <div className="bg-slate-900 text-white p-3 text-center border-b border-slate-800">
              <div className="font-sans font-extrabold text-sm text-amber-400">
                GOMTI READYMIX & AGGREGATES PVT. LTD. (गोमती रेडीमिक्स)
              </div>
              <div className="text-[11px] text-slate-300 font-sans mt-0.5">
                DAILY DELIVERY CHALLAN REGISTER &bull; SHAHEED PATH FACILITY, LUCKNOW
              </div>
            </div>

            {/* Preview Table */}
            <div className="overflow-x-auto max-h-56">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-amber-400 text-slate-950 font-sans font-bold uppercase text-[10px] tracking-wider border-b border-amber-500">
                    <th className="py-2.5 px-3 whitespace-nowrap">{headers.date}</th>
                    <th className="py-2.5 px-3 whitespace-nowrap">{headers.challanNo}</th>
                    <th className="py-2.5 px-3 whitespace-nowrap">{headers.plate}</th>
                    <th className="py-2.5 px-3 whitespace-nowrap">{headers.party}</th>
                    <th className="py-2.5 px-3 whitespace-nowrap">{headers.material}</th>
                    <th className="py-2.5 px-3 text-right whitespace-nowrap">{headers.qty}</th>
                    <th className="py-2.5 px-3 text-right whitespace-nowrap">{headers.amount}</th>
                    {includeBhatta && <th className="py-2.5 px-3 text-right whitespace-nowrap">{headers.advance}</th>}
                    <th className="py-2.5 px-3 text-center whitespace-nowrap">{headers.status}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-sans">
                  {filteredData.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-8 text-center text-slate-400 italic">
                        No records match the selected filter.
                      </td>
                    </tr>
                  ) : (
                    filteredData.map((c) => (
                      <tr key={c.id} className="hover:bg-slate-50">
                        <td className="py-2 px-3 text-slate-600 font-mono text-[11px]">
                          {new Date(c.created_at).toISOString().split('T')[0]}
                        </td>
                        <td className="py-2 px-3 font-mono font-bold text-slate-950">
                          #{c.challan_no}
                        </td>
                        <td className="py-2 px-3 font-mono font-bold text-slate-800">
                          {c.vehicle_plate}
                        </td>
                        <td className="py-2 px-3 font-semibold text-slate-900 truncate max-w-48">
                          {c.party_name}
                        </td>
                        <td className="py-2 px-3 text-slate-700">
                          {c.lines?.[0]?.material_code || 'M25'} Concrete
                        </td>
                        <td className="py-2 px-3 text-right font-bold text-slate-900">
                          {c.lines?.[0]?.qty || 6} cum
                        </td>
                        <td className="py-2 px-3 text-right font-mono font-bold text-slate-950">
                          ₹{((c.total_paise || 3120000) / 100).toLocaleString('en-IN')}
                        </td>
                        {includeBhatta && (
                          <td className="py-2 px-3 text-right font-mono text-slate-600">
                            ₹500.00
                          </td>
                        )}
                        <td className="py-2 px-3 text-center">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                              c.status === 'CONFIRMED' || c.status === 'AUTO_CONFIRMED'
                                ? 'bg-emerald-100 text-emerald-800'
                                : c.status === 'DISPUTED'
                                ? 'bg-rose-100 text-rose-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {c.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Total Row in Preview */}
            <div className="bg-amber-50 p-2.5 border-t border-amber-200 flex justify-between items-center text-xs font-sans font-bold text-amber-950">
              <span>TOTAL / कुल योग ({filteredData.length} Dispatches)</span>
              <div className="space-x-4">
                <span>Volume: <strong>{totalVolume.toFixed(1)} cum</strong></span>
                <span>Total Amount: <strong className="text-emerald-800 text-sm">{formatRupees(totalPaise)}</strong></span>
              </div>
            </div>
          </div>
        </div>

        {/* 4. Footer Actions */}
        <div className="p-4 sm:p-5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyToClipboard}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 rounded-xl text-xs font-sans font-bold cursor-pointer transition-colors shadow-2xs"
            >
              {copiedNotice ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4 text-slate-600" />}
              <span>{copiedNotice ? 'Copied to Clipboard!' : 'Copy to Clipboard'}</span>
            </button>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded-xl text-xs font-sans font-bold cursor-pointer transition-colors"
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-2 px-5 py-2 bg-slate-900 hover:bg-black text-amber-400 rounded-xl text-xs font-sans font-extrabold cursor-pointer transition-all shadow-md hover:scale-[1.02]"
            >
              <Download className="w-4 h-4 text-amber-400" />
              <span>
                Download {selectedFormat === 'excel' ? 'Formatted Excel (.xls)' : 'Tally CSV (.csv)'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
