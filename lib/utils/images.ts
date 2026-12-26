import type { HomepageSection, PageRecord, Post, SiteIdentity, UMKMProduct } from '@/lib/types/database';

const STOCK_OR_DUMMY_HOSTS = [
  'images.unsplash.com',
  'unsplash.com',
  'pexels.com',
  'images.pexels.com',
  'picsum.photos',
  'via.placeholder.com',
  'example.com',
];

export const LOCAL_ASSETS = {
  logo: '/logo.png',
  heroSlide1: '/images/hero-gotong-royong.jpg',
  heroSlide2: '/images/hero-kantor-desa.jpg',
  beritaMahasiswaUti: '/images/berita-mahasiswa-uti.jpg',
  partners: {
    bimaIcon: '/images/partners/bima-icon.png',
    bimaKemdiktisaintek: '/images/partners/bima-kemdiktisaintek.png',
    diktisaintekBerdampak: '/images/partners/diktisaintek-berdampak.png',
  },
  umkm: {
    'lyla jati meubel': '/images/umkm/lyla-jati-meubel.jpg',
    'kedai uncu': '/images/umkm/kedai-uncu-seblak.jpg',
    'kios pakan burung pak rizki': '/images/umkm/kios-pakan-burung-pak-rizki.jpg',
    'cilok tamong': '/images/umkm/cilok-tamong-logo.jpg',
  } as Record<string, string>,
} as const;

const LOCAL_HERO_SLIDES: Record<string, { bg_image: string; bg_position?: string }> = {
  'khepong jaya menuju desa digital': {
    bg_image: LOCAL_ASSETS.heroSlide1,
    bg_position: '50% 68%',
  },
  'transparansi dana desa & apbdes': {
    bg_image: LOCAL_ASSETS.heroSlide2,
  },
};

export function isLocalImageUrl(url?: string | null): boolean {
  if (!url || typeof url !== 'string') return false;
  return url.startsWith('/') && !url.startsWith('//');
}

export function isSupabaseStorageUrl(url?: string | null): boolean {
  if (!url || typeof url !== 'string') return false;
  return url.includes('/storage/v1/object/public/');
}

export function isDummyOrStockImageUrl(url?: string | null): boolean {
  if (!url || typeof url !== 'string') return false;
  const lower = url.trim().toLowerCase();
  return (
    STOCK_OR_DUMMY_HOSTS.some((host) => lower.includes(host)) ||
    lower.includes('placeholder')
  );
}

/**
 * Mengembalikan true jika URL merupakan upload custom Supabase Storage
 * atau path lokal yang valid (bukan stock/dummy/placeholder).
 */
export function isValidManagedImageUrl(url?: string | null): boolean {
  if (!url || typeof url !== 'string' || !url.trim()) return false;
  if (isDummyOrStockImageUrl(url)) return false;
  return isSupabaseStorageUrl(url) || isLocalImageUrl(url);
}

export function resolveSiteIdentityImages(identity: SiteIdentity): SiteIdentity {
  return {
    ...identity,
    logo_url: isValidManagedImageUrl(identity.logo_url)
      ? identity.logo_url
      : LOCAL_ASSETS.logo,
    favicon_url: isValidManagedImageUrl(identity.favicon_url)
      ? identity.favicon_url
      : LOCAL_ASSETS.logo,
  };
}

export function resolveHeroSlideImage(
  slide: { title?: string; bg_image?: string; bg_position?: string },
  index?: number
): { bg_image: string; bg_position?: string } {
  const rawUrl = slide.bg_image?.trim();
  const key = (slide.title || '').trim().toLowerCase();
  const mapped =
    LOCAL_HERO_SLIDES[key] ||
    (index === 0
      ? { bg_image: LOCAL_ASSETS.heroSlide1, bg_position: '50% 68%' }
      : index === 1
        ? { bg_image: LOCAL_ASSETS.heroSlide2 }
        : undefined);

  // Pertahankan URL upload asli dari Supabase Storage agar upload admin tetap berjalan
  if (isSupabaseStorageUrl(rawUrl)) {
    return {
      bg_image: rawUrl as string,
      bg_position: slide.bg_position,
    };
  }

  // Jika sudah memakai aset lokal yang valid dan bukan placeholder/stock
  if (isLocalImageUrl(rawUrl) && !isDummyOrStockImageUrl(rawUrl)) {
    return {
      bg_image: rawUrl as string,
      bg_position: slide.bg_position || mapped?.bg_position,
    };
  }

  // Fallback ke aset lokal yang sesuai
  if (mapped) {
    return {
      bg_image: mapped.bg_image,
      bg_position: slide.bg_position || mapped.bg_position,
    };
  }

  return {
    bg_image: LOCAL_ASSETS.heroSlide1,
    bg_position: slide.bg_position || '50% 68%',
  };
}

