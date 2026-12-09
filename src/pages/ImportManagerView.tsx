import React, { useState } from 'react';
import {
  Upload,
  FileDown,
  DatabaseBackup,
  PlusCircle,
  CheckCircle2,
  AlertCircle,
  FileText
} from 'lucide-react';
import type { Language, Question } from '../types';
import { t } from '../i18n/translations';
import { db } from '../db/database';
import {
  CSV_TEMPLATE,
  JSON_TEMPLATE,
  deduplicateQuestions,
  downloadTextFile,
  parseUploadedFile
} from '../utils/importers';

interface ImportManagerViewProps {
  lang: Language;
  existingQuestions: Question[];
  onImported: () => void;
}

export const ImportManagerView: React.FC<ImportManagerViewProps> = ({
  lang,
  existingQuestions,
  onImported
}) => {
  const [defaultCat, setDefaultCat] = useState('NUEVA_MATERIA');
  const [preview, setPreview] = useState<{ newQuestions: Question[]; skippedCount: number } | null>(
    null
  );
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [loading, setLoading] = useState(false);

  // Manual question form state
  const [showManual, setShowManual] = useState(false);
  const [mCat, setMCat] = useState('LSA');
  const [mEn, setMEn] = useState('');
  const [mEs, setMEs] = useState('');
  const [mOpts, setMOpts] = useState([
    { en: '', es: '' },
    { en: '', es: '' },
    { en: '', es: '' },
    { en: '', es: '' }
  ]);
  const [mCorrect, setMCorrect] = useState(0);
  const [mExpEs, setMExpEs] = useState('');
  const [mRef, setMRef] = useState('');

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLoading(true);
    setStatusMsg(null);
    setPreview(null);
    try {
      const parsed = await parseUploadedFile(file, defaultCat);
      if (parsed.length === 0) {
        setStatusMsg({
          type: 'err',
          text:
            lang === 'es'
              ? 'No se detectaron preguntas válidas. Para PDFs escaneados como imagen, usa el formato JSON o CSV.'
              : 'No valid questions detected. For image-scanned PDFs, use JSON or CSV format.'
        });
      } else {
        const res = deduplicateQuestions(parsed, existingQuestions);
        setPreview(res);
      }
    } catch (err: any) {
      setStatusMsg({ type: 'err', text: err?.message || 'Error reading file' });
    } finally {
      setLoading(false);
      e.target.value = '';
    }
  };

  const handleConfirmImport = async () => {
    if (!preview || preview.newQuestions.length === 0) return;
    await db.questions.bulkPut(preview.newQuestions);
    setStatusMsg({
      type: 'ok',
      text: `${t(lang, 'importSuccess')} (+${preview.newQuestions.length})`
    });
    setPreview(null);
    onImported();
  };

  const handleExportAll = () => {
    downloadTextFile(
      `anchor-backup-${new Date().toISOString().slice(0, 10)}.json`,
      JSON.stringify(existingQuestions, null, 2),
      'application/json'
    );
  };

  const handleSaveManual = async (e: React.FormEvent) => {
    e.preventDefault();
    const validOpts = mOpts.filter((o) => o.en.trim() || o.es.trim());
    if ((!mEn.trim() && !mEs.trim()) || validOpts.length < 2) return;

    const q: Question = {
      id: `MAN-${Date.now()}`,
      category: mCat.trim().toUpperCase() || 'GENERAL',
      text: { en: mEn.trim() || mEs.trim(), es: mEs.trim() },
      options: validOpts.map((o) => ({ en: o.en.trim() || o.es.trim(), es: o.es.trim() })),
      correctIndex: Math.min(mCorrect, validOpts.length - 1),
      explanation: { en: '', es: mExpEs.trim() },
      reference: mRef.trim(),
      source: 'manual',
      createdAt: Date.now()
    };

    await db.questions.put(q);
    setMEn('');
    setMEs('');
    setMExpEs('');
    setMRef('');
    setShowManual(false);
    setStatusMsg({ type: 'ok', text: t(lang, 'importSuccess') });
    onImported();
  };

  return (
    <div className="space-y-5 pb-24">
      <div>
        <h1 className="text-xl font-bold">{t(lang, 'importTitle')}</h1>
        <p className="text-xs text-slate-500 mt-0.5">{t(lang, 'importSubtitle')}</p>
      </div>

      {/* Category input for PDF/TXT imports */}
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4 shadow-sm">
        <div>
          <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
            {t(lang, 'categoryLabel')} (para PDF / TXT)
          </label>
          <input
            type="text"
            value={defaultCat}
            onChange={(e) => setDefaultCat(e.target.value)}
            placeholder="Ej: COLREGS, MARPOL, LSA, FFS"
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm font-semibold uppercase"
          />
        </div>

        <label className="flex flex-col items-center justify-center gap-2 p-8 rounded-2xl border-2 border-dashed border-blue-300 dark:border-blue-800 bg-blue-50/50 dark:bg-blue-950/20 cursor-pointer hover:bg-blue-50 transition text-center">
          <Upload className="w-8 h-8 text-blue-600" />
          <span className="text-sm font-bold text-slate-800 dark:text-slate-100">
            {loading ? 'Procesando archivo...' : t(lang, 'dropzoneTitle')}
          </span>
          <span className="text-xs text-slate-500">{t(lang, 'dropzoneHint')}</span>
          <input
            type="file"
            accept=".json,.zip,.csv,.pdf,.txt"
            onChange={handleFileChange}
            className="hidden"
          />
        </label>

        {statusMsg && (
          <div
            className={`flex items-center gap-2 p-3 rounded-xl text-xs font-semibold ${
              statusMsg.type === 'ok'
                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                : 'bg-red-50 text-red-800 border border-red-200'
            }`}
          >
            {statusMsg.type === 'ok' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{statusMsg.text}</span>
          </div>
        )}

        {/* Preview before saving */}
        {preview && (
          <div className="rounded-2xl border border-blue-200 dark:border-blue-800 bg-slate-50 dark:bg-slate-800/50 p-4 space-y-3">
            <h3 className="font-bold text-sm">{t(lang, 'previewTitle')}</h3>
            <div className="flex gap-3 text-xs font-bold">
              <span className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-800">
                {t(lang, 'newDetected')}: {preview.newQuestions.length}
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-amber-100 text-amber-800">
                {t(lang, 'duplicatesSkipped')}: {preview.skippedCount}
              </span>
            </div>

            {preview.newQuestions.length > 0 && (
              <>
                <div className="max-h-52 overflow-y-auto space-y-2 pr-1">
                  {preview.newQuestions.slice(0, 15).map((q, i) => (
                    <div
                      key={q.id}
                      className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                    >
                      <div className="font-bold text-blue-600">
                        {i + 1}. [{q.category}]
                      </div>
                      <div className="line-clamp-2 mt-0.5">{q.text.en || q.text.es}</div>
                    </div>
                  ))}
                </div>

                <button
                  onClick={handleConfirmImport}
                  className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm"
                >
                  {t(lang, 'confirmImport')} (+{preview.newQuestions.length})
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {/* Tools: Templates, Backup & Manual Entry */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <button
          onClick={() => downloadTextFile('plantilla_anchor.csv', CSV_TEMPLATE, 'text/csv')}
          className="flex items-center justify-center gap-2 p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-bold hover:border-blue-400 transition"
        >
          <FileDown className="w-4 h-4 text-emerald-600" />
          Plantilla CSV (Excel)
        </button>

        <button
          onClick={() =>
            downloadTextFile('plantilla_anchor.json', JSON_TEMPLATE, 'application/json')
          }
          className="flex items-center justify-center gap-2 p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-bold hover:border-blue-400 transition"
        >
          <FileText className="w-4 h-4 text-blue-600" />
          Plantilla JSON
        </button>

        <button
          onClick={handleExportAll}
          className="flex items-center justify-center gap-2 p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-bold hover:border-blue-400 transition"
        >
          <DatabaseBackup className="w-4 h-4 text-indigo-600" />
          {t(lang, 'exportBackup')}
        </button>
      </div>

      {/* Manual Question Creator */}
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
        <button
          onClick={() => setShowManual((v) => !v)}
          className="w-full flex items-center justify-between font-bold text-sm"
        >
          <span className="flex items-center gap-2">
            <PlusCircle className="w-4 h-4 text-blue-600" />
            {t(lang, 'addManual')}
          </span>
          <span className="text-xs text-blue-600">{showManual ? '−' : '+'}</span>
        </button>

        {showManual && (
          <form onSubmit={handleSaveManual} className="space-y-3 text-xs">
            <input
              type="text"
              value={mCat}
              onChange={(e) => setMCat(e.target.value)}
              placeholder="Categoría (ej. LSA, FFS, ES, COLREGS)"
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent p-2.5 font-semibold uppercase"
            />
            <textarea
              rows={2}
              value={mEn}
              onChange={(e) => setMEn(e.target.value)}
              placeholder="Enunciado en inglés (EN)"
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent p-2.5"
            />
            <textarea
              rows={2}
              value={mEs}
              onChange={(e) => setMEs(e.target.value)}
              placeholder="Enunciado en español (ES)"
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent p-2.5"
            />

            <div className="space-y-2">
              {mOpts.map((o, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="correct"
                    checked={mCorrect === idx}
                    onChange={() => setMCorrect(idx)}
                  />
                  <input
                    type="text"
                    value={o.en}
                    onChange={(e) => {
                      const next = [...mOpts];
                      next[idx] = { ...next[idx], en: e.target.value };
                      setMOpts(next);
                    }}
                    placeholder={`Opción ${String.fromCharCode(65 + idx)} (EN)`}
                    className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent p-2"
                  />
                  <input
                    type="text"
                    value={o.es}
                    onChange={(e) => {
                      const next = [...mOpts];
                      next[idx] = { ...next[idx], es: e.target.value };
                      setMOpts(next);
                    }}
                    placeholder={`Opción ${String.fromCharCode(65 + idx)} (ES)`}
                    className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent p-2"
                  />
                </div>
              ))}
            </div>

            <textarea
              rows={2}
              value={mExpEs}
              onChange={(e) => setMExpEs(e.target.value)}
              placeholder="Explicación técnica (opcional)"
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent p-2.5"
            />
            <input
              type="text"
              value={mRef}
              onChange={(e) => setMRef(e.target.value)}
              placeholder="Referencia normativa (ej. SOLAS Cap. III)"
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent p-2.5"
            />

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-blue-600 text-white font-bold text-sm"
            >
              {t(lang, 'saveChanges')}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
