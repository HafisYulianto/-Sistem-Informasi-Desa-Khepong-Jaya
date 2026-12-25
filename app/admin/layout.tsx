'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Settings,
  Layers,
  FileCode,
  Newspaper,
  PieChart,
  ShoppingBag,
  Users,
  MessageSquare,
  Image as ImageIcon,
  LogOut,
  ExternalLink,
  Menu,
  X,
  ShieldCheck,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { clearDemoAdminSession } from '@/lib/auth/demo-session';
import { gsap, useGsap, MOTION_QUERY } from '@/lib/motion/gsap';
import AdminPortalMotion from '@/components/admin/AdminPortalMotion';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const shellRef = useRef<HTMLDivElement>(null);

  // Animasi masuk shell admin: header mobile, brand, item navigasi, dan aksi footer.
  useGsap(
    () => {
      const root = shellRef.current;
      if (!root) return;

      const mm = gsap.matchMedia();
      mm.add(MOTION_QUERY, () => {
        const brand = root.querySelector<HTMLElement>('[data-admin-brand]');
        const mobileHeader = root.querySelector<HTMLElement>('[data-admin-mobile-header]');
        const navItems = gsap.utils.toArray<HTMLElement>('[data-admin-nav-item]', root);
        const footerItems = gsap.utils.toArray<HTMLElement>(
          '[data-admin-sidebar-footer] > *',
          root
        );

        const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });

        if (mobileHeader) {
          tl.fromTo(
            mobileHeader,
            { y: -12, autoAlpha: 0 },
            {
              y: 0,
              autoAlpha: 1,
              duration: 0.45,
              clearProps: 'transform,opacity,visibility',
            },
            0
          );
        }

        if (brand) {
          tl.fromTo(
            brand,
            { x: -16, autoAlpha: 0 },
            {
              x: 0,
              autoAlpha: 1,
              duration: 0.55,
              clearProps: 'transform,opacity,visibility',
            },
            0.05
          );
        }

        if (navItems.length) {
          tl.fromTo(
            navItems,
            { x: -18, autoAlpha: 0 },
            {
              x: 0,
              autoAlpha: 1,
              duration: 0.46,
              stagger: 0.045,
              clearProps: 'transform,opacity,visibility',
            },
            0.14
          );
        }

        if (footerItems.length) {
          tl.fromTo(
            footerItems,
            { y: 12, autoAlpha: 0 },
            {
              y: 0,
              autoAlpha: 1,
              duration: 0.42,
              stagger: 0.06,
              clearProps: 'transform,opacity,visibility',
            },
            0.28
          );
        }
      });
    },
    [],
    shellRef
  );

  // Ikon menu aktif memberi pantulan halus setiap berpindah halaman admin.
  useGsap(
    () => {
      const root = shellRef.current;
      if (!root) return;

      const mm = gsap.matchMedia();
      mm.add(MOTION_QUERY, () => {
        const activeLink = root.querySelector<HTMLElement>(
          '[data-admin-nav-item][data-active="true"]'
        );
        const activeIcon = activeLink?.querySelector<SVGElement>('svg');
        if (!activeIcon) return;

        gsap.fromTo(
          activeIcon,
          { rotate: -14, scale: 0.85 },
          {
            rotate: 0,
            scale: 1,
            duration: 0.48,
            ease: 'back.out(2.2)',
            clearProps: 'transform',
          }
        );
      });
    },
    [pathname],
    shellRef
  );

  // Saat drawer mobile dibuka, item menu muncul bertahap.
  useGsap(
    () => {
      if (!mobileSidebarOpen) return;
      const root = shellRef.current;
      if (!root) return;

      const mm = gsap.matchMedia();
      mm.add(`(max-width: 1023px) and ${MOTION_QUERY}`, () => {
        const navItems = gsap.utils.toArray<HTMLElement>('[data-admin-nav-item]', root);
        if (!navItems.length) return;

        gsap.fromTo(
          navItems,
          { x: -14, autoAlpha: 0 },
          {
            x: 0,
            autoAlpha: 1,
            duration: 0.34,
            stagger: 0.035,
            delay: 0.06,
            ease: 'power2.out',
            clearProps: 'transform,opacity,visibility',
          }
        );
      });
    },
    [mobileSidebarOpen],
    shellRef
  );

  const navItems = [
    { label: 'Dashboard', href: '/admin', icon: LayoutDashboard },
    { label: 'Pengaturan & Tema', href: '/admin/settings', icon: Settings },
    { label: 'Homepage Builder', href: '/admin/homepage', icon: Layers },
    { label: 'Page Builder (Dinamis)', href: '/admin/pages', icon: FileCode },
    { label: 'Berita & Artikel', href: '/admin/berita', icon: Newspaper },
    { label: 'Transparansi APBDes', href: '/admin/apbdes', icon: PieChart },
    { label: 'Potensi & UMKM', href: '/admin/umkm', icon: ShoppingBag },
    { label: 'Perangkat Desa', href: '/admin/aparatur', icon: Users },
    { label: 'Aspirasi Warga', href: '/admin/pengaduan', icon: MessageSquare },
    { label: 'Media Library', href: '/admin/media', icon: ImageIcon },
  ];

  const handleLogout = async () => {
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
    } catch {
      // Ignored
    }
    clearDemoAdminSession();
    router.push('/login');
    router.refresh();
  };

  return (
    <div
      ref={shellRef}
      className="min-h-screen bg-slate-100 flex flex-col lg:flex-row text-slate-800 font-sans"
    >
      {/* Mobile Header */}
      <div
        data-admin-mobile-header
        className="lg:hidden bg-slate-900 text-white px-4 py-3 flex items-center justify-between sticky top-0 z-40"
      >
        <div className="flex items-center space-x-2">
          <ShieldCheck className="w-5 h-5 text-emerald-400" />
          <span className="font-bold text-sm">Admin Khepong Jaya</span>
        </div>
        <button
          onClick={() => setMobileSidebarOpen(!mobileSidebarOpen)}
          className="p-1.5 rounded-lg bg-slate-800 text-slate-300"
        >
          {mobileSidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Sidebar Navigation */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-72 bg-slate-900 text-slate-300 flex flex-col justify-between transition-transform duration-300 ease-in-out lg:static lg:translate-x-0 ${
          mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex flex-col h-full">
          {/* Brand header */}
          <div className="p-6 border-b border-slate-800 flex items-center justify-between">
            <div data-admin-brand className="flex items-center space-x-3">
              <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center text-white font-bold text-base shadow">
                KJ
              </div>
              <div>
                <h2 className="font-black text-white text-base leading-none">
                  Admin Panel
                </h2>
                <span className="text-[10px] text-emerald-400 font-bold uppercase tracking-wider block mt-1">
                  Khepong Jaya 100% Dinamis
                </span>
              </div>
            </div>
            <button
              onClick={() => setMobileSidebarOpen(false)}
              className="lg:hidden text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation links */}
          <nav className="flex-1 px-4 py-6 space-y-1.5 overflow-y-auto">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  data-admin-nav-item
                  data-active={isActive ? 'true' : 'false'}
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => setMobileSidebarOpen(false)}
                  className={`flex items-center space-x-3 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-colors ${
                    isActive
                      ? 'bg-primary text-white shadow-md'
                      : 'hover:bg-slate-800/80 hover:text-white text-slate-400'
                  }`}
                >
                  <Icon className="w-4 h-4 flex-shrink-0" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* User & Footer Actions */}
          <div data-admin-sidebar-footer className="p-4 border-t border-slate-800 space-y-3">
            <Link
              href="/"
              target="_blank"
              className="w-full flex items-center justify-center space-x-2 py-2.5 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-bold transition-colors"
            >
              <span>Lihat Web Publik</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>

            <button
              onClick={handleLogout}
              className="w-full flex items-center justify-center space-x-2 py-2.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 rounded-xl text-xs font-bold transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Keluar (Logout)</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 min-w-0 p-4 sm:p-8 lg:p-10 overflow-y-auto">
        <AdminPortalMotion>{children}</AdminPortalMotion>
      </main>
    </div>
  );
}
