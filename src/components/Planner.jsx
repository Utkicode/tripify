import React, { useState, useEffect, useRef } from 'react';
import { Plus, Trash2, MapPin, Search, Loader2, X, Pencil, Check, Lightbulb } from 'lucide-react';
import { getCurrencySymbol } from '../utils/currency';
import { getDayWeatherTip, getUvRisk } from '../services/weatherService';
import WeatherIcon from './ui/WeatherIcon';

// Auto-resize textarea that grows with content and never truncates
const AutoTextarea = ({ value, onChange, disabled, placeholder, className }) => {
    const ref = useRef(null);
    useEffect(() => {
        if (ref.current) {
            ref.current.style.height = 'auto';
            ref.current.style.height = ref.current.scrollHeight + 'px';
        }
    }, [value]);
    return (
        <textarea
            ref={ref}
            value={value}
            onChange={onChange}
            disabled={disabled}
            placeholder={placeholder}
            rows={1}
            className={`${className} resize-none overflow-hidden`}
        />
    );
};

// Compute total estimated cost for a day's items
const getDayTotal = (items = []) =>
    items.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);

const formatAmount = (n) =>
    n === 0 ? null : new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(n);

const hasValidLocation = (loc) => {
    if (!loc) return false;
    const lat = Number(loc.lat);
    const lon = Number(loc.lon ?? loc.lng);
    return Number.isFinite(lat) && Number.isFinite(lon) && (lat !== 0 || lon !== 0);
};

const formatShortDate = (iso) => {
    if (!iso) return null;
    const d = new Date(`${iso}T00:00:00`);
    return isNaN(d.getTime()) ? iso : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};
import { motion, AnimatePresence } from 'motion/react';
import { CATEGORIES } from '../constants';
import { useProfile } from '../context/ProfileContext';
import { mapCategoryAndFallback } from '../utils/intelligence';

import { collection, addDoc, updateDoc, setDoc, deleteDoc, doc } from "firebase/firestore";
import { db } from '../firebase';
import { appId } from '../constants';
import { useConfirm } from '../context/ConfirmContext';

// Shimmer animation keyframe is defined in index.css as @keyframes shimmer
// We rely on the 'animate-pulse' Tailwind class for the skeleton cards here.

