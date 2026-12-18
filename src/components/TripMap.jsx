import React, { useEffect, useState, useMemo, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, ZoomControl, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { MapPin, Navigation, Plus, Search, X, Check, ArrowUpRight, Loader2, LocateFixed } from 'lucide-react';
import L from 'leaflet';

const createNumberedIcon = (num, isFocused = false) =>
    L.divIcon({
        className: 'custom-numbered-pin',
        html: `<div style="width:28px;height:28px;border-radius:9999px;background:${isFocused ? '#0F172A' : '#0B4F6C'};color:#ffffff;border:2px solid #ffffff;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:12px;box-shadow:0 2px 6px rgba(15,23,42,0.28);">${num}</div>`,
        iconSize: [28, 28],
        iconAnchor: [14, 14],
        popupAnchor: [0, -14]
    });

const searchPinIcon = L.divIcon({
    className: 'custom-search-pin',
    html: `<div style="width:26px;height:26px;border-radius:9999px;background:#D97706;color:#ffffff;border:2px solid #ffffff;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:12px;box-shadow:0 2px 8px rgba(15,23,42,0.35);">★</div>`,
    iconSize: [26, 26],
    iconAnchor: [13, 13],
    popupAnchor: [0, -13]
});

const DEFAULT_FALLBACK_COORDS = [20.5937, 78.9629];

const CARTO_API_KEY = (import.meta.env.VITE_CARTO_API_KEY || '').trim();

const TILE_PROVIDERS = [
    ...(CARTO_API_KEY
        ? [
            {
                url: `https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png?key=${encodeURIComponent(CARTO_API_KEY)}`,
                attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions" target="_blank" rel="noopener noreferrer">CARTO</a>'
            }
        ]
        : []),
    {
        url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors'
    }
];

const parseCoords = (loc) => {
    if (!loc) return null;
    const lat = Number(loc.lat);
    const lon = Number(loc.lon ?? loc.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || (lat === 0 && lon === 0)) return null;
    return { lat, lon };
};

// Geocode with Photon first, then fall back to Nominatim if needed
const geocodePlace = async (queryText) => {
    const q = queryText.trim();
    if (!q) return null;

    try {
        const res = await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=1`);
        if (res.ok) {
            const data = await res.json();
            const feature = data?.features?.[0];
            if (feature?.geometry?.coordinates) {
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
            }
        }
    } catch {
        // Fall through to Nominatim
    }

    try {
        const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(q)}&limit=1`);
        if (res.ok) {
            const results = await res.json();
            if (Array.isArray(results) && results.length > 0) {
                const first = results[0];
                const lat = Number(first.lat);
                const lon = Number(first.lon);
                if (Number.isFinite(lat) && Number.isFinite(lon)) {
                    const address = first.display_name || q;
                    return {
                        lat,
                        lon,
                        name: first.name || address.split(',')[0],
                        address
                    };
                }
            }
        }
    } catch {
        // Both geocoders failed
    }

    return null;
};

