'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { Menu, X, ChevronDown, ArrowUpRight } from 'lucide-react';
import { SiteIdentity, SiteNavigation } from '@/lib/types/database';

interface NavbarProps {
  identity: SiteIdentity;
  navigation: SiteNavigation;
}

const LIGHT_ONLY_ROUTES = ['/login', '/admin'];

const isPublicChromeHidden = (pathname: string) =>
  LIGHT_ONLY_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  );

const SHORT_MENU_LABELS: Record<string, string> = {
  '/': 'Beranda',
  '/berita': 'Berita',
  '/apbdes': 'APBDes',
  '/umkm': 'UMKM',
  '/galeri': 'Galeri',
  '/pengaduan': 'Pengaduan',
};

export default function Navbar({ identity, navigation }: NavbarProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname() || '/';
  const hidePublicChrome = isPublicChromeHidden(pathname);

  // Halaman dengan hero gelap di bagian atas: kapsul gelap transparan mengambang di atas hero.
  // Halaman lain (login/admin) langsung memakai kaca putih buram.
  const hasDarkHero = !LIGHT_ONLY_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  );
  const isGlassLight = scrolled || !hasDarkHero;
  const headerTopClass = !hasDarkHero || scrolled ? 'pt-3 sm:pt-4' : 'pt-8 sm:pt-12';

  useEffect(() => {
    if (hidePublicChrome) return;
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [hidePublicChrome]);

  useEffect(() => {
    setIsOpen(false);
    setActiveDropdown(null);
  }, [pathname]);

  const toggleDropdown = (id: string) => {
    setActiveDropdown(activeDropdown === id ? null : id);
  };

  const sortedMenus = [...navigation.menus].sort((a, b) => a.order - b.order);

  if (hidePublicChrome) return null;

  const getMenuLabel = (menu: SiteNavigation['menus'][number]) => {
    if (SHORT_MENU_LABELS[menu.href]) return SHORT_MENU_LABELS[menu.href];
    if (menu.href === '#' || (menu.children?.length && /profil/i.test(menu.title))) {
      return 'Profil';
    }
    return menu.title;
  };

  const navItemClass = (active: boolean) =>
    `whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-semibold transition-all duration-300 xl:px-3.5 xl:text-[13px] ${active
      ? 'border-emerald-500/30 bg-emerald-600/90 text-white shadow-sm backdrop-blur-md'
      : isGlassLight
        ? 'border-transparent text-slate-600 hover:bg-slate-900/5 hover:text-slate-900'
        : 'border-transparent text-white/85 hover:bg-white/10 hover:text-white'
    }`;

  return (
    <>
      {!hasDarkHero && <div aria-hidden="true" className="h-[70px] sm:h-[78px]" />}

      <header
        className={`fixed inset-x-0 top-0 z-50 px-3 transition-all duration-300 sm:px-6 ${headerTopClass}`}
      >
        <div className="mx-auto max-w-7xl">
          <div
            className={`relative flex items-center justify-between gap-3 rounded-full border px-3 py-2 backdrop-blur-xl backdrop-saturate-150 transition-all duration-500 ease-out sm:px-4 ${isGlassLight
                ? 'border-white/60 bg-white/80 text-slate-900 shadow-lg ring-1 ring-slate-900/5'
                : 'border-white/25 bg-slate-950/35 text-white shadow-lg'
              }`}
          >
            {/* Brand */}
            <Link href="/" className="group flex min-w-0 flex-shrink-0 items-center gap-2.5 pl-0.5">
              <div className="rounded-2xl bg-gradient-to-br from-primary via-primary to-accent p-[2px] shadow-sm transition-transform duration-300 group-hover:scale-105">
                <div className="relative h-9 w-9 overflow-hidden rounded-[13px] bg-white sm:h-10 sm:w-10">
                  <Image
                    src={identity.logo_url}
                    alt={identity.village_name}
                    fill
                    className="object-contain p-1"
                    sizes="40px"
                  />
                </div>
              </div>
              <span
                className={`truncate whitespace-nowrap font-heading text-base font-black leading-none tracking-tight transition-colors duration-500 sm:text-lg ${isGlassLight
                    ? 'text-slate-900 group-hover:text-emerald-700'
                    : 'text-white group-hover:text-emerald-100'
                  }`}
              >
                {identity.village_name}
              </span>
            </Link>

            {/* Desktop Navigation */}
            <nav className="hidden items-center gap-1 xl:flex">
              {sortedMenus.map((menu) => {
                const hasChildren = Boolean(menu.children && menu.children.length > 0);
                const isActive =
                  pathname === menu.href ||
                  (hasChildren && menu.children!.some((child) => pathname === child.href));
                const label = getMenuLabel(menu);

                if (hasChildren) {
                  return (
                    <div key={menu.id} className="group relative">
                      <button
                        className={`flex items-center gap-1 ${navItemClass(isActive)}`}
                        title={menu.title}
                      >
                        <span>{label}</span>
                        <ChevronDown
                          className={`h-3.5 w-3.5 transition-all duration-200 group-hover:rotate-180 ${isActive
                              ? 'text-white'
                              : isGlassLight
                                ? 'text-slate-400 group-hover:text-slate-900'
                                : 'text-white/60 group-hover:text-white'
                            }`}
                        />
                      </button>
                      <div className="invisible absolute left-0 top-full z-50 w-56 translate-y-1 pt-2 opacity-0 transition-all duration-200 group-hover:visible group-hover:translate-y-0 group-hover:opacity-100">
                        <div className="overflow-hidden rounded-2xl border border-white/50 bg-white/80 p-2 text-slate-900 shadow-card ring-1 ring-slate-900/5 backdrop-blur-xl backdrop-saturate-150">
                          {menu.children!.map((sub) => (
                            <Link
                              key={sub.id}
                              href={sub.href}
                              className={`flex items-center justify-between whitespace-nowrap rounded-full px-3.5 py-2.5 text-[13px] font-medium transition-colors ${pathname === sub.href
                                  ? 'bg-emerald-600/90 font-bold text-white'
                                  : 'text-slate-600 hover:bg-emerald-500/10 hover:text-emerald-700'
                                }`}
                            >
                              <span>{sub.title}</span>
                              <ArrowUpRight className="h-3.5 w-3.5 opacity-60" />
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
                    title={menu.title}
                    className={navItemClass(pathname === menu.href)}
                  >
                    {label}
                  </Link>
                );
              })}

              <Link
                href="/admin"
                className="ml-1 inline-flex flex-shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-white/20 bg-slate-950/85 px-3.5 py-2 text-xs font-bold text-white shadow-[inset_0_1px_0_0_rgba(255,255,255,0.18),0_10px_15px_-3px_rgba(2,6,23,0.4)] backdrop-blur-md transition-all duration-300 hover:-translate-y-0.5 hover:bg-slate-900"
              >
                <span>Admin</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </nav>

            {/* Mobile menu button */}
            <button
              onClick={() => setIsOpen(!isOpen)}
              className={`inline-flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full border transition-all duration-300 xl:hidden ${isGlassLight
                  ? 'border-slate-900/10 bg-white/60 text-slate-700 hover:text-emerald-700'
                  : 'border-white/25 bg-white/10 text-white hover:bg-white/20'
                }`}
              aria-label="Toggle Menu"
              aria-expanded={isOpen}
            >
              {isOpen ? <X className="h-[18px] w-[18px]" /> : <Menu className="h-[18px] w-[18px]" />}
            </button>
          </div>

          {/* Mobile drawer */}
          {isOpen && (
            <div
              className={`mt-2 overflow-hidden rounded-3xl border px-3 pb-4 pt-2 shadow-lg backdrop-blur-xl backdrop-saturate-150 transition-all duration-500 ease-out xl:hidden ${isGlassLight
                  ? 'border-white/60 bg-white/80 text-slate-900 ring-1 ring-slate-900/5'
                  : 'border-white/25 bg-slate-950/60 text-white'
                }`}
            >
              <div className="space-y-1">
                {sortedMenus.map((menu) => {
                  const hasChildren = Boolean(menu.children && menu.children.length > 0);
                  const isDropdownActive = activeDropdown === menu.id;
                  const label = getMenuLabel(menu);

                  if (hasChildren) {
                    return (
                      <div key={menu.id} className="py-0.5">
                        <button
                          onClick={() => toggleDropdown(menu.id)}
                          className={`flex w-full items-center justify-between rounded-full px-3.5 py-2.5 text-left text-sm font-bold transition-colors ${isGlassLight
                              ? 'text-slate-700 hover:bg-slate-900/5'
                              : 'text-white hover:bg-white/10'
                            }`}
                        >
                          <span>{label}</span>
                          <ChevronDown
                            className={`h-4 w-4 transition-transform duration-200 ${isDropdownActive ? 'rotate-180' : ''
                              } ${isGlassLight
                                ? isDropdownActive
                                  ? 'text-emerald-700'
                                  : 'text-slate-400'
                                : isDropdownActive
                                  ? 'text-emerald-300'
                                  : 'text-white/60'
                              }`}
                          />
                        </button>
                        {isDropdownActive && (
                          <div
                            className={`ml-4 mt-1 space-y-1 border-l-2 pl-3 ${isGlassLight ? 'border-emerald-600/20' : 'border-emerald-300/30'
                              }`}
                          >
                            {menu.children!.map((sub) => (
                              <Link
                                key={sub.id}
                                href={sub.href}
                                onClick={() => setIsOpen(false)}
                                className={`block whitespace-nowrap rounded-full px-3 py-2 text-sm font-medium transition-colors ${pathname === sub.href
                                    ? 'bg-emerald-600/90 font-bold text-white'
                                    : isGlassLight
                                      ? 'text-slate-600 hover:bg-slate-900/5 hover:text-slate-900'
                                      : 'text-white/80 hover:bg-white/10 hover:text-white'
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
                      className={`block whitespace-nowrap rounded-full px-3.5 py-2.5 text-sm font-bold transition-colors ${pathname === menu.href
                          ? 'bg-emerald-600/90 text-white'
                          : isGlassLight
                            ? 'text-slate-700 hover:bg-slate-900/5'
                            : 'text-white/90 hover:bg-white/10'
                        }`}
                    >
                      {label}
                    </Link>
                  );
                })}

                <div className="pt-2">
                  <Link
                    href="/admin"
                    onClick={() => setIsOpen(false)}
                    className="flex w-full items-center justify-center gap-1.5 rounded-full border border-white/20 bg-slate-950/85 py-2.5 text-center text-sm font-bold text-white shadow-[inset_0_1px_0_0_rgba(255,255,255,0.18)] transition-colors hover:bg-slate-900"
                  >
                    <span>Masuk ke Admin Portal</span>
                    <ArrowUpRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            </div>
          )}
        </div>
      </header>
    </>
  );
}
