'use client';

import { useEffect, useRef, useState } from 'react';
import {
  GeoJSONSource,
  Map as MapLibreMap,
  Marker,
  NavigationControl,
  Popup,
  ScaleControl,
  setWorkerUrl,
  type MapLayerMouseEvent,
  type MapOptions,
} from 'maplibre-gl';
import type { GeoJsonObject } from 'geojson';
import { Globe2, Loader2 } from 'lucide-react';
import 'maplibre-gl/dist/maplibre-gl.css';
import {
  KATEGORI_LOKASI,
  TITIK_LOKASI_PENTING,
  getGoogleMapsUrl,
  type KategoriLokasi,
} from '@/lib/data/peta-lokasi';

// Koordinat pusat poligon resmi Desa Khepong Jaya (KODE_DESA: 1809052025) — format [lng, lat]
export const KHEPONG_JAYA_CENTER: [number, number] = [105.132674, -5.601806];
export const GEOJSON_URL = '/data/khepong-jaya.geojson';

const INITIAL_ZOOM = 13.5;
const INITIAL_PITCH = 60;
const INITIAL_BEARING = -20;
const MAX_PITCH = 85;
const TERRAIN_EXAGGERATION = 1.5;

const ESRI_WORLD_IMAGERY_URL =
  'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
const TERRAIN_TILES_URL =
  'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png';
// Worker MapLibre disalin ke folder public agar tidak diproses ulang oleh Webpack.
const MAP_WORKER_URL = '/maplibre-gl-csp-worker.js';

type MapStyleSpecification = Exclude<NonNullable<MapOptions['style']>, string>;

const MAP_STYLE: MapStyleSpecification = {
  version: 8,
  sources: {
    'esri-world-imagery': {
      type: 'raster',
      tiles: [ESRI_WORLD_IMAGERY_URL],
      tileSize: 256,
      maxzoom: 19,
      attribution:
        'Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics, and the GIS User Community',
    },
    terrain: {
      type: 'raster-dem',
      tiles: [TERRAIN_TILES_URL],
      encoding: 'terrarium',
      tileSize: 256,
      maxzoom: 15,
      attribution: 'Elevation tiles &copy; AWS Terrain Tiles',
    },
  },
  layers: [
    {
      id: 'esri-world-imagery-layer',
      type: 'raster',
      source: 'esri-world-imagery',
      minzoom: 0,
      maxzoom: 22,
    },
  ],
  terrain: {
    source: 'terrain',
    exaggeration: TERRAIN_EXAGGERATION,
  },
};

function isGeoJsonObject(value: unknown): value is GeoJsonObject {
  return (
    typeof value === 'object' &&
    value !== null &&
    'type' in value &&
    typeof (value as { type: unknown }).type === 'string'
  );
}

function escapeHtml(value: unknown): string {
  return String(value ?? '').replace(/[&<>"']/g, (character) => {
    switch (character) {
      case '&':
        return '&amp;';
      case '<':
        return '&lt;';
      case '>':
        return '&gt;';
      case '"':
        return '&quot;';
      case "'":
        return '&#39;';
      default:
        return character;
    }
  });
}

function createPoiElement(color: string): HTMLDivElement {
  const element = document.createElement('div');
  element.className = 'khepong-poi-icon';
  element.innerHTML = `<div class="khepong-poi-pin" style="width:34px;height:42px">
    <svg xmlns="http://www.w3.org/2000/svg" width="34" height="42" viewBox="0 0 34 42" fill="none">
      <path d="M17 1.5C8.44 1.5 1.5 8.44 1.5 17c0 11.7 15.5 23.5 15.5 23.5S32.5 28.7 32.5 17C32.5 8.44 25.56 1.5 17 1.5Z" fill="${color}" stroke="white" stroke-width="2.5"/>
      <circle cx="17" cy="17" r="5.5" fill="white"/>
    </svg>
  </div>`;
  return element;
}

export interface PetaWilayahMapProps {
  isFullscreen: boolean;
  onGeoJsonStatusChange?: (available: boolean) => void;
  selectedKategori?: KategoriLokasi | 'semua';
}

