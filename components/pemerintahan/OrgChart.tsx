'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  CSSProperties,
  MouseEvent as ReactMouseEvent,
  PointerEvent as ReactPointerEvent,
} from 'react';
import Image from 'next/image';
import { flushSync } from 'react-dom';
import {
  Download,
  Hand,
  Minus,
  MousePointer2,
  Plus,
  UserCheck,
  X,
} from 'lucide-react';
import { VillageOfficial } from '@/lib/types/database';
import { isValidManagedImageUrl } from '@/lib/utils/images';
import {
  classifyOfficialGroup,
  resolveOfficialDusun,
  type OfficialGroup,
} from '@/lib/utils/officials';
import {
  gsap,
  ScrollTrigger,
  useGsap,
  MOTION_QUERY,
  afterSplash,
  makeContextSafe,
} from '@/lib/motion/gsap';

const STAGE_WIDTH = 1120;
const STAGE_HEIGHT = 630;
const AXIS_X = 560;
const SPINE_X = 14;
const MAX_NODES_PER_ROW = 6;
const MIN_ZOOM = 0.3;
const MAX_ZOOM = 1.8;

const KADES_BOX = { x: 442, y: 24, w: 236, h: 84 };
const BPD_BOX = { x: 834, y: 72, w: 238, h: 70 };
const SEKDES_BOX = { x: 438, y: 154, w: 244, h: 84 };

const ROW_PILL_TOP = 274;
const ROW_PILL_BOTTOM = 300;
const ROW_BUS_Y = 316;
const KADUS_PILL_TOP = 456;
const KADUS_PILL_BOTTOM = 482;
const KADUS_BUS_Y = 498;

interface RowLayoutConfig {
  left: number;
  width: number;
  slotWidth: number;
  gap: number;
  y: number;
  height: number;
}

const KAUR_ROW: RowLayoutConfig = {
  left: 25,
  width: 524,
  slotWidth: 160,
  gap: 22,
  y: 338,
  height: 80,
};
const KASI_ROW: RowLayoutConfig = {
  left: 571,
  width: 524,
  slotWidth: 160,
  gap: 22,
  y: 338,
  height: 80,
};
const KADUS_ROW: RowLayoutConfig = {
  left: 234,
  width: 652,
  slotWidth: 188,
  gap: 44,
  y: 520,
  height: 84,
};
// Baris KAUR/KASI memakai lebar penuh bila salah satu kelompok berisi > 3
// pejabat atau hanya salah satu kelompok yang terisi.
const KAUR_KASI_FULL_ROW: RowLayoutConfig = {
  left: 25,
  width: 1070,
  slotWidth: 160,
  gap: 22,
  y: 338,
  height: 80,
};
const KADUS_WIDE_ROW: RowLayoutConfig = {
  left: 25,
  width: 1070,
  slotWidth: 188,
  gap: 44,
  y: 520,
  height: 84,
};

interface RowSlot {
  x: number;
  y: number;
  w: number;
  h: number;
}

function buildRowSlots(count: number, layout: RowLayoutConfig): RowSlot[] {
  if (count <= 0) return [];
  const { left, width, slotWidth, gap, y, height } = layout;

  // Untuk 1-3 pejabat, pertahankan ukuran kartu asli dan pusatkan barisnya.
  if (count <= 3) {
    const totalWidth = count * slotWidth + (count - 1) * gap;
    const startX = left + (width - totalWidth) / 2;
    return Array.from({ length: count }, (_, index) => ({
      x: startX + index * (slotWidth + gap),
      y,
      w: slotWidth,
      h: height,
    }));
  }

  // Bila admin menambah pejabat pada baris yang sama, kartu dipadatkan
  // otomatis agar seluruh baris tetap muat di dalam stage bagan.
  const compactGap = Math.max(10, Math.round(gap * 0.65));
  const fittedWidth = Math.floor((width - compactGap * (count - 1)) / count);
  const compactWidth = Math.min(slotWidth, Math.max(80, fittedWidth));
  const totalWidth = compactWidth * count + compactGap * (count - 1);
  const startX = left + (width - totalWidth) / 2;
  return Array.from({ length: count }, (_, index) => ({
    x: startX + index * (compactWidth + compactGap),
    y,
    w: compactWidth,
    h: height,
  }));
}

type NodeGroup = OfficialGroup;
type NodeTone = 'emerald' | 'amber';

interface ChartNode {
  official: VillageOfficial;
  group: NodeGroup;
  x: number;
  y: number;
  w: number;
  h: number;
  tone: NodeTone;
}

interface Connector {
  d: string;
  ids: string[];
  dashed?: boolean;
}

interface Arrow {
  d: string;
  ids: string[];
}

interface GroupLabel {
  key: string;
  text: string;
  left: number;
  top: number;
  width: number;
}

interface RawGroups {
  kades: VillageOfficial | null;
  bpd: VillageOfficial | null;
  sekdes: VillageOfficial | null;
  kaur: VillageOfficial[];
  kasi: VillageOfficial[];
  kadus: VillageOfficial[];
  lainnya: VillageOfficial[];
}

interface GridGroup {
  key: string;
  title: string;
  members: VillageOfficial[];
}

function getInitials(name: string): string {
  const parts = name
    .replace(/,/g, ' ')
    .split(/\s+/)
    .map((part) => part.trim())
    .filter((part) => part.length > 1 && !part.includes('.'));
  const source = parts.length > 0 ? parts : name.split(/\s+/).filter(Boolean);
  if (source.length === 0) return 'PD';
  if (source.length === 1) return source[0].slice(0, 2).toUpperCase();
  return `${source[0][0] ?? ''}${source[1][0] ?? ''}`.toUpperCase();
}

function getTone(group: NodeGroup): NodeTone {
  return group === 'kasi' ? 'amber' : 'emerald';
}

function getChartRole(official: VillageOfficial, group: NodeGroup): string {
  if (group === 'kades') return 'Kepala Desa';
  if (group === 'bpd') return 'BPD (Badan Permusyawaratan Desa)';
  if (group === 'sekdes') return 'Sekretaris Desa / Sekdes';
  return official.position;
}

function getChartMeta(official: VillageOfficial, group: NodeGroup): string | null {
  if (group === 'kades') return `Masa Jabatan: ${official.period || 'PAW 2026'}`;
  if (group === 'bpd') {
    return `${official.position || 'Ketua BPD'}: ${official.name}`;
  }
  if (group === 'sekdes' || group === 'kaur' || group === 'kasi') {
    return official.nip ? `NIP. ${official.nip}` : official.period || null;
  }
  if (group === 'kadus') {
    return resolveOfficialDusun(official.position) || official.period || null;
  }
  return official.nip ? `NIP. ${official.nip}` : official.period || null;
}