const MapController = ({ locations, selectedLocation, fallbackCenter, recenterKey }) => {
    const map = useMap();

    // Ensure Leaflet recalculates size on mount and container changes (critical on mobile)
    useEffect(() => {
        const container = map.getContainer();
        const invalidate = () => {
            try {
                map.invalidateSize({ animate: false });
            } catch {
                // Ignore if unmounted
            }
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
                    map.flyTo([selectedLocation.lat, selectedLocation.lon], 15, { duration: 0.5 });
                } else if (locations.length > 0) {
                    const bounds = L.latLngBounds(locations.map(l => [l.lat, l.lon]));
                    if (bounds.isValid()) {
                        map.fitBounds(bounds, { padding: [40, 40], maxZoom: 15 });
                    }
                } else if (fallbackCenter && Number.isFinite(fallbackCenter[0]) && Number.isFinite(fallbackCenter[1])) {
                    map.setView(fallbackCenter, 12);
                }
            } catch (err) {
                console.error('Map viewport update error:', err);
            }
        });
    }, [locations, selectedLocation, fallbackCenter, recenterKey, map]);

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
    const [searchResult, setSearchResult] = useState(null);
    const [activeFocus, setActiveFocus] = useState(null);
    const [selectedDayFilter, setSelectedDayFilter] = useState('all');
    const [targetAddDayId, setTargetAddDayId] = useState(days[0]?.id ? String(days[0].id) : '');
    const [isAddingPlace, setIsAddingPlace] = useState(false);
    const [addedSuccess, setAddedSuccess] = useState(false);
    const [fallbackCenter, setFallbackCenter] = useState(DEFAULT_FALLBACK_COORDS);
    const [tileProviderIdx, setTileProviderIdx] = useState(0);
    const [tilesUnavailable, setTilesUnavailable] = useState(false);
    const [recenterKey, setRecenterKey] = useState(0);
    const tileErrorCountRef = useRef(0);

    useEffect(() => {
        if (days.length > 0 && !days.some(d => String(d.id) === String(targetAddDayId))) {
            setTargetAddDayId(String(days[0].id));
        }
    }, [days, targetAddDayId]);

    // Extract all pinned itinerary locations with safe coordinate parsing
    const allLocations = useMemo(() => {
        return days.flatMap((day, dayIndex) =>
            (day.items || [])
                .map(item => {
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

    // Apply incoming focusedLocation from Itinerary tab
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

    // Geocode destination once if no itinerary pins exist
    useEffect(() => {
        if (allLocations.length > 0 || !destination?.trim()) return;
        let cancelled = false;
        const cleanDest = destination.replace(/\s*\([^)]*\)\s*$/, '').trim();
        geocodePlace(cleanDest).then(found => {
            if (!cancelled && found) {
                setFallbackCenter([found.lat, found.lon]);
            }
        });
        return () => { cancelled = true; };
    }, [destination, allLocations.length]);

    const filteredLocations = useMemo(() => {
        if (selectedDayFilter === 'all') return allLocations;
        return allLocations.filter(loc => String(loc.dayId) === String(selectedDayFilter));
    }, [allLocations, selectedDayFilter]);

    const unpinnedCount = useMemo(() => {
        const targetDays = selectedDayFilter === 'all'
            ? days
            : days.filter(d => String(d.id) === String(selectedDayFilter));
        return targetDays.reduce(
            (sum, d) => sum + (d.items?.filter(i => !parseCoords(i.location)).length || 0),
            0
        );
    }, [days, selectedDayFilter]);

    const routePositions = useMemo(() => {
        if (selectedDayFilter === 'all' || filteredLocations.length < 2) return [];
        return filteredLocations.map(l => [l.lat, l.lon]);
    }, [selectedDayFilter, filteredLocations]);

    const markerIcons = useMemo(() => {
        return filteredLocations.map((loc, idx) => {
            const isFocused = Boolean(activeFocus && activeFocus.lat === loc.lat && activeFocus.lon === loc.lon);
            return createNumberedIcon(idx + 1, isFocused);
        });
    }, [filteredLocations, activeFocus]);

    const handleTileError = () => {
        tileErrorCountRef.current += 1;
        if (tileErrorCountRef.current >= 3) {
            if (tileProviderIdx < TILE_PROVIDERS.length - 1) {
                tileErrorCountRef.current = 0;
                setTileProviderIdx(prev => prev + 1);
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
            const found = await geocodePlace(searchQuery);
            if (found) {
                setSearchResult(found);
                setActiveFocus(found);
            } else {
                setSearchError('No matching place found. Try a broader name.');
            }
        } catch (error) {
            console.error("Map search error:", error);
            setSearchError('Unable to search right now.');
        } finally {
            setIsSearching(false);
        }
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
                setSearchQuery('');
                setAddedSuccess(false);
            }, 900);
        } catch (err) {
            console.error('Failed to add place to itinerary:', err);
        } finally {
            setIsAddingPlace(false);
        }
    };

    const activeTileProvider = TILE_PROVIDERS[tileProviderIdx] || TILE_PROVIDERS[0];

    return (
        <div className="space-y-3.5 text-left">
            {/* Day Filter Strip */}
            {days.length > 0 && (
                <div className="flex items-center gap-2 overflow-x-auto flex-nowrap pb-1 scrollbar-hide">
                    <button
                        onClick={() => { setSelectedDayFilter('all'); setActiveFocus(null); setRecenterKey(k => k + 1); }}
                        className={`min-h-11 px-3.5 py-2 rounded-full text-xs font-semibold whitespace-nowrap border transition-colors shrink-0 inline-flex items-center gap-1.5 ${selectedDayFilter === 'all'
                            ? 'bg-primary text-white border-primary'
                            : 'bg-surface-soft text-ink-muted border-line hover:text-ink'
                            }`}
                    >
                        <span>All Days</span>
                        <span className={`text-[10px] tabular-nums px-1.5 py-0.5 rounded-full ${selectedDayFilter === 'all' ? 'bg-white/20 text-white' : 'bg-surface text-ink border border-line'}`}>
                            {allLocations.length}
                        </span>
                    </button>
                    {days.map((day, idx) => {
                        const pinCount = (day.items || []).filter(i => Boolean(parseCoords(i.location))).length;
                        const active = String(selectedDayFilter) === String(day.id);
                        return (
                            <button
                                key={day.id}
                                onClick={() => { setSelectedDayFilter(String(day.id)); setActiveFocus(null); setRecenterKey(k => k + 1); }}
                                className={`min-h-11 px-3.5 py-2 rounded-full text-xs font-medium whitespace-nowrap border transition-colors shrink-0 inline-flex items-center gap-1.5 ${active
                                    ? 'bg-primary text-white border-primary'
                                    : 'bg-surface-soft text-ink-muted border-line hover:text-ink'
                                    }`}
                            >
                                <span>Day {idx + 1}</span>
                                {pinCount > 0 && (
                                    <span className={`text-[10px] tabular-nums px-1.5 py-0.5 rounded-full ${active ? 'bg-white/20 text-white' : 'bg-surface text-ink border border-line'}`}>
                                        {pinCount}
                                    </span>
                                )}
                            </button>
                        );
                    })}
                </div>
            )}

            {/* Search Bar placed ABOVE map so it never covers Leaflet zoom controls or map on phone */}
            <div className="space-y-1.5">
                <form onSubmit={handleSearch} className="bg-surface p-1.5 rounded-xl border border-line flex gap-1.5">
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => { setSearchQuery(e.target.value); if (searchError) setSearchError(''); }}
                        placeholder="Search a place to pin or add..."
                        className="flex-1 min-w-0 bg-transparent border-none text-base sm:text-sm font-medium text-ink focus:ring-0 px-3 placeholder:text-ink-muted outline-none"
                    />
                    {searchQuery && (
                        <button
                            type="button"
                            onClick={() => { setSearchQuery(''); setSearchResult(null); setSearchError(''); setActiveFocus(null); }}
                            className="min-w-10 min-h-11 flex items-center justify-center text-ink-muted hover:text-ink"
                            aria-label="Clear search"
                        >
                            <X size={16} />
                        </button>
                    )}
                    <button
                        type="submit"
                        disabled={isSearching}
                        className="min-w-11 min-h-11 flex items-center justify-center shrink-0 bg-primary hover:bg-primary-hover text-white rounded-lg transition-colors"
                        aria-label="Search location"
                    >
                        {isSearching ? <Loader2 size={17} className="animate-spin" /> : <Search size={17} />}
                    </button>
                </form>
                {searchError && (
                    <p className="text-xs font-medium text-danger-ink px-1">{searchError}</p>
                )}
            </div>

            {/* Map Canvas — unobstructed full viewport with mobile-friendly bottomright controls */}
            <div className="relative w-full h-[340px] sm:h-[380px] rounded-xl overflow-hidden border border-line bg-surface-soft z-0">
                <MapContainer
                    center={fallbackCenter}
                    zoom={12}
                    zoomControl={false}
                    scrollWheelZoom={true}
                    dragging={true}
                    touchZoom={true}
                    className="h-full w-full z-0"
                    style={{ height: '100%', width: '100%', touchAction: 'none' }}
                >
                    <TileLayer
                        key={activeTileProvider.url}
                        attribution={activeTileProvider.attribution}
                        url={activeTileProvider.url}
                        eventHandlers={{
                            tileerror: handleTileError,
                            tileload: handleTileLoad
                        }}
                    />

                    <ZoomControl position="bottomright" />

                    {routePositions.length >= 2 && (
                        <Polyline
                            positions={routePositions}
                            pathOptions={{ color: '#0B4F6C', weight: 3, dashArray: '6 6', opacity: 0.85 }}
                        />
                    )}

                    {filteredLocations.map((loc, idx) => (
                        <Marker
                            key={loc.id}
                            position={[loc.lat, loc.lon]}
                            icon={markerIcons[idx]}
                        >
                            <Popup className="oneui-popup">
                                <div className="p-1 min-w-[160px] text-left">
                                    <div className="text-[10px] font-bold uppercase tracking-wider text-primary-ink mb-0.5">
                                        {loc.dayLabel}{loc.time ? ` · ${loc.time}` : ''}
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

                    {searchResult && (
                        <Marker position={[searchResult.lat, searchResult.lon]} icon={searchPinIcon}>
                            <Popup offset={[0, -10]} className="oneui-popup">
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
                    />
                </MapContainer>

                {/* Recenter Button (top-right, away from zoom controls) */}
                {(filteredLocations.length > 0 || activeFocus) && (
                    <button
                        type="button"
                        onClick={() => { setActiveFocus(null); setRecenterKey(k => k + 1); }}
                        className="absolute top-2.5 right-2.5 z-[500] min-w-10 min-h-10 bg-surface border border-line hover:border-primary text-ink rounded-lg flex items-center justify-center shadow-sm"
                        title="Fit all pins"
                        aria-label="Fit all pins"
                    >
                        <LocateFixed size={16} strokeWidth={1.75} className="text-primary-ink" />
                    </button>
                )}

                {tilesUnavailable && (
                    <div className="absolute inset-x-3 top-3 z-[500] bg-surface border border-line rounded-lg px-3 py-2 text-xs text-ink">
                        Map tiles couldn&apos;t load on this connection. You can still use Directions on stops below.
                    </div>
                )}
            </div>

            {/* Search Result Card BELOW Map — clean, tappable on phones without blocking map */}
            {searchResult && (
                <div className="bg-surface border border-line rounded-xl p-3.5 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                            <p className="text-[10px] font-semibold uppercase tracking-wider text-primary-ink">Search Result</p>
                            <p className="text-sm font-bold text-ink truncate">{searchResult.name}</p>
                            <p className="text-xs text-ink-muted line-clamp-1">{searchResult.address}</p>
                        </div>
                        <button
                            type="button"
                            onClick={() => { setSearchResult(null); setActiveFocus(null); }}
                            className="min-w-9 min-h-9 flex items-center justify-center text-ink-muted hover:text-ink rounded-lg"
                            aria-label="Dismiss result"
                        >
                            <X size={16} />
                        </button>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                        {!isCompleted && onAddPlaceToDay && days.length > 0 && (
                            <div className="flex items-center gap-1.5 flex-1 min-w-[190px]">
                                <select
                                    value={targetAddDayId}
                                    onChange={(e) => setTargetAddDayId(e.target.value)}
                                    className="min-h-10 bg-surface-soft border border-line rounded-lg px-2.5 py-1.5 text-xs font-semibold text-ink outline-none"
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
                                    className="btn-primary min-h-10 px-3 py-1.5 rounded-lg text-xs inline-flex items-center gap-1 flex-1 justify-center"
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
                            className="min-h-10 px-3 py-1.5 rounded-lg bg-surface-soft border border-line hover:border-primary text-xs font-semibold text-ink inline-flex items-center gap-1.5"
                        >
                            <Navigation size={13} className="text-primary-ink" />
                            <span>Directions</span>
                        </a>
                    </div>
                </div>
            )}

            {/* Synced Stop List */}
            <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-ink tracking-tight">
                        {selectedDayFilter === 'all'
                            ? 'Pinned Stops'
                            : `Day ${days.findIndex(d => String(d.id) === String(selectedDayFilter)) + 1} Route`}
                    </h3>
                    <span className="text-[11px] font-medium uppercase tracking-wider text-ink-muted tabular-nums">
                        {filteredLocations.length} pinned{unpinnedCount > 0 ? ` · ${unpinnedCount} unpinned` : ''}
                    </span>
                </div>

                {filteredLocations.length === 0 ? (
                    <div className="border-y border-line py-5 text-left space-y-2">
                        <p className="text-sm font-semibold text-ink">No pinned stops yet</p>
                        <p className="text-xs text-ink-muted">
                            Search for a place above to add it to a day, or pin locations inside your Itinerary activities.
                        </p>
                        {onGoToDay && days.length > 0 && (
                            <button
                                type="button"
                                onClick={() => onGoToDay(selectedDayFilter === 'all' ? days[0].id : selectedDayFilter)}
                                className="min-h-10 px-3.5 py-2 rounded-lg bg-surface-soft border border-line hover:border-primary text-xs font-semibold text-primary-ink inline-flex items-center gap-1.5"
                            >
                                <MapPin size={14} /> Open Itinerary to Pin
                            </button>
                        )}
                    </div>
                ) : (
                    <div className="border-y border-line divide-y divide-line">
                        {filteredLocations.map((loc, idx) => {
                            const isSelected = activeFocus && activeFocus.lat === loc.lat && activeFocus.lon === loc.lon;
                            return (
                                <div
                                    key={loc.id}
                                    className={`py-3 flex items-center justify-between gap-3 transition-colors ${isSelected ? 'bg-surface-soft/70 -mx-2 px-2 rounded-lg' : ''}`}
                                >
                                    <button
                                        type="button"
                                        onClick={() => setActiveFocus({ lat: loc.lat, lon: loc.lon, name: loc.name })}
                                        className="flex items-start gap-3 min-w-0 flex-1 text-left"
                                    >
                                        <span className="w-7 h-7 rounded-full bg-primary text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                                            {idx + 1}
                                        </span>
                                        <div className="min-w-0 flex-1">
                                            <p className="text-sm font-semibold text-ink truncate">{loc.itemName}</p>
                                            <p className="text-[11px] font-medium uppercase tracking-wider text-ink-muted mt-0.5 tabular-nums">
                                                {loc.dayLabel}{loc.time ? ` · ${loc.time}` : ''}{loc.name ? ` · ${loc.name}` : ''}
                                            </p>
                                        </div>
                                    </button>
                                    <a
                                        href={getDirectionsUrl(loc.lat, loc.lon)}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="min-w-10 min-h-10 flex items-center justify-center rounded-lg border border-line bg-surface hover:border-primary text-primary-ink shrink-0"
                                        title="Open directions in Google Maps"
                                        aria-label={`Directions to ${loc.itemName}`}
                                    >
                                        <ArrowUpRight size={16} strokeWidth={1.75} />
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
