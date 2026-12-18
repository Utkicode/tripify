import React, { useMemo } from 'react';
import { Calendar, Users, ArrowRight } from 'lucide-react';
import { calculateTripReadiness } from '../../utils/intelligence';
import { getCurrencySymbol } from '../../utils/currency';
import { getImageUrl } from '../../services/plannerService';
import LazyImage from '../ui/LazyImage';

const TripStoryCard = ({ trip, onClick }) => {
    const readiness = useMemo(() => calculateTripReadiness(trip), [trip]);

    const statusColor = {
        'High': 'text-[#0B4F6C]',
        'Medium': 'text-[#475569]',
        'Low': 'text-[#DC2626]'
    }[readiness.level] || 'text-[#475569]';

    const symbol = getCurrencySymbol(trip.currency || 'INR');

    const formatDateRange = (start, end) => {
        if (!start) return '';
        try {
            const startDate = new Date(start);
            if (isNaN(startDate.getTime())) return '';

            const startFormat = startDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
            if (!end) return startFormat;

            const endDate = new Date(end);
            if (isNaN(endDate.getTime())) return startFormat;

            const endFormat = endDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
            return `${startFormat} – ${endFormat}`;
        } catch (e) {
            return '';
        }
    };

    const dateLabel = trip.startDate ? formatDateRange(trip.startDate, trip.endDate) : 'Dates TBD';

    return (
        <button
            type="button"
            onClick={() => onClick(trip.id)}
            className="w-full min-h-11 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-[#F1F5F9]/50 transition-colors group border-b border-[#E2E8F0] last:border-b-0"
        >
            <div className="flex items-center gap-3 min-w-0 flex-1">
                <div className="w-12 h-12 rounded-lg border border-[#E2E8F0] bg-[#F1F5F9] relative overflow-hidden shrink-0">
                    {(trip.imageUrl || trip.destination) && (
                        <LazyImage
                            src={getImageUrl(trip.imageUrl || `/media/destination?q=${encodeURIComponent(trip.destination.replace(/\s*\([^)]*\)\s*$/, '').trim())}`)}
                            alt={trip.destination || trip.tripName || 'Trip destination'}
                            className="absolute inset-0 w-full h-full object-cover"
                        />
                    )}
                </div>

                <div className="min-w-0 flex-1 text-left">
                    <div className="flex items-center gap-1.5">
                        <h3 className="font-semibold text-sm text-[#0F172A] truncate tracking-tight">
                            {trip.destination || trip.tripName || 'Untitled Trip'}
                        </h3>
                        {trip.isCompleted && (
                            <span className="text-[11px] font-medium uppercase tracking-wider text-[#0B4F6C] shrink-0">
                                · Done
                            </span>
                        )}
                    </div>

                    <p className="text-[11px] font-medium uppercase tracking-wider text-[#475569] mt-0.5 truncate tabular-nums">
                        {dateLabel} · <span className={trip.isCompleted ? 'text-[#0B4F6C]' : statusColor}>
                            {trip.isCompleted ? 'Settled' : readiness.level}
                        </span>
                    </p>

                    <div className="flex items-center gap-3 mt-1 text-xs text-[#475569] tabular-nums">
                        <span className="inline-flex items-center gap-1">
                            <Calendar size={12} strokeWidth={1.75} /> {trip.dayCount || 0}d
                        </span>
                        <span className="inline-flex items-center gap-1">
                            <Users size={12} strokeWidth={1.75} /> {trip.travelerCount || 1}
                        </span>
                    </div>
                </div>
            </div>

            <div className="shrink-0 flex items-center gap-2 text-right">
                <div>
                    <p className="text-sm font-bold text-[#0F172A] tabular-nums tracking-tight">
                        {symbol}{(trip.totalCost || 0).toLocaleString()}
                    </p>
                    {trip.budget > 0 && (
                        <p className="text-[11px] font-medium uppercase tracking-wider text-[#475569] tabular-nums">
                            of {symbol}{trip.budget.toLocaleString()}
                        </p>
                    )}
                </div>
                <ArrowRight size={15} strokeWidth={1.75} className="text-[#475569] group-hover:text-[#0B4F6C] transition-colors" />
            </div>
        </button>
    );
};

export default TripStoryCard;