function getGridRole(official: VillageOfficial, group: NodeGroup): string {
  if (group === 'sekdes') return 'Sekretaris Desa / Sekdes';
  return official.position;
}

function getGridMeta(official: VillageOfficial, group: NodeGroup): string | null {
  if (group === 'kades') {
    return official.period ? `Masa Jabatan ${official.period}` : null;
  }
  if (group === 'kadus') {
    return resolveOfficialDusun(official.position) || official.period || null;
  }
  if (official.nip) return `NIP. ${official.nip}`;
  return official.period || null;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function arrowDownPath(x: number, tipY: number): string {
  const baseY = tipY - 7;
  return `M${x - 4.5} ${baseY} L${x + 4.5} ${baseY} L${x} ${tipY} Z`;
}

function buildRawGroups(officials: VillageOfficial[]): RawGroups {
  const groups: RawGroups = {
    kades: null,
    bpd: null,
    sekdes: null,
    kaur: [],
    kasi: [],
    kadus: [],
    lainnya: [],
  };

  const sorted = [...officials].sort(
    (a, b) => (a.order_index ?? 0) - (b.order_index ?? 0)
  );

  for (const official of sorted) {
    const group = classifyOfficialGroup(official.position);
    if (group === 'kades') {
      if (!groups.kades) groups.kades = official;
      else groups.lainnya.push(official);
    } else if (group === 'bpd') {
      if (!groups.bpd) groups.bpd = official;
      else groups.lainnya.push(official);
    } else if (group === 'sekdes') {
      if (!groups.sekdes) groups.sekdes = official;
      else groups.lainnya.push(official);
    } else if (group === 'kaur') {
      groups.kaur.push(official);
    } else if (group === 'kasi') {
      groups.kasi.push(official);
    } else if (group === 'kadus') {
      groups.kadus.push(official);
    } else {
      groups.lainnya.push(official);
    }
  }

  return groups;
}

function OfficialAvatar({
  official,
  tone,
  size,
}: {
  official: VillageOfficial;
  tone: NodeTone;
  size: 'chart' | 'grid';
}) {
  const sizeClass =
    size === 'grid'
      ? 'h-[76px] w-[58px] text-lg'
      : 'h-[54px] w-[42px] text-xs';
  const validPhoto = isValidManagedImageUrl(official.photo_url);

  if (validPhoto && official.photo_url) {
    return (
      <span
        className={`relative block shrink-0 overflow-hidden rounded-xl border border-white bg-slate-100 shadow-sm ring-1 ring-slate-200/70 ${sizeClass}`}
      >
        <Image
          src={official.photo_url}
          alt={official.name}
          fill
          className="object-cover"
          sizes={size === 'grid' ? '58px' : '42px'}
        />
      </span>
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center rounded-xl border border-white bg-gradient-to-br font-heading font-black shadow-sm ring-1 ring-slate-200/70 ${
        tone === 'amber'
          ? 'from-amber-100 to-amber-50 text-amber-700'
          : 'from-emerald-100 to-emerald-50 text-emerald-700'
      } ${sizeClass}`}
    >
      {getInitials(official.name)}
    </span>
  );
}

export default function OrgChart({ officials }: { officials: VillageOfficial[] }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    panX: number;
    panY: number;
  } | null>(null);
  const hasInteractedRef = useRef(false);

  const [viewMode, setViewMode] = useState<'chart' | 'grid'>('chart');
  const [view, setView] = useState({ zoom: 1, x: 0, y: 0 });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const raw = useMemo(() => buildRawGroups(officials), [officials]);

  const chart = useMemo(() => {
    const kadesNode: ChartNode | null = raw.kades
      ? { official: raw.kades, group: 'kades', ...KADES_BOX, tone: 'emerald' }
      : null;
    const bpdNode: ChartNode | null = raw.bpd
      ? { official: raw.bpd, group: 'bpd', ...BPD_BOX, tone: 'emerald' }
      : null;
    const sekdesNode: ChartNode | null = raw.sekdes
      ? { official: raw.sekdes, group: 'sekdes', ...SEKDES_BOX, tone: 'emerald' }
      : null;

    const kaurNodes: ChartNode[] = [];
    const kasiNodes: ChartNode[] = [];
    const kadusNodes: ChartNode[] = [];
    let stageHeight = STAGE_HEIGHT;

    const connectors: Connector[] = [];
    const arrows: Arrow[] = [];
    const labels: GroupLabel[] = [];
    const baseGeometry = {
      pillTop: ROW_PILL_TOP,
      pillBottom: ROW_PILL_BOTTOM,
      busY: ROW_BUS_Y,
    };
    const baseKadusGeometry = {
      pillTop: KADUS_PILL_TOP,
      pillBottom: KADUS_PILL_BOTTOM,
      busY: KADUS_BUS_Y,
    };

    if (kadesNode && sekdesNode) {
      const ids = [kadesNode.official.id, sekdesNode.official.id];
      const top = sekdesNode.y;
      const arrowTipY = top - 1;
      const baseY = arrowTipY - 7;
      connectors.push({
        d: `M${AXIS_X} ${kadesNode.y + kadesNode.h} V${baseY}`,
        ids,
      });
      arrows.push({
        d: arrowDownPath(AXIS_X, arrowTipY),
        ids,
      });
    }

    if (kadesNode && bpdNode) {
      const ids = [kadesNode.official.id, bpdNode.official.id];
      const startX = kadesNode.x + kadesNode.w;
      const startY = kadesNode.y + kadesNode.h / 2;
      const bendX = 756;
      const endY = bpdNode.y + bpdNode.h / 2;
      connectors.push({
        d: `M${startX} ${startY} H${bendX} V${endY} H${bpdNode.x}`,
        ids,
        dashed: true,
      });
    }

    const addDrops = (
      nodes: ChartNode[],
      busY: number,
      sekdes: ChartNode | null
    ) => {
      if (!sekdes) return;
      for (const node of nodes) {
        const cx = node.x + node.w / 2;
        const tipY = node.y - 1;
        const baseY = tipY - 7;
        const ids = [sekdes.official.id, node.official.id];
        connectors.push({ d: `M${cx} ${busY} V${baseY}`, ids });
        arrows.push({ d: arrowDownPath(cx, tipY), ids });
      }
    };

    const blockMeta: Record<
      'kaur' | 'kasi' | 'kadus',
      { label: string; width: number; moreLabel: string; moreWidth: number }
    > = {
      kaur: {
        label: 'Unsur Staf / Kepala Urusan (KAUR)',
        width: 240,
        moreLabel: 'KAUR (lanjutan)',
        moreWidth: 150,
      },
      kasi: {
        label: 'Unsur Pelaksana Teknis / Kepala Seksi (KASI)',
        width: 312,
        moreLabel: 'KASI (lanjutan)',
        moreWidth: 150,
      },
      kadus: {
        label: 'Unsur Kewilayahan / Kepala Dusun (KADUS)',
        width: 302,
        moreLabel: 'KADUS (lanjutan)',
        moreWidth: 160,
      },
    };

    const makeNodes = (
      group: 'kaur' | 'kasi' | 'kadus',
      members: VillageOfficial[],
      layout: RowLayoutConfig
    ): ChartNode[] => {
      const slots = buildRowSlots(members.length, layout);
      return members.map((official, index) => ({
        official,
        group,
        ...slots[index],
        tone: getTone(group),
      }));
    };

    const registerBlock = (
      group: 'kaur' | 'kasi' | 'kadus',
      nodes: ChartNode[],
      geometry: { pillTop: number; pillBottom: number; busY: number },
      options: {
        mode: 'center' | 'spine';
        continuation?: boolean;
        keySuffix?: string;
      }
    ) => {
      if (!sekdesNode || nodes.length === 0) return;

      const centers = nodes.map((node) => node.x + node.w / 2);
      const first = Math.min(...centers);
      const last = Math.max(...centers);
      const center = (first + last) / 2;
      const ids = [
        sekdesNode.official.id,
        ...nodes.map((node) => node.official.id),
      ];
      const meta = blockMeta[group];
      const width = options.continuation ? meta.moreWidth : meta.width;
      const labelLeft = clamp(center - width / 2, 12, STAGE_WIDTH - width - 12);
      const { pillTop, pillBottom, busY } = geometry;

      if (options.mode === 'center') {
        const trunk =
          Math.abs(center - AXIS_X) < 0.5
            ? `M${AXIS_X} 266 V${pillTop}`
            : `M${AXIS_X} 266 H${center} V${pillTop}`;
        connectors.push({ d: trunk, ids });
      } else {
        // Saat baris bertumpuk, trunk utama dipindah ke sisi kiri stage agar
        // tidak memotong kartu pada baris di atasnya.
        connectors.push({
          d: `M${AXIS_X} 266 H${SPINE_X} V${pillTop + 13} H${labelLeft}`,
          ids,
        });
      }

      connectors.push({
        d: `M${center} ${pillBottom} V${busY} M${first} ${busY} H${last}`,
        ids,
      });
      addDrops(nodes, busY, sekdesNode);

      labels.push({
        key: `${group}-${options.keySuffix ?? 'main'}`,
        text: options.continuation ? meta.moreLabel : meta.label,
        left: labelLeft,
        top: pillTop,
        width,
      });
    };

    const chunkMembers = (list: VillageOfficial[]): VillageOfficial[][] => {
      const chunks: VillageOfficial[][] = [];
      for (let index = 0; index < list.length; index += MAX_NODES_PER_ROW) {
        chunks.push(list.slice(index, index + MAX_NODES_PER_ROW));
      }
      return chunks;
    };

    const makeKadusLayout = (count: number, y: number): RowLayoutConfig => ({
      ...(count > 3 ? KADUS_WIDE_ROW : KADUS_ROW),
      y,
    });

    const makeStackedGeometry = (pillTop: number) => ({
      pillTop,
      pillBottom: pillTop + 26,
      busY: pillTop + 42,
      nodeY: pillTop + 64,
    });

    const hasBaseZones =
      raw.kaur.length > 0 &&
      raw.kasi.length > 0 &&
      raw.kaur.length <= 3 &&
      raw.kasi.length <= 3;

    if (hasBaseZones) {
      // Tata letak asli sesuai screenshot: KAUR di kiri, KASI di kanan.
      const baseKaur = makeNodes('kaur', raw.kaur, KAUR_ROW);
      const baseKasi = makeNodes('kasi', raw.kasi, KASI_ROW);
      kaurNodes.push(...baseKaur);
      kasiNodes.push(...baseKasi);
      registerBlock('kaur', baseKaur, baseGeometry, { mode: 'center' });
      registerBlock('kasi', baseKasi, baseGeometry, { mode: 'center' });

      if (raw.kadus.length > 0) {
        const kadusChunks = chunkMembers(raw.kadus);
        if (kadusChunks.length === 1) {
          const nodes = makeNodes(
            'kadus',
            raw.kadus,
            makeKadusLayout(raw.kadus.length, KADUS_ROW.y)
          );
          kadusNodes.push(...nodes);
          registerBlock('kadus', nodes, baseKadusGeometry, { mode: 'center' });
          stageHeight = STAGE_HEIGHT;
        } else {
          // Baris KADUS utama tetap pada posisi asli, sisanya ditumpuk di bawah.
          const firstNodes = makeNodes(
            'kadus',
            kadusChunks[0],
            makeKadusLayout(kadusChunks[0].length, KADUS_WIDE_ROW.y)
          );
          kadusNodes.push(...firstNodes);
          registerBlock('kadus', firstNodes, baseKadusGeometry, {
            mode: 'center',
          });
          let cursorTop = KADUS_WIDE_ROW.y + KADUS_WIDE_ROW.height + 24;
          for (let index = 1; index < kadusChunks.length; index += 1) {
            const geometry = makeStackedGeometry(cursorTop);
            const layout = makeKadusLayout(
              kadusChunks[index].length,
              geometry.nodeY
            );
            const nodes = makeNodes('kadus', kadusChunks[index], layout);
            kadusNodes.push(...nodes);
            registerBlock('kadus', nodes, geometry, {
              mode: 'spine',
              continuation: true,
              keySuffix: `more-${index}`,
            });
            cursorTop = geometry.nodeY + layout.height + 24;
          }
          stageHeight = cursorTop - 24 + 26;
        }
      } else {
        stageHeight = KAUR_ROW.y + KAUR_ROW.height + 26;
      }
    } else {
      // Komposisi lain (mis. KAUR/KASI > 3 atau salah satu kosong).
      // Baris yang muat hingga 6 kartu dipertahankan dalam satu baris;
      // lebih dari itu baris ditumpuk dengan trunk di sisi kiri.
      const upperCount = raw.kaur.length + raw.kasi.length;
      let cursorTop = ROW_PILL_TOP;
      let upperAtBase = false;

      if (upperCount > 0 && upperCount <= MAX_NODES_PER_ROW) {
        const combined = [...raw.kaur, ...raw.kasi];
        const slots = buildRowSlots(combined.length, {
          ...KAUR_KASI_FULL_ROW,
          y: KAUR_ROW.y,
        });
        const kaurPart: ChartNode[] = raw.kaur.map((official, index) => ({
          official,
          group: 'kaur',
          ...slots[index],
          tone: 'emerald',
        }));
        const kasiPart: ChartNode[] = raw.kasi.map((official, index) => ({
          official,
          group: 'kasi',
          ...slots[raw.kaur.length + index],
          tone: 'amber',
        }));
        kaurNodes.push(...kaurPart);
        kasiNodes.push(...kasiPart);
        if (kaurPart.length > 0) {
          registerBlock('kaur', kaurPart, baseGeometry, { mode: 'spine' });
        }
        if (kasiPart.length > 0) {
          registerBlock('kasi', kasiPart, baseGeometry, { mode: 'spine' });
        }
        upperAtBase = true;
        cursorTop = KAUR_ROW.y + KAUR_ROW.height + 24;
      } else if (upperCount > 0) {
        const sections: Array<{
          group: 'kaur' | 'kasi';
          members: VillageOfficial[];
        }> = [
          { group: 'kaur', members: raw.kaur },
          { group: 'kasi', members: raw.kasi },
        ];
        for (const section of sections) {
          const chunks = chunkMembers(section.members);
          chunks.forEach((chunk, index) => {
            const geometry = makeStackedGeometry(cursorTop);
            const layout: RowLayoutConfig = {
              ...KAUR_KASI_FULL_ROW,
              y: geometry.nodeY,
            };
            const nodes = makeNodes(section.group, chunk, layout);
            if (section.group === 'kaur') kaurNodes.push(...nodes);
            else kasiNodes.push(...nodes);
            registerBlock(section.group, nodes, geometry, {
              mode: 'spine',
              continuation: index > 0,
              keySuffix: index === 0 ? 'main' : `more-${index}`,
            });
            cursorTop = geometry.nodeY + layout.height + 24;
          });
        }
      }

      if (raw.kadus.length > 0) {
        const kadusChunks = chunkMembers(raw.kadus);
        const canUseBaseKadusRow =
          kadusChunks.length === 1 && (upperAtBase || upperCount === 0);

        if (canUseBaseKadusRow) {
          const nodes = makeNodes(
            'kadus',
            raw.kadus,
            makeKadusLayout(raw.kadus.length, KADUS_ROW.y)
          );
          kadusNodes.push(...nodes);
          registerBlock('kadus', nodes, baseKadusGeometry, {
            mode: upperCount === 0 ? 'center' : 'spine',
          });
          stageHeight = STAGE_HEIGHT;
        } else {
          let kadusCursor = KADUS_PILL_TOP;
          kadusChunks.forEach((chunk, index) => {
            const useBaseFirst =
              index === 0 && (upperAtBase || upperCount === 0);
            if (index === 0 && !useBaseFirst) kadusCursor = cursorTop;
            const geometry = useBaseFirst
              ? baseKadusGeometry
              : makeStackedGeometry(kadusCursor);
            const layout = makeKadusLayout(
              chunk.length,
              useBaseFirst ? KADUS_ROW.y : kadusCursor + 64
            );
            const nodes = makeNodes('kadus', chunk, layout);
            kadusNodes.push(...nodes);
            registerBlock('kadus', nodes, geometry, {
              mode: useBaseFirst && upperCount === 0 ? 'center' : 'spine',
              continuation: index > 0,
              keySuffix: index === 0 ? 'main' : `more-${index}`,
            });
            kadusCursor = layout.y + layout.height + 24;
          });
          stageHeight = kadusCursor - 24 + 26;
        }
      } else if (upperCount > 0) {
        stageHeight = cursorTop - 24 + 26;
      } else {
        stageHeight = Math.max(
          276,
          (sekdesNode ? sekdesNode.y + sekdesNode.h : 238) + 38
        );
      }
    }

    const descendantNodes = [...kaurNodes, ...kasiNodes, ...kadusNodes];
    const hasChildren = Boolean(sekdesNode && descendantNodes.length > 0);

    if (sekdesNode && hasChildren) {
      connectors.unshift({
        d: `M${AXIS_X} ${sekdesNode.y + sekdesNode.h} V266`,
        ids: [
          sekdesNode.official.id,
          ...descendantNodes.map((node) => node.official.id),
        ],
      });
    }

    return {
      kadesNode,
      bpdNode,
      sekdesNode,
      kaurNodes,
      kasiNodes,
      kadusNodes,
      connectors,
      arrows,
      labels,
      hasJunction: hasChildren,
      stageHeight,
    };
  }, [raw]);

  const stageHeight = chart.stageHeight;
  const printScale = Math.min(0.92, 640 / stageHeight);

  const gridGroups = useMemo<GridGroup[]>(() => {
    const pimpinan: VillageOfficial[] = [];
    if (raw.kades) pimpinan.push(raw.kades);
    if (raw.bpd) pimpinan.push(raw.bpd);

    const groups: GridGroup[] = [
      { key: 'pimpinan', title: 'Kepala Desa & BPD', members: pimpinan },
      {
        key: 'sekretariat',
        title: 'Sekretariat Desa',
        members: raw.sekdes ? [raw.sekdes] : [],
      },
      {
        key: 'kaur',
        title: 'Unsur Staf / Kepala Urusan (KAUR)',
        members: raw.kaur,
      },
      {
        key: 'kasi',
        title: 'Unsur Pelaksana Teknis / Kepala Seksi (KASI)',
        members: raw.kasi,
      },
      {
        key: 'kadus',
        title: 'Unsur Kewilayahan / Kepala Dusun (KADUS)',
        members: raw.kadus,
      },
      {
        key: 'lainnya',
        title: 'Perangkat Lainnya',
        members: raw.lainnya,
      },
    ];

    return groups.filter((group) => group.members.length > 0);
  }, [raw]);

  const selectedOfficial = selectedId
    ? officials.find((official) => official.id === selectedId) ?? null
    : null;
  const selectedGroup = selectedOfficial
    ? classifyOfficialGroup(selectedOfficial.position)
    : null;
  const selectedMeta =
    selectedOfficial && selectedGroup
      ? getGridMeta(selectedOfficial, selectedGroup)
      : null;

  const rawHighlightId = hoveredId ?? selectedId;
  const highlightId =
    rawHighlightId && officials.some((official) => official.id === rawHighlightId)
      ? rawHighlightId
      : null;

  const fitView = useCallback(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const width = viewport.clientWidth;
    const height = viewport.clientHeight;
    if (!width || !height) return;

    const fit = clamp(
      Math.min(1, (width - 24) / STAGE_WIDTH, (height - 24) / stageHeight),
      MIN_ZOOM,
      1
    );
    const zoom = width < 640 ? Math.max(fit, 0.46) : fit;
    setView({ zoom, x: 0, y: 0 });
  }, [stageHeight]);

  const zoomByFactor = useCallback(
    (factor: number, clientX?: number, clientY?: number) => {
      const viewport = viewportRef.current;
      if (!viewport) return;

      const rect = viewport.getBoundingClientRect();
      const px = clientX !== undefined ? clientX - rect.left : rect.width / 2;
      const py = clientY !== undefined ? clientY - rect.top : rect.height / 2;
      const vx = px - rect.width / 2;
      const vy = py - rect.height / 2;

      hasInteractedRef.current = true;
      setView((prev) => {
        const zoom = clamp(prev.zoom * factor, MIN_ZOOM, MAX_ZOOM);
        const ratio = zoom / prev.zoom;
        if (ratio === 1) return prev;
        return {
          zoom,
          x: vx - (vx - prev.x) * ratio,
          y: vy - (vy - prev.y) * ratio,
        };
      });
    },
    []
  );

  useEffect(() => {
    if (viewMode !== 'chart') return;

    hasInteractedRef.current = false;
    fitView();

    const viewport = viewportRef.current;
    if (!viewport) return;

    const observer = new ResizeObserver(() => {
      if (!hasInteractedRef.current) fitView();
    });
    observer.observe(viewport);
    return () => observer.disconnect();
  }, [viewMode, fitView]);

  useEffect(() => {
    if (!selectedId) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSelectedId(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedId]);

  useEffect(() => {
    if (viewMode !== 'chart') return;
    const viewport = viewportRef.current;
    if (!viewport) return;

    const handleWheel = (event: WheelEvent) => {
      if (!(event.ctrlKey || event.metaKey)) return;
      event.preventDefault();
      const factor = Math.exp(-event.deltaY * 0.0015);
      zoomByFactor(factor, event.clientX, event.clientY);
    };

    viewport.addEventListener('wheel', handleWheel, { passive: false });
    return () => viewport.removeEventListener('wheel', handleWheel);
  }, [viewMode, zoomByFactor]);

  useGsap(
    () => {
      const root = rootRef.current;
      if (!root) return;

      const mm = gsap.matchMedia();
      mm.add(MOTION_QUERY, (_context, contextSafe) => {
        const safe = makeContextSafe(contextSafe);

        const build = safe(() => {
        if (viewMode === 'grid') {
          const headings = gsap.utils.toArray<HTMLElement>(
            '[data-org-grid-heading]',
            root
          );
          const items = gsap.utils.toArray<HTMLElement>(
            '[data-org-grid-card]',
            root
          );

          if (headings.length > 0) {
            gsap.fromTo(
              headings,
              { autoAlpha: 0, y: 10 },
              {
                autoAlpha: 1,
                y: 0,
                duration: 0.4,
                stagger: 0.06,
                ease: 'power3.out',
                clearProps: 'transform,opacity,visibility',
              }
            );
          }
          if (items.length > 0) {
            gsap.fromTo(
              items,
              { autoAlpha: 0, y: 18, scale: 0.98 },
              {
                autoAlpha: 1,
                y: 0,
                scale: 1,
                duration: 0.55,
                stagger: 0.045,
                delay: 0.05,
                ease: 'power3.out',
                clearProps: 'transform,opacity,visibility',
              }
            );
          }
          return;
        }

        const cards = gsap.utils.toArray<HTMLElement>('[data-org-node]', root);
        const labels = gsap.utils.toArray<HTMLElement>('[data-org-label]', root);
        const solidLines = gsap.utils.toArray<SVGPathElement>(
          '[data-org-line="solid"]',
          root
        );
        const dashedLines = gsap.utils.toArray<SVGPathElement>(
          '[data-org-line="dashed"]',
          root
        );
        const arrows = gsap.utils.toArray<SVGPathElement>(
          '[data-org-arrow]',
          root
        );

        solidLines.forEach((line) => {
          const length = line.getTotalLength();
          gsap.set(line, { strokeDasharray: length, strokeDashoffset: length });
        });
        if (dashedLines.length > 0) gsap.set(dashedLines, { autoAlpha: 0 });
        if (arrows.length > 0) gsap.set(arrows, { autoAlpha: 0 });
        if (cards.length > 0) {
          gsap.set(cards, { autoAlpha: 0, y: 14, scale: 0.96 });
        }
        if (labels.length > 0) gsap.set(labels, { autoAlpha: 0, y: 6 });

        const timeline = gsap.timeline({
          paused: true,
          defaults: { ease: 'power3.out' },
        });

        if (solidLines.length > 0) {
          timeline.to(
            solidLines,
            {
              strokeDashoffset: 0,
              duration: 0.55,
              stagger: 0.045,
              ease: 'power2.inOut',
            },
            0
          );
        }
        if (dashedLines.length > 0) {
          timeline.to(dashedLines, { autoAlpha: 1, duration: 0.4 }, 0.25);
        }
        if (arrows.length > 0) {
          timeline.to(
            arrows,
            { autoAlpha: 1, duration: 0.2, stagger: 0.025 },
            0.3
          );
        }
        if (labels.length > 0) {
          timeline.to(
            labels,
            { autoAlpha: 1, y: 0, duration: 0.4, stagger: 0.06 },
            0.08
          );
        }
        if (cards.length > 0) {
          timeline.to(
            cards,
            {
              autoAlpha: 1,
              y: 0,
              scale: 1,
              duration: 0.55,
              stagger: 0.055,
              clearProps: 'transform,opacity,visibility',
            },
            0.12
          );
        }

        const trigger = ScrollTrigger.create({
          trigger: root,
          start: 'top 80%',
          once: true,
          onEnter: safe(() => {
            timeline.play();
          }),
        });
        if (trigger.isActive) timeline.play();

        return () => {
          trigger.kill();
          timeline.kill();
        };
        });

        const stopWaiting = afterSplash(build);
        return () => stopWaiting();
      });
    },
    [viewMode, officials],
    rootRef
  );

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    const target = event.target as HTMLElement | null;
    if (target?.closest('[data-org-node], button, a')) return;

    event.currentTarget.setPointerCapture(event.pointerId);
    hasInteractedRef.current = true;
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      panX: view.x,
      panY: view.y,
    };
    setIsDragging(true);
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    setView((prev) => ({
      ...prev,
      x: drag.panX + dx,
      y: drag.panY + dy,
    }));
  };

  const endDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    if (event.currentTarget.hasPointerCapture(drag.pointerId)) {
      event.currentTarget.releasePointerCapture(drag.pointerId);
    }
    dragRef.current = null;
    setIsDragging(false);
  };

  const handleDoubleClick = (event: ReactMouseEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement | null;
    if (target?.closest('[data-org-node], button, a')) return;
    hasInteractedRef.current = false;
    fitView();
  };

  const resetView = () => {
    hasInteractedRef.current = false;
    fitView();
  };

  const handleDownloadPdf = () => {
    flushSync(() => {
      setViewMode('chart');
      setSelectedId(null);
      setHoveredId(null);
      setView({ zoom: 1, x: 0, y: 0 });
    });
    const previousTitle = document.title;
    document.title = 'Struktur Organisasi Desa Khepong Jaya';
    window.addEventListener(
      'afterprint',
      () => {
        document.title = previousTitle;
      },
      { once: true }
    );
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        window.print();
      });
    });
  };

  const toggleSelected = (id: string) => {
    setSelectedId((prev) => (prev === id ? null : id));
  };

  const nodeHoverProps = (id: string) => ({
    onMouseEnter: () => setHoveredId(id),
    onMouseLeave: () =>
      setHoveredId((prev) => (prev === id ? null : prev)),
    onFocus: () => setHoveredId(id),
    onBlur: () => setHoveredId((prev) => (prev === id ? null : prev)),
  });

  const renderChartNode = (node: ChartNode) => {
    const { official, group } = node;
    const isSelected = selectedId === official.id;
    const isHead = group === 'kades' || group === 'sekdes';
    const isKadus = group === 'kadus';
    const role = getChartRole(official, group);
    const meta = getChartMeta(official, group);
    const upperRole = group !== 'sekdes' && group !== 'bpd';

    const roleSize = isHead
      ? 'text-[10px]'
      : isKadus
        ? 'text-[9px]'
        : 'text-[8.5px]';
    const nameSize = isHead
      ? 'text-[14px]'
      : isKadus
        ? 'text-[13px]'
        : 'text-[12px]';
    const metaSize = isHead ? 'text-[10.5px]' : 'text-[9.5px]';
    const roleTone =
      node.tone === 'amber' ? 'text-amber-700' : 'text-emerald-700';

    return (
      <button
        key={official.id}
        type="button"
        data-org-node="true"
        aria-pressed={isSelected}
        aria-label={`${role}, ${official.name}${meta ? `, ${meta}` : ''}`}
        onClick={() => toggleSelected(official.id)}
        {...nodeHoverProps(official.id)}
        style={{
          left: node.x,
          top: node.y,
          width: node.w,
          height: node.h,
        }}
        className={`group absolute block cursor-pointer rounded-2xl border-0 bg-transparent p-0 text-left outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60 focus-visible:ring-offset-2 ${
          isSelected ? 'z-30' : 'z-20'
        } ${highlightId === official.id ? 'is-active' : ''}`}
      >
        <span
          className={`relative flex h-full w-full items-center gap-2.5 overflow-hidden rounded-2xl border bg-white shadow-[0_10px_30px_-20px_rgba(15,23,42,0.3)] transition-[transform,box-shadow,border-color] duration-300 group-hover:-translate-y-1 group-hover:border-emerald-300/70 group-hover:shadow-[0_18px_40px_-22px_rgba(5,150,105,0.45)] group-active:scale-[0.985] motion-reduce:transition-none ${
            isSelected
              ? 'border-emerald-400 ring-2 ring-emerald-500/35'
              : 'border-slate-200/80'
          } ${isHead ? 'p-3' : 'p-2.5'}`}
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-emerald-500 via-emerald-400 to-amber-400"
          />
          <OfficialAvatar official={official} tone={node.tone} size="chart" />
          <span className="min-w-0 flex-1">
            <span
              className={`block font-extrabold leading-[1.15] tracking-[0.04em] ${roleTone} ${roleSize} ${
                upperRole ? 'uppercase' : ''
              }`}
            >
              {role}
            </span>
            <span
              className={`mt-0.5 block font-heading font-extrabold leading-[1.2] text-slate-900 ${nameSize}`}
            >
              {official.name}
            </span>
            {meta && (
              <span
                className={`mt-0.5 flex items-center gap-1 leading-tight ${
                  isKadus
                    ? 'font-semibold text-emerald-700/80'
                    : 'text-slate-500'
                } ${metaSize}`}
              >
                {group === 'kades' && (
                  <UserCheck className="h-3 w-3 shrink-0 text-emerald-600" />
                )}
                <span className="truncate">{meta}</span>
              </span>
            )}
          </span>
        </span>
      </button>
    );
  };

  const renderBpdNode = (node: ChartNode) => {
    const { official } = node;
    const isSelected = selectedId === official.id;
    const subline = `${official.position || 'Ketua BPD'}: ${official.name}`;

    return (
      <button
        key={official.id}
        type="button"
        data-org-node="true"
        aria-pressed={isSelected}
        aria-label={`BPD (Badan Permusyawaratan Desa), ${subline}`}
        onClick={() => toggleSelected(official.id)}
        {...nodeHoverProps(official.id)}
        style={{
          left: node.x,
          top: node.y,
          width: node.w,
          height: node.h,
        }}
        className={`group absolute block cursor-pointer rounded-2xl border-0 bg-transparent p-0 text-left outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60 focus-visible:ring-offset-2 ${
          isSelected ? 'z-30' : 'z-20'
        } ${highlightId === official.id ? 'is-active' : ''}`}
      >
        <span
          className={`relative flex h-full w-full flex-col justify-center overflow-hidden rounded-2xl border bg-white px-3.5 py-2.5 shadow-[0_10px_30px_-20px_rgba(15,23,42,0.3)] transition-[transform,box-shadow,border-color] duration-300 group-hover:-translate-y-1 group-hover:border-emerald-300/70 group-hover:shadow-[0_18px_40px_-22px_rgba(5,150,105,0.45)] group-active:scale-[0.985] motion-reduce:transition-none ${
            isSelected
              ? 'border-emerald-400 ring-2 ring-emerald-500/35'
              : 'border-slate-200/80'
          }`}
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-emerald-500 via-emerald-400 to-amber-400"
          />
          <span className="flex items-center gap-1.5 text-[10.5px] font-extrabold leading-tight text-slate-800">
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
            <span>BPD (Badan Permusyawaratan Desa)</span>
          </span>
          <span className="mt-1 block text-[10.5px] leading-snug text-slate-600">
            {subline}
          </span>
        </span>
      </button>
    );
  };

  const renderGroupLabel = (label: GroupLabel) => (
    <div
      key={label.key}
      data-org-label="true"
      className="pointer-events-none absolute z-10 flex h-[26px] items-center justify-center rounded-full border border-slate-200/90 bg-white/95 px-3 text-center text-[10.5px] font-bold leading-none tracking-tight text-slate-700 shadow-sm"
      style={{
        left: label.left,
        top: label.top,
        width: label.width,
      }}
    >
      {label.text}
    </div>
  );

  const renderGridCard = (official: VillageOfficial) => {
    const group = classifyOfficialGroup(official.position);
    const role = getGridRole(official, group);
    const meta = getGridMeta(official, group);
    const tone = getTone(group);
    const isSelected = selectedId === official.id;

    return (
      <button
        key={official.id}
        type="button"
        data-org-grid-card="true"
        aria-pressed={isSelected}
        onClick={() => toggleSelected(official.id)}
        className="group block w-full cursor-pointer rounded-2xl border-0 bg-transparent p-0 text-left outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60 focus-visible:ring-offset-2"
      >
        <span
          className={`relative flex w-full items-start gap-3.5 overflow-hidden rounded-2xl border bg-white p-4 shadow-soft transition-[transform,box-shadow,border-color] duration-300 group-hover:-translate-y-1 group-hover:border-emerald-300/70 group-hover:shadow-card group-active:scale-[0.99] motion-reduce:transition-none ${
            isSelected
              ? 'border-emerald-400 ring-2 ring-emerald-500/35'
              : 'border-slate-200/80'
          }`}
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-emerald-500 via-emerald-400 to-amber-400"
          />
          <OfficialAvatar official={official} tone={tone} size="grid" />
          <span className="min-w-0 flex-1 pt-0.5">
            <span
              className={`block text-[9.5px] font-extrabold uppercase leading-tight tracking-[0.12em] ${
                tone === 'amber' ? 'text-amber-700' : 'text-emerald-700'
              }`}
            >
              {role}
            </span>
            <span className="mt-1 block font-heading text-[15px] font-extrabold leading-snug tracking-tight text-slate-900">
              {official.name}
            </span>
            {meta && (
              <span className="mt-1 block text-[11px] leading-snug text-slate-500">
                {meta}
              </span>
            )}
          </span>
        </span>
      </button>
    );
  };

  const isHot = (ids: string[]) =>
    Boolean(highlightId && ids.includes(highlightId));

  return (
    <section
      ref={rootRef}
      data-org-print-root="true"
      className="org-grid-bg relative overflow-hidden py-8 sm:py-12 print:bg-white print:py-0"
    >
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 print:max-w-none print:px-0">
        <div data-org-print-only="true" className="mb-4 hidden print:block">
          <h2 className="font-heading text-xl font-black tracking-tight text-slate-900">
            Struktur Organisasi &amp; Aparatur Desa Khepong Jaya
          </h2>
          <p className="mt-1 text-xs text-slate-600">
            Bagan Hierarki Tata Kerja Pemerintah Desa Khepong Jaya
          </p>
        </div>

        <div
          data-org-no-print="true"
          className="flex flex-col gap-5 xl:flex-row xl:items-start xl:justify-between"
        >
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="font-heading text-xl font-black tracking-tight text-slate-900 sm:text-2xl">
                Struktur Organisasi &amp; Aparatur Desa
              </h2>
              <span className="inline-flex items-center rounded-full border border-emerald-200/80 bg-emerald-100/90 px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.1em] text-emerald-800 shadow-sm">
                SOTK Pemerintah Desa
              </span>
            </div>
            <p className="mt-1.5 text-xs text-slate-500 sm:text-sm">
              Bagan Hierarki Tata Kerja Pemerintah Desa Khepong Jaya
            </p>
          </div>

          {officials.length > 0 && (
            <div
              data-org-toolbar="true"
              className="flex flex-wrap items-center gap-2.5 sm:gap-3"
            >
              <div className="flex items-center gap-2 rounded-full border border-slate-200/80 bg-white/85 px-3 py-1.5 shadow-sm backdrop-blur">
              <button
                type="button"
                aria-pressed={viewMode === 'chart'}
                onClick={() => setViewMode('chart')}
                className={`cursor-pointer text-[11px] font-bold transition-colors motion-reduce:transition-none ${
                  viewMode === 'chart'
                    ? 'text-slate-900'
                    : 'text-slate-400 hover:text-slate-600'
                }`}
              >
                Mode Bagan
              </button>
              <button
                type="button"
                role="switch"
                aria-checked={viewMode === 'grid'}
                aria-label="Beralih antara mode bagan dan daftar grid"
                onClick={() =>
                  setViewMode((prev) => (prev === 'chart' ? 'grid' : 'chart'))
                }
                className={`relative h-5 w-9 cursor-pointer rounded-full border transition-colors duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/50 motion-reduce:transition-none ${
                  viewMode === 'grid'
                    ? 'border-emerald-600 bg-emerald-600'
                    : 'border-slate-300 bg-slate-200'
                }`}
              >
                <span
                  className={`absolute top-0.5 h-3.5 w-3.5 rounded-full bg-white shadow transition-all duration-300 motion-reduce:transition-none ${
                    viewMode === 'grid' ? 'left-[18px]' : 'left-0.5'
                  }`}
                />
              </button>
              <button
                type="button"
                aria-pressed={viewMode === 'grid'}
                onClick={() => setViewMode('grid')}
                className={`cursor-pointer text-[11px] font-bold transition-colors motion-reduce:transition-none ${
                  viewMode === 'grid'
                    ? 'text-slate-900'
                    : 'text-slate-400 hover:text-slate-600'
                }`}
              >
                Daftar Grid
              </button>
            </div>

            {viewMode === 'chart' && (
              <div className="flex items-center gap-1 rounded-xl border border-slate-200/80 bg-white/85 p-1 shadow-sm backdrop-blur">
                <button
                  type="button"
                  onClick={() => zoomByFactor(1 / 1.15)}
                  aria-label="Perkecil bagan"
                  title="Perkecil"
                  className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 motion-reduce:transition-none"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={resetView}
                  aria-label="Kembalikan tampilan bagan ke ukuran awal"
                  title="Reset tampilan"
                  className="min-w-[48px] cursor-pointer rounded-lg px-2 py-1 text-center text-[11px] font-bold text-slate-700 transition-colors hover:bg-slate-100 motion-reduce:transition-none"
                >
                  {Math.round(view.zoom * 100)}%
                </button>
                <button
                  type="button"
                  onClick={() => zoomByFactor(1.15)}
                  aria-label="Perbesar bagan"
                  title="Perbesar"
                  className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 motion-reduce:transition-none"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

              <button
                type="button"
                onClick={handleDownloadPdf}
                className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200/80 bg-white/90 px-3.5 py-2 text-[11px] font-bold text-slate-700 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-emerald-300 hover:text-emerald-700 motion-reduce:transition-none"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Unduh Bagan (PDF)</span>
              </button>
            </div>
          )}
        </div>

        {officials.length === 0 ? (
          <div className="mt-5 flex flex-col items-center justify-center rounded-[1.75rem] border border-dashed border-slate-300/80 bg-white/70 px-6 py-16 text-center shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_24px_60px_-38px_rgba(15,23,42,0.25)]">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
              <UserCheck className="h-7 w-7" />
            </span>
            <h3 className="mt-4 font-heading text-lg font-extrabold tracking-tight text-slate-900">
              Struktur organisasi belum tersedia
            </h3>
            <p className="mt-1.5 max-w-md text-xs leading-relaxed text-slate-500 sm:text-sm">
              Data perangkat desa belum ditambahkan. Silakan kelola melalui panel
              admin menu Perangkat Desa agar tampil di halaman ini.
            </p>
          </div>
        ) : viewMode === 'chart' ? (
          <div className="mt-5">
            <div
              ref={viewportRef}
              data-org-viewport="true"
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={endDrag}
              onPointerCancel={endDrag}
              onDoubleClick={handleDoubleClick}
              onDragStart={(event) => event.preventDefault()}
              style={
                {
                  '--org-stage-height': `${stageHeight}px`,
                  '--org-print-scale': `${printScale}`,
                } as CSSProperties
              }
              className={`org-viewport relative h-[360px] select-none overflow-hidden rounded-[1.75rem] border border-slate-200/70 bg-white/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_24px_60px_-38px_rgba(15,23,42,0.35)] backdrop-blur-[1px] sm:h-[560px] lg:h-[660px] ${
                isDragging
                  ? 'is-dragging cursor-grabbing'
                  : 'cursor-grab'
              }`}
            >
              <div
                data-org-stage="true"
                className={`org-stage absolute left-1/2 top-1/2 origin-center ${
                  highlightId ? 'has-selection' : ''
                }`}
                style={{
                  width: STAGE_WIDTH,
                  height: stageHeight,
                  transform: `translate(-50%, -50%) translate(${view.x}px, ${view.y}px) scale(${view.zoom})`,
                }}
              >
                <svg
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-0 h-full w-full overflow-visible"
                  width={STAGE_WIDTH}
                  height={stageHeight}
                  viewBox={`0 0 ${STAGE_WIDTH} ${stageHeight}`}
                >
                  {chart.connectors.map((connector, index) => (
                    <path
                      key={`connector-${index}`}
                      d={connector.d}
                      data-org-line={connector.dashed ? 'dashed' : 'solid'}
                      data-org-connect-ids={connector.ids.join(',')}
                      className={`org-line${isHot(connector.ids) ? ' is-active' : ''}`}
                    />
                  ))}
                  {chart.arrows.map((arrow, index) => (
                    <path
                      key={`arrow-${index}`}
                      d={arrow.d}
                      data-org-arrow="true"
                      data-org-connect-ids={arrow.ids.join(',')}
                      className={`org-arrow${isHot(arrow.ids) ? ' is-active' : ''}`}
                    />
                  ))}
                  {chart.hasJunction && (
                    <circle
                      cx={AXIS_X}
                      cy={266}
                      r={3.5}
                      className="org-dot"
                    />
                  )}
                </svg>

                {chart.labels.map(renderGroupLabel)}

                {chart.kadesNode && renderChartNode(chart.kadesNode)}
                {chart.bpdNode && renderBpdNode(chart.bpdNode)}
                {chart.sekdesNode && renderChartNode(chart.sekdesNode)}
                {chart.kaurNodes.map(renderChartNode)}
                {chart.kasiNodes.map(renderChartNode)}
                {chart.kadusNodes.map(renderChartNode)}
              </div>
            </div>
          </div>
        ) : (
          <div data-org-grid="true" className="mt-6 space-y-8">
            {gridGroups.map((group) => (
              <section key={group.key}>
                <div
                  data-org-grid-heading="true"
                  className="mb-4 flex items-center gap-2.5"
                >
                  <span
                    aria-hidden="true"
                    className={`h-2 w-2 rounded-full ${
                      group.key === 'kasi'
                        ? 'bg-amber-500'
                        : 'bg-emerald-600'
                    }`}
                  />
                  <h3 className="font-heading text-base font-extrabold tracking-tight text-slate-900">
                    {group.title}
                  </h3>
                  <span className="rounded-full border border-slate-200/80 bg-white/85 px-2 py-0.5 text-[10px] font-bold text-slate-500 shadow-sm">
                    {group.members.length}
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {group.members.map(renderGridCard)}
                </div>
              </section>
            ))}
          </div>
        )}

        <div
          data-org-no-print="true"
          className="mt-4 flex min-h-[58px] flex-col gap-3 rounded-2xl border border-slate-200/70 bg-white/80 px-4 py-3 shadow-sm backdrop-blur sm:flex-row sm:items-center sm:justify-between"
          aria-live="polite"
        >
          {selectedOfficial ? (
            <div
              key={selectedOfficial.id}
              className="flex min-w-0 animate-fadeIn items-center gap-3"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-xs font-black text-white shadow-sm">
                {getInitials(selectedOfficial.name)}
              </span>
              <div className="min-w-0">
                <p className="text-[9.5px] font-extrabold uppercase tracking-[0.16em] text-emerald-700">
                  Perangkat Terpilih
                </p>
                <p className="truncate text-sm font-extrabold text-slate-900">
                  {selectedOfficial.name}
                </p>
                <p className="truncate text-xs text-slate-500">
                  {selectedGroup
                    ? getGridRole(selectedOfficial, selectedGroup)
                    : selectedOfficial.position}
                  {selectedMeta ? ` • ${selectedMeta}` : ''}
                </p>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2.5 text-xs text-slate-500">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                <MousePointer2 className="h-4 w-4" />
              </span>
              <span>
                {officials.length === 0
                  ? 'Belum ada data perangkat desa aktif. Tambahkan melalui panel admin Perangkat Desa.'
                  : viewMode === 'chart' ? (
                  <>
                    <span className="hidden sm:inline">
                      Klik kartu untuk menyorot jalur koordinasi. Seret latar bagan
                      untuk menggeser, Ctrl + scroll atau tombol −/+ untuk zoom.
                    </span>
                    <span className="sm:hidden">
                      Klik kartu untuk menyorot jalur. Geser latar bagan ke samping
                      untuk menggeser, gunakan tombol −/+ untuk zoom.
                    </span>
                  </>
                ) : (
                  'Klik kartu untuk melihat detail perangkat desa.'
                )}
              </span>
            </div>
          )}
          {selectedOfficial ? (
            <button
              type="button"
              onClick={() => setSelectedId(null)}
              className="inline-flex cursor-pointer items-center gap-1.5 self-start rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-bold text-slate-600 shadow-sm transition-colors hover:border-slate-300 hover:text-slate-900 motion-reduce:transition-none sm:self-auto"
            >
              <X className="h-3.5 w-3.5" />
              <span>Tutup</span>
            </button>
          ) : officials.length > 0 && viewMode === 'chart' ? (
            <span className="hidden items-center gap-1.5 text-[11px] font-semibold text-slate-400 sm:flex">
              <Hand className="h-3.5 w-3.5" />
              Geser &amp; perbesar bagan
            </span>
          ) : null}
        </div>
      </div>
    </section>
  );
}
