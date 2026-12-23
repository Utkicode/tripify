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
    teal: 'bg-secondary-soft text-secondary-ink',
    amber: 'bg-gold-soft text-gold-ink',
    navy: 'bg-primary-soft text-primary-ink',
    muted: 'bg-surface-muted text-ink-muted'
};

const TripCard = ({ trip, status, defaultCurrency, setCurrentTripId, deleteTrip }) => {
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
        <motion.article
            key={trip.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            layout
            exit={{ opacity: 0, transition: { duration: 0.14 } }}
            onClick={() => setCurrentTripId(trip.id)}
            className={`group bg-surface border border-line rounded-2xl overflow-hidden cursor-pointer hover:border-line-strong transition-colors flex flex-col text-left ${
                isCompleted ? 'opacity-90 hover:opacity-100' : ''
            }`}
        >
            {/* Cover Photo */}
            <div className="h-36 w-full bg-surface-soft relative overflow-hidden">
                {isBlank ? (
                    <div className="w-full h-full flex flex-col items-center justify-center gap-1.5 text-ink-muted">
                        <AlertTriangle size={22} strokeWidth={1.75} />
                        <span className="text-[11px] font-medium">Destination TBD</span>
                    </div>
                ) : (trip.imageUrl || trip.destination) ? (
                    <LazyImage
                        src={getImageUrl(
                            trip.imageUrl ||
                                `/media/destination?q=${encodeURIComponent(
                                    trip.destination.replace(/\s*\([^)]*\)\s*$/, '').trim()
                                )}`
                        )}
                        alt={trip.destination || trip.tripName || 'Trip destination'}
                        className={`w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300 ${
                            isCompleted ? 'grayscale-[25%]' : ''
                        }`}
                    />
                ) : null}

                <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent pointer-events-none" />

                <span
                    className={`absolute top-2.5 left-2.5 text-[10px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full tabular-nums ${
                        TONE_CLASSES[timing.tone] || TONE_CLASSES.muted
                    }`}
                >
                    {timing.label}
                </span>

                <button
                    type="button"
                    onClick={(e) => deleteTrip(e, trip.id, trip.tripName)}
                    className="absolute top-2 right-2 w-8 h-8 rounded-full bg-surface/90 backdrop-blur-sm border border-line text-ink-muted hover:text-danger-ink flex items-center justify-center transition-colors"
                    title="Delete Trip"
                    aria-label="Delete Trip"
                >
                    <Trash2 size={14} strokeWidth={1.85} />
                </button>
            </div>

            {/* Details */}
            <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                <div className="min-w-0 space-y-1">
                    <h3
                        className={`font-bold text-base leading-snug truncate tracking-tight ${
                            isBlank ? 'text-ink-muted italic' : 'text-ink'
                        }`}
                        title={trip.tripName}
                    >
                        {isBlank ? 'Untitled Trip' : trip.tripName}
                    </h3>

                    <p className="text-[11px] font-medium text-ink-muted flex items-center gap-1.5 truncate tabular-nums">
                        <MapPin size={12} strokeWidth={1.75} className="text-primary-ink shrink-0" />
                        <span className="truncate">{trip.destination || 'Destination TBD'}</span>
                    </p>

                    <div className="flex items-center flex-wrap gap-x-3 gap-y-1 pt-0.5 text-xs text-ink-muted font-mono tabular-nums">
                        <span>{timing.dateRange}</span>
                        <span className="inline-flex items-center gap-1">
                            <Clock size={12} strokeWidth={1.75} /> {trip.dayCount || 0}d
                        </span>
                        <span className="inline-flex items-center gap-1">
                            <Users size={12} strokeWidth={1.75} /> {trip.travelerCount || 1}
                        </span>
                    </div>
                </div>

                {/* Budget Progress Footer */}
                <div className="space-y-1.5 pt-3 border-t border-line">
                    <div className="flex items-baseline justify-between gap-2 text-xs font-mono tabular-nums">
                        <span className="text-[10px] font-sans font-semibold uppercase tracking-wider text-ink-muted">
                            {showBudgetOnly ? 'Budget' : 'Spent'}
                        </span>
                        <div className="text-right">
                            <span className={`font-bold text-sm ${isOverBudget ? 'text-danger-ink' : 'text-ink'}`}>
                                {symbol}{(showBudgetOnly ? budget : spent).toLocaleString()}
                            </span>
                            {budget > 0 && !showBudgetOnly && (
                                <span className="text-[11px] text-ink-muted ml-1">
                                    / {symbol}{budget.toLocaleString()}
                                </span>
                            )}
                        </div>
                    </div>
                    {budget > 0 && (
                        <div className="h-2 w-full bg-surface-muted rounded-full overflow-hidden">
                            <div
                                className={`h-full rounded-full transition-all duration-300 ${
                                    isOverBudget ? 'bg-danger' : isCompleted ? 'bg-success' : 'bg-primary'
                                }`}
                                style={{ width: `${showBudgetOnly ? 0 : budgetPct}%` }}
                            />
                        </div>
                    )}
                </div>
            </div>
        </motion.article>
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
    <section className="space-y-3" aria-label={title}>
        <div className="flex items-center gap-2.5 min-w-0">
            <div className={`w-8 h-8 rounded-xl border border-line bg-surface flex items-center justify-center shrink-0 ${accentClass}`}>
                <Icon size={15} strokeWidth={2} />
            </div>
            <div className="min-w-0">
                <div className="flex items-center gap-2">
                    <h2 className="text-sm sm:text-base font-bold text-ink tracking-tight">{title}</h2>
                    <span className="text-[11px] font-mono font-semibold px-2 py-0.5 rounded-full bg-surface border border-line text-ink-muted tabular-nums">
                        {trips.length}
                    </span>
                </div>
                <p className="text-[11px] text-ink-muted truncate">{subtitle}</p>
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
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <AnimatePresence mode="popLayout">
                    {trips.map((trip) => (
                        <TripCard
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
    const [sectionFilter, setSectionFilter] = useState('all');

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
        <div className="w-full space-y-6 pb-4 overflow-x-hidden text-left">
            {!limit && (
                <header className="space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                        <div className="text-left min-w-0">
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted mb-0.5">
                                Your Collection
                            </p>
                            <h1 className="text-2xl sm:text-3xl font-bold text-ink tracking-tight leading-tight">
                                My Trips
                            </h1>
                            <p className="text-xs font-mono text-ink-muted mt-1 tabular-nums">
                                {totalVisible} {totalVisible === 1 ? 'trip' : 'trips'} · {active.length} active · {upcoming.length} upcoming · {completed.length} completed
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={createNewTrip}
                            className="btn-primary min-h-11 px-5 text-sm shrink-0 self-start sm:self-auto"
                        >
                            <Plus size={16} strokeWidth={2} />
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
                                    className={`min-h-10 px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border transition-colors shrink-0 inline-flex items-center gap-1.5 tabular-nums ${
                                        sectionFilter === tab.id
                                            ? 'bg-primary text-white border-primary'
                                            : 'bg-surface text-ink-muted border-line hover:text-ink'
                                    }`}
                                >
                                    <span>{tab.label}</span>
                                    <span
                                        className={`text-[10px] font-mono px-1.5 py-0.5 rounded-full ${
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
                    className="bg-surface border border-dashed border-line rounded-2xl p-8 text-center space-y-3"
                >
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                        Empty Collection
                    </p>
                    <h3 className="text-lg font-bold text-ink">No trips found</h3>
                    <p className="text-sm text-ink-muted max-w-sm mx-auto">
                        Start planning your next journey today.
                    </p>
                    <button
                        type="button"
                        onClick={createNewTrip}
                        className="btn-primary min-h-11 px-6 text-sm"
                    >
                        <span>Create Your First Trip</span>
                        <ArrowRight size={15} strokeWidth={2} />
                    </button>
                </motion.div>
            ) : (
                <div className="space-y-7">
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

                    {(sectionFilter === 'all' || sectionFilter === 'completed') && (
                        <TripSection
                            title="Completed Trips"
                            subtitle="Finished and settled journeys"
                            icon={CheckCircle2}
                            accentClass="text-success"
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
                            type="button"
                            onClick={createNewTrip}
                            className="w-full min-h-14 py-4 px-5 bg-surface border border-dashed border-line rounded-2xl flex items-center justify-between text-left text-primary-ink hover:border-primary transition-colors"
                        >
                            <span className="inline-flex items-center gap-3 text-sm font-semibold">
                                <span className="w-9 h-9 rounded-full bg-primary-soft flex items-center justify-center">
                                    <Plus size={16} strokeWidth={2} />
                                </span>
                                Plan a New Adventure
                            </span>
                            <ArrowRight size={16} strokeWidth={2} />
                        </button>
                    )}
                </div>
            )}
        </div>
    );
};

export default TripList;
