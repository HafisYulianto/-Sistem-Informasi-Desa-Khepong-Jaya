'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';

export async function saveSiteSettings(key: string, value: any) {
  try {
    const supabase = await createClient();
    const { error } = await supabase
      .from('site_settings')
      .upsert({ key, value, updated_at: new Date().toISOString() });

    if (error) {
      return { success: false, error: error.message };
    }

    revalidatePath('/', 'layout');
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

export async function savePage(pageData: {
  id?: string;
  title: string;
  slug: string;
  seo_description?: string;
  seo_keywords?: string;
  status: 'draft' | 'published';
  blocks: any[];
}) {
  try {
    const supabase = await createClient();
    const { error } = await supabase
      .from('pages')
      .upsert({
        ...pageData,
        updated_at: new Date().toISOString(),
      });

    if (error) return { success: false, error: error.message };

    revalidatePath(`/${pageData.slug}`);
    revalidatePath('/', 'layout');
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

export async function deletePage(id: string, slug: string) {
  try {
    const supabase = await createClient();
    const { error } = await supabase.from('pages').delete().eq('id', id);

    if (error) return { success: false, error: error.message };

    revalidatePath(`/${slug}`);
    revalidatePath('/', 'layout');
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

export async function submitComplaint(formData: {
  citizen_name: string;
  citizen_nik?: string;
  citizen_phone?: string;
  citizen_email?: string;
  title: string;
  description: string;
  photo_proof_url?: string;
}) {
  try {
    const supabase = await createClient();
    const { error } = await supabase.from('public_complaints').insert({
      ...formData,
      status: 'menunggu',
      is_public: true,
    });

    if (error) return { success: false, error: error.message };

    revalidatePath('/pengaduan');
    revalidatePath('/admin/pengaduan');
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

export async function updateComplaintStatus(
  id: string,
  status: 'menunggu' | 'diproses' | 'selesai',
  official_response?: string
) {
  try {
    const supabase = await createClient();
    const { error } = await supabase
      .from('public_complaints')
      .update({
        status,
        official_response,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id);

    if (error) return { success: false, error: error.message };

    revalidatePath('/pengaduan');
    revalidatePath('/admin/pengaduan');
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

export async function savePost(post: any) {
  try {
    const supabase = await createClient();
    const { category_name: _categoryName, external_url: _externalUrl, ...dbPost } = post;
    const { error } = await supabase.from('posts').upsert({
      ...dbPost,
      updated_at: new Date().toISOString(),
    });

    if (error) return { success: false, error: error.message };

    revalidatePath('/');
    revalidatePath('/berita');
    if (post.slug) revalidatePath(`/berita/${post.slug}`);
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

export async function deletePost(id: string, slug?: string) {
  try {
    const supabase = await createClient();
    const { error } = await supabase.from('posts').delete().eq('id', id);
    if (error) return { success: false, error: error.message };

    revalidatePath('/');
    revalidatePath('/berita');
    if (slug) revalidatePath(`/berita/${slug}`);
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

export async function saveUMKM(umkm: any) {
  try {
    const supabase = await createClient();
    const { error } = await supabase.from('umkm_products').upsert({
      ...umkm,
      updated_at: new Date().toISOString(),
    });

    if (error) return { success: false, error: error.message };

    revalidatePath('/');
    revalidatePath('/umkm');
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

export async function deleteUMKM(id: string) {
  try {
    const supabase = await createClient();
    const { error } = await supabase.from('umkm_products').delete().eq('id', id);
    if (error) return { success: false, error: error.message };

    revalidatePath('/');
    revalidatePath('/umkm');
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function isUuid(value: unknown): value is string {
  return typeof value === 'string' && UUID_PATTERN.test(value.trim());
}

function cleanOptionalText(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

function friendlyOfficialError(message?: string): string {
  if (!message) return 'Terjadi kesalahan saat memproses data perangkat desa.';
  if (/row-level security|permission denied/i.test(message)) {
    return 'Akses ditolak. Pastikan Anda masuk sebagai admin atau editor desa.';
  }
  return message;
}

function revalidateOfficialsPages() {
  revalidatePath('/');
  revalidatePath('/pemerintahan');
  revalidatePath('/admin');
  revalidatePath('/admin/aparatur');
}

export async function saveOfficial(official: any) {
  try {
    const name = typeof official?.name === 'string' ? official.name.trim() : '';
    const position =
      typeof official?.position === 'string' ? official.position.trim() : '';

    if (!name) {
      return { success: false, error: 'Nama perangkat desa wajib diisi.' };
    }
    if (!position) {
      return { success: false, error: 'Jabatan perangkat desa wajib diisi.' };
    }

    const supabase = await createClient();
    const payload: Record<string, any> = {
      name,
      nip: cleanOptionalText(official?.nip),
      position,
      period: cleanOptionalText(official?.period),
      photo_url: cleanOptionalText(official?.photo_url),
      order_index: Number.isFinite(Number(official?.order_index))
        ? Math.trunc(Number(official.order_index))
        : 0,
      is_active: official?.is_active !== false,
      updated_at: new Date().toISOString(),
    };

    // Hanya sertakan id jika UUID valid. Data baru dengan id sementara
    // dibiarkan memakai default UUID dari database.
    if (isUuid(official?.id)) {
      payload.id = official.id.trim();
    }

    const { data, error } = await supabase
      .from('village_officials')
      .upsert(payload)
      .select('*')
      .single();

    if (error) {
      return { success: false, error: friendlyOfficialError(error.message) };
    }

    revalidateOfficialsPages();
    return { success: true, official: data };
  } catch (err: any) {
    return { success: false, error: friendlyOfficialError(err?.message) };
  }
}

export async function deleteOfficial(id: string) {
  try {
    if (!isUuid(id)) {
      return { success: false, error: 'ID perangkat desa tidak valid.' };
    }

    const supabase = await createClient();
    const { error } = await supabase.from('village_officials').delete().eq('id', id);
    if (error) return { success: false, error: friendlyOfficialError(error.message) };

    revalidateOfficialsPages();
    return { success: true };
  } catch (err: any) {
    return { success: false, error: friendlyOfficialError(err?.message) };
  }
}

export async function reorderOfficials(
  updates: Array<{ id: string; order_index: number }>
) {
  try {
    const validUpdates = (Array.isArray(updates) ? updates : [])
      .filter(
        (item) =>
          item &&
          isUuid(item.id) &&
          Number.isFinite(Number(item.order_index))
      )
      .map((item) => ({
        id: item.id.trim(),
        order_index: Math.trunc(Number(item.order_index)),
      }));

    if (validUpdates.length === 0) {
      return { success: false, error: 'Tidak ada perubahan urutan yang valid.' };
    }

    const supabase = await createClient();
    const updatedAt = new Date().toISOString();
    const results = await Promise.all(
      validUpdates.map((item) =>
        supabase
          .from('village_officials')
          .update({ order_index: item.order_index, updated_at: updatedAt })
          .eq('id', item.id)
      )
    );

    const failed = results.find((result) => result.error);
    if (failed?.error) {
      return { success: false, error: friendlyOfficialError(failed.error.message) };
    }

    revalidateOfficialsPages();
    return { success: true };
  } catch (err: any) {
    return { success: false, error: friendlyOfficialError(err?.message) };
  }
}

export async function saveAPBDes(record: any) {
  try {
    const supabase = await createClient();
    const { error } = await supabase.from('apbdes_records').upsert({
      ...record,
      updated_at: new Date().toISOString(),
    });

    if (error) return { success: false, error: error.message };

    revalidatePath('/apbdes');
    revalidatePath('/');
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

export async function deleteAPBDes(id: string) {
  try {
    const supabase = await createClient();
    const { error } = await supabase.from('apbdes_records').delete().eq('id', id);
    if (error) return { success: false, error: error.message };

    revalidatePath('/apbdes');
    revalidatePath('/');
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

export async function saveHomepageSection(section: any) {
  try {
    const supabase = await createClient();
    const { error } = await supabase.from('homepage_sections').upsert({
      ...section,
      updated_at: new Date().toISOString(),
    });

    if (error) return { success: false, error: error.message };

    revalidatePath('/');
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}