export function resolveHomepageSections(sections: HomepageSection[]): HomepageSection[] {
  return sections.map((section) => {
    if (section.section_type !== 'hero_slider' || !Array.isArray(section.content?.slides)) {
      return section;
    }

    const slides = section.content.slides.map(
      (slide: Record<string, unknown>, idx: number) => {
        const resolved = resolveHeroSlideImage(
          {
            title: typeof slide.title === 'string' ? slide.title : undefined,
            bg_image: typeof slide.bg_image === 'string' ? slide.bg_image : undefined,
            bg_position:
              typeof slide.bg_position === 'string' ? slide.bg_position : undefined,
          },
          idx
        );
        return {
          ...slide,
          bg_image: resolved.bg_image,
          bg_position: resolved.bg_position,
        };
      }
    );

    return {
      ...section,
      content: {
        ...section.content,
        slides,
      },
    };
  });
}

export function resolvePostThumbnail(post: Pick<Post, 'slug' | 'title' | 'thumbnail_url'>): string | null {
  const rawUrl = post.thumbnail_url?.trim();

  // Pertahankan upload custom Supabase Storage
  if (isSupabaseStorageUrl(rawUrl)) {
    return rawUrl as string;
  }

  // Jika sudah path lokal valid
  if (isLocalImageUrl(rawUrl) && !isDummyOrStockImageUrl(rawUrl)) {
    return rawUrl as string;
  }

  const slug = (post.slug || '').toLowerCase();
  const title = (post.title || '').toLowerCase();
  if (slug.includes('mahasiswa-uti') || title.includes('25 mahasiswa uti')) {
    return LOCAL_ASSETS.beritaMahasiswaUti;
  }

  if (isDummyOrStockImageUrl(rawUrl)) {
    return null;
  }

  return rawUrl || null;
}

export function resolvePostImages(post: Post): Post {
  return {
    ...post,
    thumbnail_url: resolvePostThumbnail(post),
  };
}

export function resolveUMKMImages(item: Pick<UMKMProduct, 'name' | 'images'>): string[] {
  const rawImages = Array.isArray(item.images) ? item.images : [];
  const validImages = rawImages.filter(
    (url): url is string =>
      typeof url === 'string' &&
      (isSupabaseStorageUrl(url) || (isLocalImageUrl(url) && !isDummyOrStockImageUrl(url)))
  );

  if (validImages.length > 0) {
    return validImages;
  }

  const key = (item.name || '').trim().toLowerCase();
  const localImg = LOCAL_ASSETS.umkm[key];
  if (localImg) {
    return [localImg];
  }

  return [];
}

export function resolveUMKMProductImages(item: UMKMProduct): UMKMProduct {
  return {
    ...item,
    images: resolveUMKMImages(item),
  };
}

export function resolvePageImages(page: PageRecord): PageRecord {
  if (!Array.isArray(page.blocks)) return page;

  const blocks = page.blocks.map((block) => {
    if (block.type === 'split_content') {
      const url = block.image_url?.trim();
      if (isSupabaseStorageUrl(url) || (isLocalImageUrl(url) && !isDummyOrStockImageUrl(url))) {
        return block;
      }
      return { ...block, image_url: LOCAL_ASSETS.heroSlide2 };
    }
    if (block.type === 'image_banner') {
      const url = block.image_url?.trim();
      if (isSupabaseStorageUrl(url) || (isLocalImageUrl(url) && !isDummyOrStockImageUrl(url))) {
        return block;
      }
      return { ...block, image_url: LOCAL_ASSETS.heroSlide1 };
    }
    return block;
  });

  return { ...page, blocks };
}
