'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ExternalLink, FileSpreadsheet, Loader2 } from 'lucide-react';
import * as XLSX from 'xlsx';
import TaxonomyManager from '@/components/admin/TaxonomyManager';
import { toast } from '@/context/ToastContext';

export default function ExamsAdminPage() {
  const [exporting, setExporting] = useState(false);

  const handleExportExams = async () => {
    try {
      setExporting(true);
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || ''}/apis/v1/exams?all=true&limit=1000`);
      const data = await res.json();
      if (!data.success || !data.data || data.data.length === 0) {
        toast.error('No exams found to export.');
        return;
      }

      const exams = data.data;
      const headers = [
        'Exam Code',
        'Exam Name',
        'Exam Slug',
        'Category',
        'Total Series',
        'Total Tests',
        'Free Tests',
        'Total Attempts',
        'Usage in Question Import',
      ];

      const rows = exams.map((e, idx) => {
        const code = e.exam_code || e.sql_id || (idx + 1);
        const catName = e.category?.name || e.category_name || 'General';
        return [
          code,
          e.name || '',
          e.slug || '',
          catName,
          e.total_series || 0,
          e.total_tests || 0,
          e.free_tests_count || 0,
          e.total_attempts || e.total_users || 0,
          `Enter "${code}" in Exam column of Question spreadsheet`,
        ];
      });

      const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
      ws['!cols'] = [
        { wch: 12 },
        { wch: 35 },
        { wch: 30 },
        { wch: 25 },
        { wch: 14 },
        { wch: 14 },
        { wch: 14 },
        { wch: 16 },
        { wch: 50 },
      ];

      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Stored_Exams');
      XLSX.writeFile(wb, `EducationMasters_Stored_Exams_List_${new Date().toISOString().slice(0, 10)}.xlsx`);
      toast.success(`Exported ${exams.length} stored exams with codes successfully!`);
    } catch (err) {
      console.error('Export error:', err);
      toast.error('Failed to export exams to Excel.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <TaxonomyManager
      title="Exams"
      singularTitle="Exam"
      apiEndpoint="/apis/v1/exams"
      hasTopBottomDescription={true}
      hasBannerAndEmblem={true}
      headerActions={
        <button
          type="button"
          onClick={handleExportExams}
          disabled={exporting}
          className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 disabled:opacity-50 text-white rounded-lg text-xs font-semibold shadow-2xs transition-all cursor-pointer"
          title="Download complete stored exams list with integer codes in Excel (.xlsx)"
        >
          {exporting ? <Loader2 size={13} className="animate-spin" /> : <FileSpreadsheet size={13} />}
          <span>Export Stored Exams (.xlsx)</span>
        </button>
      }
      columns={[
        {
          header: 'Code',
          render: (item, idx) => (
            <span className="px-2 py-0.5 bg-blue-50 text-[#2271b1] border border-blue-200 rounded text-xs font-mono font-bold">
              #{item.exam_code || item.sql_id || idx + 1}
            </span>
          ),
        },
        {
          header: 'Banner / Emblem',
          render: (item) => (
            <div className="flex items-center gap-2">
              {item.banner_image ? (
                <img
                  src={item.banner_image}
                  alt="Banner"
                  className="w-12 h-6 object-cover rounded border border-slate-200"
                />
              ) : null}
              {item.emblem ? (
                <img
                  src={item.emblem}
                  alt="Emblem"
                  className="w-6 h-6 object-contain rounded-full border border-slate-200"
                />
              ) : (
                <span className="text-slate-400 text-xs">—</span>
              )}
            </div>
          ),
        },
        {
          header: 'Sub-Series / Tests',
          render: (item) => (
            <div className="space-y-0.5 text-xs">
              <span className="font-semibold text-slate-800">
                {item.total_series || (item.child_series ? item.child_series.length : 0)} Series
              </span>
              <p className="text-[11px] text-slate-500">
                {item.total_tests || 0} Tests ({item.free_tests_count || 0} Free)
              </p>
            </div>
          ),
        },
        {
          header: 'Attempts Taken',
          render: (item) => (
            <span className="px-2 py-0.5 bg-amber-50 text-amber-800 border border-amber-200 rounded-md text-xs font-bold">
              ⚡ {item.total_attempts || item.total_users || 0}
            </span>
          ),
        },
        {
          header: 'Live View',
          render: (item) => (
            <Link
              href={`/mock-tests/${item.slug}`}
              target="_blank"
              className="inline-flex items-center gap-1 text-xs text-[#2271b1] hover:underline font-semibold"
            >
              <span>View Directory</span>
              <ExternalLink size={12} />
            </Link>
          ),
        },
      ]}
    />
  );
}