export default function PetaWilayahMap({
  isFullscreen,
  onGeoJsonStatusChange,
  selectedKategori = 'semua',
}: PetaWilayahMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const [mapReady, setMapReady] = useState(false);
  const [is3D, setIs3D] = useState(true);
  const [boundaryData, setBoundaryData] = useState<GeoJsonObject | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Inisialisasi peta MapLibre GL dengan basemap satelit + terrain 3D.
  useEffect(() => {
    const container = containerRef.current;
    if (!container || mapRef.current) return;

    // Atur URL worker secara eksplisit sebelum membuat instance peta.
    setWorkerUrl(MAP_WORKER_URL);

    const map = new MapLibreMap({
      container,
      style: MAP_STYLE,
      center: KHEPONG_JAYA_CENTER,
      zoom: INITIAL_ZOOM,
      pitch: INITIAL_PITCH,
      bearing: INITIAL_BEARING,
      maxPitch: MAX_PITCH,
      scrollZoom: false,
      attributionControl: { compact: true },
    });
    mapRef.current = map;

    map.addControl(
      new NavigationControl({
        showCompass: true,
        showZoom: true,
        visualizePitch: true,
      }),
      'bottom-right'
    );
    map.addControl(new ScaleControl({ unit: 'metric', maxWidth: 100 }), 'bottom-left');

    const handleLoad = () => {
      map.setTerrain({ source: 'terrain', exaggeration: TERRAIN_EXAGGERATION });
      setMapReady(true);
    };

    const syncModeFromCamera = () => {
      setIs3D(map.getPitch() > 15);
    };

    map.on('load', handleLoad);
    map.on('moveend', syncModeFromCamera);

    return () => {
      map.off('load', handleLoad);
      map.off('moveend', syncModeFromCamera);
      map.remove();
      mapRef.current = null;
      setMapReady(false);
    };
  }, []);

  // Pastikan ukuran peta menyesuaikan saat masuk/keluar mode layar penuh.
  useEffect(() => {
    if (!mapReady) return;

    const timer = window.setTimeout(() => {
      mapRef.current?.resize();
    }, 160);

    return () => window.clearTimeout(timer);
  }, [isFullscreen, mapReady]);

  // Muat data batas wilayah desa dari GeoJSON.
  useEffect(() => {
    const controller = new AbortController();

    async function loadBoundary() {
      try {
        setIsLoading(true);

        const response = await fetch(GEOJSON_URL, {
          signal: controller.signal,
          cache: 'no-store',
        });

        if (!response.ok) {
          if (process.env.NODE_ENV === 'development') {
            console.warn(
              `[PetaWilayah] File ${GEOJSON_URL} belum tersedia (HTTP ${response.status}). Menampilkan titik referensi desa.`
            );
          }
          setBoundaryData(null);
          onGeoJsonStatusChange?.(false);
          return;
        }

        const json: unknown = await response.json();

        if (!isGeoJsonObject(json)) {
          if (process.env.NODE_ENV === 'development') {
            console.warn(`[PetaWilayah] Format ${GEOJSON_URL} tidak valid.`);
          }
          setBoundaryData(null);
          onGeoJsonStatusChange?.(false);
          return;
        }

        setBoundaryData(json);
        onGeoJsonStatusChange?.(true);
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') {
          return;
        }
        if (process.env.NODE_ENV === 'development') {
          console.warn(`[PetaWilayah] Gagal memuat ${GEOJSON_URL}:`, error);
        }
        setBoundaryData(null);
        onGeoJsonStatusChange?.(false);
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    loadBoundary();

    return () => {
      controller.abort();
    };
  }, [onGeoJsonStatusChange]);

  // Layer batas desa merah putus-putus yang mengikuti kontur terrain 3D.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady || !boundaryData) return;

    const sourceId = 'khepong-jaya-boundary';
    const fillLayerId = 'khepong-jaya-boundary-fill';
    const lineLayerId = 'khepong-jaya-boundary-line';
    const geoJsonData = boundaryData as unknown as Parameters<GeoJSONSource['setData']>[0];

    const existingSource = map.getSource(sourceId) as GeoJSONSource | undefined;

    if (existingSource) {
      void existingSource.setData(geoJsonData);
    } else {
      map.addSource(sourceId, {
        type: 'geojson',
        data: geoJsonData,
      });

      map.addLayer({
        id: fillLayerId,
        type: 'fill',
        source: sourceId,
        paint: {
          'fill-color': '#ef4444',
          'fill-opacity': 0.12,
        },
      });

      map.addLayer({
        id: lineLayerId,
        type: 'line',
        source: sourceId,
        layout: {
          'line-join': 'round',
          'line-cap': 'round',
        },
        paint: {
          'line-color': '#ef4444',
          'line-width': 3,
          'line-dasharray': [2, 1.5],
        },
      });
    }

    const handleBoundaryClick = (event: MapLayerMouseEvent) => {
      const feature = event.features?.[0];
      const props = feature?.properties as
        | {
            NAMA_KEL?: string;
            NAMA_KEC?: string;
            NAMA_KAB?: string;
            KODE_DESA_?: string | number;
          }
        | null
        | undefined;

      if (!props?.NAMA_KEL) return;

      const popupHtml = `<div style="font-family:var(--font-sans);min-width:170px;line-height:1.45">
        <div style="font-weight:800;font-size:13px;color:#0f172a">Desa ${escapeHtml(props.NAMA_KEL)}</div>
        <div style="font-size:11px;color:#475569">Kec. ${escapeHtml(props.NAMA_KEC ?? '-')}</div>
        <div style="font-size:11px;color:#475569">${escapeHtml(props.NAMA_KAB ?? '-')}</div>
        ${
          props.KODE_DESA_
            ? `<div style="margin-top:4px;font-size:10px;color:#64748b">Kode Desa: ${escapeHtml(props.KODE_DESA_)}</div>`
            : ''
        }
      </div>`;

      new Popup({ offset: 14, maxWidth: '280px' })
        .setLngLat(event.lngLat)
        .setHTML(popupHtml)
        .addTo(map);
    };

    const handleBoundaryEnter = () => {
      map.getCanvas().style.cursor = 'pointer';
    };

    const handleBoundaryLeave = () => {
      map.getCanvas().style.cursor = '';
    };

    map.on('click', fillLayerId, handleBoundaryClick);
    map.on('mouseenter', fillLayerId, handleBoundaryEnter);
    map.on('mouseleave', fillLayerId, handleBoundaryLeave);

    return () => {
      map.off('click', fillLayerId, handleBoundaryClick);
      map.off('mouseenter', fillLayerId, handleBoundaryEnter);
      map.off('mouseleave', fillLayerId, handleBoundaryLeave);
      map.getCanvas().style.cursor = '';
    };
  }, [boundaryData, mapReady]);

  // Marker titik lokasi penting — hover untuk info, klik untuk membuka Google Maps.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;

    const markers: Marker[] = [];
    const popups: Popup[] = [];

    const visibleLocations =
      selectedKategori === 'semua'
        ? TITIK_LOKASI_PENTING
        : TITIK_LOKASI_PENTING.filter((lokasi) => lokasi.kategori === selectedKategori);

    visibleLocations.forEach((lokasi) => {
      const meta = KATEGORI_LOKASI[lokasi.kategori];
      const element = createPoiElement(meta.color);
      element.setAttribute('role', 'button');
      element.setAttribute('tabindex', '0');
      element.setAttribute('aria-label', `${lokasi.nama} — buka di Google Maps`);
      element.title = `${lokasi.nama} — klik untuk membuka Google Maps`;

      const popup = new Popup({
        offset: [0, -38],
        closeButton: false,
        closeOnClick: false,
        className: 'khepong-poi-popup',
      })
        .setLngLat([lokasi.lng, lokasi.lat])
        .setHTML(
          `<div style="font-family:var(--font-sans);line-height:1.4">
            <div style="font-weight:800;font-size:12px;color:#0f172a">${escapeHtml(lokasi.nama)}</div>
            <div style="font-size:10px;color:#64748b;margin-top:2px">${escapeHtml(meta.label)}${lokasi.sumber ? ` &bull; ${escapeHtml(lokasi.sumber)}` : ''}</div>
            <div style="font-size:10px;color:#059669;margin-top:2px;font-weight:600">Klik buka Google Maps</div>
          </div>`
        );
      popups.push(popup);

      const openInGoogleMaps = () => {
        window.open(getGoogleMapsUrl(lokasi), '_blank', 'noopener,noreferrer');
      };

      const showPopup = () => {
        if (!popup.isOpen()) {
          popup.addTo(map);
        }
      };

      const hidePopup = () => {
        popup.remove();
      };

      element.addEventListener('click', (event) => {
        event.stopPropagation();
        openInGoogleMaps();
      });

      element.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          openInGoogleMaps();
        }
      });

      element.addEventListener('mouseenter', showPopup);
      element.addEventListener('mouseleave', hidePopup);
      element.addEventListener('focus', showPopup);
      element.addEventListener('blur', hidePopup);

      const marker = new Marker({ element, anchor: 'bottom' })
        .setLngLat([lokasi.lng, lokasi.lat])
        .addTo(map);
      markers.push(marker);
    });

    return () => {
      popups.forEach((popup) => popup.remove());
      markers.forEach((marker) => marker.remove());
    };
  }, [mapReady, selectedKategori]);

  // Label titik tengah desa sebagai fallback jika GeoJSON belum tersedia.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady || isLoading || boundaryData) return;

    const element = document.createElement('div');
    element.className = 'khepong-center-label';
    element.textContent = 'Desa Khepong Jaya';

    const marker = new Marker({ element, anchor: 'bottom' })
      .setLngLat(KHEPONG_JAYA_CENTER)
      .addTo(map);

    return () => {
      marker.remove();
    };
  }, [boundaryData, isLoading, mapReady]);

  const setViewMode = (mode: '2d' | '3d') => {
    const map = mapRef.current;
    setIs3D(mode === '3d');
    if (!map) return;

    map.easeTo({
      pitch: mode === '3d' ? INITIAL_PITCH : 0,
      bearing: mode === '3d' ? INITIAL_BEARING : 0,
      duration: 900,
    });
  };

  return (
    <div
      className={`relative w-full overflow-hidden bg-slate-900 ${
        isFullscreen ? 'h-[calc(100vh-61px)]' : 'h-[440px] sm:h-[500px] lg:h-[540px]'
      }`}
    >
      <div
        ref={containerRef}
        className="h-full w-full"
        aria-label="Peta 3D interaktif Desa Khepong Jaya"
      />

      {/* Top-left floating badge */}
      <div className="pointer-events-none absolute left-4 top-4 z-20 inline-flex items-center gap-1.5 rounded-full border border-white/60 bg-white/90 px-3.5 py-1.5 text-xs font-semibold text-slate-800 shadow-sm backdrop-blur-md">
        <Globe2 className="h-3.5 w-3.5 text-primary" />
        <span>Citra Satelit 3D Interaktif</span>
      </div>

      {/* Loading indicator */}
      {isLoading && (
        <div className="pointer-events-none absolute left-4 top-14 z-20 inline-flex items-center gap-2 rounded-full border border-white/25 bg-slate-950/75 px-3.5 py-1.5 text-xs font-semibold text-white shadow-md backdrop-blur-sm">
          <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-400" />
          <span>Memuat peta wilayah...</span>
        </div>
      )}

      {/* Toggle 2D / 3D */}
      <div
        className="absolute right-4 top-4 z-20 inline-flex items-center gap-0.5 rounded-full border border-white/60 bg-white/90 p-1 shadow-md backdrop-blur-md"
        role="group"
        aria-label="Mode tampilan peta"
      >
        <button
          type="button"
          onClick={() => setViewMode('2d')}
          aria-pressed={!is3D}
          className={`rounded-full px-3 py-1 text-xs font-bold transition-colors ${
            !is3D ? 'bg-primary text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          2D
        </button>
        <button
          type="button"
          onClick={() => setViewMode('3d')}
          aria-pressed={is3D}
          className={`rounded-full px-3 py-1 text-xs font-bold transition-colors ${
            is3D ? 'bg-primary text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          3D
        </button>
      </div>

      {/* Bottom-center pill label */}
      <div className="pointer-events-none absolute bottom-3 left-1/2 z-20 -translate-x-1/2 rounded-full border border-white/70 bg-white/95 px-4 py-1 text-xs font-bold text-slate-800 shadow-md backdrop-blur-md">
        Desa Khepong Jaya
      </div>
    </div>
  );
}
