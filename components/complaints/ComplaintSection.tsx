'use client';

import { useState } from 'react';
import { AlertTriangle, CheckCircle2, Send, ShieldCheck } from 'lucide-react';
import { submitComplaint } from '@/lib/actions/mutations';

const initialForm = {
  citizen_name: '',
  citizen_nik: '',
  citizen_phone: '',
  title: '',
  description: '',
};

export default function ComplaintSection() {
  const [formData, setFormData] = useState(initialForm);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setIsSubmitting(true);
    setMessage(null);

    try {
      const result = await submitComplaint(formData);
      if (result.success) {
        setFormData(initialForm);
      }
      setMessage(result.success
        ? { type: 'success', text: 'Laporan Anda telah diterima secara privat oleh petugas desa.' }
        : { type: 'error', text: result.error || 'Laporan belum dapat dikirim. Silakan coba kembali.' });
    } catch {
      setMessage({ type: 'error', text: 'Laporan belum dapat dikirim. Silakan coba kembali.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputClass =
    'w-full rounded-xl border border-slate-200 bg-slate-50/60 px-4 py-2.5 text-slate-800 transition-all placeholder:text-slate-400 focus:border-primary focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/20';

  return (
    <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
      <div className="lg:col-span-12">
        <div
          data-reveal="up"
          className="sticky top-28 overflow-hidden rounded-[2rem] border border-slate-200/70 bg-white shadow-card"
        >
          <div className="h-2 w-full bg-gradient-to-r from-primary via-emerald-400 to-accent" />
          <div className="p-6 sm:p-8">
            <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-primary-light px-3 py-1 text-[11px] font-extrabold uppercase tracking-[0.14em] text-primary">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Form Pengaduan &amp; Aspirasi</span>
            </div>
            <h2 className="font-heading text-2xl font-black tracking-tight text-slate-900">
              Sampaikan Suara Anda
            </h2>
            <p className="mb-6 mt-1.5 text-xs leading-relaxed text-slate-500 sm:text-sm">
              Data pengaduan hanya dapat dilihat oleh petugas yang berwenang.
            </p>

            {message && (
              <div
                className={`mb-6 flex items-start gap-3 rounded-2xl border p-4 text-xs font-semibold sm:text-sm ${
                  message.type === 'success'
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                    : 'border-rose-200 bg-rose-50 text-rose-800'
                }`}
              >
                {message.type === 'success' ? (
                  <CheckCircle2 className="h-5 w-5 flex-shrink-0 text-emerald-600" />
                ) : (
                  <AlertTriangle className="h-5 w-5 flex-shrink-0 text-rose-600" />
                )}
                <span>{message.text}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4 text-sm">
              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700">
                  Nama Lengkap Pelapor *
                </label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={formData.citizen_name}
                  onChange={(e) => setFormData({ ...formData, citizen_name: e.target.value })}
                  placeholder="Contoh: Budi Santoso"
                  className={inputClass}
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-700">
                    Nomor NIK KTP
                  </label>
                  <input
                    type="text"
                    maxLength={16}
                    value={formData.citizen_nik}
                    onChange={(e) => setFormData({ ...formData, citizen_nik: e.target.value })}
                    placeholder="16 Digit NIK"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-700">
                    Nomor WhatsApp *
                  </label>
                  <input
                    type="tel"
                    required
                    maxLength={25}
                    value={formData.citizen_phone}
                    onChange={(e) => setFormData({ ...formData, citizen_phone: e.target.value })}
                    placeholder="0812xxxxxxx"
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700">
                  Judul Laporan / Pengaduan *
                </label>
                <input
                  type="text"
                  required
                  maxLength={160}
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="Contoh: Lampu Jalan Padam di RT 03"
                  className={inputClass}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700">
                  Isi Lengkap Laporan &amp; Lokasi Kejadian *
                </label>
                <textarea
                  required
                  rows={4}
                  maxLength={5000}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Jelaskan secara rinci permasalahan yang terjadi..."
                  className={`${inputClass} resize-none`}
                />
              </div>

              <p className="text-xs text-slate-600">Lampiran foto belum tersedia.</p>

              <button
                type="submit"
                disabled={isSubmitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3.5 text-sm font-extrabold text-white shadow-md transition-all hover:-translate-y-0.5 hover:bg-primary-hover hover:shadow-glow disabled:translate-y-0 disabled:bg-slate-300"
              >
                <Send className="h-4 w-4" />
                <span>{isSubmitting ? 'Mengirimkan...' : 'Kirim Laporan Sekarang'}</span>
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
