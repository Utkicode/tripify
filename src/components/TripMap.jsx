import React, { useEffect, useState, useMemo, useRef } from 'react';
import {
    MapContainer,
    TileLayer,
    Marker,
    Popup,
    Tooltip,
    Polyline,
    ZoomControl,
    CircleMarker,
    useMap
} from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import {
    MapPin,
    Navigation,
    Plus,
    Search,
    X,
    Check,
    ArrowUpRight,
    Loader2,
    LocateFixed,
    Crosshair,
    Layers,
    Route
} from 'lucide-react';
import L from 'leaflet';

const createNumberedIcon = (num, isFocused = false) =>
    L.divIcon({
        className: 'custom-numbered-pin',
        html: isFocused
            ? `<div style="position:relative;width:36px;height:36px;display:flex;align-items:center;justify-content:center;">
                <span style="position:absolute;inset:0;border-radius:9999px;background:rgba(13,148,136,0.28);animation:ping 1.6s cubic-bezier(0,0,0.2,1) infinite;"></span>
                <div style="position:relative;width:32px;height:32px;border-radius:9999px;background:#0D9488;color:#ffffff;border:2.5px solid #ffffff;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:13px;font-family:'JetBrains Mono',monospace;box-shadow:0 4px 12px rgba(0,53,95,0.38);">${num}</div>
               </div>`
            : `<div style="width:28px;height:28px;border-radius:9999px;background:#00355F;color:#ffffff;border:2px solid #ffffff;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:12px;font-family:'JetBrains Mono',monospace;box-shadow:0 2px 8px rgba(0,0,0,0.28);cursor:pointer;transition:transform 120ms ease;">${num}</div>`,
        iconSize: isFocused ? [36, 36] : [28, 28],
        iconAnchor: isFocused ? [18, 18] : [14, 14],
        popupAnchor: [0, isFocused ? -18 : -14]
    });

const searchPinIcon = L.divIcon({
    className: 'custom-search-pin',
    html: `<div style="width:30px;height:30px;border-radius:9999px;background:#D97706;color:#ffffff;border:2.5px solid #ffffff;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:13px;box-shadow:0 3px 10px rgba(0,0,0,0.35);">★</div>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
    popupAnchor: [0, -15]
});

const DEFAULT_FALLBACK_COORDS = [20.5937, 78.9629];
const CARTO_API_KEY = (import.meta.env.VITE_CARTO_API_KEY || '').trim();

const MAP_LAYERS = [
    {
        id: 'street',
        label: 'Street',
        url: CARTO_API_KEY
            ? `https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png?key=${encodeURIComponent(CARTO_API_KEY)}`
            : 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
        attribution: CARTO_API_KEY
            ? '&copy; OpenStreetMap &copy; CARTO'
            : '&copy; OpenStreetMap contributors',
        fallbackUrl: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
        invertInDark: true
    },
    {
        id: 'topo',
        label: 'Terrain',
        url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
        attribution: '&copy; OpenStreetMap, SRTM | &copy; OpenTopoMap',
        fallbackUrl: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
        invertInDark: false
    },
    {
        id: 'satellite',
        label: 'Satellite',
        url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        attribution: 'Tiles &copy; Esri',
        fallbackUrl: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
        invertInDark: false
    }
];

const parseCoords = (loc) => {
    if (!loc) return null;
    const lat = Number(loc.lat);
    const lon = Number(loc.lon ?? loc.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || (lat === 0 && lon === 0)) return null;
    return { lat, lon };
};

// Haversine distance in km
const haversineKm = (a, b) => {
    const toRad = (deg) => (deg * Math.PI) / 180;
    const R = 6371;
    const dLat = toRad(b.lat - a.lat);
    const dLon = toRad(b.lon - a.lon);
    const sinLat = Math.sin(dLat / 2);
    const sinLon = Math.sin(dLon / 2);
    const h = sinLat * sinLat + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLon * sinLon;
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
};

const formatKm = (km) => (km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(1)} km`);

// Multi-result geocoding (Photon first, Nominatim fallback)
const geocodePlaces = async (queryText, limit = 5) => {
    const q = queryText.trim();
    if (!q) return [];

    try {
        const res = await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=${limit}`);
        if (res.ok) {
            const data = await res.json();
            const list = (data?.features || [])
                .map((feature) => {
                    if (!feature?.geometry?.coordinates) return null;
                    const [lon, lat] = feature.geometry.coordinates;
                    const props = feature.properties || {};
                    let name = props.name;
                    if (!name && props.street) {
                        name = props.housenumber ? `${props.housenumber} ${props.street}` : props.street;
                    }
                    const parts = [];
                    if (name) parts.push(name);
                    const cityOrTown = props.city || props.town || props.village;
                    if (cityOrTown && cityOrTown !== name) parts.push(cityOrTown);
                    if (props.state && props.state !== name && props.state !== cityOrTown) parts.push(props.state);
                    if (props.country && props.country !== name) parts.push(props.country);
                    const address = parts.join(', ') || q;
                    return {
                        lat: Number(lat),
                        lon: Number(lon),
                        name: name || address.split(',')[0],
                        address
                    };
                })
                .filter((p) => p && Number.isFinite(p.lat) && Number.isFinite(p.lon));
            if (list.length > 0) return list;
        }
    } catch {
        // Fall through to Nominatim
    }

    try {
        const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(q)}&limit=${limit}`);
        if (res.ok) {
            const results = await res.json();
            if (Array.isArray(results)) {
                return results
                    .map((item) => {
                        const lat = Number(item.lat);
                        const lon = Number(item.lon);
                        if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
                        const address = item.display_name || q;
                        return {
                            lat,
                            lon,
                            name: item.name || address.split(',')[0],
                            address
                        };
                    })
                    .filter(Boolean);
            }
        }
    } catch {
        // Both geocoders failed
    }

    return [];
};

