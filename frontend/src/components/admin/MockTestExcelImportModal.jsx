'use client';

import React, { useState, useRef } from 'react';
import * as XLSX from 'xlsx';
import {
  FileSpreadsheet,
  Upload,
  Download,
  X,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Trash2,
  Layers,
  HelpCircle,
  Info,
  ChevronRight,
} from 'lucide-react';
import { getAuthToken } from '@/utils/auth';
import { useSession } from 'next-auth/react';
import { toast } from '@/context/ToastContext';
import { BACKEND_URL } from '@/utils/api';

export default function MockTestExcelImportModal({
  isOpen,
  onClose,
  testId,
  testTitle = 'Mock Test',
  onSuccess,
}) {
  const { data: session } = useSession();
  const fileInputRef = useRef(null);

  const [file, setFile] = useState(null);
  const [parsedRows, setParsedRows] = useState([]);
  const [detectedSections, setDetectedSections] = useState([]);
  const [isParsing, setIsParsing] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [replaceAll, setReplaceAll] = useState(true);
  const [defaultSection, setDefaultSection] = useState('General');

  if (!isOpen) return null;

  // Generate and download ready-to-use Bilingual Sectional Excel template
  const handleDownloadTemplate = () => {
    try {
      const templateData = [
        {
          'Section': 'General Intelligence & Reasoning',
          'Sub-Section': 'Logical Reasoning',
          'Instruction (English)': 'Direction (Q1): Answer based on analogy below.',
          'Instruction (Hindi)': 'निर्देश (Q1): नीचे दिए गए सादृश्य के आधार पर उत्तर दें।',
          'Question Number': 1,
          'Question (English)': 'Select the related word from the given alternatives: Book : Reading :: Fork : ?',
          'Question (Hindi)': 'दिए गए विकल्पों में से संबंधित शब्द चुनिए: पुस्तक : पढ़ना :: कांटा : ?',
          'Question Image': '',
          'Option A (EN)': 'Writing',
          'Option A (HI)': 'लिखना',
          'Option A Image': '',
          'Option B (EN)': 'Eating',
          'Option B (HI)': 'खाना',
          'Option B Image': '',
          'Option C (EN)': 'Cooking',
          'Option C (HI)': 'पकाना',
          'Option C Image': '',
          'Option D (EN)': 'Speaking',
          'Option D (HI)': 'बोलना',
          'Option D Image': '',
          'Correct Option': 'B',
          'Marks': 2,
          'Negative Marks': 0.5,
          'Explanation (English)': 'A book is used for reading, similarly a fork is used for eating.',
          'Explanation (Hindi)': 'जिस प्रकार पुस्तक का उपयोग पढ़ने के लिए किया जाता है, उसी प्रकार कांटे का उपयोग खाने के लिए किया जाता है।',
          'Explanation Image': '',
        },
        {
          'Section': 'Quantitative Aptitude',
          'Sub-Section': 'Trigonometry',
          'Instruction (English)': '',
          'Instruction (Hindi)': '',
          'Question Number': 2,
          'Question (English)': 'Simplify: $\\frac{(\\sin x - \\cos x)^2}{1 - \\sin x \\cos x}$',
          'Question (Hindi)': 'सरल कीजिए: $\\frac{(\\sin x - \\cos x)^2}{1 - \\sin x \\cos x}$',
          'Question Image': '',
          'Option A (EN)': '$\\frac{1 - 2\\sin x\\cos x}{1 - \\sin x\\cos x}$',
          'Option A (HI)': '$\\frac{1 - 2\\sin x\\cos x}{1 - \\sin x\\cos x}$',
          'Option A Image': '',
          'Option B (EN)': '$\\frac{1 + 2\\sin x\\cos x}{1 - \\sin x\\cos x}$',
          'Option B (HI)': '$\\frac{1 + 2\\sin x\\cos x}{1 - \\sin x\\cos x}$',
          'Option B Image': '',
          'Option C (EN)': '$\\frac{2 - \\sin x\\cos x}{1 - \\sin x\\cos x}$',
          'Option C (HI)': '$\\frac{2 - \\sin x\\cos x}{1 - \\sin x\\cos x}$',
          'Option C Image': '',
          'Option D (EN)': '$\\frac{3 - 2\\sin x\\cos x}{1 - \\sin x\\cos x}$',
          'Option D (HI)': '$\\frac{3 - 2\\sin x\\cos x}{1 - \\sin x\\cos x}$',
          'Option D Image': '',
          'Correct Option': 'A',
          'Marks': 2,
          'Negative Marks': 0.5,
          'Explanation (English)': 'Use $\\sin^2 x + \\cos^2 x = 1$. Tip: Use "SAME" in Instruction column to reuse previous row passage.',
          'Explanation (Hindi)': '$\\sin^2 x + \\cos^2 x = 1$ का उपयोग करें।',
          'Explanation Image': '',
        },
      ];

      const ws = XLSX.utils.json_to_sheet(templateData);

      // Auto-fit column widths
      ws['!cols'] = [
        { wch: 28 }, // Section
        { wch: 20 }, // Sub-Section
        { wch: 35 }, // Instruction EN
        { wch: 35 }, // Instruction HI
        { wch: 12 }, // Q No
        { wch: 50 }, // Q En
        { wch: 50 }, // Q Hi
        { wch: 22 }, // Q Img
        { wch: 24 }, // A En
        { wch: 24 }, // A Hi
        { wch: 18 }, // A Img
        { wch: 24 }, // B En
        { wch: 24 }, // B Hi
        { wch: 18 }, // B Img
        { wch: 24 }, // C En
        { wch: 24 }, // C Hi
        { wch: 18 }, // C Img
        { wch: 24 }, // D En
        { wch: 24 }, // D Hi
        { wch: 18 }, // D Img
        { wch: 15 }, // Ans
        { wch: 10 }, // Marks
        { wch: 15 }, // Neg
        { wch: 45 }, // Exp En
        { wch: 45 }, // Exp Hi
        { wch: 20 }, // Exp Img
      ];

      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Mock Test Questions');
      XLSX.writeFile(wb, 'Sectional_MockTest_Bilingual_Template.xlsx');
      toast.success('Excel template downloaded successfully!');
    } catch (err) {
      console.error('Template download error:', err);
      toast.error('Failed to generate template.');
    }
  };

  // Handle file select
  const handleFileChange = (e) => {
    const selected = e.target.files?.[0];
    if (!selected) return;
    processExcelFile(selected);
  };

  // Process Excel binary
  const processExcelFile = (fileObj) => {
    setFile(fileObj);
    setIsParsing(true);
    setParsedRows([]);
    setDetectedSections([]);

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const bstr = evt.target.result;
        const wb = XLSX.read(bstr, { type: 'binary' });
        const wsName = wb.SheetNames[0];
        const ws = wb.Sheets[wsName];
        const rawJson = XLSX.utils.sheet_to_json(ws, { defval: '' });

        if (!rawJson || rawJson.length === 0) {
          toast.error('The selected file contains no rows.');
          setIsParsing(false);
          return;
        }

        // Analyze sections and sub-sections
        const sectionMap = new Map();
        rawJson.forEach((row, i) => {
          const sec =
            row['Section'] ||
            row['Section Name'] ||
            row['Subject'] ||
            row['Category'] ||
            defaultSection ||
            'General';
          const trimmedSec = String(sec).trim();

          const subSec =
            row['Sub-Section'] ||
            row['Sub Section'] ||
            row['SubSection'] ||
            row['Sub_Section'] ||
            row['Sub-section'] ||
            row['SubSectionName'] ||
            row['Sub-Section Name'] ||
            '';
          const trimmedSub = String(subSec).trim();

          if (!sectionMap.has(trimmedSec)) {
            sectionMap.set(trimmedSec, { count: 0, subSections: new Set() });
          }
          const item = sectionMap.get(trimmedSec);
          item.count += 1;
          if (trimmedSub) {
            item.subSections.add(trimmedSub);
          }
        });

        const sectionsList = Array.from(sectionMap.entries()).map(([name, data]) => ({
          name,
          count: data.count,
          subSections: Array.from(data.subSections),
        }));

        setParsedRows(rawJson);
        setDetectedSections(sectionsList);
        toast.success(`Parsed ${rawJson.length} questions across ${sectionsList.length} section(s)!`);
      } catch (err) {
        console.error('Excel parse error:', err);
        toast.error('Failed to read Excel file. Please ensure it is a valid .xlsx or .xls file.');
      } finally {
        setIsParsing(false);
      }
    };
    reader.readAsBinaryString(fileObj);
  };

  // Submit to dedicated backend importer
  const handleUpload = async () => {
    if (!parsedRows || parsedRows.length === 0) {
      toast.error('No questions parsed from file.');
      return;
    }

    try {
      setIsUploading(true);
      const token = getAuthToken(session);

      const res = await fetch(`${BACKEND_URL}/apis/v1/mock-test-questions/test/${testId}/import-excel`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          rows: parsedRows,
          replace_all: replaceAll,
          default_section: defaultSection,
        }),
      });

      const data = await res.json();
      if (data.success) {
        toast.success(data.message || `Successfully imported ${parsedRows.length} questions!`);
        if (onSuccess) onSuccess(data.data);
        onClose();
      } else {
        toast.error(data.message || 'Import failed. Please check your Excel structure.');
      }
    } catch (err) {
      console.error('Upload error:', err);
      toast.error('Network error during question import.');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-emerald-100 text-emerald-700 rounded-xl">
              <FileSpreadsheet size={22} />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Import Sectional Excel to Mock Test
              </h2>
              <p className="text-xs text-slate-500">
                Target: <strong className="text-slate-700">{testTitle}</strong>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-200/60 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1">
          {/* Key Advantages Alert */}
          <div className="bg-blue-50/80 border border-blue-200 rounded-xl p-3.5 text-xs text-blue-900 flex items-start gap-2.5">
            <Info size={18} className="text-blue-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-bold">Dedicated Professional Mock Test Bank</p>
              <p className="text-slate-600 leading-relaxed">
                Questions imported here are <strong>isolated strictly to this mock test</strong>.
                They will <strong>never collide</strong> with public website MCQs, will <strong>never be falsely rejected</strong> as duplicates, and support bilingual English + Hindi with automatic sectional grouping!
              </p>
            </div>
          </div>

          {/* Download Template Banner */}
          <div className="flex items-center justify-between p-3.5 bg-slate-50 border border-slate-200 rounded-xl">
            <div className="space-y-0.5">
              <h4 className="text-xs font-bold text-slate-800">Need the official format?</h4>
              <p className="text-[11px] text-slate-500">
                Download pre-configured Excel template with Reasoning, GA, Quant &amp; English sections.
              </p>
            </div>
            <button
              type="button"
              onClick={handleDownloadTemplate}
              className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition-all shadow-2xs flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <Download size={14} />
              <span>Download Template (.xlsx)</span>
            </button>
          </div>

          {/* Drag & Drop File Upload Area */}
          <div
            onClick={() => fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all ${
              file
                ? 'border-emerald-400 bg-emerald-50/30'
                : 'border-slate-300 hover:border-[#2271b1] bg-slate-50/50 hover:bg-blue-50/20'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx, .xls, .csv"
              onChange={handleFileChange}
              className="hidden"
            />

            {isParsing ? (
              <div className="py-4 space-y-2">
                <Loader2 size={28} className="animate-spin text-[#2271b1] mx-auto" />
                <p className="text-xs font-bold text-slate-700">Reading Excel rows...</p>
              </div>
            ) : file ? (
              <div className="space-y-2">
                <div className="inline-flex p-3 bg-emerald-100 text-emerald-700 rounded-xl">
                  <CheckCircle2 size={24} />
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-900">{file.name}</p>
                  <p className="text-[11px] text-slate-500">
                    {(file.size / 1024).toFixed(1)} KB • Click to choose a different file
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="inline-flex p-3 bg-blue-100 text-[#2271b1] rounded-xl">
                  <Upload size={24} />
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-800">
                    Click to browse or drag &amp; drop your Excel file here
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Supports .xlsx, .xls and .csv formats
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Parsed Summary Preview */}
          {parsedRows.length > 0 && (
            <div className="space-y-3 bg-slate-50 border border-slate-200 rounded-xl p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <CheckCircle2 size={15} className="text-emerald-600" />
                  <span>Ready to Import: <strong className="text-emerald-700">{parsedRows.length} Questions</strong></span>
                </span>
                <span className="text-[11px] font-semibold text-slate-500">
                  {detectedSections.length} Section(s) Detected
                </span>
              </div>

              {/* Section & Sub-Section Pills */}
              <div className="flex flex-wrap gap-2 pt-1">
                {detectedSections.map((sec, sIdx) => (
                  <div
                    key={sIdx}
                    className="flex flex-col gap-1 p-2 bg-white border border-slate-300 rounded-lg text-xs shadow-2xs"
                  >
                    <div className="flex items-center gap-1.5 font-bold text-slate-800">
                      <span>{sec.name}</span>
                      <span className="px-1.5 py-0.2 bg-blue-100 text-[#2271b1] text-[10px] rounded-full font-bold">
                        {sec.count} Qs
                      </span>
                    </div>
                    {Array.isArray(sec.subSections) && sec.subSections.length > 0 && (
                      <div className="flex flex-wrap gap-1 pt-0.5">
                        {sec.subSections.map((sub, subIdx) => (
                          <span
                            key={subIdx}
                            className="px-1.5 py-0.5 bg-slate-100 border border-slate-200 text-slate-600 rounded text-[10px] font-semibold"
                          >
                            ↳ {sub}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* Import Options */}
              <div className="pt-3 border-t border-slate-200 space-y-2 text-xs">
                <label className="flex items-center gap-2 cursor-pointer font-medium text-slate-800">
                  <input
                    type="radio"
                    name="importMode"
                    checked={replaceAll}
                    onChange={() => setReplaceAll(true)}
                    className="text-[#2271b1] focus:ring-[#2271b1]"
                  />
                  <span>Replace all existing questions in this test</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer font-medium text-slate-800">
                  <input
                    type="radio"
                    name="importMode"
                    checked={!replaceAll}
                    onChange={() => setReplaceAll(false)}
                    className="text-[#2271b1] focus:ring-[#2271b1]"
                  />
                  <span>Append to existing questions</span>
                </label>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            disabled={isUploading}
            className="px-4 py-2 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={handleUpload}
            disabled={isUploading || parsedRows.length === 0}
            className="px-5 py-2 bg-[#2271b1] hover:bg-[#135e96] disabled:opacity-50 text-white rounded-xl text-xs font-bold transition-all shadow-2xs flex items-center gap-1.5 cursor-pointer"
          >
            {isUploading ? (
              <>
                <Loader2 size={14} className="animate-spin" />
                <span>Importing {parsedRows.length} Questions...</span>
              </>
            ) : (
              <>
                <Upload size={14} />
                <span>Import {parsedRows.length} Questions</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

