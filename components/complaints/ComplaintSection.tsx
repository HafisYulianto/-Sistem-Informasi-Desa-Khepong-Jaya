'use client';

import { useState } from 'react';
import Image from 'next/image';
import {
  Send,
  Upload,
  CheckCircle2,
  Clock,
  AlertTriangle,
  ShieldCheck,
  MessageSquare,
  Inbox,
} from 'lucide-react';
import { compressImageToWebP } from '@/lib/utils/compression';
import { submitComplaint } from '@/lib/actions/mutations';
import { PublicComplaint } from '@/lib/types/database';

interface ComplaintSectionProps {
  initialComplaints: PublicComplaint[];
}

export default function ComplaintSection({ initialComplaints }: ComplaintSectionProps) {
  const [complaints, setComplaints] = useState<PublicComplaint[]>(initialComplaints);
  const [formData, setFormData] = useState({
    citizen_name: '',
    citizen_nik: '',
    citizen_phone: '',
    citizen_email: '',
    title: '',
    description: '',
  });
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isCompressing, setIsCompressing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setIsCompressing(true);
      try {
        const compressed = await compressImageToWebP(file);
        setSelectedFile(compressed);
      } catch {
        setSelectedFile(file);
      } finally {
        setIsCompressing(false);
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setMessage(null);

    let photoUrl = '';
    // If selectedFile is present and Supabase storage is active, upload here or handle gracefully
    if (selectedFile) {
      photoUrl = URL.createObjectURL(selectedFile); // Instant local preview representation
    }

    const res = await submitComplaint({
      ...formData,
      photo_proof_url: photoUrl,
    });

    if (res.success) {
      setMessage({
        text: 'Aspirasi / pengaduan Anda berhasil dikirim ke Pemerintah Desa. Petugas akan segera memverifikasi laporan Anda.',
        type: 'success',
      });
      // Add optimistic item
      const newItem: PublicComplaint = {
        id: Math.random().toString(),
        citizen_name: formData.citizen_name,
        citizen_nik: formData.citizen_nik || null,
        citizen_phone: formData.citizen_phone || null,
        citizen_email: formData.citizen_email || null,
        title: formData.title,
        description: formData.description,
        photo_proof_url: photoUrl || null,
        status: 'menunggu',
        official_response: null,
        is_public: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      setComplaints([newItem, ...complaints]);
      setFormData({
        citizen_name: '',
        citizen_nik: '',
        citizen_phone: '',
        citizen_email: '',
        title: '',
        description: '',
      });
      setSelectedFile(null);
    } else {
      setMessage({
        text: res.error || 'Terjadi kendala saat mengirimkan laporan.',
        type: 'error',
      });
    }

    setIsSubmitting(false);
  };

  const inputClass =
    'w-full rounded-xl border border-slate-200 bg-slate-50/60 px-4 py-2.5 text-slate-800 transition-all placeholder:text-slate-400 focus:border-primary focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/20';

  return (
    <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
      {/* 1. Complaint Submission Form */}
      <div className="lg:col-span-5">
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
              Identitas NIK dienkripsi dan hanya dapat dilihat oleh Tim Administrator Desa.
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
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Jelaskan secara rinci permasalahan yang terjadi..."
                  className={`${inputClass} resize-none`}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700">
                  Unggah Bukti Foto (Otomatis Di-compress WebP)
                </label>
                <div className="relative cursor-pointer rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/60 p-4 text-center transition-all hover:border-primary/50 hover:bg-primary-light/30">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                    className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                  />
                  <div className="flex flex-col items-center justify-center space-y-1">
                    <Upload className="h-6 w-6 text-slate-400" />
                    <span className="text-xs font-semibold text-slate-600">
                      {selectedFile
                        ? `Foto dipilih: ${selectedFile.name}`
                        : 'Pilih foto lampiran bukti'}
                    </span>
                    <span className="text-[10px] text-slate-400">Maks 5MB • Otomatis WebP</span>
                  </div>
                </div>
                {isCompressing && (
                  <p className="mt-1 animate-pulse text-[10px] font-bold text-primary">
                    Mengompresi gambar ke WebP...
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={isSubmitting || isCompressing}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3.5 text-sm font-extrabold text-white shadow-md transition-all hover:-translate-y-0.5 hover:bg-primary-hover hover:shadow-glow disabled:translate-y-0 disabled:bg-slate-300"
              >
                <Send className="h-4 w-4" />
                <span>{isSubmitting ? 'Mengirimkan...' : 'Kirim Laporan Sekarang'}</span>
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* 2. Public Live Complaints & Follow-up Tracker */}
      <div className="space-y-6 lg:col-span-7">
        <div
          data-reveal="up"
          data-reveal-delay="0.1"
          className="flex flex-wrap items-center justify-between gap-3"
        >
          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-primary">
              Transparansi Tindak Lanjut
            </span>
            <h3 className="font-heading text-xl font-black tracking-tight text-slate-900 sm:text-2xl">
              Status Tindak Lanjut Pengaduan Warga
            </h3>
          </div>
          <span className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-bold text-slate-600 shadow-sm">
            {complaints.length} Laporan Tercatat
          </span>
        </div>

        <div className="space-y-4">
          {complaints.length === 0 && (
            <div className="rounded-[2rem] border border-slate-200/70 bg-white p-10 text-center shadow-soft">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                <Inbox className="h-7 w-7" />
              </div>
              <p className="text-sm text-slate-500">
                Belum ada laporan pengaduan yang dipublikasikan.
              </p>
            </div>
          )}

          {complaints.map((item) => {
            const statusBadge =
              item.status === 'selesai'
                ? {
                    bg: 'bg-emerald-50',
                    text: 'text-emerald-700',
                    border: 'border-emerald-200',
                    label: 'Selesai Ditindaklanjuti',
                    icon: CheckCircle2,
                  }
                : item.status === 'diproses'
                ? {
                    bg: 'bg-blue-50',
                    text: 'text-blue-700',
                    border: 'border-blue-200',
                    label: 'Sedang Diproses',
                    icon: Clock,
                  }
                : {
                    bg: 'bg-amber-50',
                    text: 'text-amber-700',
                    border: 'border-amber-200',
                    label: 'Menunggu Verifikasi',
                    icon: AlertTriangle,
                  };

            const StatusIcon = statusBadge.icon;

            return (
              <div
                key={item.id}
                className="space-y-4 rounded-[2rem] border border-slate-200/70 bg-white p-6 shadow-soft transition-shadow hover:shadow-card sm:p-7"
              >
                <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
                  <div className="space-y-1">
                    <span className="text-xs text-slate-400">
                      Oleh: <strong className="text-slate-700">{item.citizen_name}</strong> •{' '}
                      {new Date(item.created_at).toLocaleDateString('id-ID', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </span>
                    <h4 className="font-heading text-lg font-extrabold leading-snug text-slate-900">
                      {item.title}
                    </h4>
                  </div>
                  <span
                    className={`inline-flex flex-shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold ${statusBadge.bg} ${statusBadge.text} ${statusBadge.border}`}
                  >
                    <StatusIcon className="h-3.5 w-3.5" />
                    <span>{statusBadge.label}</span>
                  </span>
                </div>

                <p className="whitespace-pre-line text-sm leading-relaxed text-slate-600">
                  {item.description}
                </p>

                {item.photo_proof_url && (
                  <div className="relative h-24 w-36 overflow-hidden rounded-xl border border-slate-200 shadow-sm">
                    <Image
                      src={item.photo_proof_url}
                      alt="Bukti Pengaduan"
                      fill
                      className="object-cover"
                      sizes="144px"
                    />
                  </div>
                )}

                {/* Tanggapan Resmi Pemerintah Desa */}
                {item.official_response && (
                  <div className="mt-4 space-y-1.5 rounded-2xl border-l-4 border-primary bg-primary-light/40 p-4">
                    <div className="flex items-center gap-1.5 text-xs font-extrabold text-primary">
                      <MessageSquare className="h-3.5 w-3.5" />
                      <span>Tanggapan Resmi Pemerintah Desa Khepong Jaya:</span>
                    </div>
                    <p className="text-xs leading-relaxed text-slate-700">
                      {item.official_response}
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