const MapController = ({ locations, selectedLocation, fallbackCenter, recenterKey, userLocation }) => {
    const map = useMap();

    useEffect(() => {
        const container = map.getContainer();
        const invalidate = () => {
            try { map.invalidateSize({ animate: false }); } catch { /* ignore */ }
        };
        invalidate();
        const t1 = setTimeout(invalidate, 150);
        const t2 = setTimeout(invalidate, 400);
        let observer = null;
        if (typeof ResizeObserver !== 'undefined' && container) {
            observer = new ResizeObserver(invalidate);
            observer.observe(container);
        }
        return () => {
            clearTimeout(t1);
            clearTimeout(t2);
            if (observer) observer.disconnect();
        };
    }, [map]);

    useEffect(() => {
        map.whenReady(() => {
            try {
                map.invalidateSize({ animate: false });
                if (selectedLocation && Number.isFinite(selectedLocation.lat) && Number.isFinite(selectedLocation.lon)) {
                    map.flyTo([selectedLocation.lat, selectedLocation.lon], Math.max(map.getZoom(), 14), { duration: 0.55 });
                } else if (userLocation && Number.isFinite(userLocation.lat) && Number.isFinite(userLocation.lon)) {
                    map.flyTo([userLocation.lat, userLocation.lon], 14, { duration: 0.55 });
                } else if (locations.length > 0) {
                    const bounds = L.latLngBounds(locations.map((l) => [l.lat, l.lon]));
                    if (bounds.isValid()) {
                        map.fitBounds(bounds, { padding: [48, 48], maxZoom: 15 });
                    }
                } else if (fallbackCenter && Number.isFinite(fallbackCenter[0]) && Number.isFinite(fallbackCenter[1])) {
                    map.setView(fallbackCenter, 12);
                }
            } catch (err) {
                console.error('Map viewport update error:', err);
            }
        });
    }, [locations, selectedLocation, fallbackCenter, recenterKey, userLocation, map]);

    return null;
};

