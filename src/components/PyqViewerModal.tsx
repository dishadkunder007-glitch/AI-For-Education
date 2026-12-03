import React from 'react';
import { X, Download, Printer, FileText } from 'lucide-react';
import { PreviousYearPaper } from '../types';

interface Props {
  paper: PreviousYearPaper;
  onClose: () => void;
}

export const PyqViewerModal: React.FC<Props> = ({ paper, onClose }) => {
  const handleDownload = () => {
    const content = [
      paper.title,
      `Board: ${paper.board} | Subject: ${paper.subject} | Year: ${paper.year}`,
      `Classification: ${paper.paperType}`,
      `Duration: ${paper.duration} | Maximum Marks: ${paper.maxMarks}`,
      '------------------------------------------------------------',
      ...paper.sampleQuestions,
      '',
      'Note: Full official board PDF archives require static document hosting on the backend.',
    ].join('\n');

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${paper.id}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
          <div className="space-y-1">
            <span
              className={`inline-block px-3 py-0.5 rounded-full text-[11px] font-bold ${
                paper.paperType === 'Authentic Previous Year Paper'
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-amber-100 text-amber-900'
              }`}
            >
              {paper.paperType}
            </span>
            <h3 className="font-display font-extrabold text-xl text-slate-900">{paper.title}</h3>
            <p className="text-xs text-slate-500">
              {paper.board} • {paper.subject} • {paper.year} • {paper.duration} • Max Marks: {paper.maxMarks}
            </p>
          </div>
          <button onClick={onClose} className="p-2 rounded-full bg-slate-100 hover:bg-slate-200 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3 bg-slate-50 rounded-2xl p-5 border border-slate-200">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-700 uppercase">
            <FileText className="w-4 h-4 text-indigo-600" /> Paper Preview Excerpt
          </div>
          {paper.sampleQuestions.map((q, i) => (
            <div key={i} className="p-3 rounded-xl bg-white border border-slate-200 text-sm text-slate-800">
              {q}
            </div>
          ))}
        </div>

        <p className="text-[11px] text-slate-500">
          Complete multi-page scanned board PDF files require backend file storage. Downloading provides the structured question sheet excerpt.
        </p>

        <div className="flex flex-wrap justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer hover:bg-slate-50"
          >
            <Printer className="w-4 h-4" /> Print / Save as PDF
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="px-5 py-2 rounded-xl bg-indigo-700 text-white font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer hover:bg-indigo-800"
          >
            <Download className="w-4 h-4" /> Download Paper
          </button>
        </div>
      </div>
    </div>
  );
};
