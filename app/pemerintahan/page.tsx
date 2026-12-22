import Image from 'next/image';
import { Award, UserCheck, User, ShieldCheck, Users } from 'lucide-react';
import { getVillageOfficials } from '@/lib/data/api';
import PageHero from '@/components/public/PageHero';

export const metadata = {
  title: 'Struktur Organisasi & Perangkat Desa',
  description: 'Pemerintahan Desa Khepong Jaya dan jajaran aparatur pelayan masyarakat.',
};

export default async function PemerintahanPage() {
  const officials = await getVillageOfficials();

  // Find Kepala Desa for top spotlight
  const kades = officials.find((o) => o.position.toLowerCase().includes('kepala desa'));
  const otherOfficials = officials.filter((o) => o.id !== kades?.id);

  return (
    <div>
      <PageHero
        eyebrow="Tata Kelola Desa"
        title="Pemerintah Desa Khepong Jaya"
        description="Jajaran aparatur desa yang berdedikasi melayani kepentingan warga secara profesional, transparan, dan amanah."
      />

      <div className="relative overflow-hidden py-14 sm:py-20">
        <div className="pointer-events-none absolute inset-0 bg-soft-grid-dark opacity-40" />
        <div className="relative mx-auto max-w-7xl space-y-16 px-4 sm:px-6 lg:px-8">
          {/* Kepala Desa Spotlight */}
          {kades ? (
            <div data-reveal="up" className="mx-auto max-w-4xl">
              <div className="relative overflow-hidden rounded-[2rem] border border-slate-200/70 bg-white shadow-card">
                <div className="h-2 w-full bg-gradient-to-r from-primary via-emerald-400 to-accent" />
                <div className="grid grid-cols-1 items-center gap-8 p-8 sm:grid-cols-12 sm:p-10 lg:p-12">
                  <div className="sm:col-span-5">
                    <div className="group relative mx-auto w-full max-w-[240px]">
                      <div className="absolute -inset-2 rounded-[1.75rem] bg-gradient-to-br from-primary/20 via-transparent to-accent/20 blur-sm" />
                      <div className="relative mx-auto h-64 w-48 overflow-hidden rounded-[1.5rem] border-4 border-white bg-slate-100 shadow-lg ring-1 ring-slate-200 transition-transform duration-300 group-hover:scale-[1.02] sm:h-72 sm:w-56">
                        {kades.photo_url ? (
                          <Image
                            src={kades.photo_url}
                            alt={kades.name}
                            fill
                            className="object-cover"
                            sizes="224px"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-emerald-50 to-slate-100 text-slate-300">
                            <User className="h-20 w-20" />
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4 text-center sm:col-span-7 sm:text-left">
                    <div className="inline-flex items-center gap-2 rounded-full bg-primary-light px-3.5 py-1.5 text-[11px] font-extrabold uppercase tracking-[0.16em] text-primary">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      <span>{kades.position}</span>
                    </div>
                    <h2 className="font-heading text-3xl font-black tracking-tight text-slate-900 sm:text-4xl">
                      {kades.name}
                    </h2>
                    <div className="flex flex-col gap-2 text-sm text-slate-500 sm:items-start">
                      {kades.nip && (
                        <p className="inline-flex items-center justify-center gap-2 sm:justify-start">
                          <Award className="h-4 w-4 text-primary" />
                          <span>NIP/NIAP: {kades.nip}</span>
                        </p>
                      )}
                      <p className="inline-flex items-center justify-center gap-2 sm:justify-start">
                        <UserCheck className="h-4 w-4 text-primary" />
                        <span>Masa Jabatan: {kades.period || 'PAW 2026'}</span>
                      </p>
                    </div>
                    <p className="max-w-md pt-2 text-sm leading-relaxed text-slate-500">
                      Pimpinan Pemerintah Desa Khepong Jaya yang mengemban amanah pelayanan publik
                      dan pembangunan desa.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div
              data-reveal="up"
              className="rounded-3xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500"
            >
              Data pimpinan desa belum tersedia.
            </div>
          )}

          {/* Other Officials Grid */}
          {otherOfficials.length > 0 && (
            <div>
              <div className="mb-10 text-center">
                <div
                  data-reveal="up"
                  className="inline-flex items-center gap-2 rounded-full bg-primary-light px-3.5 py-1.5 text-[11px] font-extrabold uppercase tracking-[0.16em] text-primary"
                >
                  <Users className="h-3.5 w-3.5" />
                  <span>Perangkat Desa</span>
                </div>
                <h3
                  data-heading-reveal
                  className="mt-4 font-heading text-2xl font-black tracking-tight text-slate-900"
                >
                  Perangkat &amp; Pelaksana Teknis Desa
                </h3>
              </div>
              <div
                data-stagger
                data-stagger-y="24"
                data-stagger-step="0.07"
                className="grid grid-cols-1 gap-7 sm:grid-cols-2 lg:grid-cols-4"
              >
                {otherOfficials.map((officer) => (
                  <div
                    key={officer.id}
                    className="group rounded-3xl border border-slate-200/70 bg-white p-6 text-center shadow-soft transition-all duration-300 hover:-translate-y-1.5 hover:border-primary/20 hover:shadow-card"
                  >
                    <div className="relative mx-auto mb-5 h-48 w-36 overflow-hidden rounded-2xl border-2 border-white bg-slate-100 shadow-md ring-1 ring-slate-100">
                      {officer.photo_url ? (
                        <Image
                          src={officer.photo_url}
                          alt={officer.name}
                          fill
                          className="object-cover"
                          sizes="144px"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-emerald-50 to-slate-100 text-slate-300">
                          <User className="h-16 w-16" />
                        </div>
                      )}
                    </div>
                    <span className="mb-2 inline-block rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-700">
                      {officer.position}
                    </span>
                    <h4 className="font-heading text-base font-extrabold text-slate-900">
                      {officer.name}
                    </h4>
                    {officer.nip && (
                      <p className="mt-1 text-[11px] text-slate-400">NIP: {officer.nip}</p>
                    )}
                    <p className="mt-1 text-[11px] text-slate-500">
                      Periode: {officer.period || 'PAW 2026'}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
