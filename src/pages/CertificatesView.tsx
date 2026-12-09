import React, { useEffect, useMemo, useState } from 'react';
import {
  FileBadge2,
  Plus,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Calendar
} from 'lucide-react';
import type { Language } from '../types';
import { t } from '../i18n/translations';

interface CertificatesViewProps {
  lang: Language;
}

interface OfficerCert {
  id: string;
  name: string;
  number?: string;
  expiryDate: string; // YYYY-MM-DD
  notes?: string;
}

const STORAGE_KEY = 'anchor_officer_certs_v1';

const PRESETS = [
  { es: 'Título STCW / CoC', en: 'STCW Certificate of Competency (CoC)' },
  { es: 'Certificado Médico Marítimo', en: 'Seafarer Medical Certificate' },
  { es: 'Libreta de Embarco', en: 'Seaman’s Discharge Book' },
  { es: 'Pasaporte', en: 'Passport' },
  { es: 'Visa Marítima (C1/D)', en: 'US C1/D Crew Visa' },
  { es: 'Cursos Básicos STCW (BST / AFF / PSCRB)', en: 'STCW Basic Safety (BST / AFF / PSCRB)' }
];

function getDaysUntil(dateStr: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(dateStr + 'T00:00:00');
  if (Number.isNaN(target.getTime())) return 0;
  return Math.ceil((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

export const CertificatesView: React.FC<CertificatesViewProps> = ({ lang }) => {
  const [certs, setCerts] = useState<OfficerCert[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [number, setNumber] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(certs));
    } catch {
      // ignore storage errors
    }
  }, [certs]);

  const sortedCerts = useMemo(() => {
    return [...certs].sort((a, b) => a.expiryDate.localeCompare(b.expiryDate));
  }, [certs]);

  const summary = useMemo(() => {
    let valid = 0;
    let soon = 0;
    let expired = 0;
    for (const c of certs) {
      const d = getDaysUntil(c.expiryDate);
      if (d < 0) expired++;
      else if (d <= 90) soon++;
      else valid++;
    }
    return { valid, soon, expired };
  }, [certs]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !expiryDate) return;
    const item: OfficerCert = {
      id: `CERT-${Date.now()}`,
      name: name.trim(),
      number: number.trim() || undefined,
      expiryDate,
      notes: notes.trim() || undefined
    };
    setCerts((prev) => [...prev, item]);
    setName('');
    setNumber('');
    setExpiryDate('');
    setNotes('');
    setShowForm(false);
  };

  const handleDelete = (id: string) => {
    setCerts((prev) => prev.filter((c) => c.id !== id));
  };

  return (
    <div className="space-y-4 pb-24">
      {/* Header */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-sm space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-teal-100 dark:bg-teal-900/40 text-teal-700 dark:text-teal-300 flex items-center justify-center">
              <FileBadge2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold">{t(lang, 'certsTitle')}</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t(lang, 'certsSubtitle')}
              </p>
            </div>
          </div>
          <button
            onClick={() => setShowForm((v) => !v)}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>{lang === 'es' ? 'Agregar' : 'Add'}</span>
          </button>
        </div>

        {/* Traffic light counters */}
        <div className="grid grid-cols-3 gap-2">
          <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-center">
            <div className="text-lg font-black text-emerald-600 dark:text-emerald-400">
              {summary.valid}
            </div>
            <div className="text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-300">
              {lang === 'es' ? 'Vigentes' : 'Valid'}
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-center">
            <div className="text-lg font-black text-amber-600 dark:text-amber-400">
              {summary.soon}
            </div>
            <div className="text-[10px] font-bold uppercase text-amber-700 dark:text-amber-300">
              {lang === 'es' ? '≤ 90 días' : '≤ 90 days'}
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 text-center">
            <div className="text-lg font-black text-red-600 dark:text-red-400">
              {summary.expired}
            </div>
            <div className="text-[10px] font-bold uppercase text-red-700 dark:text-red-300">
              {lang === 'es' ? 'Vencidos' : 'Expired'}
            </div>
          </div>
        </div>
      </div>

      {/* Add Form */}
      {showForm && (
        <form
          onSubmit={handleAdd}
          className="rounded-2xl bg-white dark:bg-slate-900 border border-blue-200 dark:border-blue-800 p-4 shadow-sm space-y-3"
        >
          <div className="text-xs font-extrabold text-slate-700 dark:text-slate-200">
            {lang === 'es' ? 'Nuevo Documento / Certificado' : 'New Document / Certificate'}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {PRESETS.map((p) => (
              <button
                type="button"
                key={p.en}
                onClick={() => setName(p[lang])}
                className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-blue-50 dark:hover:bg-blue-950/50 text-[11px] font-semibold text-slate-700 dark:text-slate-300"
              >
                + {p[lang]}
              </button>
            ))}
          </div>

          <div className="space-y-2.5">
            <div>
              <label className="block text-[11px] font-bold text-slate-500 mb-1">
                {lang === 'es' ? 'Nombre del documento *' : 'Document name *'}
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={lang === 'es' ? 'Ej: Título STCW, Certificado Médico...' : 'e.g. STCW CoC, Medical...'}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm font-semibold"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">
                  {lang === 'es' ? 'Fecha de vencimiento *' : 'Expiry date *'}
                </label>
                <input
                  type="date"
                  required
                  value={expiryDate}
                  onChange={(e) => setExpiryDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm font-semibold"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">
                  {lang === 'es' ? 'Número / Código (opcional)' : 'Number / Code (optional)'}
                </label>
                <input
                  type="text"
                  value={number}
                  onChange={(e) => setNumber(e.target.value)}
                  placeholder="Ej: PE-123456"
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-500 mb-1">
                {lang === 'es' ? 'Notas (opcional)' : 'Notes (optional)'}
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={lang === 'es' ? 'Ej: Renovar en DICAPI / clínica autorizada' : 'e.g. Renew at flag administration'}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="flex gap-2 pt-1">
            <button
              type="submit"
              className="flex-1 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold"
            >
              {t(lang, 'saveChanges')}
            </button>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold"
            >
              {t(lang, 'cancel')}
            </button>
          </div>
        </form>
      )}

      {/* List */}
      {sortedCerts.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center space-y-2.5">
          <FileBadge2 className="w-10 h-10 text-teal-500 mx-auto opacity-80" />
          <p className="text-sm text-slate-600 dark:text-slate-300 max-w-sm mx-auto">
            {lang === 'es'
              ? 'Guarda aquí tus títulos STCW, certificado médico, pasaporte y libreta de embarco para controlar sus vencimientos 100% offline.'
              : 'Store your STCW certificates, medical, passport and seaman book expiry dates here 100% offline.'}
          </p>
          <button
            onClick={() => setShowForm(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold"
          >
            <Plus className="w-4 h-4" />
            {lang === 'es' ? 'Agregar primer documento' : 'Add first document'}
          </button>
        </div>
      ) : (
        <div className="space-y-2.5">
          {sortedCerts.map((c) => {
            const days = getDaysUntil(c.expiryDate);
            const isExpired = days < 0;
            const isSoon = days >= 0 && days <= 90;

            const badgeClass = isExpired
              ? 'bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-200 border-red-300 dark:border-red-800'
              : isSoon
                ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-200 border-amber-300 dark:border-amber-800'
                : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200 border-emerald-300 dark:border-emerald-800';

            const StatusIcon = isExpired ? XCircle : isSoon ? AlertTriangle : CheckCircle2;

            return (
              <div
                key={c.id}
                className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-sm flex items-start justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-extrabold text-sm text-slate-900 dark:text-white">
                      {c.name}
                    </h3>
                    {c.number && (
                      <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[10px] font-mono font-bold text-slate-600 dark:text-slate-300">
                        {c.number}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>
                      {lang === 'es' ? 'Vence:' : 'Expires:'} <strong>{c.expiryDate}</strong>
                    </span>
                  </div>
                  {c.notes && (
                    <p className="text-xs text-slate-600 dark:text-slate-400">{c.notes}</p>
                  )}
                  <div className="pt-1">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${badgeClass}`}
                    >
                      <StatusIcon className="w-3.5 h-3.5" />
                      {isExpired
                        ? lang === 'es'
                          ? `Vencido hace ${Math.abs(days)} días`
                          : `Expired ${Math.abs(days)} days ago`
                        : lang === 'es'
                          ? `Faltan ${days} días`
                          : `${days} days left`}
                    </span>
                  </div>
                </div>

                <button
                  onClick={() => handleDelete(c.id)}
                  title={lang === 'es' ? 'Eliminar' : 'Delete'}
                  className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 transition shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
