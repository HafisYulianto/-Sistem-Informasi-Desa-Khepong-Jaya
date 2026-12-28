'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { CONTENT_EDITOR_ROLES, requireRole, SUPER_ADMIN_ROLES } from '@/lib/auth/authorization';

export async function updateCmsRole(
  _previous: { success: boolean; message: string },
  formData: FormData,
) {
  const id = formData.get('profileId');
  const role = formData.get('role');
  if (typeof id !== 'string' || !/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(id) ||
      (role !== '' && role !== 'editor' && role !== 'super_admin')) {
    return { success: false, message: 'Akun atau role tidak valid.' };
  }

  try {
    const { userId } = await requireRole(SUPER_ADMIN_ROLES);
    if (id.toLowerCase() === userId.toLowerCase()) {
      return { success: false, message: 'Role akun sendiri tidak dapat diubah.' };
    }

    const supabase = await createClient();
    const { data, error } = await supabase
      .from('profiles')
      .update({ role: role || null })
      .eq('id', id)
      .select('id')
      .maybeSingle();

    if (error || !data) return { success: false, message: 'Role tidak dapat diperbarui.' };
    revalidatePath('/admin/settings');
    return { success: true, message: 'Role akun diperbarui.' };
  } catch {
    return { success: false, message: 'Akses ditolak atau role tidak dapat diperbarui.' };
  }
}

export async function saveSiteSettings(key: string, value: any) {
  try {
    await requireRole(SUPER_ADMIN_ROLES);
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
    await requireRole(CONTENT_EDITOR_ROLES);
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
    await requireRole(CONTENT_EDITOR_ROLES);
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
  citizen_phone: string;
  title: string;
  description: string;
}) {
  try {
    const supabase = await createClient();
    const { error } = await supabase.rpc('submit_citizen_complaint', {
      p_name: formData.citizen_name,
      p_nik: formData.citizen_nik || null,
      p_phone: formData.citizen_phone,
      p_title: formData.title,
      p_description: formData.description,
    });

    if (error) {
      return {
        success: false,
        error: error.code === '22023'
          ? 'Periksa kembali nama, NIK, nomor telepon, judul, dan isi laporan.'
          : 'Laporan belum dapat dikirim. Silakan coba kembali.',
      };
    }

    revalidatePath('/admin/pengaduan');
    return { success: true };
  } catch {
    return { success: false, error: 'Laporan belum dapat dikirim. Silakan coba kembali.' };
  }
}

export async function updateComplaintStatus(
  id: string,
  status: 'menunggu' | 'diproses' | 'selesai',
  official_response?: string
) {
  try {
    await requireRole(SUPER_ADMIN_ROLES);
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

    revalidatePath('/admin/pengaduan');
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

export async function savePost(post: any) {
  try {
    await requireRole(CONTENT_EDITOR_ROLES);
    const supabase = await createClient();
    const { error } = await supabase.from('posts').upsert({
      ...post,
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
    await requireRole(CONTENT_EDITOR_ROLES);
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
    await requireRole(CONTENT_EDITOR_ROLES);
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
    await requireRole(CONTENT_EDITOR_ROLES);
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

export async function saveOfficial(official: any) {
  try {
    await requireRole(CONTENT_EDITOR_ROLES);
    const supabase = await createClient();
    const { error } = await supabase.from('village_officials').upsert({
      ...official,
      updated_at: new Date().toISOString(),
    });

    if (error) return { success: false, error: error.message };

    revalidatePath('/');
    revalidatePath('/pemerintahan');
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

export async function deleteOfficial(id: string) {
  try {
    await requireRole(CONTENT_EDITOR_ROLES);
    const supabase = await createClient();
    const { error } = await supabase.from('village_officials').delete().eq('id', id);
    if (error) return { success: false, error: error.message };

    revalidatePath('/');
    revalidatePath('/pemerintahan');
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

export async function saveAPBDes(record: any) {
  try {
    await requireRole(CONTENT_EDITOR_ROLES);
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
    await requireRole(CONTENT_EDITOR_ROLES);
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
    await requireRole(CONTENT_EDITOR_ROLES);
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