const getDirectionsUrl = (lat, lon) =>
    `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${lat},${lon}`)}`;

const TripMap = ({
    days = [],
    destination = '',
    focusedLocation = null,
    clearFocusedLocation = null,
    onAddPlaceToDay = null,
    onGoToDay = null,
    isCompleted = false,
}) => {
    const [searchQuery, setSearchQuery] = useState('');
    const [isSearching, setIsSearching] = useState(false);
    const [searchError, setSearchError] = useState('');
    const [searchResults, setSearchResults] = useState([]);
    const [searchResult, setSearchResult] = useState(null);
    const [activeFocus, setActiveFocus] = useState(null);
    const [selectedDayFilter, setSelectedDayFilter] = useState('all');
    const [targetAddDayId, setTargetAddDayId] = useState(days[0]?.id ? String(days[0].id) : '');
    const [isAddingPlace, setIsAddingPlace] = useState(false);
    const [addedSuccess, setAddedSuccess] = useState(false);
    const [fallbackCenter, setFallbackCenter] = useState(DEFAULT_FALLBACK_COORDS);
    const [activeLayerId, setActiveLayerId] = useState('street');
    const [showLayerMenu, setShowLayerMenu] = useState(false);
    const [useFallbackTile, setUseFallbackTile] = useState(false);
    const [tilesUnavailable, setTilesUnavailable] = useState(false);
    const [recenterKey, setRecenterKey] = useState(0);
    const [userLocation, setUserLocation] = useState(null);
    const [locatingUser, setLocatingUser] = useState(false);
    const [geoError, setGeoError] = useState('');
    const tileErrorCountRef = useRef(0);
    const markerRefs = useRef({});

    useEffect(() => {
        if (days.length > 0 && !days.some((d) => String(d.id) === String(targetAddDayId))) {
            setTargetAddDayId(String(days[0].id));
        }
    }, [days, targetAddDayId]);

    const allLocations = useMemo(() => {
        return days.flatMap((day, dayIndex) =>
            (day.items || [])
                .map((item) => {
                    const coords = parseCoords(item.location);
                    if (!coords) return null;
                    return {
                        ...item.location,
                        lat: coords.lat,
                        lon: coords.lon,
                        itemName: item.name || 'Activity',
                        dayId: day.id,
                        dayIndex,
                        dayLabel: `Day ${dayIndex + 1}`,
                        dayName: day.dayName || `Day ${dayIndex + 1}`,
                        time: item.time || '',
                        category: item.category || 'Activity',
                        id: item.id
                    };
                })
                .filter(Boolean)
                .sort((a, b) => (a.time || '').localeCompare(b.time || ''))
        );
    }, [days]);

    useEffect(() => {
        const coords = parseCoords(focusedLocation);
        if (coords) {
            if (focusedLocation.dayId) {
                setSelectedDayFilter(String(focusedLocation.dayId));
            }
            setActiveFocus({
                lat: coords.lat,
                lon: coords.lon,
                name: focusedLocation.name || ''
            });
            if (clearFocusedLocation) clearFocusedLocation();
        }
    }, [focusedLocation, clearFocusedLocation]);

    useEffect(() => {
        if (allLocations.length > 0 || !destination?.trim()) return;
        let cancelled = false;
        const cleanDest = destination.replace(/\s*\([^)]*\)\s*$/, '').trim();
        geocodePlaces(cleanDest, 1).then((found) => {
            if (!cancelled && found[0]) {
                setFallbackCenter([found[0].lat, found[0].lon]);
            }
        });
        return () => { cancelled = true; };
    }, [destination, allLocations.length]);

    const filteredLocations = useMemo(() => {
        if (selectedDayFilter === 'all') return allLocations;
        return allLocations.filter((loc) => String(loc.dayId) === String(selectedDayFilter));
    }, [allLocations, selectedDayFilter]);

    const legDistances = useMemo(() => {
        const dists = [0];
        for (let i = 1; i < filteredLocations.length; i++) {
            dists.push(haversineKm(filteredLocations[i - 1], filteredLocations[i]));
        }
        return dists;
    }, [filteredLocations]);

    const totalRouteKm = useMemo(() => {
        if (filteredLocations.length < 2) return 0;
        return legDistances.reduce((sum, d) => sum + d, 0);
    }, [filteredLocations.length, legDistances]);

    const unpinnedCount = useMemo(() => {
        const targetDays = selectedDayFilter === 'all'
            ? days
            : days.filter((d) => String(d.id) === String(selectedDayFilter));
        return targetDays.reduce(
            (sum, d) => sum + (d.items?.filter((i) => !parseCoords(i.location)).length || 0),
            0
        );
    }, [days, selectedDayFilter]);

    const routePositions = useMemo(() => {
        if (filteredLocations.length < 2) return [];
        return filteredLocations.map((l) => [l.lat, l.lon]);
    }, [filteredLocations]);

    const markerIcons = useMemo(() => {
        return filteredLocations.map((loc, idx) => {
            const isFocused = Boolean(activeFocus && activeFocus.lat === loc.lat && activeFocus.lon === loc.lon);
            return createNumberedIcon(idx + 1, isFocused);
        });
    }, [filteredLocations, activeFocus]);

    const handleSelectStop = (loc) => {
        setActiveFocus({ lat: loc.lat, lon: loc.lon, name: loc.name, id: loc.id });
        const marker = markerRefs.current[loc.id];
        if (marker && typeof marker.openPopup === 'function') {
            setTimeout(() => marker.openPopup(), 250);
        }
    };

    const handleLocateMe = () => {
        if (!navigator.geolocation) {
            setGeoError('Geolocation is not supported in this browser.');
            return;
        }
        setLocatingUser(true);
        setGeoError('');
        navigator.geolocation.getCurrentPosition(
            (pos) => {
                setUserLocation({ lat: pos.coords.latitude, lon: pos.coords.longitude });
                setActiveFocus(null);
                setLocatingUser(false);
            },
            () => {
                setGeoError('Could not get your location. Check browser permission.');
                setLocatingUser(false);
            },
            { enableHighAccuracy: true, timeout: 8000 }
        );
    };

    const handleTileError = () => {
        tileErrorCountRef.current += 1;
        if (tileErrorCountRef.current >= 3) {
            if (!useFallbackTile) {
                tileErrorCountRef.current = 0;
                setUseFallbackTile(true);
            } else {
                setTilesUnavailable(true);
            }
        }
    };

    const handleTileLoad = () => {
        tileErrorCountRef.current = 0;
        if (tilesUnavailable) setTilesUnavailable(false);
    };

    const handleSearch = async (e) => {
        e.preventDefault();
        if (!searchQuery.trim()) return;
        setIsSearching(true);
        setSearchError('');
        setAddedSuccess(false);
        try {
            const list = await geocodePlaces(searchQuery, 5);
            if (list.length > 0) {
                setSearchResults(list);
                setSearchResult(list[0]);
                setActiveFocus(list[0]);
            } else {
                setSearchResults([]);
                setSearchError('No matching place found. Try a broader name.');
            }
        } catch (error) {
            console.error('Map search error:', error);
            setSearchError('Unable to search right now.');
        } finally {
            setIsSearching(false);
        }
    };

    const handlePickSuggestion = (place) => {
        setSearchResult(place);
        setActiveFocus(place);
        setSearchResults([]);
    };

    const handleAddSearchResultToDay = async () => {
        if (!searchResult || !targetAddDayId || !onAddPlaceToDay || isAddingPlace) return;
        setIsAddingPlace(true);
        try {
            await onAddPlaceToDay(targetAddDayId, searchResult);
            setAddedSuccess(true);
            setSelectedDayFilter(String(targetAddDayId));
            setTimeout(() => {
                setSearchResult(null);
                setSearchResults([]);
                setSearchQuery('');
                setAddedSuccess(false);
            }, 900);
        } catch (err) {
            console.error('Failed to add place to itinerary:', err);
        } finally {
            setIsAddingPlace(false);
        }
    };

    const selectedLayer = MAP_LAYERS.find((l) => l.id === activeLayerId) || MAP_LAYERS[0];
    const tileUrl = useFallbackTile ? selectedLayer.fallbackUrl : selectedLayer.url;

    return (
        <div className="space-y-4 text-left">
            {/* Day Filter Strip + Total Route Distance */}
            <div className="flex items-center justify-between gap-2 flex-wrap">
                {days.length > 0 && (
                    <div className="flex items-center gap-2 overflow-x-auto flex-nowrap pb-1 scrollbar-hide min-w-0 flex-1">
                        <button
                            type="button"
                            onClick={() => { setSelectedDayFilter('all'); setActiveFocus(null); setUserLocation(null); setRecenterKey((k) => k + 1); }}
                            className={`min-h-10 px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border transition-colors shrink-0 inline-flex items-center gap-1.5 ${
                                selectedDayFilter === 'all'
                                    ? 'bg-primary text-white border-primary'
                                    : 'bg-surface text-ink-muted border-line hover:text-ink'
                            }`}
                        >
                            <span>All Days</span>
                            <span className={`text-[10px] font-mono tabular-nums px-1.5 py-0.5 rounded-full ${selectedDayFilter === 'all' ? 'bg-white/20 text-white' : 'bg-surface-soft text-ink'}`}>
                                {allLocations.length}
                            </span>
                        </button>
                        {days.map((day, idx) => {
                            const pinCount = (day.items || []).filter((i) => Boolean(parseCoords(i.location))).length;
                            const active = String(selectedDayFilter) === String(day.id);
                            return (
                                <button
                                    key={day.id}
                                    type="button"
                                    onClick={() => { setSelectedDayFilter(String(day.id)); setActiveFocus(null); setUserLocation(null); setRecenterKey((k) => k + 1); }}
                                    className={`min-h-10 px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border transition-colors shrink-0 inline-flex items-center gap-1.5 ${
                                        active
                                            ? 'bg-primary text-white border-primary'
                                            : 'bg-surface text-ink-muted border-line hover:text-ink'
                                    }`}
                                >
                                    <span>Day {idx + 1}</span>
                                    {pinCount > 0 && (
                                        <span className={`text-[10px] font-mono tabular-nums px-1.5 py-0.5 rounded-full ${active ? 'bg-white/20 text-white' : 'bg-surface-soft text-ink'}`}>
                                            {pinCount}
                                        </span>
                                    )}
                                </button>
                            );
                        })}
                    </div>
                )}

                {totalRouteKm > 0 && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-secondary-soft text-secondary-ink text-xs font-mono font-semibold tabular-nums shrink-0">
                        <Route size={13} strokeWidth={2} />
                        {formatKm(totalRouteKm)}
                    </span>
                )}
            </div>

            {/* Search Bar with Multi-Result Dropdown */}
            <div className="space-y-1.5 relative z-20">
                <form onSubmit={handleSearch} className="bg-surface p-1.5 rounded-full border border-line focus-within:border-primary-ink flex gap-1.5 transition-colors">
                    <div className="flex items-center pl-3 text-ink-muted">
                        <Search size={16} strokeWidth={1.85} />
                    </div>
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => { setSearchQuery(e.target.value); if (searchError) setSearchError(''); }}
                        placeholder="Search any place to view, pin, or add..."
                        className="flex-1 min-w-0 bg-transparent border-none text-sm font-medium text-ink focus:ring-0 px-2 placeholder:text-ink-muted outline-none"
                    />
                    {searchQuery && (
                        <button
                            type="button"
                            onClick={() => { setSearchQuery(''); setSearchResults([]); setSearchResult(null); setSearchError(''); setActiveFocus(null); }}
                            className="min-w-9 min-h-9 flex items-center justify-center rounded-full text-ink-muted hover:text-ink hover:bg-surface-soft"
                            aria-label="Clear search"
                        >
                            <X size={16} />
                        </button>
                    )}
                    <button
                        type="submit"
                        disabled={isSearching}
                        className="min-w-10 min-h-10 px-3.5 flex items-center justify-center gap-1.5 shrink-0 bg-primary hover:bg-primary-hover text-white rounded-full text-xs font-semibold transition-colors"
                        aria-label="Search location"
                    >
                        {isSearching ? <Loader2 size={15} className="animate-spin" /> : <span>Find</span>}
                    </button>
                </form>

                {searchResults.length > 1 && (
                    <div className="bg-surface border border-line rounded-2xl overflow-hidden divide-y divide-line shadow-card-hover">
                        {searchResults.map((place, idx) => (
                            <button
                                key={`${place.lat}-${place.lon}-${idx}`}
                                type="button"
                                onClick={() => handlePickSuggestion(place)}
                                className="w-full px-4 py-2.5 text-left hover:bg-surface-soft flex items-start gap-2.5 transition-colors"
                            >
                                <MapPin size={15} className="text-primary-ink shrink-0 mt-0.5" />
                                <div className="min-w-0">
                                    <p className="text-sm font-semibold text-ink truncate">{place.name}</p>
                                    <p className="text-xs text-ink-muted truncate">{place.address}</p>
                                </div>
                            </button>
                        ))}
                    </div>
                )}

                {(searchError || geoError) && (
                    <p className="text-xs font-medium text-danger-ink px-2">{searchError || geoError}</p>
                )}
            </div>

            {/* Interactive Leaflet Map Canvas */}
            <div className={`relative w-full h-[380px] sm:h-[460px] lg:h-[520px] rounded-2xl overflow-hidden border border-line bg-surface-soft z-0 ${selectedLayer.invertInDark ? '' : 'map-no-invert'}`}>
                <MapContainer
                    center={fallbackCenter}
                    zoom={12}
                    zoomControl={false}
                    scrollWheelZoom={true}
                    dragging={true}
                    touchZoom={true}
                    doubleClickZoom={true}
                    className="h-full w-full z-0"
                    style={{ height: '100%', width: '100%' }}
                >
                    <TileLayer
                        key={`${selectedLayer.id}-${useFallbackTile}`}
                        attribution={selectedLayer.attribution}
                        url={tileUrl}
                        eventHandlers={{
                            tileerror: handleTileError,
                            tileload: handleTileLoad
                        }}
                    />

                    <ZoomControl position="bottomright" />

                    {routePositions.length >= 2 && (
                        <>
                            <Polyline
                                positions={routePositions}
                                pathOptions={{ color: '#ffffff', weight: 6, opacity: 0.7 }}
                            />
                            <Polyline
                                positions={routePositions}
                                pathOptions={{
                                    color: selectedLayer.id === 'satellite' ? '#2DD4BF' : '#00355F',
                                    weight: 3.5,
                                    dashArray: selectedDayFilter === 'all' ? '4 8' : '8 6',
                                    opacity: 0.92
                                }}
                            />
                        </>
                    )}

                    {filteredLocations.map((loc, idx) => (
                        <Marker
                            key={loc.id}
                            position={[loc.lat, loc.lon]}
                            icon={markerIcons[idx]}
                            ref={(el) => {
                                if (el) markerRefs.current[loc.id] = el;
                            }}
                            eventHandlers={{
                                click: () => setActiveFocus({ lat: loc.lat, lon: loc.lon, name: loc.name, id: loc.id })
                            }}
                        >
                            <Tooltip direction="top" offset={[0, -14]} opacity={0.95}>
                                <span className="font-sans text-xs font-semibold">{loc.itemName}</span>
                            </Tooltip>
                            <Popup>
                                <div className="p-1 min-w-[180px] text-left font-sans">
                                    <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-primary-ink mb-0.5">
                                        {loc.dayLabel}{loc.time ? ` · ${loc.time}` : ''}{idx > 0 && legDistances[idx] > 0 ? ` · +${formatKm(legDistances[idx])}` : ''}
                                    </div>
                                    <p className="font-bold text-ink text-sm leading-snug mb-1">{loc.itemName}</p>
                                    {loc.name && <p className="text-xs text-ink-muted mb-2">{loc.name}</p>}
                                    <a
                                        href={getDirectionsUrl(loc.lat, loc.lon)}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-1 text-xs font-semibold text-primary-ink hover:underline"
                                    >
                                        <Navigation size={12} /> Directions
                                    </a>
                                </div>
                            </Popup>
                        </Marker>
                    ))}

                    {userLocation && (
                        <CircleMarker
                            center={[userLocation.lat, userLocation.lon]}
                            radius={9}
                            pathOptions={{ color: '#ffffff', weight: 3, fillColor: '#2563EB', fillOpacity: 1 }}
                        >
                            <Popup>Your current location</Popup>
                        </CircleMarker>
                    )}

                    {searchResult && (
                        <Marker position={[searchResult.lat, searchResult.lon]} icon={searchPinIcon}>
                            <Popup offset={[0, -10]}>
                                <div className="text-left font-semibold px-1 py-0.5 text-xs text-ink">
                                    {searchResult.name}
                                </div>
                            </Popup>
                        </Marker>
                    )}

                    <MapController
                        locations={filteredLocations}
                        selectedLocation={activeFocus}
                        fallbackCenter={fallbackCenter}
                        recenterKey={recenterKey}
                        userLocation={userLocation}
                    />
                </MapContainer>

                {/* Interactive Map Controls Stack (top-right) */}
                <div className="absolute top-3 right-3 z-[500] flex flex-col gap-1.5 items-end">
                    <button
                        type="button"
                        onClick={() => setShowLayerMenu((v) => !v)}
                        className="min-w-10 min-h-10 bg-surface/95 backdrop-blur-sm border border-line hover:border-primary text-ink rounded-xl flex items-center justify-center shadow-sm transition-colors"
                        title="Switch map style"
                        aria-label="Switch map style"
                    >
                        <Layers size={16} strokeWidth={1.85} className="text-primary-ink" />
                    </button>

                    {showLayerMenu && (
                        <div className="bg-surface/95 backdrop-blur-sm border border-line rounded-xl p-1 flex flex-col gap-0.5 shadow-sm">
                            {MAP_LAYERS.map((layer) => (
                                <button
                                    key={layer.id}
                                    type="button"
                                    onClick={() => {
                                        setActiveLayerId(layer.id);
                                        setUseFallbackTile(false);
                                        setTilesUnavailable(false);
                                        setShowLayerMenu(false);
                                    }}
                                    className={`min-h-8 px-3 rounded-lg text-xs font-semibold text-left transition-colors ${
                                        activeLayerId === layer.id
                                            ? 'bg-primary text-white'
                                            : 'text-ink hover:bg-surface-soft'
                                    }`}
                                >
                                    {layer.label}
                                </button>
                            ))}
                        </div>
                    )}

                    <button
                        type="button"
                        onClick={handleLocateMe}
                        disabled={locatingUser}
                        className="min-w-10 min-h-10 bg-surface/95 backdrop-blur-sm border border-line hover:border-primary text-ink rounded-xl flex items-center justify-center shadow-sm transition-colors"
                        title="Show my location"
                        aria-label="Show my location"
                    >
                        {locatingUser ? <Loader2 size={16} className="animate-spin text-primary-ink" /> : <Crosshair size={16} strokeWidth={1.85} className="text-primary-ink" />}
                    </button>

                    {(filteredLocations.length > 0 || activeFocus) && (
                        <button
                            type="button"
                            onClick={() => { setActiveFocus(null); setUserLocation(null); setRecenterKey((k) => k + 1); }}
                            className="min-w-10 min-h-10 bg-surface/95 backdrop-blur-sm border border-line hover:border-primary text-ink rounded-xl flex items-center justify-center shadow-sm transition-colors"
                            title="Fit all pins"
                            aria-label="Fit all pins"
                        >
                            <LocateFixed size={16} strokeWidth={1.85} className="text-primary-ink" />
                        </button>
                    )}
                </div>

                {/* Live Hint Pill (bottom-left) */}
                <div className="absolute bottom-3 left-3 z-[450] pointer-events-none">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-surface/90 backdrop-blur-sm border border-line text-[10px] font-medium text-ink-muted">
                        Drag · Pinch/Scroll to zoom · Tap pin for directions
                    </span>
                </div>

                {tilesUnavailable && (
                    <div className="absolute inset-x-3 top-3 z-[500] bg-surface border border-line rounded-xl px-3 py-2 text-xs text-ink max-w-xs">
                        Map tiles couldn&apos;t load on this connection. You can still use Directions on stops below.
                    </div>
                )}
            </div>

            {/* Search Result Action Card */}
            {searchResult && (
                <div className="bg-surface border border-line rounded-2xl p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                            <p className="text-[10px] font-semibold uppercase tracking-wider text-gold-ink">Selected Place</p>
                            <p className="text-sm font-bold text-ink truncate">{searchResult.name}</p>
                            <p className="text-xs text-ink-muted line-clamp-1">{searchResult.address}</p>
                        </div>
                        <button
                            type="button"
                            onClick={() => { setSearchResult(null); setActiveFocus(null); }}
                            className="min-w-9 min-h-9 flex items-center justify-center text-ink-muted hover:text-ink rounded-full"
                            aria-label="Dismiss result"
                        >
                            <X size={16} />
                        </button>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                        {!isCompleted && onAddPlaceToDay && days.length > 0 && (
                            <div className="flex items-center gap-2 flex-1 min-w-[190px]">
                                <select
                                    value={targetAddDayId}
                                    onChange={(e) => setTargetAddDayId(e.target.value)}
                                    className="min-h-10 bg-surface-soft border border-line rounded-full px-3 py-1.5 text-xs font-semibold text-ink outline-none"
                                >
                                    {days.map((d, idx) => (
                                        <option key={d.id} value={String(d.id)}>
                                            Day {idx + 1}
                                        </option>
                                    ))}
                                </select>
                                <button
                                    type="button"
                                    onClick={handleAddSearchResultToDay}
                                    disabled={isAddingPlace || addedSuccess}
                                    className="btn-primary min-h-10 px-4 py-1.5 text-xs flex-1"
                                >
                                    {addedSuccess ? (
                                        <><Check size={14} /> Added</>
                                    ) : isAddingPlace ? (
                                        <><Loader2 size={14} className="animate-spin" /> Adding</>
                                    ) : (
                                        <><Plus size={14} /> Add to Day</>
                                    )}
                                </button>
                            </div>
                        )}
                        <a
                            href={getDirectionsUrl(searchResult.lat, searchResult.lon)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn-secondary min-h-10 px-4 py-1.5 text-xs"
                        >
                            <Navigation size={13} className="text-primary-ink" />
                            <span>Directions</span>
                        </a>
                    </div>
                </div>
            )}

            {/* Synced Stop List with Leg Distances */}
            <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-ink tracking-tight">
                        {selectedDayFilter === 'all'
                            ? 'Pinned Stops'
                            : `Day ${days.findIndex((d) => String(d.id) === String(selectedDayFilter)) + 1} Route`}
                    </h3>
                    <span className="text-[11px] font-mono font-medium text-ink-muted tabular-nums">
                        {filteredLocations.length} pinned{unpinnedCount > 0 ? ` · ${unpinnedCount} unpinned` : ''}
                    </span>
                </div>

                {filteredLocations.length === 0 ? (
                    <div className="bg-surface border border-dashed border-line rounded-2xl p-5 text-left space-y-2.5">
                        <p className="text-sm font-semibold text-ink">No pinned stops yet</p>
                        <p className="text-xs text-ink-muted">
                            Search for a place above to add it straight to a day, or pin locations inside your Itinerary activities.
                        </p>
                        {onGoToDay && days.length > 0 && (
                            <button
                                type="button"
                                onClick={() => onGoToDay(selectedDayFilter === 'all' ? days[0].id : selectedDayFilter)}
                                className="btn-secondary min-h-10 px-4 text-xs text-primary-ink"
                            >
                                <MapPin size={14} /> Open Itinerary to Pin
                            </button>
                        )}
                    </div>
                ) : (
                    <div className="bg-surface border border-line rounded-2xl divide-y divide-line overflow-hidden">
                        {filteredLocations.map((loc, idx) => {
                            const isSelected = Boolean(activeFocus && activeFocus.lat === loc.lat && activeFocus.lon === loc.lon);
                            return (
                                <div
                                    key={loc.id}
                                    className={`px-4 py-3 flex items-center justify-between gap-3 transition-colors ${isSelected ? 'bg-secondary-soft/45' : 'hover:bg-surface-soft/70'}`}
                                >
                                    <button
                                        type="button"
                                        onClick={() => handleSelectStop(loc)}
                                        className="flex items-start gap-3 min-w-0 flex-1 text-left"
                                    >
                                        <span className={`w-7 h-7 rounded-full text-white text-xs font-mono font-bold flex items-center justify-center shrink-0 mt-0.5 tabular-nums ${isSelected ? 'bg-accent' : 'bg-primary'}`}>
                                            {idx + 1}
                                        </span>
                                        <div className="min-w-0 flex-1">
                                            <p className="text-sm font-semibold text-ink truncate">{loc.itemName}</p>
                                            <p className="text-[11px] font-mono text-ink-muted mt-0.5 tabular-nums truncate">
                                                {loc.dayLabel}{loc.time ? ` · ${loc.time}` : ''}{idx > 0 && legDistances[idx] > 0 ? ` · +${formatKm(legDistances[idx])}` : ''}{loc.name ? ` · ${loc.name}` : ''}
                                            </p>
                                        </div>
                                    </button>
                                    <a
                                        href={getDirectionsUrl(loc.lat, loc.lon)}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="min-w-9 min-h-9 flex items-center justify-center rounded-full border border-line bg-surface hover:border-primary text-primary-ink shrink-0 transition-colors"
                                        title="Open directions in Google Maps"
                                        aria-label={`Directions to ${loc.itemName}`}
                                    >
                                        <ArrowUpRight size={15} strokeWidth={1.85} />
                                    </a>
                                </div>
                            );
                        })}
                    </div>
                )}

                {unpinnedCount > 0 && filteredLocations.length > 0 && onGoToDay && (
                    <div className="flex items-center justify-between gap-2 pt-1 text-xs text-ink-muted">
                        <span>{unpinnedCount} {unpinnedCount === 1 ? 'activity has' : 'activities have'} no location pin yet.</span>
                        <button
                            type="button"
                            onClick={() => onGoToDay(selectedDayFilter === 'all' ? days[0].id : selectedDayFilter)}
                            className="font-semibold text-primary-ink hover:underline shrink-0"
                        >
                            Pin in Itinerary
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
};

export default TripMap;
