import React from 'react';
import { MapPin, Trash2, Clock, Users, Plus, ArrowRight, AlertTriangle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { getImageUrl } from '../services/plannerService';
import LazyImage from './ui/LazyImage';

const TripList = ({ tripsList, setCurrentTripId, createNewTrip, deleteTrip, limit }) => {
    const processedTrips = React.useMemo(() => {
        return tripsList.map(trip => {
            const baseName = trip.tripName || trip.destination || 'Untitled Trip';
            if (baseName === 'Untitled Trip' || baseName === 'New Trip') return trip;

            const duplicates = tripsList.filter(t => {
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

    const displayedTrips = limit ? processedTrips.slice(0, limit) : processedTrips;

    return (
        <div className="w-full space-y-5 pb-8 overflow-x-hidden text-left">
            {!limit && (
                <header className="flex items-end justify-between gap-3">
                    <div className="text-left min-w-0">
                        <p className="text-[11px] font-medium uppercase tracking-wider text-[#475569] mb-0.5">
                            Your Collection
                        </p>
                        <h1 className="text-2xl font-bold text-[#0F172A] tracking-tight leading-tight">
                            My Trips
                        </h1>
                        <p className="text-xs text-[#475569] mt-0.5 tabular-nums">
                            {tripsList.length} {tripsList.length === 1 ? 'adventure' : 'adventures'} planned
                        </p>
                    </div>
                    <button
                        onClick={createNewTrip}
                        className="btn-primary min-h-11 px-4 py-2.5 rounded-lg flex items-center gap-1.5 shrink-0 text-sm"
                    >
                        <Plus size={16} strokeWidth={1.75} />
                        <span>New Trip</span>
                    </button>
                </header>
            )}

            {displayedTrips.length === 0 ? (
                <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.16, ease: 'easeOut' }}
                    className="border-y border-[#E2E8F0] py-6 text-left"
                >
                    <p className="text-[11px] font-medium uppercase tracking-wider text-[#475569] mb-1">
                        Empty Collection
                    </p>
                    <h3 className="text-base font-bold text-[#0F172A] mb-1">No trips found</h3>
                    <p className="text-sm text-[#475569] mb-4 leading-relaxed">
                        Start planning your next journey today.
                    </p>
                    <button onClick={createNewTrip} className="btn-primary min-h-11 px-5 py-2.5 rounded-lg text-sm inline-flex items-center gap-1.5">
                        Create Your First Trip <ArrowRight size={15} strokeWidth={1.75} />
                    </button>
                </motion.div>
            ) : (
                <div className="border-y border-[#E2E8F0]">
                    <AnimatePresence mode="popLayout">
                        {displayedTrips.map((trip) => {
                            const isUntitled = !trip.tripName || trip.tripName === 'New Trip';
                            const hasNoDestination = !trip.destination;
                            const isBlank = isUntitled && hasNoDestination;

                            return (
                                <motion.div
                                    key={trip.id}
                                    initial={{ opacity: 0, y: 6 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    layout
                                    exit={{ opacity: 0, transition: { duration: 0.14 } }}
                                    onClick={() => setCurrentTripId(trip.id)}
                                    className="group py-3.5 flex items-center justify-between gap-3 cursor-pointer hover:bg-[#F1F5F9]/50 transition-colors text-left border-b border-[#E2E8F0] last:border-b-0"
                                >
                                    <div className="flex items-center gap-3 min-w-0 flex-1">
                                        {isBlank ? (
                                            <div className="w-12 h-12 rounded-lg border border-dashed border-[#E2E8F0] bg-[#F1F5F9] flex items-center justify-center shrink-0">
                                                <AlertTriangle size={16} strokeWidth={1.75} className="text-[#475569]" />
                                            </div>
                                        ) : (
                                            <div className="w-12 h-12 rounded-lg border border-[#E2E8F0] bg-[#F1F5F9] relative overflow-hidden shrink-0">
                                                {(trip.imageUrl || trip.destination) && (
                                                    <LazyImage
                                                        src={getImageUrl(trip.imageUrl || `/media/destination?q=${encodeURIComponent(trip.destination.replace(/\s*\([^)]*\)\s*$/, '').trim())}`)}
                                                        alt={trip.destination || trip.tripName || 'Trip destination'}
                                                        className="absolute inset-0 w-full h-full object-cover"
                                                    />
                                                )}
                                            </div>
                                        )}

                                        <div className="min-w-0 flex-1 text-left">
                                            <div className="flex items-center gap-1.5">
                                                <h3
                                                    className={`font-semibold text-sm leading-snug truncate tracking-tight ${isBlank ? 'text-[#475569] italic' : 'text-[#0F172A]'}`}
                                                    title={trip.tripName}
                                                >
                                                    {isBlank ? 'Untitled Trip' : trip.tripName}
                                                </h3>
                                                {trip.isCompleted && (
                                                    <span className="text-[11px] font-medium uppercase tracking-wider text-[#0B4F6C] shrink-0">
                                                        · Done
                                                    </span>
                                                )}
                                            </div>

                                            <p className="text-[11px] font-medium uppercase tracking-wider text-[#475569] mt-0.5 flex items-center gap-1 truncate">
                                                <MapPin size={11} strokeWidth={1.75} className="text-[#0B4F6C] shrink-0" />
                                                <span className="truncate">{trip.destination || 'Destination TBD'}</span>
                                            </p>

                                            <div className="flex items-center gap-3 mt-1 text-xs text-[#475569] tabular-nums">
                                                <span className="inline-flex items-center gap-1">
                                                    <Clock size={12} strokeWidth={1.75} /> {trip.dayCount || 0}d
                                                </span>
                                                <span className="inline-flex items-center gap-1">
                                                    <Users size={12} strokeWidth={1.75} /> {trip.travelerCount || 1}
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="shrink-0 flex items-center gap-1">
                                        <div className="text-right">
                                            <p className="text-[11px] font-medium uppercase tracking-wider text-[#475569]">
                                                Spent
                                            </p>
                                            <p className="text-sm font-bold text-[#0F172A] tabular-nums tracking-tight">
                                                ₹{(trip.totalCost || 0).toLocaleString()}
                                            </p>
                                        </div>

                                        <button
                                            onClick={(e) => deleteTrip(e, trip.id, trip.tripName)}
                                            className="text-[#475569] hover:text-[#DC2626] min-w-11 min-h-11 flex items-center justify-center rounded-lg transition-colors shrink-0"
                                            title="Delete Trip"
                                            aria-label="Delete Trip"
                                        >
                                            <Trash2 size={16} strokeWidth={1.75} />
                                        </button>
                                    </div>
                                </motion.div>
                            );
                        })}
                    </AnimatePresence>

                    {!limit && (
                        <button
                            onClick={createNewTrip}
                            className="w-full min-h-11 py-3.5 flex items-center justify-between text-left text-[#0B4F6C] hover:bg-[#F1F5F9]/50 transition-colors"
                        >
                            <span className="inline-flex items-center gap-2.5 text-sm font-semibold">
                                <span className="w-9 h-9 rounded-lg border border-dashed border-[#0B4F6C] flex items-center justify-center">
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
