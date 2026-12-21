'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { Menu, X, ChevronDown, ShieldAlert, MapPin, ArrowUpRight } from 'lucide-react';
import { SiteIdentity, SiteNavigation } from '@/lib/types/database';

interface NavbarProps {
  identity: SiteIdentity;
  navigation: SiteNavigation;
}

export default function Navbar({ identity, navigation }: NavbarProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const toggleDropdown = (id: string) => {
    setActiveDropdown(activeDropdown === id ? null : id);
  };

  return (
    <header
      className={`sticky top-0 z-50 border-b backdrop-blur-xl transition-all duration-300 ${
        scrolled
          ? 'border-slate-200/80 bg-white/95 shadow-soft'
          : 'border-slate-200/60 bg-white/90'
      }`}
    >
      {/* Top info bar */}
      <div className="bg-gradient-to-r from-slate-950 via-emerald-950 to-slate-950 text-slate-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex h-9 items-center justify-between gap-3 text-[11px] sm:text-xs">
          <div className="flex min-w-0 items-center gap-2">
            <MapPin className="h-3.5 w-3.5 flex-shrink-0 text-emerald-400" />
            <span className="truncate font-semibold text-white">{identity.village_name}</span>
            <span className="hidden text-slate-500 sm:inline">•</span>
            <span className="hidden truncate text-slate-300 sm:inline">
              Kec. {identity.subdistrict}, Kab. {identity.district}
            </span>
          </div>
          <Link
            href="/pengaduan"
            className="inline-flex flex-shrink-0 items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 font-semibold text-amber-200 transition-colors hover:border-amber-200/40 hover:bg-white/10 hover:text-white"
          >
            <ShieldAlert className="h-3.5 w-3.5" />
            <span className="hidden xs:inline sm:inline">Aspirasi &amp; Pengaduan Warga</span>
            <span className="sm:hidden">Pengaduan</span>
          </Link>
        </div>
      </div>

      {/* Main navigation */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex h-[76px] items-center justify-between gap-4">
          {/* Brand */}
          <Link href="/" className="group flex min-w-0 items-center gap-3.5">
            <div className="rounded-2xl bg-gradient-to-br from-primary via-primary to-accent p-[2px] shadow-sm transition-transform duration-300 group-hover:scale-105">
              <div className="relative h-11 w-11 overflow-hidden rounded-[14px] bg-white sm:h-12 sm:w-12">
                <Image
                  src={identity.logo_url}
                  alt={identity.village_name}
                  fill
                  className="object-contain p-1"
                  sizes="48px"
                />
              </div>
            </div>
            <div className="min-w-0">
              <div className="truncate font-heading text-lg font-black leading-none tracking-tight text-slate-900 transition-colors group-hover:text-primary sm:text-xl">
                {identity.village_name}
              </div>
              <div className="mt-1.5 hidden max-w-[280px] truncate text-[11px] font-medium text-slate-500 xl:block">
                {identity.tagline}
              </div>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden items-center gap-0.5 xl:flex">
            {navigation.menus
              .sort((a, b) => a.order - b.order)
              .map((menu) => {
                const hasChildren = menu.children && menu.children.length > 0;
                const isActive =
                  pathname === menu.href ||
                  (hasChildren && menu.children!.some((child) => pathname === child.href));

                if (hasChildren) {
                  return (
                    <div key={menu.id} className="group relative">
                      <button
                        className={`flex items-center gap-1 rounded-xl px-3 py-2 text-[13px] font-semibold transition-all ${
                          isActive
                            ? 'bg-primary-light text-primary'
                            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                        }`}
                      >
                        <span>{menu.title}</span>
                        <ChevronDown className="h-4 w-4 text-slate-400 transition-transform duration-200 group-hover:rotate-180 group-hover:text-primary" />
                      </button>
                      <div className="invisible absolute left-0 top-full z-50 w-56 translate-y-1 pt-2 opacity-0 transition-all duration-200 group-hover:visible group-hover:translate-y-0 group-hover:opacity-100">
                        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white/95 p-2 shadow-card backdrop-blur-xl">
                          {menu.children!.map((sub) => (
                            <Link
                              key={sub.id}
                              href={sub.href}
                              className={`flex items-center justify-between rounded-xl px-3.5 py-2.5 text-[13px] font-medium transition-colors ${
                                pathname === sub.href
                                  ? 'bg-primary-light/70 font-bold text-primary'
                                  : 'text-slate-600 hover:bg-slate-50 hover:text-primary'
                              }`}
                            >
                              <span>{sub.title}</span>
                              <ArrowUpRight className="h-3.5 w-3.5 opacity-40" />
                            </Link>
                          ))}
                        </div>
                      </div>
                    </div>
                  );
                }

                return (
                  <Link
                    key={menu.id}
                    href={menu.href}
                    className={`rounded-xl px-3 py-2 text-[13px] font-semibold transition-all ${
                      pathname === menu.href
                        ? 'bg-primary-light text-primary'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    {menu.title}
                  </Link>
                );
              })}

            <Link
              href="/admin"
              className="ml-2 inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2.5 text-xs font-bold text-white shadow-sm transition-all hover:-translate-y-0.5 hover:bg-primary hover:shadow-glow"
            >
              <span>Admin</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </nav>

          {/* Mobile menu button */}
          <button
            onClick={() => setIsOpen(!isOpen)}
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 shadow-sm transition-all hover:border-primary/30 hover:text-primary xl:hidden"
            aria-label="Toggle Menu"
            aria-expanded={isOpen}
          >
            {isOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile drawer */}
      {isOpen && (
        <div className="border-t border-slate-200/80 bg-white px-4 pb-6 pt-3 shadow-card xl:hidden">
          <div className="mx-auto max-w-7xl space-y-1">
            {navigation.menus.map((menu) => {
              const hasChildren = menu.children && menu.children.length > 0;
              const isDropdownActive = activeDropdown === menu.id;

              if (hasChildren) {
                return (
                  <div key={menu.id} className="py-0.5">
                    <button
                      onClick={() => toggleDropdown(menu.id)}
                      className="flex w-full items-center justify-between rounded-xl px-3.5 py-3 text-left text-sm font-bold text-slate-700 transition-colors hover:bg-slate-50"
                    >
                      <span>{menu.title}</span>
                      <ChevronDown
                        className={`h-4 w-4 text-slate-400 transition-transform duration-200 ${
                          isDropdownActive ? 'rotate-180 text-primary' : ''
                        }`}
                      />
                    </button>
                    {isDropdownActive && (
                      <div className="ml-4 mt-1 space-y-1 border-l-2 border-primary/20 pl-3">
                        {menu.children!.map((sub) => (
                          <Link
                            key={sub.id}
                            href={sub.href}
                            onClick={() => setIsOpen(false)}
                            className={`block rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                              pathname === sub.href
                                ? 'bg-primary-light/60 font-bold text-primary'
                                : 'text-slate-600 hover:bg-slate-50 hover:text-primary'
                            }`}
                          >
                            {sub.title}
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                );
              }

              return (
                <Link
                  key={menu.id}
                  href={menu.href}
                  onClick={() => setIsOpen(false)}
                  className={`block rounded-xl px-3.5 py-3 text-sm font-bold transition-colors ${
                    pathname === menu.href
                      ? 'bg-primary-light/60 text-primary'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {menu.title}
                </Link>
              );
            })}

            <div className="pt-3">
              <Link
                href="/admin"
                onClick={() => setIsOpen(false)}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-slate-900 py-3 text-center text-sm font-bold text-white shadow-sm transition-colors hover:bg-primary"
              >
                <span>Masuk ke Admin Portal</span>
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
