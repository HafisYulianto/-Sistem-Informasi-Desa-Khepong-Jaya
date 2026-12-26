'use client';

import { useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  Plus,
  Trash2,
  Upload,
  User,
} from 'lucide-react';
import {
  deleteOfficial,
  reorderOfficials,
  saveOfficial,
} from '@/lib/actions/mutations';
import { createClient } from '@/lib/supabase/client';
import { compressImageToWebP } from '@/lib/utils/compression';
import { isValidManagedImageUrl } from '@/lib/utils/images';
import {
  OFFICIAL_GROUP_ORDER,
  OFFICIAL_GROUPS,
  classifyOfficialGroup,
  normalizeOfficialText,
  resolveOfficialDusun,
  type OfficialGroup,
} from '@/lib/utils/officials';
import { VillageOfficial } from '@/lib/types/database';

interface AparaturManagerProps {
  initialOfficials: VillageOfficial[];
}

type StatusMessage = { type: 'success' | 'error'; text: string } | null;

function sortByOrder(list: VillageOfficial[]): VillageOfficial[] {
  return [...list].sort((a, b) => {
    const diff = (a.order_index ?? 0) - (b.order_index ?? 0);
    if (diff !== 0) return diff;
    return a.name.localeCompare(b.name, 'id');
  });
}

function createOfficialId(): string {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
  } catch {
    // Abaikan; server akan memakai UUID dari database.
  }
  return `off_${Date.now()}`;
}

