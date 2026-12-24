import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { ExternalLink, LocateFixed, Info } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../lib/api';
import { loadVerifiedCentresFromFirestore } from '../lib/firestoreStore';
import {
  ALL_WASTE_CATEGORIES,
  WASTE_CATEGORY_META,
  type RecyclingCentre,
  type WasteCategory,
} from '../types/eco';

export const CentresMapView: React.FC = () => {
  const { t, pendingMapFilter, setPendingMapFilter } = useApp();
  const [centres, setCentres] = useState<RecyclingCentre[]>([]);
  const [includesSample, setIncludesSample] = useState(false);
  const [loading, setLoading] = useState(true);
  const [filterCat, setFilterCat] = useState<WasteCategory | 'all'>(pendingMapFilter);
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [geoMessage, setGeoMessage] = useState('');

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (pendingMapFilter !== 'all') {
      setFilterCat(pendingMapFilter);
      setPendingMapFilter('all');
    }
  }, [pendingMapFilter, setPendingMapFilter]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      apiRequest<{ centres: RecyclingCentre[]; includesSample: boolean }>('/api/centres').catch(() => ({
        centres: [] as RecyclingCentre[],
        includesSample: false,
      })),
      loadVerifiedCentresFromFirestore().catch(() => [] as RecyclingCentre[]),
    ])
      .then(([sampleRes, dbCentres]) => {
        if (!active) return;
        const verified = dbCentres.filter((c) => c.verificationStatus === 'verified');
        const dbIds = new Set(dbCentres.map((c) => c.id));
        const sampleExtras = sampleRes.centres.filter((c) => !dbIds.has(c.id));
        const combined = [...verified, ...dbCentres.filter((c) => c.verificationStatus === 'sample'), ...sampleExtras];
        setCentres(combined);
        setIncludesSample(combined.some((c) => c.verificationStatus === 'sample'));
        if (combined.length > 0) setSelectedId(combined[0].id);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    return centres.filter((c) => {
      if (verifiedOnly && c.verificationStatus !== 'verified') return false;
      if (filterCat !== 'all' && !c.acceptedWasteTypes.includes(filterCat)) return false;
      return true;
    });
  }, [centres, filterCat, verifiedOnly]);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;
    const map = L.map(mapContainerRef.current, {
      center: [12.96, 77.62],
      zoom: 11,
      scrollWheelZoom: true,
    });
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);
    markersLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      markersLayerRef.current = null;
    };
  }, []);

  // Sync markers with filtered centres
  useEffect(() => {
    const map = mapRef.current;
    const layer = markersLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();
    if (filtered.length === 0) return;

    const bounds: L.LatLngExpression[] = [];
    for (const c of filtered) {
      const isVerified = c.verificationStatus === 'verified';
      const isSelected = c.id === selectedId;
      const marker = L.circleMarker([c.lat, c.lng], {
        radius: isSelected ? 11 : 8,
        fillColor: isVerified ? '#1B6B46' : '#B45309',
        color: '#FFFFFF',
        weight: isSelected ? 3 : 2,
        opacity: 1,
        fillOpacity: isVerified ? 0.95 : 0.85,
      });

      const popupContainer = document.createElement('div');
      const titleEl = document.createElement('div');
      titleEl.style.fontWeight = '600';
      titleEl.style.marginBottom = '4px';
      titleEl.textContent = c.name;

      const metaEl = document.createElement('div');
      metaEl.style.fontSize = '12px';
      metaEl.style.color = isVerified ? '#1B6B46' : '#B45309';
      metaEl.style.marginBottom = '4px';
      metaEl.textContent = isVerified ? t.centres.verifiedLabel : t.centres.sampleLabel;

      const addrEl = document.createElement('div');
      addrEl.style.fontSize = '12px';
      addrEl.style.color = '#4B5D50';
      addrEl.textContent = c.address;

      popupContainer.appendChild(titleEl);
      popupContainer.appendChild(metaEl);
      popupContainer.appendChild(addrEl);

      marker.bindPopup(popupContainer);
      marker.on('click', () => setSelectedId(c.id));
      marker.addTo(layer);
      bounds.push([c.lat, c.lng]);
    }

    if (bounds.length === 1) {
      map.setView(bounds[0], 14);
    } else if (bounds.length > 1) {
      map.fitBounds(L.latLngBounds(bounds), { padding: [36, 36] });
    }
  }, [filtered, selectedId, t.centres.sampleLabel, t.centres.verifiedLabel]);

  const handleSelectCentre = (c: RecyclingCentre) => {
    setSelectedId(c.id);
    if (mapRef.current) {
      mapRef.current.flyTo([c.lat, c.lng], 14, { duration: 0.6 });
    }
  };

  const locateMe = () => {
    setGeoMessage('');
    if (!navigator.geolocation) {
      setGeoMessage('Geolocation is not supported in this browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        if (mapRef.current) {
          mapRef.current.flyTo([pos.coords.latitude, pos.coords.longitude], 13, { duration: 0.7 });
          L.circleMarker([pos.coords.latitude, pos.coords.longitude], {
            radius: 7,
            fillColor: '#2563EB',
            color: '#FFFFFF',
            weight: 2,
            fillOpacity: 1,
          }).addTo(mapRef.current);
        }
      },
      () => {
        setGeoMessage('Location permission denied. Showing listed centres.');
      }
    );
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 animate-settle">
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-6">
        <div className="max-w-2xl">
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#132217]">
            {t.centres.title}
          </h1>
          <p className="mt-2 text-base text-[#4B5D50] leading-relaxed">{t.centres.subtitle}</p>
        </div>

        <button
          type="button"
          onClick={locateMe}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#132217] bg-white border border-[#DCE4D9] rounded-lg hover:bg-[#EDF2EC] self-start cursor-pointer whitespace-nowrap"
        >
          <LocateFixed className="w-4 h-4 text-[#1B6B46]" />
          {t.centres.locateMe}
        </button>
      </div>

      {includesSample && (
        <div className="mb-5 flex items-start gap-2.5 p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs sm:text-sm">
          <Info className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
          <span>{t.centres.sampleNotice}</span>
        </div>
      )}

      {geoMessage && <p className="mb-4 text-xs text-[#4B5D50]">{geoMessage}</p>}

      {/* Interactive filters */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={filterCat}
            onChange={(e) => setFilterCat(e.target.value as WasteCategory | 'all')}
            className="px-3.5 py-2 text-sm bg-white border border-[#DCE4D9] rounded-lg text-[#132217] focus:outline-none focus:ring-2 focus:ring-[#1B6B46]/30"
            aria-label="Filter by waste type"
          >
            <option value="all">{t.centres.allFilter} waste types</option>
            {ALL_WASTE_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {WASTE_CATEGORY_META[cat].label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setVerifiedOnly((v) => !v)}
            className={`px-3.5 py-2 text-sm font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
              verifiedOnly
                ? 'bg-[#1B6B46] text-white border-[#1B6B46]'
                : 'bg-white text-[#132217] border-[#DCE4D9] hover:bg-[#EDF2EC]'
            }`}
          >
            {t.centres.verifiedOnly}
          </button>
        </div>

        <div className="flex items-center gap-4 text-xs text-[#4B5D50]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#1B6B46]" />
            {t.centres.verifiedLabel}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#B45309]" />
            {t.centres.sampleLabel}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Map viewport */}
        <div className="lg:col-span-7 rounded-2xl overflow-hidden border border-[#DCE4D9] bg-[#EDF2EC] min-h-[380px] lg:min-h-[540px]">
          <div ref={mapContainerRef} className="w-full h-full min-h-[380px] lg:min-h-[540px]" />
        </div>

        {/* Directory list */}
        <div className="lg:col-span-5 bg-white border border-[#DCE4D9] rounded-2xl overflow-hidden flex flex-col max-h-[540px]">
          <div className="px-5 py-3.5 border-b border-[#DCE4D9] text-xs font-medium text-[#4B5D50] tabular-nums">
            {loading ? 'Loading centres...' : `${filtered.length} location${filtered.length === 1 ? '' : 's'}`}
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-[#DCE4D9]">
            {!loading && filtered.length === 0 ? (
              <div className="p-8 text-center text-sm text-[#4B5D50]">{t.centres.noResults}</div>
            ) : (
              filtered.map((c) => {
                const isSelected = c.id === selectedId;
                const isVerified = c.verificationStatus === 'verified';
                return (
                  <div
                    key={c.id}
                    onClick={() => handleSelectCentre(c)}
                    className={`p-5 cursor-pointer transition-colors ${
                      isSelected ? 'bg-[#E8F2EC]/60' : 'hover:bg-[#F6F8F5]'
                    }`}
                  >
                    <div className="flex items-center gap-2 text-xs font-medium">
                      <span className={isVerified ? 'text-[#1B6B46]' : 'text-[#B45309]'}>
                        {isVerified ? t.centres.verifiedLabel : t.centres.sampleLabel}
                      </span>
                      {c.city && (
                        <>
                          <span className="text-[#4B5D50]" aria-hidden="true">·</span>
                          <span className="text-[#4B5D50]">{c.city}</span>
                        </>
                      )}
                    </div>
                    <h3 className="mt-1 font-display text-base font-semibold text-[#132217]">
                      {c.name}
                    </h3>
                    <p className="mt-1 text-xs text-[#4B5D50] leading-relaxed">{c.address}</p>

                    <div className="mt-2.5 text-xs text-[#4B5D50]">
                      <span className="font-medium text-[#132217]">{t.centres.acceptsLabel}: </span>
                      {c.acceptedWasteTypes.map((wt) => WASTE_CATEGORY_META[wt]?.label || wt).join(', ')}
                    </div>

                    {c.hours && (
                      <div className="mt-1 text-xs text-[#4B5D50]">
                        <span className="font-medium text-[#132217]">{t.centres.hoursLabel}: </span>
                        {c.hours}
                      </div>
                    )}

                    <a
                      href={c.directionsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[#1B6B46] hover:text-[#145336]"
                    >
                      {t.centres.directionsBtn}
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
