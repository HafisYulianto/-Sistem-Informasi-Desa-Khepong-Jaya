'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import {
  MapPin,
  Phone,
  Mail,
  Facebook,
  Instagram,
  Youtube,
  ExternalLink,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react';
import { SiteIdentity, SiteFooter } from '@/lib/types/database';

interface FooterProps {
  identity: SiteIdentity;
  footer: SiteFooter;
}

const quickLinks = [
  { href: '/visi-misi', label: 'Visi & Misi' },
  { href: '/sejarah', label: 'Sejarah Desa' },
  { href: '/pemerintahan', label: 'Struktur Pemerintahan' },
  { href: '/apbdes', label: 'Transparansi APBDes' },
  { href: '/umkm', label: 'Potensi & UMKM Desa' },
  { href: '/pengaduan', label: 'Layanan Aspirasi Warga' },
];

export default function Footer({ identity, footer }: FooterProps) {
  const pathname = usePathname() || '/';
  const hidePublicChrome = ['/login', '/admin'].some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  );

  if (hidePublicChrome) return null;

  const hasSocial = Boolean(
    footer.social_media.facebook ||
      footer.social_media.instagram ||
      footer.social_media.youtube
  );

  return (
    <footer className="relative overflow-hidden bg-slate-950 text-slate-300">
      {/* Decorative background */}
      <div className="absolute inset-0 bg-gradient-to-br from-slate-950 via-emerald-950/90 to-slate-950" />
      <div className="absolute inset-0 bg-soft-grid opacity-40" />
      <div
        data-parallax="22"
        className="pointer-events-none absolute -top-32 right-[-6%] h-80 w-80 rounded-full bg-primary/20 blur-3xl"
      />
      <div
        data-parallax="-18"
        className="pointer-events-none absolute bottom-[-10rem] left-[-4%] h-72 w-72 rounded-full bg-accent/10 blur-3xl"
      />
      <div className="relative h-1 w-full bg-gradient-to-r from-primary via-accent to-primary" />

      <div className="relative mx-auto max-w-7xl px-4 pb-10 pt-16 sm:px-6 lg:px-8">
        <div data-stagger data-stagger-y="22" className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          {/* Identity & About */}
          <div className="space-y-5 lg:col-span-4">
            <Link href="/" className="group inline-flex items-center gap-3.5">
              <div className="rounded-2xl bg-gradient-to-br from-primary via-primary to-accent p-[2px] shadow-glow transition-transform duration-300 group-hover:scale-105">
                <div className="relative h-12 w-12 overflow-hidden rounded-[14px] bg-white">
                  <Image
                    src={identity.logo_url}
                    alt={identity.village_name}
                    fill
                    className="object-contain p-1.5"
                    sizes="48px"
                  />
                </div>
              </div>
              <div>
                <div className="font-heading text-lg font-black tracking-tight text-white">
                  {identity.village_name}
                </div>
                <div className="mt-0.5 text-[11px] font-medium text-emerald-200/80">
                  Kec. {identity.subdistrict}, Kab. {identity.district}
                </div>
              </div>
            </Link>

            <p className="max-w-md text-sm leading-relaxed text-slate-400">
              {footer.about_text}
            </p>

            <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5 text-[11px] font-semibold text-emerald-200 backdrop-blur-sm">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Portal Informasi Resmi Desa</span>
            </div>

            {hasSocial && (
              <div className="flex items-center gap-3 pt-1">
                {footer.social_media.facebook && (
                  <a
                    href={footer.social_media.facebook}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Facebook Desa"
                    className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-300 transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:bg-primary hover:text-white"
                  >
                    <Facebook className="h-4 w-4" />
                  </a>
                )}
                {footer.social_media.instagram && (
                  <a
                    href={footer.social_media.instagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Instagram Desa"
                    className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-300 transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:bg-primary hover:text-white"
                  >
                    <Instagram className="h-4 w-4" />
                  </a>
                )}
                {footer.social_media.youtube && (
                  <a
                    href={footer.social_media.youtube}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="YouTube Desa"
                    className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-300 transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:bg-primary hover:text-white"
                  >
                    <Youtube className="h-4 w-4" />
                  </a>
                )}
              </div>
            )}
          </div>

          {/* Quick Links */}
          <div className="lg:col-span-2">
            <h3 className="mb-5 text-xs font-extrabold uppercase tracking-[0.18em] text-white">
              Tautan Cepat
            </h3>
            <ul className="space-y-3 text-sm">
              {quickLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="group inline-flex items-center gap-2 text-slate-400 transition-colors hover:text-emerald-300"
                  >
                    <ArrowRight className="h-3.5 w-3.5 text-primary opacity-0 transition-all duration-200 group-hover:translate-x-0.5 group-hover:opacity-100" />
                    <span className="-ml-5 transition-all duration-200 group-hover:ml-0">
                      {link.label}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact Office */}
          <div className="space-y-4 lg:col-span-3">
            <h3 className="text-xs font-extrabold uppercase tracking-[0.18em] text-white">
              Kantor Desa
            </h3>
            <div className="flex items-start gap-3 text-sm text-slate-400">
              <div className="mt-0.5 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-primary/15 text-emerald-400">
                <MapPin className="h-4 w-4" />
              </div>
              <span className="leading-relaxed">{footer.office_address}</span>
            </div>
            {footer.whatsapp && (
              <div className="flex items-center gap-3 text-sm text-slate-400">
                <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-primary/15 text-emerald-400">
                  <Phone className="h-4 w-4" />
                </div>
                <a
                  href={`https://wa.me/${footer.whatsapp.replace(/[^0-9]/g, '')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 transition-colors hover:text-emerald-300"
                >
                  <span>WhatsApp: {footer.whatsapp}</span>
                  <ExternalLink className="ml-0.5 h-3 w-3 text-slate-500" />
                </a>
              </div>
            )}
            {footer.email && (
              <div className="flex items-center gap-3 text-sm text-slate-400">
                <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-primary/15 text-emerald-400">
                  <Mail className="h-4 w-4" />
                </div>
                <a
                  href={`mailto:${footer.email}`}
                  className="transition-colors hover:text-emerald-300"
                >
                  {footer.email}
                </a>
              </div>
            )}
          </div>

          {/* Map Embed */}
          <div className="lg:col-span-3">
            <h3 className="mb-5 text-xs font-extrabold uppercase tracking-[0.18em] text-white">
              Lokasi Desa
            </h3>
            {footer.maps_embed ? (
              <div className="h-48 w-full overflow-hidden rounded-2xl border border-white/10 bg-white/5 p-1 shadow-card">
                <iframe
                  title="Peta Lokasi Desa"
                  src={footer.maps_embed}
                  width="100%"
                  height="100%"
                  className="h-full w-full rounded-xl"
                  style={{ border: 0 }}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>
            ) : (
              <div className="flex h-48 w-full items-center justify-center rounded-2xl border border-dashed border-white/15 bg-white/5 px-6 text-center text-xs text-slate-400">
                Peta lokasi belum tersedia.
              </div>
            )}
          </div>
        </div>

        {/* Program supporter */}
        <div
          data-reveal="up"
          data-reveal-start="top bottom-=40"
          className="mt-12 flex flex-col items-center justify-between gap-5 rounded-2xl border border-white/10 bg-white/[0.04] px-5 py-5 sm:flex-row sm:px-6"
        >
          <p className="max-w-xl text-center text-xs leading-relaxed text-slate-400 sm:text-left">
            Website ini dipersembahkan oleh{' '}
            <span className="font-semibold text-slate-200">Mahasiswa Universitas Teknokrat</span>{' '}
            melalui dukungan{' '}
            <span className="font-semibold text-emerald-300">Program Kemdikbudristek RI</span>.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white p-1.5 shadow-sm">
              <Image
                src="/images/partners/bima-icon.png"
                alt="Logo BIMA Kemdiktisaintek"
                width={1024}
                height={1024}
                className="h-full w-full object-contain"
                sizes="40px"
              />
            </div>
            <div className="flex h-10 items-center justify-center rounded-xl bg-white px-3 py-2 shadow-sm">
              <Image
                src="/images/partners/bima-kemdiktisaintek.png"
                alt="Logo BIMA Kemdiktisaintek"
                width={2550}
                height={770}
                className="h-5 w-auto object-contain sm:h-6"
                sizes="160px"
              />
            </div>
            <div className="flex h-10 items-center justify-center rounded-xl bg-white px-3 py-2 shadow-sm">
              <Image
                src="/images/partners/diktisaintek-berdampak.png"
                alt="Logo Diktisaintek Berdampak"
                width={1630}
                height={481}
                className="h-5 w-auto object-contain sm:h-6"
                sizes="150px"
              />
            </div>
          </div>
        </div>

        {/* Bottom copyright */}
        <div
          data-reveal="fade"
          data-reveal-start="top bottom-=20"
          className="mt-8 flex flex-col items-center justify-between gap-3 border-t border-white/10 pt-7 text-center text-xs text-slate-500 sm:flex-row sm:text-left"
        >
          <p>
            © {new Date().getFullYear()}{' '}
            <span className="font-semibold text-slate-300">{identity.village_name}</span>. Seluruh
            Hak Cipta Dilindungi.
          </p>
          <p className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            <span>Sistem Informasi Desa Modern</span>
          </p>
        </div>
      </div>
    </footer>
  );
}