const Planner = ({
    days,
    setDays,
    user,
    tripId,
    collaborators = [],
    isLoading = false,
    isCompleted = false,
    travelers = [],
    currencyCode = 'INR',
    onOpenLocationOnMap = null,
    externalSelectedDayId = null,
    clearExternalSelectedDayId = null,
    tripWeather = null,
}) => {
    const { profile } = useProfile();
    const confirm = useConfirm();
    const symbol = getCurrencySymbol(currencyCode || profile?.behavior?.defaultCurrency || 'INR');
    const [expandedDay, setExpandedDay] = useState(days[0]?.id || null);
    const [editingItemId, setEditingItemId] = useState(null);
    const [locationSearch, setLocationSearch] = useState({ isOpen: false, dayId: null, itemId: null });
    const [searchQuery, setSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState([]);
    const [isSearching, setIsSearching] = useState(false);

    // Keep expandedDay in sync when days list changes (e.g. after regeneration)
    useEffect(() => {
        if (days.length > 0 && !days.find(d => d.id === expandedDay)) {
            setExpandedDay(days[0]?.id || null);
        }
    }, [days]);

    // Handle external day selection (e.g. jumping from Map tab)
    useEffect(() => {
        if (externalSelectedDayId) {
            const match = days.find(d => String(d.id) === String(externalSelectedDayId));
            if (match) setExpandedDay(match.id);
            if (clearExternalSelectedDayId) clearExternalSelectedDayId();
        }
    }, [externalSelectedDayId, days, clearExternalSelectedDayId]);

    const logActivity = async (message, type = 'update') => {
        if (!user || !tripId) return;
        try {
            await addDoc(collection(db, 'artifacts', appId, 'trips', tripId, 'activities'), {
                text: message,
                type,
                timestamp: Date.now(),
                performedBy: user.uid,
                userName: user.displayName || 'Traveler',
                collaborators: collaborators
            });
        } catch (error) {
            console.error("Failed to log activity:", error);
        }
    };

    // Debounced Search Effect
    useEffect(() => {
        const timer = setTimeout(async () => {
            if (!searchQuery.trim()) {
                setSearchResults([]);
                return;
            }

            setIsSearching(true);
            try {
                let mapped = [];
                try {
                    const response = await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(searchQuery)}&limit=5`);
                    if (response.ok) {
                        const data = await response.json();
                        if (data?.features?.length) {
                            mapped = data.features.map(feature => {
                                const props = feature.properties;
                                const [lon, lat] = feature.geometry.coordinates;

                                let name = props.name;
                                if (!name && props.street) {
                                    name = props.housenumber ? `${props.housenumber} ${props.street}` : props.street;
                                }

                                const nameParts = [];
                                if (name) nameParts.push(name);
                                const cityOrTown = props.city || props.town || props.village;
                                if (cityOrTown && cityOrTown !== name) nameParts.push(cityOrTown);
                                if (props.state && props.state !== name && props.state !== cityOrTown) nameParts.push(props.state);
                                if (props.country && props.country !== name) nameParts.push(props.country);

                                return {
                                    display_name: nameParts.join(', ') || searchQuery,
                                    lat: String(lat),
                                    lon: String(lon)
                                };
                            });
                        }
                    }
                } catch {
                    // Fall back to Nominatim
                }

                if (mapped.length === 0) {
                    const nomRes = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchQuery)}&limit=5`);
                    if (nomRes.ok) {
                        const nomData = await nomRes.json();
                        if (Array.isArray(nomData)) {
                            mapped = nomData.map(item => ({
                                display_name: item.display_name,
                                lat: String(item.lat),
                                lon: String(item.lon)
                            }));
                        }
                    }
                }

                setSearchResults(mapped);
            } catch (error) {
                console.error("Search error:", error);
                setSearchResults([]);
            } finally {
                setIsSearching(false);
            }
        }, 500); // 500ms debounce

        return () => clearTimeout(timer);
    }, [searchQuery]);

    const selectLocation = (loc) => {
        updateItem(locationSearch.dayId, locationSearch.itemId, 'location', {
            name: loc.display_name.split(',')[0],
            address: loc.display_name,
            lat: parseFloat(loc.lat),
            lon: parseFloat(loc.lon)
        });
        setLocationSearch({ isOpen: false, dayId: null, itemId: null });
        setSearchQuery('');
        setSearchResults([]);
    };

    const addDay = async () => {
        const newDay = {
            id: Date.now(),
            date: '',
            dayName: `Day ${days.length + 1}`,
            items: []
        };
        try {
            await setDoc(doc(db, 'artifacts', appId, 'trips', tripId, 'days', String(newDay.id)), newDay);
            await updateDoc(doc(db, 'artifacts', appId, 'trips', tripId), { dayCount: days.length + 1 });
            setExpandedDay(newDay.id);
            logActivity(`added a new day: ${newDay.dayName}`, 'add');
        } catch (error) {
            console.error("Error adding day:", error);
        }
    };

    const openDeleteDayModal = (dayId) => {
        confirm({
            title: 'Delete Day?',
            message: 'Are you sure you want to delete this day? All activities within it will be lost.',
            confirmLabel: 'Delete',
            isDestructive: true,
            onConfirm: () => handleDeleteDay(dayId)
        });
    };

    const openDeleteItemModal = (dayId, itemId) => {
        confirm({
            title: 'Delete Activity?',
            message: 'Are you sure you want to delete this activity?',
            confirmLabel: 'Delete',
            isDestructive: true,
            onConfirm: () => handleDeleteItem(dayId, itemId)
        });
    };

    const handleDeleteDay = async (dayId) => {
        await deleteDoc(doc(db, 'artifacts', appId, 'trips', tripId, 'days', String(dayId)));
        await updateDoc(doc(db, 'artifacts', appId, 'trips', tripId), { dayCount: Math.max(0, days.length - 1) });
        if (expandedDay === dayId) setExpandedDay(days[0]?.id || null);
        logActivity(`deleted a day`, 'delete');
    };

    const handleDeleteItem = async (dayId, itemId) => {
        const day = days.find(d => d.id === dayId);
        if (!day) return;

        const updatedItems = day.items.filter(item => item.id !== itemId);
        const dayRef = doc(db, 'artifacts', appId, 'trips', tripId, 'days', String(dayId));
        await updateDoc(dayRef, { items: updatedItems });
        logActivity(`removed an activity`, 'delete');
    };

    const sortItems = (items) => {
        return [...items].sort((a, b) => a.time.localeCompare(b.time));
    };

    const addItem = async (dayId) => {
        const day = days.find(d => d.id === dayId);
        if (!day) return;

        let newItemTime;
        // Use Profile Preference for Day Start Time if it's the first item
        if (day.items.length === 0 && profile?.preferences?.dayStartTime) {
            newItemTime = profile.preferences.dayStartTime;
        } else {
            const now = new Date();
            newItemTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
        }

        const newItem = {
            id: crypto.randomUUID(),
            name: '',
            amount: '',
            isEstimate: false,
            category: 'Misc',
            time: newItemTime,
            notes: '',
            location: null
        };

        const updatedItems = sortItems([...day.items, newItem]);

        try {
            const dayRef = doc(db, 'artifacts', appId, 'trips', tripId, 'days', String(dayId));
            await updateDoc(dayRef, { items: updatedItems });
            setEditingItemId(newItem.id);
            logActivity(`added an activity`, 'add');
        } catch (error) {
            console.error("Error adding item:", error);
        }
    };

    const updateItem = async (dayId, itemId, field, value) => {
        const day = days.find(d => d.id === dayId);
        if (!day) return;

        const updatedItems = day.items.map(item => {
            if (item.id === itemId) {
                const updated = { ...item, [field]: value };
                if (field === 'name') {
                    const mappedCategory = mapCategoryAndFallback(value, null);
                    if (mappedCategory !== 'Misc' || item.category === 'Misc') {
                        updated.category = mappedCategory;
                    }
                }
                // When a user manually edits the amount, clear the isEstimate flag
                if (field === 'amount') {
                    updated.isEstimate = false;
                }
                return updated;
            }
            return item;
        });

        const finalItems = field === 'time' ? sortItems(updatedItems) : updatedItems;

        try {
            const dayRef = doc(db, 'artifacts', appId, 'trips', tripId, 'days', String(dayId));
            await updateDoc(dayRef, { items: finalItems });
        } catch (error) {
            console.error("Error updating item:", error);
        }
    };

    const updateDay = async (dayId, field, value) => {
        try {
            const dayRef = doc(db, 'artifacts', appId, 'trips', tripId, 'days', String(dayId));
            await updateDoc(dayRef, { [field]: value });
        } catch (error) {
            console.error("Error updating day:", error);
        }
    };

    // Loading skeleton — shown while initial data loads
    if (isLoading) {
        return (
            <div className="max-w-md mx-auto space-y-4 text-left">
                <div className="flex gap-2 overflow-x-hidden">
                    {[1, 2, 3].map(i => (
                        <div key={i} className="h-11 w-20 bg-surface-soft border border-line rounded-full animate-pulse shrink-0" />
                    ))}
                </div>
                <div className="divide-y divide-line border-y border-line">
                    {[1, 2, 3].map(i => (
                        <div key={i} className="py-4 space-y-2">
                            <div className="h-3 w-24 bg-surface-soft rounded animate-pulse" />
                            <div className="h-5 w-3/4 bg-surface-soft rounded animate-pulse" />
                            <div className="h-3.5 w-1/2 bg-surface-soft rounded animate-pulse" />
                        </div>
                    ))}
                </div>
                <p className="text-xs text-ink-muted font-medium">Loading itinerary...</p>
            </div>
        );
    }

    return (
        <div className="max-w-md mx-auto relative overflow-x-hidden text-left">

            {days.length === 0 ? (
                <div className="text-left py-8 border-y border-line">
                    <p className="text-[11px] font-medium uppercase tracking-wider text-ink-muted mb-1">Itinerary</p>
                    <h3 className="text-lg font-bold text-ink tracking-tight mb-1">Your itinerary is empty</h3>
                    <p className="text-sm text-ink-muted mb-4">Start planning your adventure by adding days.</p>
                    {!isCompleted && (
                        <button onClick={addDay} className="btn-primary min-h-11 px-5 py-2.5 rounded-lg text-sm inline-flex items-center gap-2">
                            <Plus size={16} strokeWidth={1.75} /> <span>Add First Day</span>
                        </button>
                    )}
                </div>
            ) : (
                <div className="space-y-4">
                    {/* Horizontal Swipeable Day Pills */}
                    <div className="flex overflow-x-auto flex-nowrap gap-2 pb-1 scrollbar-hide">
                        {days.map((day, index) => {
                            const dateLabel = formatShortDate(day.date);
                            const count = day.items?.length || 0;
                            const isActive = expandedDay === day.id;
                            return (
                                <button
                                    key={day.id}
                                    onClick={() => { setExpandedDay(day.id); setEditingItemId(null); }}
                                    className={`min-h-11 px-3.5 py-2 rounded-full whitespace-nowrap text-xs font-medium border flex-shrink-0 transition-colors inline-flex items-center gap-1.5 ${isActive
                                        ? 'bg-primary text-white border-primary'
                                        : 'bg-surface-soft text-ink-muted border-line hover:text-ink'
                                        }`}
                                >
                                    <span className="text-[11px] uppercase tracking-wider font-semibold tabular-nums">
                                        Day {index + 1}
                                    </span>
                                    {dateLabel && (
                                        <span className={`text-[11px] tabular-nums ${isActive ? 'text-white/80' : 'text-ink-muted'}`}>
                                            · {dateLabel}
                                        </span>
                                    )}
                                    {count > 0 && (
                                        <span className={`text-[10px] tabular-nums px-1.5 py-0.5 rounded-full ${isActive ? 'bg-white/20 text-white' : 'bg-surface text-ink border border-line'}`}>
                                            {count}
                                        </span>
                                    )}
                                </button>
                            );
                        })}
                        {!isCompleted && (
                            <button onClick={addDay} className="min-h-11 px-3.5 py-2 rounded-full border border-dashed border-primary text-primary-ink font-medium whitespace-nowrap flex-shrink-0 text-xs inline-flex items-center gap-1">
                                <Plus size={14} strokeWidth={1.75} /> Add Day
                            </button>
                        )}
                    </div>

                    {/* Active Day Content */}
                    <div className="min-w-0">
                        <AnimatePresence mode="wait">
                            {days.map((day, index) => (
                                (expandedDay === day.id) && (
                                    <motion.div
                                        key={day.id}
                                        initial={{ opacity: 0, y: 6 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, y: -6 }}
                                        transition={{ duration: 0.16, ease: 'easeOut' }}
                                        className="relative"
                                    >
                                        {/* Day Header */}
                                        <div className="pb-4 border-b border-line">
                                            <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
                                                <div className="flex items-center gap-2 flex-wrap">
                                                    <span className="bg-primary text-white px-2.5 py-1 rounded-full text-[11px] font-medium uppercase tracking-wider shrink-0 tabular-nums">
                                                        Day {index + 1}
                                                    </span>
                                                    <input
                                                        type="date"
                                                        value={day.date}
                                                        onChange={(e) => updateDay(day.id, 'date', e.target.value)}
                                                        disabled={isCompleted}
                                                        className={`bg-transparent border-none text-base sm:text-sm font-medium text-ink-muted p-0 focus:ring-0 tabular-nums ${isCompleted ? 'cursor-default' : 'cursor-pointer'}`}
                                                    />
                                                    {(() => {
                                                        const total = getDayTotal(day.items);
                                                        if (!total) return null;
                                                        return (
                                                            <span className="inline-flex items-center gap-1 bg-surface-soft border border-line text-ink px-2.5 py-1 rounded-full text-[11px] font-medium uppercase tracking-wider shrink-0 tabular-nums">
                                                                <span className="text-ink-muted">Planned Est.</span>
                                                                {symbol}{formatAmount(total)}
                                                            </span>
                                                        );
                                                    })()}
                                                </div>
                                                {!isCompleted && (
                                                    <div className="flex items-center gap-1 shrink-0">
                                                        <button
                                                            onClick={() => openDeleteDayModal(day.id)}
                                                            className="min-w-11 min-h-11 flex items-center justify-center text-ink-muted hover:text-danger-ink rounded-lg transition-colors"
                                                            title="Delete Day"
                                                        >
                                                            <Trash2 size={16} strokeWidth={1.75} />
                                                        </button>
                                                    </div>
                                                )}
                                            </div>
                                            {(() => {
                                                const itemCount = day.items?.length || 0;
                                                const pinnedCount = day.items?.filter(i => hasValidLocation(i.location)).length || 0;
                                                return (
                                                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-medium uppercase tracking-wider text-ink-muted tabular-nums">
                                                        <span>{itemCount} {itemCount === 1 ? 'activity' : 'activities'}</span>
                                                        {pinnedCount > 0 && <span>· {pinnedCount} pinned</span>}
                                                    </div>
                                                );
                                            })()}
                                            {(() => {
                                                const dayWeather = tripWeather?.byDayId?.[day.id];
                                                if (!dayWeather) return null;
                                                const tip = getDayWeatherTip(dayWeather);
                                                const uvRisk = dayWeather.uvMax !== null && dayWeather.uvMax !== undefined
                                                    ? getUvRisk(dayWeather.uvMax)
                                                    : null;
                                                const tempLabel = dayWeather.tempMin !== null && dayWeather.tempMax !== null
                                                    ? `${dayWeather.tempMin}°–${dayWeather.tempMax}°C`
                                                    : `${dayWeather.currentTemp}°C`;
                                                return (
                                                    <div className="mt-3 p-3 rounded-xl bg-surface border border-line space-y-1.5 text-left">
                                                        <div className="flex items-center justify-between gap-2 flex-wrap">
                                                            <div className="flex items-center gap-1.5 flex-wrap text-[11px] font-medium uppercase tracking-wider text-ink tabular-nums">
                                                                <WeatherIcon kind={dayWeather.kind} size={14} strokeWidth={1.75} className="text-primary-ink shrink-0" />
                                                                <span className="font-bold text-ink">{dayWeather.locationLabel}</span>
                                                                <span className="text-ink-muted">· {tempLabel} · {dayWeather.label}</span>
                                                                {dayWeather.precipProb !== null && dayWeather.precipProb !== undefined && (
                                                                    <span className="text-ink-muted">· {dayWeather.precipProb}% rain</span>
                                                                )}
                                                                {dayWeather.uvMax !== null && dayWeather.uvMax !== undefined && (
                                                                    <span className={uvRisk?.isHigh ? 'text-gold-ink font-semibold' : 'text-ink-muted'}>
                                                                        · UV {dayWeather.uvMax}
                                                                    </span>
                                                                )}
                                                            </div>
                                                            <span className="text-[10px] font-medium uppercase tracking-wider text-ink-muted bg-surface-soft border border-line px-2 py-0.5 rounded-full shrink-0">
                                                                {dayWeather.source === 'typical'
                                                                    ? 'Typical'
                                                                    : dayWeather.source === 'current'
                                                                        ? 'Current'
                                                                        : 'Forecast'}
                                                            </span>
                                                        </div>
                                                        {!isCompleted && tip && (
                                                            <div className="flex items-start gap-2 text-xs text-ink-muted leading-relaxed">
                                                                <Lightbulb size={13} strokeWidth={1.75} className="text-gold-ink shrink-0 mt-0.5" />
                                                                <span>{tip}</span>
                                                            </div>
                                                        )}
                                                    </div>
                                                );
                                            })()}
                                        </div>

                                        {/* Full-Bleed Itinerary Rows (1px bottom borders) */}
                                        <div className="divide-y divide-line border-b border-line">
                                            {day.items.length === 0 && (
                                                <div className="py-6 text-left">
                                                    <p className="text-sm font-medium text-ink">Nothing planned for Day {index + 1} yet</p>
                                                    <p className="text-xs text-ink-muted mt-0.5">Add an activity below to start planning this day.</p>
                                                </div>
                                            )}
                                            <AnimatePresence initial={false}>
                                                {day.items.map((item) => {
                                                    const isEditing = !isCompleted && editingItemId === item.id;
                                                    const activityName = (item.name || '').trim().toLowerCase();
                                                    const locationName = (item.location?.name || '').trim().toLowerCase();
                                                    const showLocationText = item.location &&
                                                        locationName &&
                                                        locationName !== activityName &&
                                                        !activityName.startsWith(locationName) &&
                                                        !locationName.startsWith(activityName);

                                                    const numericAmt = Number(item.amount) || 0;

                                                    return (
                                                        <motion.div
                                                            key={item.id}
                                                            layout
                                                            initial={{ opacity: 0, y: 6 }}
                                                            animate={{ opacity: 1, y: 0 }}
                                                            exit={{ opacity: 0 }}
                                                            transition={{ duration: 0.14 }}
                                                            className="py-4 text-left"
                                                        >
                                                            {isEditing ? (
                                                                <div className="space-y-3 bg-surface border border-line rounded-xl p-3.5">
                                                                    <div className="flex items-center justify-between gap-2">
                                                                        <div className="flex items-center gap-2 min-w-0 flex-wrap">
                                                                            <input
                                                                                type="time"
                                                                                value={item.time}
                                                                                onChange={(e) => updateItem(day.id, item.id, 'time', e.target.value)}
                                                                                className="text-base sm:text-xs font-medium text-ink bg-surface-soft border border-line rounded-lg px-2.5 py-1.5 min-h-11 tabular-nums outline-none focus:border-primary"
                                                                            />
                                                                            <select
                                                                                value={item.category}
                                                                                onChange={(e) => updateItem(day.id, item.id, 'category', e.target.value)}
                                                                                className="text-base sm:text-xs font-medium uppercase tracking-wider text-ink bg-surface-soft border border-line rounded-lg px-2.5 py-1.5 min-h-11 outline-none focus:border-primary"
                                                                            >
                                                                                {CATEGORIES.map(cat => (
                                                                                    <option key={cat.name} value={cat.name}>{cat.name}</option>
                                                                                ))}
                                                                            </select>
                                                                        </div>
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => setEditingItemId(null)}
                                                                            className="btn-primary min-h-11 px-3 py-1.5 rounded-lg text-xs inline-flex items-center gap-1 shrink-0"
                                                                        >
                                                                            <Check size={14} strokeWidth={2} /> Done
                                                                        </button>
                                                                    </div>

                                                                    <AutoTextarea
                                                                        value={item.name}
                                                                        onChange={(e) => updateItem(day.id, item.id, 'name', e.target.value)}
                                                                        placeholder="Activity name..."
                                                                        className="w-full font-bold text-ink bg-surface-soft/60 border border-line rounded-lg px-3 py-2 focus:bg-surface focus:border-primary outline-none text-base placeholder:text-ink-muted tracking-tight leading-snug"
                                                                    />

                                                                    <input
                                                                        type="text"
                                                                        value={item.notes}
                                                                        onChange={(e) => updateItem(day.id, item.id, 'notes', e.target.value)}
                                                                        placeholder="Notes, booking ref, ticket info..."
                                                                        className="w-full text-base sm:text-sm text-ink bg-surface-soft/60 border border-line rounded-lg px-3 py-2 min-h-11 focus:bg-surface focus:border-primary outline-none placeholder:text-ink-muted"
                                                                    />

                                                                    <div className="flex items-center justify-between gap-2 flex-wrap">
                                                                        <div className="rounded-lg px-2.5 py-1.5 flex items-center gap-1.5 border border-line bg-surface-soft min-h-11">
                                                                            <span className="text-[11px] font-medium text-ink-muted uppercase tracking-wider select-none">
                                                                                Planned Est.
                                                                            </span>
                                                                            <span className="text-sm font-semibold text-ink-muted">{symbol}</span>
                                                                            <input
                                                                                type="number"
                                                                                value={item.amount}
                                                                                onChange={(e) => updateItem(day.id, item.id, 'amount', e.target.value)}
                                                                                placeholder="0"
                                                                                className="bg-transparent border-none w-20 text-base sm:text-sm font-bold p-0 focus:ring-0 text-right text-ink tabular-nums outline-none"
                                                                            />
                                                                        </div>

                                                                        <div className="flex items-center gap-1.5">
                                                                            <button
                                                                                type="button"
                                                                                onClick={() => setLocationSearch({ isOpen: true, dayId: day.id, itemId: item.id })}
                                                                                className={`min-h-11 px-3 py-2 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${item.location ? 'bg-surface-soft border-primary text-primary-ink' : 'bg-surface-soft border-line text-ink'}`}
                                                                            >
                                                                                <MapPin size={14} strokeWidth={1.75} />
                                                                                <span>{item.location ? 'Change Pin' : 'Set Location'}</span>
                                                                            </button>
                                                                            {item.location && (
                                                                                <button
                                                                                    type="button"
                                                                                    onClick={() => updateItem(day.id, item.id, 'location', null)}
                                                                                    className="min-w-11 min-h-11 flex items-center justify-center rounded-lg border border-line text-ink-muted hover:text-danger-ink"
                                                                                    aria-label="Remove location"
                                                                                    title="Clear location"
                                                                                >
                                                                                    <X size={15} strokeWidth={1.75} />
                                                                                </button>
                                                                            )}
                                                                            <button
                                                                                type="button"
                                                                                onClick={() => openDeleteItemModal(day.id, item.id)}
                                                                                className="min-w-11 min-h-11 flex items-center justify-center rounded-lg border border-line text-ink-muted hover:text-danger-ink"
                                                                                aria-label="Delete activity"
                                                                                title="Delete activity"
                                                                            >
                                                                                <Trash2 size={15} strokeWidth={1.75} />
                                                                            </button>
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            ) : (
                                                                <div className="space-y-2">
                                                                    <div className="flex items-center justify-between gap-2">
                                                                        <div className="flex items-center gap-2 min-w-0 flex-wrap">
                                                                            <span className="text-xs font-semibold text-ink bg-surface-soft border border-line px-2 py-0.5 rounded-md tabular-nums">
                                                                                {item.time || '--:--'}
                                                                            </span>
                                                                            <span className="text-[11px] font-medium uppercase tracking-wider text-ink-muted">
                                                                                {item.category}
                                                                            </span>
                                                                        </div>
                                                                        <div className="flex items-center gap-1 shrink-0">
                                                                            {numericAmt > 0 && (
                                                                                <span className="text-xs font-bold text-ink tabular-nums">
                                                                                    <span className="text-[10px] font-medium text-ink-muted uppercase mr-1">Est.</span>
                                                                                    {symbol}{formatAmount(numericAmt)}
                                                                                </span>
                                                                            )}
                                                                            {!isCompleted && (
                                                                                <button
                                                                                    type="button"
                                                                                    onClick={() => setEditingItemId(item.id)}
                                                                                    className="min-w-11 min-h-11 -mr-2 flex items-center justify-center rounded-lg text-ink-muted hover:text-ink transition-colors"
                                                                                    aria-label="Edit activity"
                                                                                    title="Edit activity"
                                                                                >
                                                                                    <Pencil size={15} strokeWidth={1.75} />
                                                                                </button>
                                                                            )}
                                                                        </div>
                                                                    </div>

                                                                    <div
                                                                        onClick={() => { if (!isCompleted) setEditingItemId(item.id); }}
                                                                        className={!isCompleted ? 'cursor-pointer' : ''}
                                                                    >
                                                                        <p className="font-bold text-ink text-base tracking-tight leading-snug">
                                                                            {item.name || <span className="text-ink-muted font-normal italic">Untitled activity — tap to edit</span>}
                                                                        </p>
                                                                    </div>

                                                                    {item.notes && (
                                                                        <p className="text-sm text-ink-muted leading-relaxed">
                                                                            {item.notes}
                                                                        </p>
                                                                    )}

                                                                    {item.category === 'Food' && travelers.some(t => t.dietaryPreferences?.trim()) && (
                                                                        <div className="flex flex-wrap gap-1.5 pt-0.5">
                                                                            {travelers
                                                                                .filter(t => t.dietaryPreferences?.trim())
                                                                                .map(t => (
                                                                                    <span
                                                                                        key={t.id}
                                                                                        title={`${t.name}: ${t.dietaryPreferences}`}
                                                                                        className="text-[11px] uppercase tracking-wider font-medium px-2 py-0.5 rounded bg-surface-soft border border-line text-ink-muted"
                                                                                    >
                                                                                        {t.name?.split(' ')[0]}: {t.dietaryPreferences}
                                                                                    </span>
                                                                                ))
                                                                            }
                                                                        </div>
                                                                    )}

                                                                    {(hasValidLocation(item.location) || !isCompleted) && (
                                                                        <div className="flex items-center flex-wrap gap-2 pt-0.5">
                                                                            {hasValidLocation(item.location) ? (
                                                                                <button
                                                                                    type="button"
                                                                                    onClick={() => onOpenLocationOnMap && onOpenLocationOnMap(item.location, day.id)}
                                                                                    className="min-h-9 inline-flex items-center gap-1.5 text-xs font-medium text-primary-ink bg-surface-soft border border-line hover:border-primary px-2.5 py-1 rounded-lg max-w-full transition-colors"
                                                                                >
                                                                                    <MapPin size={12} strokeWidth={1.75} className="shrink-0" />
                                                                                    <span className="truncate max-w-[200px]">
                                                                                        {showLocationText ? item.location.name : 'View on Map'}
                                                                                    </span>
                                                                                </button>
                                                                            ) : (
                                                                                <button
                                                                                    type="button"
                                                                                    onClick={() => setLocationSearch({ isOpen: true, dayId: day.id, itemId: item.id })}
                                                                                    className="min-h-9 inline-flex items-center gap-1 text-xs font-medium text-ink-muted hover:text-ink px-2 py-1 rounded-lg border border-dashed border-line"
                                                                                >
                                                                                    <MapPin size={12} strokeWidth={1.75} />
                                                                                    <span>Pin place</span>
                                                                                </button>
                                                                            )}
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            )}
                                                        </motion.div>
                                                    );
                                                })}
                                            </AnimatePresence>

                                            {!isCompleted && (
                                                <button
                                                    onClick={() => addItem(day.id)}
                                                    className="w-full min-h-11 py-3.5 text-primary-ink hover:bg-surface-soft/50 transition-colors font-semibold flex items-center gap-2 text-sm text-left"
                                                >
                                                    <Plus size={16} strokeWidth={1.75} />
                                                    <span>Add New Activity</span>
                                                </button>
                                            )}
                                        </div>
                                    </motion.div>
                                )
                            ))}
                        </AnimatePresence>
                    </div>
                </div>
            )}

            {/* Location Search Bottom Sheet */}
            <AnimatePresence>
                {locationSearch.isOpen && (
                    <div className="fixed inset-0 z-50 flex items-end justify-center p-0 bg-black/40">
                        <motion.div
                            initial={{ y: '100%' }}
                            animate={{ y: 0 }}
                            exit={{ y: '100%' }}
                            transition={{ duration: 0.2, ease: 'easeOut' }}
                            className="bg-surface rounded-t-2xl border-t border-x border-line w-full max-w-md overflow-hidden pb-[env(safe-area-inset-bottom)] text-left"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <div className="px-4 py-3 border-b border-line flex items-center justify-between">
                                <h3 className="font-bold text-base text-ink tracking-tight">Search Location</h3>
                                <button
                                    onClick={() => setLocationSearch({ isOpen: false, dayId: null, itemId: null })}
                                    className="min-w-11 min-h-11 -mr-2 flex items-center justify-center rounded-lg text-ink-muted hover:text-ink transition-colors"
                                    aria-label="Close search"
                                >
                                    <X size={20} strokeWidth={1.75} />
                                </button>
                            </div>
                            <div className="p-4">
                                <div className="relative mb-3">
                                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted" size={18} strokeWidth={1.75} />
                                    <input
                                        type="text"
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                        placeholder="Search for a place..."
                                        className="w-full min-h-11 pl-10 pr-12 py-2.5 bg-surface-soft border border-line focus:bg-surface focus:border-primary rounded-lg transition-colors outline-none text-base font-medium text-ink placeholder:text-ink-muted"
                                        autoFocus
                                    />
                                    <div className="absolute right-1 top-1/2 -translate-y-1/2 text-ink-muted">
                                        {isSearching ? (
                                            <Loader2 className="animate-spin text-primary-ink mr-2" size={18} strokeWidth={1.75} />
                                        ) : searchQuery ? (
                                            <button onClick={() => { setSearchQuery(''); setSearchResults([]); }} className="min-w-11 min-h-11 flex items-center justify-center hover:text-ink" aria-label="Clear search">
                                                <X size={16} strokeWidth={1.75} />
                                            </button>
                                        ) : null}
                                    </div>
                                </div>

                                <div className="max-h-[300px] overflow-y-auto divide-y divide-line">
                                    {searchResults.length > 0 ? (
                                        searchResults.map((result, idx) => (
                                            <button
                                                key={idx}
                                                onClick={() => selectLocation(result)}
                                                className="w-full min-h-11 text-left py-3 hover:bg-app transition-colors flex items-start gap-3"
                                            >
                                                <div className="p-2 bg-surface-soft text-primary-ink rounded-lg mt-0.5 shrink-0">
                                                    <MapPin size={16} strokeWidth={1.75} />
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <p className="font-semibold text-ink text-sm truncate">{result.display_name.split(',')[0]}</p>
                                                    <p className="text-xs text-ink-muted line-clamp-2 leading-relaxed">{result.display_name}</p>
                                                </div>
                                            </button>
                                        ))
                                    ) : (
                                        !isSearching && searchQuery && (
                                            <div className="py-6 text-left">
                                                <p className="text-ink text-sm font-medium">No locations found</p>
                                                <p className="text-xs text-ink-muted">Try a different search term</p>
                                            </div>
                                        )
                                    )}
                                </div>
                            </div>
                            <div className="px-4 py-2.5 border-t border-line text-left text-[11px] font-medium text-ink-muted uppercase tracking-wider">
                                Powered by OpenStreetMap
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default Planner;