export default function AparaturManager({ initialOfficials }: AparaturManagerProps) {
  const router = useRouter();
  const [officials, setOfficials] = useState<VillageOfficial[]>(() =>
    sortByOrder(initialOfficials)
  );
  const [editingItem, setEditingItem] = useState<VillageOfficial | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [status, setStatus] = useState<StatusMessage>(null);

  const grouped = useMemo(
    () =>
      OFFICIAL_GROUP_ORDER.map((group) => ({
        group,
        meta: OFFICIAL_GROUPS[group],
        members: sortByOrder(
          officials.filter(
            (official) => classifyOfficialGroup(official.position) === group
          )
        ),
      })).filter((entry) => entry.members.length > 0),
    [officials]
  );

  const editingGroup: OfficialGroup | null = editingItem
    ? classifyOfficialGroup(editingItem.position)
    : null;
  const editingGroupMeta = editingGroup ? OFFICIAL_GROUPS[editingGroup] : null;
  const editingPhotoValid = Boolean(
    editingItem?.photo_url && isValidManagedImageUrl(editingItem.photo_url)
  );
  const editingPhotoFilled = Boolean(editingItem?.photo_url?.trim());

  const activeCount = officials.filter((item) => item.is_active !== false).length;
  const hiddenCount = officials.length - activeCount;

  const startNewItem = () => {
    const maxOrder = officials.reduce(
      (max, item) => Math.max(max, item.order_index || 0),
      0
    );
    const newItem: VillageOfficial = {
      id: createOfficialId(),
      name: '',
      nip: '',
      position: OFFICIAL_GROUPS.kadus.defaultPosition,
      period: '2021 - 2027',
      photo_url: '',
      order_index: maxOrder + 1,
      is_active: true,
      created_at: new Date().toISOString(),
    };
    setEditingItem(newItem);
    setStatus(null);
  };

  const handleGroupChange = (group: OfficialGroup) => {
    setEditingItem((prev) => {
      if (!prev) return prev;
      if (classifyOfficialGroup(prev.position) === group) return prev;
      return { ...prev, position: OFFICIAL_GROUPS[group].defaultPosition };
    });
  };

  const handleSave = async () => {
    if (!editingItem || isSaving) return;

    const cleanName = editingItem.name.trim();
    const cleanPosition = editingItem.position.trim();

    if (!cleanName) {
      setStatus({
        type: 'error',
        text: 'Nama lengkap perangkat desa wajib diisi.',
      });
      return;
    }
    if (!cleanPosition) {
      setStatus({
        type: 'error',
        text: 'Jabatan resmi perangkat desa wajib diisi.',
      });
      return;
    }

    setIsSaving(true);
    setStatus(null);

    const payload: VillageOfficial = {
      ...editingItem,
      name: cleanName,
      position: cleanPosition,
      nip: editingItem.nip?.trim() || '',
      period: editingItem.period?.trim() || '',
      photo_url: editingItem.photo_url?.trim() || '',
    };

    const res = await saveOfficial(payload);
    if (res.success) {
      const saved = (res.official as VillageOfficial) || payload;
      setOfficials((prev) => {
        const exists = prev.some(
          (item) => item.id === payload.id || item.id === saved.id
        );
        const next = exists
          ? prev.map((item) =>
              item.id === payload.id || item.id === saved.id ? saved : item
            )
          : [...prev, saved];
        return sortByOrder(next);
      });

      const savedGroup = classifyOfficialGroup(saved.position);
      const visibility =
        saved.is_active === false
          ? 'disembunyikan dari halaman publik'
          : 'langsung tampil di halaman Pemerintahan';
      setStatus({
        type: 'success',
        text: `Data ${saved.name} tersimpan sebagai ${OFFICIAL_GROUPS[savedGroup].label} dan ${visibility}.`,
      });
      setEditingItem(null);
      router.refresh();
    } else {
      setStatus({
        type: 'error',
        text: `Gagal menyimpan: ${res.error || 'Terjadi kesalahan.'}`,
      });
    }

    setIsSaving(false);
  };

  const handleDelete = async (official: VillageOfficial) => {
    if (busyId) return;
    if (
      !confirm(
        `Hapus data ${official.name} (${official.position})? Perubahan langsung diterapkan ke halaman publik.`
      )
    ) {
      return;
    }

    setBusyId(official.id);
    setStatus(null);
    const res = await deleteOfficial(official.id);
    setBusyId(null);

    if (res.success) {
      setOfficials((prev) => prev.filter((item) => item.id !== official.id));
      if (editingItem?.id === official.id) setEditingItem(null);
      setStatus({
        type: 'success',
        text: `Data ${official.name} telah dihapus dari struktur desa.`,
      });
      router.refresh();
    } else {
      setStatus({
        type: 'error',
        text: `Gagal menghapus: ${res.error || 'Terjadi kesalahan.'}`,
      });
    }
  };

  const handleToggleActive = async (official: VillageOfficial) => {
    if (busyId) return;
    const nextActive = official.is_active === false;

    setBusyId(official.id);
    setStatus(null);
    const res = await saveOfficial({ ...official, is_active: nextActive });
    setBusyId(null);

    if (res.success) {
      const saved =
        (res.official as VillageOfficial) || { ...official, is_active: nextActive };
      setOfficials((prev) =>
        prev.map((item) => (item.id === official.id ? saved : item))
      );
      setStatus({
        type: 'success',
        text: nextActive
          ? `${official.name} ditampilkan kembali di halaman Pemerintahan.`
          : `${official.name} disembunyikan dari halaman publik (data tetap tersimpan di admin).`,
      });
      router.refresh();
    } else {
      setStatus({
        type: 'error',
        text: `Gagal memperbarui status tampil: ${res.error || 'Terjadi kesalahan.'}`,
      });
    }
  };

  const moveOfficial = async (
    group: OfficialGroup,
    id: string,
    direction: -1 | 1
  ) => {
    if (busyId) return;

    const members = sortByOrder(
      officials.filter(
        (official) => classifyOfficialGroup(official.position) === group
      )
    );
    const index = members.findIndex((official) => official.id === id);
    const targetIndex = index + direction;
    if (index < 0 || targetIndex < 0 || targetIndex >= members.length) return;

    const reordered = [...members];
    [reordered[index], reordered[targetIndex]] = [
      reordered[targetIndex],
      reordered[index],
    ];
    const orderedValues = members
      .map((item) => item.order_index ?? 0)
      .sort((a, b) => a - b);
    const updates = reordered.map((item, position) => ({
      id: item.id,
      order_index: orderedValues[position],
    }));
    const orderMap = new Map(updates.map((item) => [item.id, item.order_index]));

    const previous = officials;
    setOfficials(
      officials.map((item) =>
        orderMap.has(item.id)
          ? { ...item, order_index: orderMap.get(item.id) as number }
          : item
      )
    );
    setBusyId(id);
    setStatus(null);

    const res = await reorderOfficials(updates);
    setBusyId(null);

    if (res.success) {
      setStatus({
        type: 'success',
        text: `Urutan ${OFFICIAL_GROUPS[group].label} diperbarui dan langsung diterapkan di halaman Pemerintahan.`,
      });
      router.refresh();
    } else {
      setOfficials(previous);
      setStatus({
        type: 'error',
        text: `Gagal mengubah urutan: ${res.error || 'Terjadi kesalahan.'}`,
      });
    }
  };

  const handlePhotoUpload = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || !editingItem) return;

    if (!file.type.startsWith('image/')) {
      setStatus({
        type: 'error',
        text: 'Berkas harus berupa gambar (JPG, PNG, atau WebP).',
      });
      return;
    }

    setIsUploadingPhoto(true);
    setStatus(null);
    try {
      const compressed = await compressImageToWebP(file);
      const supabase = createClient();
      const safeName = compressed.name.replace(/[^a-zA-Z0-9._-]/g, '-');
      const filePath = `officials/${Date.now()}-${safeName}`;
      const { error } = await supabase.storage
        .from('desa-media')
        .upload(filePath, compressed, { cacheControl: '3600', upsert: false });

      if (error) throw new Error(error.message);

      const { data } = supabase.storage.from('desa-media').getPublicUrl(filePath);
      setEditingItem((prev) =>
        prev ? { ...prev, photo_url: data.publicUrl } : prev
      );
      setStatus({
        type: 'success',
        text: 'Foto berhasil diunggah. Klik Simpan Data Perangkat untuk menerapkan.',
      });
    } catch (err: any) {
      setStatus({
        type: 'error',
        text: `Gagal mengunggah foto: ${
          err?.message || 'Periksa koneksi dan sesi admin.'
        }`,
      });
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  return (
    <div className="space-y-6">
      <div
        data-admin-header
        className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 border-b border-slate-200 pb-4"
      >
        <div>
          <h1 className="text-2xl font-black text-slate-800 tracking-tight">
            Manajemen Perangkat Desa &amp; Struktur Organisasi
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Atur nama, jabatan, kelompok struktur, urutan, foto, dan status tampil.
            Perubahan langsung tersinkron ke halaman Pemerintahan tanpa build ulang.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/pemerintahan"
            target="_blank"
            className="px-4 py-2.5 bg-white border border-slate-200 hover:border-emerald-300 hover:text-emerald-700 text-slate-600 rounded-xl text-xs font-bold transition-colors flex items-center space-x-1.5"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Lihat Halaman Publik</span>
          </Link>
          <button
            data-admin-cta
            type="button"
            onClick={startNewItem}
            className="px-5 py-2.5 bg-primary hover:bg-primary-hover text-white rounded-xl text-xs font-bold shadow-md transition-colors flex items-center space-x-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Perangkat Desa</span>
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
        <span className="rounded-full border border-slate-200 bg-white px-2.5 py-1 font-bold text-slate-700">
          Total {officials.length} perangkat
        </span>
        <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-bold text-emerald-700">
          {activeCount} tampil di publik
        </span>
        <span className="rounded-full border border-slate-200 bg-slate-100 px-2.5 py-1 font-bold text-slate-600">
          {hiddenCount} disembunyikan
        </span>
        <span className="text-slate-400">
          Kelompok struktur dan urutan kartu mengikuti bagan di halaman Pemerintahan.
        </span>
      </div>

      {status && (
        <div
          data-admin-alert
          role={status.type === 'error' ? 'alert' : 'status'}
          className={`p-4 rounded-2xl border text-xs font-semibold flex items-start space-x-2 ${
            status.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {status.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
          ) : (
            <AlertCircle className="w-5 h-5 text-rose-600 flex-shrink-0" />
          )}
          <span>{status.text}</span>
        </div>
      )}

      {/* Formulir tambah / edit perangkat desa */}
      {editingItem && editingGroup && editingGroupMeta && (
        <div
          data-admin-editor
          className="bg-white rounded-3xl border border-slate-300 shadow-xl p-6 sm:p-8 space-y-5"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-black text-slate-800">
                Formulir Perangkat Desa
              </h2>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Pilih kelompok struktur lalu tentukan jabatan. Posisi kartu di bagan
                mengikuti kelompok dan urutan.
              </p>
            </div>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10px] font-extrabold uppercase tracking-wide ${
                editingGroupMeta.tone === 'amber'
                  ? 'bg-amber-50 text-amber-700 border border-amber-200'
                  : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  editingGroupMeta.tone === 'amber'
                    ? 'bg-amber-500'
                    : 'bg-emerald-500'
                }`}
              />
              {editingGroupMeta.label}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Nama Lengkap &amp; Gelar *
              </label>
              <input
                type="text"
                value={editingItem.name}
                onChange={(e) =>
                  setEditingItem({ ...editingItem, name: e.target.value })
                }
                className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:border-emerald-400 focus:outline-none"
                placeholder="Contoh: Ahmad Maulana, S.Kom."
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Kelompok Struktur *
              </label>
              <select
                value={editingGroup}
                onChange={(e) =>
                  handleGroupChange(e.target.value as OfficialGroup)
                }
                className="w-full px-4 py-2 rounded-xl border border-slate-200 bg-white focus:border-emerald-400 focus:outline-none"
              >
                {OFFICIAL_GROUP_ORDER.map((group) => (
                  <option key={group} value={group}>
                    {OFFICIAL_GROUPS[group].label}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-[10px] leading-relaxed text-slate-500">
                {editingGroupMeta.description}
              </p>
            </div>

            <div className="sm:col-span-2">
              <label className="block font-bold text-slate-700 mb-1">
                Jabatan Resmi *
              </label>
              <input
                type="text"
                list={`official-position-suggestions-${editingGroup}`}
                value={editingItem.position}
                onChange={(e) =>
                  setEditingItem({ ...editingItem, position: e.target.value })
                }
                className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:border-emerald-400 focus:outline-none"
                placeholder="Contoh: Kaur Keuangan"
              />
              <datalist id={`official-position-suggestions-${editingGroup}`}>
                {editingGroupMeta.suggestions.map((suggestion) => (
                  <option key={suggestion} value={suggestion} />
                ))}
              </datalist>
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] font-semibold text-slate-400">
                  Pilih cepat:
                </span>
                {editingGroupMeta.suggestions.map((suggestion) => {
                  const selected =
                    normalizeOfficialText(editingItem.position) ===
                    normalizeOfficialText(suggestion);
                  return (
                    <button
                      key={suggestion}
                      type="button"
                      onClick={() =>
                        setEditingItem({ ...editingItem, position: suggestion })
                      }
                      className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold transition-colors ${
                        selected
                          ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
                          : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-emerald-200 hover:text-emerald-700'
                      }`}
                    >
                      {suggestion}
                    </button>
                  );
                })}
              </div>
              {editingGroup === 'kadus' && (
                <p className="mt-1.5 text-[10px] leading-relaxed text-slate-500">
                  Label dusun mengikuti jabatan: Kepala Dusun I = Dusun Krajan, II =
                  Dusun Rejo, III = Dusun Jaya. Untuk dusun lain tulis langsung,
                  misalnya &quot;Kepala Dusun Sukamaju&quot;.
                </p>
              )}
              {editingGroup === 'lainnya' && (
                <p className="mt-1.5 text-[10px] leading-relaxed text-amber-700">
                  Kelompok ini tetap tampil di mode Daftar Grid, tetapi tidak
                  digambar pada baris bagan utama.
                </p>
              )}
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                NIP / NIAP
              </label>
              <input
                type="text"
                value={editingItem.nip || ''}
                onChange={(e) =>
                  setEditingItem({ ...editingItem, nip: e.target.value })
                }
                className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:border-emerald-400 focus:outline-none"
                placeholder="Opsional"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Masa Jabatan / Keterangan
              </label>
              <input
                type="text"
                value={editingItem.period || ''}
                onChange={(e) =>
                  setEditingItem({ ...editingItem, period: e.target.value })
                }
                className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:border-emerald-400 focus:outline-none"
                placeholder={editingGroup === 'kades' ? 'PAW 2026' : '2021 - 2027'}
              />
              <p className="mt-1 text-[10px] text-slate-400">
                Untuk Kepala Desa ditampilkan sebagai masa jabatan; untuk jabatan
                lain ditampilkan bila NIP/dusun kosong.
              </p>
            </div>

            <div className="sm:col-span-2 grid grid-cols-1 sm:grid-cols-[96px_1fr] gap-4 items-start rounded-2xl border border-slate-200 bg-slate-50/60 p-4">
              <div className="relative h-28 w-20 mx-auto sm:mx-0 rounded-2xl overflow-hidden bg-white border border-slate-200">
                {editingPhotoValid && editingItem.photo_url ? (
                  <Image
                    src={editingItem.photo_url}
                    alt="Pratinjau foto perangkat desa"
                    fill
                    className="object-cover"
                    sizes="80px"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-slate-300">
                    <User className="w-8 h-8" />
                  </div>
                )}
              </div>
              <div className="space-y-2">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    URL Foto Resmi
                  </label>
                  <input
                    type="text"
                    value={editingItem.photo_url || ''}
                    onChange={(e) =>
                      setEditingItem({ ...editingItem, photo_url: e.target.value })
                    }
                    className="w-full px-4 py-2 rounded-xl border border-slate-200 bg-white focus:border-emerald-400 focus:outline-none"
                    placeholder="https://...supabase.co/storage/v1/object/public/... atau /images/..."
                  />
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <label
                    htmlFor="official-photo-upload"
                    className={`inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-[11px] font-bold text-slate-600 transition-colors hover:border-emerald-300 hover:text-emerald-700 ${
                      isUploadingPhoto
                        ? 'pointer-events-none opacity-60'
                        : 'cursor-pointer'
                    }`}
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>
                      {isUploadingPhoto ? 'Mengunggah...' : 'Unggah Foto (WebP)'}
                    </span>
                  </label>
                  <input
                    id="official-photo-upload"
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={handlePhotoUpload}
                    disabled={isUploadingPhoto}
                  />
                  {editingPhotoFilled && (
                    <button
                      type="button"
                      onClick={() =>
                        setEditingItem({ ...editingItem, photo_url: '' })
                      }
                      className="rounded-xl px-3 py-2 text-[11px] font-bold text-rose-600 hover:bg-rose-50"
                    >
                      Kosongkan Foto
                    </button>
                  )}
                </div>
                <p className="text-[10px] leading-relaxed text-slate-500">
                  Foto diunggah ke Supabase Storage (bucket desa-media) dan otomatis
                  dikompres ke WebP. Biarkan kosong untuk memakai avatar inisial.
                </p>
                {editingPhotoFilled && !editingPhotoValid && (
                  <p className="text-[10px] font-semibold text-amber-700">
                    URL ini belum dikenali sebagai aset lokal atau Supabase Storage,
                    jadi halaman publik akan memakai avatar inisial.
                  </p>
                )}
              </div>
            </div>

            <label className="sm:col-span-2 flex items-start gap-3 rounded-2xl border border-slate-200 bg-slate-50/60 px-4 py-3 cursor-pointer">
              <input
                type="checkbox"
                checked={editingItem.is_active !== false}
                onChange={(e) =>
                  setEditingItem({ ...editingItem, is_active: e.target.checked })
                }
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-600"
              />
              <span>
                <span className="block text-xs font-bold text-slate-800">
                  Tampilkan di halaman publik
                </span>
                <span className="block text-[10px] text-slate-500 mt-0.5">
                  Nonaktifkan untuk menyembunyikan dari bagan dan daftar publik tanpa
                  menghapus datanya.
                </span>
              </span>
            </label>
          </div>

          <div className="flex items-center flex-wrap gap-3 pt-1">
            <button
              data-admin-cta
              type="button"
              onClick={handleSave}
              disabled={isSaving || isUploadingPhoto}
              className="px-6 py-2.5 bg-primary hover:bg-primary-hover text-white rounded-xl font-bold text-xs shadow-md disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isSaving ? 'Menyimpan...' : 'Simpan Data Perangkat'}
            </button>
            <button
              type="button"
              onClick={() => setEditingItem(null)}
              disabled={isSaving}
              className="px-4 py-2.5 bg-slate-100 text-slate-700 rounded-xl font-bold text-xs disabled:opacity-60"
            >
              Tutup
            </button>
          </div>
        </div>
      )}

      {/* Daftar perangkat dikelompokkan sesuai struktur bagan */}
      {grouped.length === 0 ? (
        <div
          data-admin-panel
          className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center"
        >
          <User className="w-9 h-9 text-slate-300 mx-auto" />
          <h2 className="mt-3 text-sm font-black text-slate-700">
            Belum ada perangkat desa
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Klik &quot;Tambah Perangkat Desa&quot; untuk mulai menyusun struktur
            organisasi desa.
          </p>
        </div>
      ) : (
        <div className="space-y-8">
          {grouped.map(({ group, meta, members }) => (
            <section key={group} className="space-y-3">
              <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 pb-2">
                <div className="flex items-center gap-2">
                  <span
                    aria-hidden="true"
                    className={`h-2.5 w-2.5 rounded-full ${
                      meta.tone === 'amber' ? 'bg-amber-500' : 'bg-emerald-600'
                    }`}
                  />
                  <h2 className="text-sm font-black text-slate-800">
                    {meta.sectionTitle}
                  </h2>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                    {members.length}
                  </span>
                </div>
                <p className="text-[10px] text-slate-400">{meta.description}</p>
              </div>

              <div
                data-admin-stagger
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5"
              >
                {members.map((officer, memberIndex) => {
                  const isBusy = busyId === officer.id;
                  const isActive = officer.is_active !== false;
                  const photoValid = Boolean(
                    officer.photo_url && isValidManagedImageUrl(officer.photo_url)
                  );
                  const dusunLabel =
                    group === 'kadus'
                      ? resolveOfficialDusun(officer.position)
                      : null;

                  return (
                    <div
                      key={officer.id}
                      data-admin-card
                      className={`rounded-3xl border shadow-sm p-5 text-center space-y-3 flex flex-col justify-between ${
                        isActive
                          ? 'bg-white border-slate-200/80'
                          : 'bg-slate-50 border-slate-300/80'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-3">
                          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[9px] font-bold text-slate-600">
                            Urutan {memberIndex + 1}
                          </span>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[9px] font-bold ${
                              isActive
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-slate-200 text-slate-500'
                            }`}
                          >
                            {isActive ? 'Tampil' : 'Disembunyikan'}
                          </span>
                        </div>

                        <div className="relative w-20 h-28 mx-auto rounded-2xl overflow-hidden bg-slate-100 border border-slate-200 mb-3">
                          {photoValid && officer.photo_url ? (
                            <Image
                              src={officer.photo_url}
                              alt={officer.name}
                              fill
                              className="object-cover"
                              sizes="80px"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-slate-300">
                              <User className="w-8 h-8" />
                            </div>
                          )}
                        </div>

                        <span className="inline-block px-2.5 py-0.5 bg-emerald-50 text-emerald-700 text-[10px] font-bold rounded-full mb-1">
                          {officer.position}
                        </span>
                        <h3 className="font-extrabold text-slate-800 text-sm">
                          {officer.name}
                        </h3>
                        {officer.nip && (
                          <p className="text-[10px] text-slate-400 mt-0.5">
                            NIP: {officer.nip}
                          </p>
                        )}
                        {dusunLabel && (
                          <p className="text-[10px] font-semibold text-emerald-700 mt-0.5">
                            {dusunLabel}
                          </p>
                        )}
                        {officer.period && (
                          <p className="text-[10px] text-slate-400 mt-0.5">
                            {officer.period}
                          </p>
                        )}
                      </div>

                      <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-center gap-1.5">
                        <button
                          type="button"
                          title="Naikkan urutan"
                          aria-label={`Naikkan urutan ${officer.name}`}
                          onClick={() => moveOfficial(group, officer.id, -1)}
                          disabled={memberIndex === 0 || isBusy}
                          className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800 disabled:opacity-30 disabled:pointer-events-none"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          title="Turunkan urutan"
                          aria-label={`Turunkan urutan ${officer.name}`}
                          onClick={() => moveOfficial(group, officer.id, 1)}
                          disabled={
                            memberIndex === members.length - 1 || isBusy
                          }
                          className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800 disabled:opacity-30 disabled:pointer-events-none"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          data-admin-cta
                          type="button"
                          onClick={() => {
                            setEditingItem({ ...officer });
                            setStatus(null);
                          }}
                          disabled={isBusy}
                          className="px-3 py-1 bg-primary-light text-primary hover:bg-primary/20 rounded-lg text-xs font-bold flex items-center space-x-1 disabled:opacity-50"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          title={
                            isActive
                              ? 'Sembunyikan dari halaman publik'
                              : 'Tampilkan di halaman publik'
                          }
                          aria-label={
                            isActive
                              ? `Sembunyikan ${officer.name} dari halaman publik`
                              : `Tampilkan ${officer.name} di halaman publik`
                          }
                          onClick={() => handleToggleActive(officer)}
                          disabled={isBusy}
                          className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800 disabled:opacity-30 disabled:pointer-events-none"
                        >
                          {isActive ? (
                            <EyeOff className="w-3.5 h-3.5" />
                          ) : (
                            <Eye className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          title="Hapus perangkat desa"
                          aria-label={`Hapus ${officer.name}`}
                          onClick={() => handleDelete(officer)}
                          disabled={isBusy}
                          className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg disabled:opacity-30 disabled:pointer-events-none"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
