import Link from 'next/link';
import { FileQuestion, ArrowLeft, Home } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="relative flex min-h-[68vh] items-center justify-center overflow-hidden px-4 py-16">
      <div className="pointer-events-none absolute inset-0 bg-soft-grid-dark opacity-40" />
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-80 w-80 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/10 blur-3xl" />

      <div className="relative w-full max-w-lg rounded-[2rem] border border-slate-200/70 bg-white p-8 text-center shadow-card sm:p-12">
        <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-primary/15 to-accent/15 text-primary ring-1 ring-primary/10">
          <FileQuestion className="h-9 w-9" />
        </div>
        <span className="inline-block rounded-full bg-primary-light px-3.5 py-1 text-[11px] font-extrabold uppercase tracking-[0.16em] text-primary">
          Error 404
        </span>
        <h1 className="mt-4 font-heading text-3xl font-black tracking-tight text-slate-900 sm:text-4xl">
          Halaman Tidak Ditemukan
        </h1>
        <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-slate-500">
          Halaman atau dokumen desa yang Anda tuju belum diterbitkan atau telah dipindahkan oleh
          pengelola website.
        </p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Link
            href="/"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3 text-xs font-extrabold text-white shadow-md transition-all hover:-translate-y-0.5 hover:bg-primary-hover hover:shadow-glow"
          >
            <Home className="h-4 w-4" />
            <span>Kembali ke Beranda</span>
          </Link>
          <Link
            href="/berita"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-6 py-3 text-xs font-extrabold text-slate-700 shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/30 hover:text-primary"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Lihat Berita Desa</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
