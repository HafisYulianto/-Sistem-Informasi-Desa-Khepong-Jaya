'use client';

import { useEffect, useState } from 'react';
import {
  CircleMarker,
  GeoJSON,
  MapContainer,
  ScaleControl,
  TileLayer,
  Tooltip,
  ZoomControl,
  useMap,
} from 'react-leaflet';
import L, { type LatLngExpression, type PathOptions } from 'leaflet';
import type { GeoJsonObject } from 'geojson';
import { Globe2, Loader2 } from 'lucide-react';
import 'leaflet/dist/leaflet.css';

// Koordinat pusat poligon resmi Desa Khepong Jaya (KODE_DESA: 1809052025)
export const KHEPONG_JAYA_CENTER: LatLngExpression = [-5.601806, 105.132674];
const DEFAULT_ZOOM = 14;
export const GEOJSON_URL = '/data/khepong-jaya.geojson';

const BOUNDARY_STYLE: PathOptions = {
  color: '#ef4444',
  weight: 3,
  dashArray: '8, 6',
  fillColor: '#ef4444',
  fillOpacity: 0.12,
};

const CENTER_MARKER_STYLE: PathOptions = {
  color: '#ffffff',
  weight: 2.5,
  fillColor: '#ef4444',
  fillOpacity: 0.95,
};

function isGeoJsonObject(value: unknown): value is GeoJsonObject {
  return (
    typeof value === 'object' &&
    value !== null &&
    'type' in value &&
    typeof (value as { type: unknown }).type === 'string'
  );
}

interface FitBoundsProps {
  data: GeoJsonObject;
}

function FitBounds({ data }: FitBoundsProps) {
  const map = useMap();

  useEffect(() => {
    const geoJsonLayer = L.geoJSON(data);
    const bounds = geoJsonLayer.getBounds();

    if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [48, 48], maxZoom: 16 });
    }
  }, [data, map]);

  return null;
}

interface ResizeHandlerProps {
  isFullscreen: boolean;
}

function ResizeHandler({ isFullscreen }: ResizeHandlerProps) {
  const map = useMap();

  useEffect(() => {
    const timer = window.setTimeout(() => {
      map.invalidateSize();
    }, 150);
    return () => window.clearTimeout(timer);
  }, [isFullscreen, map]);

  return null;
}

export interface PetaWilayahMapProps {
  isFullscreen: boolean;
  onGeoJsonStatusChange?: (available: boolean) => void;
}

export default function PetaWilayahMap({
  isFullscreen,
  onGeoJsonStatusChange,
}: PetaWilayahMapProps) {
  const [boundaryData, setBoundaryData] = useState<GeoJsonObject | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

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

  return (
    <div
      className={`relative w-full overflow-hidden bg-slate-900 ${
        isFullscreen ? 'h-[calc(100vh-61px)]' : 'h-[440px] sm:h-[500px] lg:h-[540px]'
      }`}
    >
      <MapContainer
        center={KHEPONG_JAYA_CENTER}
        zoom={DEFAULT_ZOOM}
        scrollWheelZoom={false}
        zoomControl={false}
        attributionControl={false}
        className="z-0 h-full w-full"
      >
        <TileLayer
          url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
          maxZoom={19}
        />

        <ZoomControl position="bottomright" />
        <ScaleControl position="bottomleft" imperial={false} />
        <ResizeHandler isFullscreen={isFullscreen} />

        {boundaryData ? (
          <>
            <GeoJSON
              key="khepong-jaya-boundary"
              data={boundaryData}
              style={BOUNDARY_STYLE}
              onEachFeature={(feature, layer) => {
                const props = feature.properties as
                  | {
                      NAMA_KEL?: string;
                      NAMA_KEC?: string;
                      NAMA_KAB?: string;
                      KODE_DESA_?: string | number;
                    }
                  | null
                  | undefined;
                if (props?.NAMA_KEL) {
                  layer.bindPopup(
                    `<div style="font-family:var(--font-sans);min-width:170px;line-height:1.45">
                      <div style="font-weight:800;font-size:13px;color:#0f172a">Desa ${props.NAMA_KEL}</div>
                      <div style="font-size:11px;color:#475569">Kec. ${props.NAMA_KEC ?? '-'}</div>
                      <div style="font-size:11px;color:#475569">${props.NAMA_KAB ?? '-'}</div>
                      ${props.KODE_DESA_ ? `<div style="margin-top:4px;font-size:10px;color:#64748b">Kode Desa: ${props.KODE_DESA_}</div>` : ''}
                    </div>`
                  );
                }
              }}
            />
            <FitBounds data={boundaryData} />
          </>
        ) : (
          !isLoading && (
            <CircleMarker
              center={KHEPONG_JAYA_CENTER}
              radius={8}
              pathOptions={CENTER_MARKER_STYLE}
            >
              <Tooltip
                direction="top"
                offset={[0, -10]}
                permanent
                className="khepong-label"
              >
                Desa Khepong Jaya
              </Tooltip>
            </CircleMarker>
          )
        )}
      </MapContainer>

      {/* Top-right floating badge */}
      <div className="pointer-events-none absolute right-4 top-4 z-[400] inline-flex items-center gap-1.5 rounded-full border border-white/60 bg-white/85 px-3.5 py-1.5 text-xs font-semibold text-slate-800 shadow-sm backdrop-blur-md">
        <Globe2 className="h-3.5 w-3.5 text-primary" />
        <span>Citra Satelit Interaktif</span>
      </div>

      {/* Loading indicator */}
      {isLoading && (
        <div className="pointer-events-none absolute left-4 top-4 z-[400] inline-flex items-center gap-2 rounded-full border border-white/25 bg-slate-950/75 px-3.5 py-1.5 text-xs font-semibold text-white shadow-md backdrop-blur-sm">
          <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-400" />
          <span>Memuat peta wilayah...</span>
        </div>
      )}

      {/* Bottom-center pill label */}
      <div className="pointer-events-none absolute bottom-3 left-1/2 z-[400] -translate-x-1/2 rounded-full border border-white/70 bg-white/92 px-4 py-1 text-xs font-bold text-slate-800 shadow-md backdrop-blur-md">
        Desa Khepong Jaya
      </div>
    </div>
  );
}
