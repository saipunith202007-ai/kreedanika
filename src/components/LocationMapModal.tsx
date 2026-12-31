import { useEffect, useRef, useState, useCallback } from 'react';
import * as L from 'leaflet/dist/leaflet-src.esm.js';
import 'leaflet/dist/leaflet.css';
import { X, Search, MapPin, Loader2, Check, LocateFixed, Mail } from 'lucide-react';

type AddressParts = {
  address_line1: string;
  address_line2: string;
  city: string;
  state: string;
  pincode: string;
};

type Props = {
  open: boolean;
  initialCoords: { lat: number; lng: number } | null;
  onClose: () => void;
  onSelect: (lat: number, lng: number, address: AddressParts) => void;
};

type SearchResult = {
  display_name: string;
  lat: string;
  lon: string;
};

const DEFAULT_COORDS = { lat: 20.5937, lng: 78.9629 };

// Fix Leaflet's default marker icon paths under bundlers
const markerIcon = L.icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

export default function LocationMapModal({ open, initialCoords, onClose, onSelect }: Props) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);

  const [selected, setSelected] = useState<{ lat: number; lng: number } | null>(initialCoords);
  const [query, setQuery] = useState('');
  const [pincode, setPincode] = useState('');
  const [searching, setSearching] = useState(false);
  const [pincodeLoading, setPincodeLoading] = useState(false);
  const [results, setResults] = useState<SearchResult[]>([]);
  const [showResults, setShowResults] = useState(false);
  const [detecting, setDetecting] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState('');
  const [pickedLabel, setPickedLabel] = useState('');
  const [mapReady, setMapReady] = useState(false);

  // Initialize / destroy the Leaflet map when modal opens/closes
  useEffect(() => {
    if (!open || !mapContainerRef.current) return;

    const start = initialCoords ?? DEFAULT_COORDS;

    const map = L.map(mapContainerRef.current, {
      center: [start.lat, start.lng],
      zoom: 15,
      zoomControl: true,
      attributionControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);

    markerRef.current = L.marker([start.lat, start.lng], { icon: markerIcon, draggable: true }).addTo(map);

    markerRef.current.on('dragend', () => {
      const ll = markerRef.current!.getLatLng();
      setSelected({ lat: ll.lat, lng: ll.lng });
      setPickedLabel('');
    });

    map.on('click', (e: L.LeafletMouseEvent) => {
      const { lat, lng } = e.latlng;
      setSelected({ lat, lng });
      markerRef.current!.setLatLng([lat, lng]);
      setPickedLabel('');
    });

    mapRef.current = map;
    setMapReady(true);

    // Force a re-layout once the container is in the DOM
    setTimeout(() => map.invalidateSize(), 100);

    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
      setMapReady(false);
    };
  }, [open]);

  // Keep marker in sync with selected coords
  useEffect(() => {
    if (!mapReady || !markerRef.current || !selected) return;
    markerRef.current.setLatLng([selected.lat, selected.lng]);
    mapRef.current?.panTo([selected.lat, selected.lng]);
  }, [selected, mapReady]);

  // Reset transient state each time modal opens
  useEffect(() => {
    if (!open) return;
    setSelected(initialCoords);
    setQuery('');
    setPincode('');
    setResults([]);
    setShowResults(false);
    setPickedLabel('');
    setError('');
  }, [open, initialCoords]);

  const placeMarker = useCallback((lat: number, lng: number, label?: string) => {
    setSelected({ lat, lng });
    setPickedLabel(label || '');
  }, []);

  async function runSearch() {
    const q = query.trim();
    if (!q) return;
    setSearching(true);
    setResults([]);
    setShowResults(true);
    setError('');
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(q)}&countrycodes=in&limit=5&addressdetails=1`,
        { headers: { Accept: 'application/json' } }
      );
      const data = await res.json();
      setResults(data || []);
    } catch {
      setResults([]);
      setError('Search failed. Please check your connection and try again.');
    } finally {
      setSearching(false);
    }
  }

  function pickSearchResult(r: SearchResult) {
    const lat = parseFloat(r.lat);
    const lng = parseFloat(r.lon);
    setShowResults(false);
    setQuery(r.display_name.split(',')[0]);
    placeMarker(lat, lng, r.display_name);
  }

  async function lookupPincode() {
    const code = pincode.trim();
    if (!/^\d{6}$/.test(code)) {
      setError('Please enter a valid 6-digit pincode.');
      return;
    }
    setPincodeLoading(true);
    setError('');
    setShowResults(false);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(code + ' India')}&countrycodes=in&limit=1&addressdetails=1`,
        { headers: { Accept: 'application/json' } }
      );
      const data = await res.json();
      if (data && data.length > 0) {
        const lat = parseFloat(data[0].lat);
        const lng = parseFloat(data[0].lon);
        placeMarker(lat, lng, data[0].display_name);
      } else {
        setError('Could not find a location for that pincode.');
      }
    } catch {
      setError('Pincode lookup failed. Please try searching instead.');
    } finally {
      setPincodeLoading(false);
    }
  }

  function detectMyLocation() {
    setError('');
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser.');
      return;
    }
    setDetecting(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        placeMarker(latitude, longitude);
        setDetecting(false);
      },
      (err) => {
        let msg = 'Failed to get your location.';
        if (err.code === err.PERMISSION_DENIED)
          msg = 'Location permission denied. Please allow location access or search manually.';
        setError(msg);
        setDetecting(false);
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  }

  async function confirmSelection() {
    if (!selected) return;
    setConfirming(true);
    let address: AddressParts = { address_line1: '', address_line2: '', city: '', state: '', pincode: '' };
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${selected.lat}&lon=${selected.lng}&zoom=18&addressdetails=1`,
        { headers: { Accept: 'application/json' } }
      );
      const data = await res.json();
      const a = data.address || {};
      address = {
        address_line1: [a.house_number, a.building, a.road].filter(Boolean).join(', '),
        address_line2: [a.neighbourhood, a.suburb, a.landuse].filter(Boolean).join(', '),
        city: a.city || a.town || a.village || a.county || '',
        state: a.state || '',
        pincode: a.postcode || '',
      };
    } catch {
      // coordinates still usable even if reverse geocode fails
    }
    setConfirming(false);
    onSelect(selected.lat, selected.lng, address);
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-3xl h-[90vh] max-h-[680px] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-4 sm:px-5 py-4 border-b border-gray-100 flex-shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <MapPin className="w-5 h-5 text-[#FF6B35] flex-shrink-0" />
            <h2 className="text-base sm:text-lg font-bold text-[#001F3F] truncate">Select delivery location</h2>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500 flex-shrink-0">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-4 sm:px-5 py-3 border-b border-gray-100 flex-shrink-0 space-y-2.5">
          <div className="relative">
            <div className="flex gap-2">
              <div className="relative flex-1 min-w-0">
                <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') runSearch(); }}
                  placeholder="Search for an area, locality or landmark..."
                  className="w-full pl-9 pr-3 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:border-[#FF6B35] text-sm text-gray-800 placeholder-gray-400"
                />
              </div>
              <button onClick={runSearch} disabled={searching} className="px-4 py-2.5 bg-[#001F3F] text-white font-semibold text-sm rounded-xl hover:bg-[#003366] transition-colors disabled:opacity-50 whitespace-nowrap">
                {searching ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Search'}
              </button>
            </div>
            {showResults && (results.length > 0 || !searching) && (
              <div className="absolute z-[1100] mt-1 w-full bg-white border border-gray-200 rounded-xl shadow-lg overflow-hidden max-h-60 overflow-y-auto">
                {searching && <p className="px-4 py-3 text-sm text-gray-400">Searching...</p>}
                {!searching && results.length === 0 && (
                  <p className="px-4 py-3 text-sm text-gray-400">No results found. Try a different search.</p>
                )}
                {results.map((r) => (
                  <button key={`${r.lat}-${r.lon}`} onClick={() => pickSearchResult(r)}
                    className="w-full flex items-start gap-2 px-4 py-2.5 text-left hover:bg-[#FFF7F3] transition-colors border-b border-gray-50 last:border-0">
                    <MapPin className="w-4 h-4 text-[#FF6B35] mt-0.5 flex-shrink-0" />
                    <span className="text-sm text-gray-700 line-clamp-2">{r.display_name}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex gap-2">
            <div className="relative flex-1 min-w-0">
              <Mail className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={pincode}
                onChange={(e) => setPincode(e.target.value.replace(/\D/g, ''))}
                onKeyDown={(e) => { if (e.key === 'Enter') lookupPincode(); }}
                placeholder="Or enter pincode to locate area..."
                className="w-full pl-9 pr-3 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:border-[#FF6B35] text-sm text-gray-800 placeholder-gray-400"
              />
            </div>
            <button onClick={lookupPincode} disabled={pincodeLoading || pincode.length !== 6}
              className="px-4 py-2.5 bg-white border border-gray-200 text-[#001F3F] font-semibold text-sm rounded-xl hover:bg-gray-50 transition-colors disabled:opacity-50 whitespace-nowrap">
              {pincodeLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Locate'}
            </button>
          </div>
        </div>

        <div className="relative flex-1 min-h-0 bg-gray-100">
          {error && (
            <div className="absolute top-3 left-1/2 -translate-x-1/2 z-[1050] max-w-[90%] bg-red-50 border border-red-200 text-red-600 px-4 py-2 rounded-xl text-sm font-medium text-center shadow-sm">
              {error}
            </div>
          )}
          <div ref={mapContainerRef} className="absolute inset-0 w-full h-full" />
          <button onClick={detectMyLocation} disabled={detecting}
            className="absolute top-3 right-3 z-[1000] flex items-center gap-2 px-3 py-2 bg-white text-[#001F3F] font-semibold text-xs rounded-lg shadow-md hover:bg-gray-50 transition-colors disabled:opacity-60">
            {detecting ? <Loader2 className="w-4 h-4 animate-spin" /> : <LocateFixed className="w-4 h-4" />}
            {detecting ? 'Detecting...' : 'My location'}
          </button>
          {selected && (
            <div className="absolute bottom-3 left-3 z-[1000] max-w-[calc(100%-1.5rem)] bg-white/95 backdrop-blur px-3 py-2 rounded-lg shadow-md">
              <p className="text-xs text-gray-400">Selected point</p>
              <p className="text-xs font-semibold text-gray-800 truncate">{selected.lat.toFixed(5)}, {selected.lng.toFixed(5)}</p>
              {pickedLabel && <p className="text-xs text-gray-500 truncate mt-0.5 max-w-[220px]">{pickedLabel}</p>}
            </div>
          )}
        </div>

        <div className="px-4 sm:px-5 py-3 border-t border-gray-100 flex items-center justify-between gap-3 flex-shrink-0">
          <p className="text-xs text-gray-400 hidden sm:block">Search, use pincode, or detect your GPS location</p>
          <div className="flex items-center gap-2 ml-auto">
            <button onClick={onClose} className="px-4 py-2.5 text-gray-600 font-semibold text-sm rounded-xl hover:bg-gray-100 transition-colors">Cancel</button>
            <button onClick={confirmSelection} disabled={!selected || confirming}
              className="flex items-center gap-2 px-5 py-2.5 bg-[#FF6B35] hover:bg-[#E85A2A] disabled:bg-[#ffb49a] text-white font-bold text-sm rounded-xl transition-colors disabled:cursor-not-allowed">
              {confirming ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
              {confirming ? 'Confirming...' : 'Confirm location'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
