import React, { useMemo, useState } from 'react';
import {
    MapPin,
    Trash2,
    Clock,
    Users,
    Plus,
    ArrowRight,
    AlertTriangle,
    Calendar,
    CheckCircle2,
    Compass
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { getImageUrl } from '../services/plannerService';
import { getCurrencySymbol } from '../utils/currency';
import { useProfile } from '../context/ProfileContext';
import { getTripTimingMeta, partitionTrips } from '../utils/tripStatus';
import LazyImage from './ui/LazyImage';

const TONE_CLASSES = {
    teal: 'bg-primary/10 text-primary-ink border-primary/20',
    amber: 'bg-gold/10 text-gold-ink border-gold/25',
    navy: 'bg-[#0F172A]/5 text-ink border-line',
    muted: 'bg-surface-soft text-ink-muted border-line'
};

const TripRow = ({ trip, status, defaultCurrency, setCurrentTripId, deleteTrip }) => {
    const isUntitled = !trip.tripName || trip.tripName === 'New Trip';
    const hasNoDestination = !trip.destination;
    const isBlank = isUntitled && hasNoDestination;
    const isCompleted = status === 'completed';

    const timing = getTripTimingMeta(trip, status);
    const symbol = getCurrencySymbol(trip.currency || defaultCurrency || 'INR');
    const spent = Number(trip.totalCost || 0);
    const budget = Number(trip.budget || 0);
    const budgetPct = budget > 0 ? Math.min(100, Math.round((spent / budget) * 100)) : 0;
    const isOverBudget = budget > 0 && spent > budget;

    const showBudgetOnly = status === 'upcoming' && spent === 0 && budget > 0;

    return (
        <motion.div
            key={trip.id}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            layout
            exit={{ opacity: 0, transition: { duration: 0.14 } }}
            onClick={() => setCurrentTripId(trip.id)}
            className={`group py-3.5 px-3.5 flex items-center justify-between gap-3 cursor-pointer hover:bg-app transition-colors text-left ${
                isCompleted ? 'opacity-85 hover:opacity-100' : ''
            }`}
        >
            <div className="flex items-center gap-3 min-w-0 flex-1">
                {isBlank ? (
                    <div className="w-12 h-12 rounded-lg border border-dashed border-line bg-surface-soft flex items-center justify-center shrink-0">
                        <AlertTriangle size={16} strokeWidth={1.75} className="text-ink-muted" />
                    </div>
                ) : (
                    <div className="w-12 h-12 rounded-lg border border-line bg-surface-soft relative overflow-hidden shrink-0">
                        {(trip.imageUrl || trip.destination) && (
                            <LazyImage
                                src={getImageUrl(
                                    trip.imageUrl ||
                                        `/media/destination?q=${encodeURIComponent(
                                            trip.destination.replace(/\s*\([^)]*\)\s*$/, '').trim()
                                        )}`
                                )}
                                alt={trip.destination || trip.tripName || 'Trip destination'}
                                className={`absolute inset-0 w-full h-full object-cover ${isCompleted ? 'grayscale-[25%]' : ''}`}
                            />
                        )}
                    </div>
                )}

                <div className="min-w-0 flex-1 text-left">
                    <div className="flex items-center gap-1.5 flex-wrap">
                        <h3
                            className={`font-semibold text-sm leading-snug truncate tracking-tight ${
                                isBlank ? 'text-ink-muted italic' : 'text-ink'
                            }`}
                            title={trip.tripName}
                        >
                            {isBlank ? 'Untitled Trip' : trip.tripName}
                        </h3>
                        <span
                            className={`text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full border shrink-0 tabular-nums ${
                                TONE_CLASSES[timing.tone] || TONE_CLASSES.muted
                            }`}
                        >
                            {timing.label}
                        </span>
                    </div>

                    <p className="text-[11px] font-medium text-ink-muted mt-0.5 flex items-center gap-1.5 truncate tabular-nums">
                        <span className="inline-flex items-center gap-1 truncate uppercase tracking-wider">
                            <MapPin size={11} strokeWidth={1.75} className="text-primary-ink shrink-0" />
                            <span className="truncate">{trip.destination || 'Destination TBD'}</span>
                        </span>
                        <span className="text-[#CBD5E1]">·</span>
                        <span className="truncate">{timing.dateRange}</span>
                    </p>

                    <div className="flex items-center gap-3 mt-1 text-xs text-ink-muted tabular-nums">
                        <span className="inline-flex items-center gap-1">
                            <Clock size={12} strokeWidth={1.75} /> {trip.dayCount || 0}d
                        </span>
                        <span className="inline-flex items-center gap-1">
                            <Users size={12} strokeWidth={1.75} /> {trip.travelerCount || 1}
                        </span>
                        {budget > 0 && !showBudgetOnly && (
                            <span className={`text-[11px] font-medium ${isOverBudget ? 'text-danger-ink' : 'text-ink-muted'}`}>
                                {budgetPct}% of {symbol}{budget.toLocaleString()}
                            </span>
                        )}
                    </div>
                </div>
            </div>

            <div className="shrink-0 flex items-center gap-1">
                <div className="text-right">
                    <p className="text-[10px] font-medium uppercase tracking-wider text-ink-muted">
                        {showBudgetOnly ? 'Budget' : 'Spent'}
                    </p>
                    <p className={`text-sm font-bold tabular-nums tracking-tight ${isOverBudget ? 'text-danger-ink' : 'text-ink'}`}>
                        {symbol}{(showBudgetOnly ? budget : spent).toLocaleString()}
                    </p>
                </div>

                <button
                    onClick={(e) => deleteTrip(e, trip.id, trip.tripName)}
                    className="text-ink-muted hover:text-danger-ink min-w-11 min-h-11 flex items-center justify-center rounded-lg transition-colors shrink-0"
                    title="Delete Trip"
                    aria-label="Delete Trip"
                >
                    <Trash2 size={16} strokeWidth={1.75} />
                </button>
            </div>
        </motion.div>
    );
};

const TripSection = ({
    title,
    subtitle,
    icon: Icon,
    accentClass,
    trips,
    status,
    emptyText,
    emptyActionLabel,
    onEmptyAction,
    defaultCurrency,
    setCurrentTripId,
    deleteTrip
}) => (
    <section className="space-y-2.5" aria-label={title}>
        <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
                <div className={`w-7 h-7 rounded-lg border border-line bg-surface flex items-center justify-center shrink-0 ${accentClass}`}>
                    <Icon size={14} strokeWidth={2} />
                </div>
                <div className="min-w-0">
                    <div className="flex items-center gap-2">
                        <h2 className="text-sm font-bold text-ink tracking-tight">{title}</h2>
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-surface border border-line text-ink-muted tabular-nums">
                            {trips.length}
                        </span>
                    </div>
                    <p className="text-[11px] text-ink-muted truncate">{subtitle}</p>
                </div>
            </div>
        </div>

        {trips.length === 0 ? (
            <div className="bg-surface border border-dashed border-line rounded-2xl px-4 py-4 flex items-center justify-between gap-3">
                <p className="text-xs text-ink-muted">{emptyText}</p>
                {emptyActionLabel && onEmptyAction && (
                    <button
                        type="button"
                        onClick={onEmptyAction}
                        className="text-xs font-semibold text-primary-ink hover:underline shrink-0"
                    >
                        {emptyActionLabel}
                    </button>
                )}
            </div>
        ) : (
            <div className="bg-surface border border-line rounded-2xl divide-y divide-line overflow-hidden">
                <AnimatePresence mode="popLayout">
                    {trips.map((trip) => (
                        <TripRow
                            key={trip.id}
                            trip={trip}
                            status={status}
                            defaultCurrency={defaultCurrency}
                            setCurrentTripId={setCurrentTripId}
                            deleteTrip={deleteTrip}
                        />
                    ))}
                </AnimatePresence>
            </div>
        )}
    </section>
);

const TripList = ({ tripsList = [], setCurrentTripId, createNewTrip, deleteTrip, limit }) => {
    const { profile } = useProfile() || {};
    const defaultCurrency = profile?.behavior?.defaultCurrency || 'INR';
    const [sectionFilter, setSectionFilter] = useState('all'); // 'all' | 'active' | 'upcoming' | 'completed'

    const processedTrips = useMemo(() => {
        return tripsList.map((trip) => {
            const baseName = trip.tripName || trip.destination || 'Untitled Trip';
            if (baseName === 'Untitled Trip' || baseName === 'New Trip') return trip;

            const duplicates = tripsList.filter((t) => {
                const tName = t.tripName || t.destination || 'Untitled Trip';
                return tName.toLowerCase() === baseName.toLowerCase();
            });

            if (duplicates.length > 1) {
                const dateTag = trip.startDate
                    ? new Date(trip.startDate).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
                    : 'Draft';
                return {
                    ...trip,
                    tripName: trip.tripName ? `${trip.tripName} (${dateTag})` : trip.tripName,
                    destination: trip.destination ? `${trip.destination} (${dateTag})` : trip.destination
                };
            }
            return trip;
        });
    }, [tripsList]);

    const { active, upcoming, completed } = useMemo(
        () => partitionTrips(limit ? processedTrips.slice(0, limit) : processedTrips),
        [processedTrips, limit]
    );

    const totalVisible = active.length + upcoming.length + completed.length;

    const filterTabs = [
        { id: 'all', label: 'All', count: totalVisible },
        { id: 'active', label: 'Active', count: active.length },
        { id: 'upcoming', label: 'Upcoming', count: upcoming.length },
        { id: 'completed', label: 'Completed', count: completed.length }
    ];

    return (
        <div className="w-full space-y-5 pb-8 overflow-x-hidden text-left">
            {!limit && (
                <header className="space-y-4">
                    <div className="flex items-end justify-between gap-3">
                        <div className="text-left min-w-0">
                            <p className="text-[11px] font-medium uppercase tracking-wider text-ink-muted mb-0.5">
                                Your Collection
                            </p>
                            <h1 className="text-2xl font-bold text-ink tracking-tight leading-tight">
                                My Trips
                            </h1>
                            <p className="text-xs text-ink-muted mt-0.5 tabular-nums">
                                {totalVisible} {totalVisible === 1 ? 'trip' : 'trips'} · {active.length} active · {upcoming.length} upcoming · {completed.length} completed
                            </p>
                        </div>
                        <button
                            onClick={createNewTrip}
                            className="btn-primary min-h-11 px-4 py-2.5 rounded-lg flex items-center gap-1.5 shrink-0 text-sm"
                        >
                            <Plus size={16} strokeWidth={1.75} />
                            <span>New Trip</span>
                        </button>
                    </div>

                    {totalVisible > 0 && (
                        <div className="flex gap-2 overflow-x-auto flex-nowrap pb-0.5 scrollbar-hide">
                            {filterTabs.map((tab) => (
                                <button
                                    key={tab.id}
                                    type="button"
                                    onClick={() => setSectionFilter(tab.id)}
                                    className={`min-h-10 px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border transition-colors shrink-0 inline-flex items-center gap-1.5 tabular-nums ${
                                        sectionFilter === tab.id
                                            ? 'bg-primary text-white border-primary'
                                            : 'bg-surface text-ink-muted border-line hover:text-ink'
                                    }`}
                                >
                                    <span>{tab.label}</span>
                                    <span
                                        className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                                            sectionFilter === tab.id
                                                ? 'bg-white/20 text-white'
                                                : 'bg-surface-soft text-ink-muted'
                                        }`}
                                    >
                                        {tab.count}
                                    </span>
                                </button>
                            ))}
                        </div>
                    )}
                </header>
            )}

            {totalVisible === 0 ? (
                <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.16, ease: 'easeOut' }}
                    className="border-y border-line py-6 text-left"
                >
                    <p className="text-[11px] font-medium uppercase tracking-wider text-ink-muted mb-1">
                        Empty Collection
                    </p>
                    <h3 className="text-base font-bold text-ink mb-1">No trips found</h3>
                    <p className="text-sm text-ink-muted mb-4 leading-relaxed">
                        Start planning your next journey today.
                    </p>
                    <button
                        onClick={createNewTrip}
                        className="btn-primary min-h-11 px-5 py-2.5 rounded-lg text-sm inline-flex items-center gap-1.5"
                    >
                        Create Your First Trip <ArrowRight size={15} strokeWidth={1.75} />
                    </button>
                </motion.div>
            ) : (
                <div className="space-y-6">
                    {/* 1. Active Trips */}
                    {(sectionFilter === 'all' || sectionFilter === 'active') && (
                        <TripSection
                            title="Active Trips"
                            subtitle="Currently underway or open for tracking"
                            icon={Compass}
                            accentClass="text-primary-ink"
                            trips={active}
                            status="active"
                            emptyText="No active trips right now."
                            emptyActionLabel="Start a trip"
                            onEmptyAction={createNewTrip}
                            defaultCurrency={defaultCurrency}
                            setCurrentTripId={setCurrentTripId}
                            deleteTrip={deleteTrip}
                        />
                    )}

                    {/* 2. Upcoming Planned Trips */}
                    {(sectionFilter === 'all' || sectionFilter === 'upcoming') && (
                        <TripSection
                            title="Upcoming Planned"
                            subtitle="Scheduled adventures ahead"
                            icon={Calendar}
                            accentClass="text-gold-ink"
                            trips={upcoming}
                            status="upcoming"
                            emptyText="No upcoming trips scheduled yet."
                            emptyActionLabel="Plan one"
                            onEmptyAction={createNewTrip}
                            defaultCurrency={defaultCurrency}
                            setCurrentTripId={setCurrentTripId}
                            deleteTrip={deleteTrip}
                        />
                    )}

                    {/* 3. Completed Trips */}
                    {(sectionFilter === 'all' || sectionFilter === 'completed') && (
                        <TripSection
                            title="Completed Trips"
                            subtitle="Finished and settled journeys"
                            icon={CheckCircle2}
                            accentClass="text-ink-muted"
                            trips={completed}
                            status="completed"
                            emptyText="No completed trips yet."
                            defaultCurrency={defaultCurrency}
                            setCurrentTripId={setCurrentTripId}
                            deleteTrip={deleteTrip}
                        />
                    )}

                    {!limit && (
                        <button
                            onClick={createNewTrip}
                            className="w-full min-h-11 py-3.5 px-3.5 bg-surface border border-line rounded-2xl flex items-center justify-between text-left text-primary-ink hover:border-primary transition-colors"
                        >
                            <span className="inline-flex items-center gap-2.5 text-sm font-semibold">
                                <span className="w-9 h-9 rounded-lg border border-dashed border-primary flex items-center justify-center">
                                    <Plus size={16} strokeWidth={1.75} />
                                </span>
                                Plan a New Adventure
                            </span>
                            <ArrowRight size={15} strokeWidth={1.75} />
                        </button>
                    )}
                </div>
            )}
        </div>
    );
};

export default TripList;
