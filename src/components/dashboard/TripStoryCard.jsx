import React from 'react';
import { Calendar, Users, ArrowRight } from 'lucide-react';
import { getCurrencySymbol } from '../../utils/currency';
import { getImageUrl } from '../../services/plannerService';
import { classifyTripStatus, getTripTimingMeta } from '../../utils/tripStatus';
import LazyImage from '../ui/LazyImage';

const TONE_CLASSES = {
    teal: 'bg-secondary-soft text-secondary-ink',
    amber: 'bg-gold-soft text-gold-ink',
    navy: 'bg-primary-soft text-primary-ink',
    muted: 'bg-surface-muted text-ink-muted'
};

const TripStoryCard = ({ trip, onClick }) => {
    const status = classifyTripStatus(trip);
    const timing = getTripTimingMeta(trip, status);
    const symbol = getCurrencySymbol(trip.currency || 'INR');
    const spent = Number(trip.totalCost || 0);
    const budget = Number(trip.budget || 0);
    const pct = budget > 0 ? Math.min(100, Math.round((spent / budget) * 100)) : 0;
    const isOver = budget > 0 && spent > budget;

    return (
        <button
            type="button"
            onClick={() => onClick(trip.id)}
            className="w-full bg-surface border border-line rounded-2xl overflow-hidden text-left hover:border-line-strong transition-colors group flex flex-col"
        >
            {/* Cover Banner */}
            <div className="h-28 sm:h-32 w-full bg-surface-soft relative overflow-hidden">
                {(trip.imageUrl || trip.destination) && (
                    <LazyImage
                        src={getImageUrl(
                            trip.imageUrl ||
                                `/media/destination?q=${encodeURIComponent(
                                    trip.destination.replace(/\s*\([^)]*\)\s*$/, '').trim()
                                )}`
                        )}
                        alt={trip.destination || trip.tripName || 'Trip destination'}
                        className={`w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300 ${
                            status === 'completed' ? 'grayscale-[25%]' : ''
                        }`}
                    />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
                <span
                    className={`absolute top-2.5 right-2.5 text-[10px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full tabular-nums ${
                        TONE_CLASSES[timing.tone] || TONE_CLASSES.muted
                    }`}
                >
                    {timing.label}
                </span>
            </div>

            {/* Body */}
            <div className="p-3.5 sm:p-4 flex-1 flex flex-col justify-between gap-3 w-full">
                <div className="min-w-0">
                    <div className="flex items-start justify-between gap-2">
                        <h3 className="font-bold text-sm sm:text-base text-ink truncate tracking-tight">
                            {trip.destination || trip.tripName || 'Untitled Trip'}
                        </h3>
                        <ArrowRight size={15} strokeWidth={1.85} className="text-ink-muted group-hover:text-primary-ink group-hover:translate-x-0.5 transition-all shrink-0 mt-0.5" />
                    </div>
                    <p className="text-[11px] font-mono text-ink-muted mt-0.5 truncate tabular-nums">
                        {timing.dateRange}
                    </p>
                    <div className="flex items-center gap-3 mt-1.5 text-xs text-ink-muted tabular-nums">
                        <span className="inline-flex items-center gap-1">
                            <Calendar size={12} strokeWidth={1.75} /> {trip.dayCount || 0}d
                        </span>
                        <span className="inline-flex items-center gap-1">
                            <Users size={12} strokeWidth={1.75} /> {trip.travelerCount || 1}
                        </span>
                    </div>
                </div>

                <div className="space-y-1.5 pt-2.5 border-t border-line">
                    <div className="flex items-baseline justify-between gap-2 text-xs font-mono tabular-nums">
                        <span className={`font-bold ${isOver ? 'text-danger-ink' : 'text-ink'}`}>
                            {symbol}{spent.toLocaleString()}
                        </span>
                        {budget > 0 && (
                            <span className="text-[11px] text-ink-muted">
                                of {symbol}{budget.toLocaleString()}
                            </span>
                        )}
                    </div>
                    {budget > 0 && (
                        <div className="h-1.5 w-full bg-surface-muted rounded-full overflow-hidden">
                            <div
                                className={`h-full rounded-full ${isOver ? 'bg-danger' : status === 'completed' ? 'bg-success' : 'bg-primary'}`}
                                style={{ width: `${pct}%` }}
                            />
                        </div>
                    )}
                </div>
            </div>
        </button>
    );
};

export default TripStoryCard;
