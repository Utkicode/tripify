import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { MapPin, Calendar, IndianRupee, Users, X, Loader2, Sparkles } from 'lucide-react';
import { collection, addDoc, doc, updateDoc, getDocs, writeBatch } from 'firebase/firestore';
import { db } from '../firebase';
import { appId } from '../constants';
import { useProfile } from '../context/ProfileContext';

const getLocalTodayString = () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
};

const buildDaysForDateRange = (startDate, endDate) => {
    const [sy, sm, sd] = startDate.split('-').map(Number);
    const [ey, em, ed] = endDate.split('-').map(Number);
    const startMs = Date.UTC(sy, sm - 1, sd);
    const endMs = Date.UTC(ey, em - 1, ed);
    const oneDayMs = 24 * 60 * 60 * 1000;
    const totalDays = Math.floor((endMs - startMs) / oneDayMs) + 1;

    if (totalDays < 1 || totalDays > 365) {
        throw new Error('Trip duration must be between 1 and 365 days.');
    }

    const baseTime = Date.now();
    return Array.from({ length: totalDays }, (_, index) => {
        const d = new Date(startMs + index * oneDayMs);
        const yyyy = d.getUTCFullYear();
        const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
        const dd = String(d.getUTCDate()).padStart(2, '0');
        return {
            id: baseTime + index,
            date: `${yyyy}-${mm}-${dd}`,
            dayName: `Day ${index + 1}`,
            items: []
        };
    });
};

const NewTripModal = ({ isOpen, onClose, tripId = null, user, setCurrentTripId, setTargetTab }) => {
    const { profile } = useProfile() || {};
    const defaultCurrency = profile?.behavior?.defaultCurrency || 'INR';
    const [destination, setDestination] = useState('');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [budget, setBudget] = useState('1000');
    const [travelerCount, setTravelerCount] = useState('1');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    const todayStr = getLocalTodayString();

    const handleStartDateChange = (value) => {
        setStartDate(value);
        if (endDate && value && endDate < value) setEndDate('');
        if (error) setError('');
    };

    const handleEndDateChange = (value) => {
        if (startDate && value && value < startDate) {
            setError('End date cannot be before start date.');
            return;
        }
        setEndDate(value);
        if (error) setError('');
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        const trimmedDestination = destination.trim();
        if (!trimmedDestination) {
            setError('Please enter a destination.');
            return;
        }
        if (!startDate || !endDate) {
            setError('Please select both start and end dates.');
            return;
        }
        if (endDate < startDate) {
            setError('End date cannot be before start date.');
            return;
        }

        setIsLoading(true);
        try {
            const dayEntries = buildDaysForDateRange(startDate, endDate);
            const numericBudget = Number(budget) || 0;
            const numericTravelers = Number(travelerCount) || 1;
            const now = Date.now();
            let targetTripId = tripId;

            if (!targetTripId) {
                const newTrip = {
                    tripName: `${trimmedDestination} Trip`,
                    destination: trimmedDestination,
                    startDate,
                    endDate,
                    budget: numericBudget,
                    dayCount: dayEntries.length,
                    createdAt: now,
                    updatedAt: now,
                    travelers: [{ id: user.uid, name: user.displayName || 'You', email: user.email || '' }],
                    travelerCount: numericTravelers,
                    totalCost: 0,
                    ownerId: user.uid,
                    collaborators: [user.uid]
                };

                const docRef = await addDoc(collection(db, 'artifacts', appId, 'trips'), newTrip);
                targetTripId = docRef.id;

                const daysBatch = writeBatch(db);
                dayEntries.forEach((dayObj) => {
                    const dayRef = doc(db, 'artifacts', appId, 'trips', targetTripId, 'days', String(dayObj.id));
                    daysBatch.set(dayRef, dayObj);
                });
                await daysBatch.commit();

                await addDoc(collection(db, 'artifacts', appId, 'users', user.uid, 'notifications'), {
                    type: 'create',
                    message: `Created a new trip to ${trimmedDestination}`,
                    user: user.displayName || 'User',
                    timestamp: now,
                    read: false
                });
            } else {
                const daysColRef = collection(db, 'artifacts', appId, 'trips', targetTripId, 'days');
                const existingDaysSnap = await getDocs(daysColRef);
                const existingDays = existingDaysSnap.docs
                    .map((d) => ({ ref: d.ref, data: d.data() }))
                    .sort((a, b) => (a.data?.id || 0) - (b.data?.id || 0));

                const batch = writeBatch(db);
                // Preserve existing day items/notes/pins when resizing or re-dating a trip
                dayEntries.forEach((dayObj, idx) => {
                    if (existingDays[idx]) {
                        batch.update(existingDays[idx].ref, {
                            date: dayObj.date,
                            dayName: existingDays[idx].data?.dayName || dayObj.dayName
                        });
                    } else {
                        const dayRef = doc(daysColRef, String(dayObj.id));
                        batch.set(dayRef, dayObj);
                    }
                });
                // Remove only excess days beyond the new range
                for (let idx = dayEntries.length; idx < existingDays.length; idx++) {
                    batch.delete(existingDays[idx].ref);
                }
                await batch.commit();

                const tripRef = doc(db, 'artifacts', appId, 'trips', targetTripId);
                await updateDoc(tripRef, {
                    tripName: `${trimmedDestination} Trip`,
                    destination: trimmedDestination,
                    startDate,
                    endDate,
                    budget: numericBudget,
                    dayCount: dayEntries.length,
                    travelerCount: numericTravelers,
                    updatedAt: now
                });
            }

            setTargetTab('itinerary');
            setCurrentTripId(targetTripId);

            setDestination('');
            setStartDate('');
            setEndDate('');
            setBudget('1000');
            setTravelerCount('1');
            onClose();
        } catch (err) {
            console.error('Failed to create trip:', err);
            setError(err.message || 'An unexpected error occurred while creating the trip.');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-[9999] flex items-end sm:items-center justify-center sm:p-4">
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="absolute inset-0 bg-black/50 backdrop-blur-[2px]"
                        onClick={isLoading ? undefined : onClose}
                    />

                    <motion.div
                        initial={{ y: '100%' }}
                        animate={{ y: 0 }}
                        exit={{ y: '100%' }}
                        transition={{ duration: 0.2, ease: 'easeOut' }}
                        className="fixed inset-x-0 bottom-0 sm:inset-auto sm:relative z-10 w-full max-w-md mx-auto bg-surface border border-line rounded-t-2xl sm:rounded-2xl p-5 sm:p-6 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:pb-6 overflow-y-auto max-h-[92vh] text-left"
                    >
                        <div className="w-10 h-1 rounded-full bg-surface-muted mx-auto mb-4 sm:hidden" />
                        {!isLoading && (
                            <button
                                type="button"
                                onClick={onClose}
                                className="absolute top-4 right-4 min-w-10 min-h-10 flex items-center justify-center rounded-full text-ink-muted hover:text-ink hover:bg-surface-soft transition-colors"
                                aria-label="Close modal"
                            >
                                <X size={18} strokeWidth={1.85} />
                            </button>
                        )}

                        <div className="flex items-center gap-3 mb-5 pr-11">
                            <div className="w-10 h-10 rounded-xl bg-gold-soft text-gold-ink flex items-center justify-center shrink-0">
                                <Sparkles size={18} strokeWidth={1.85} />
                            </div>
                            <div>
                                <h3 className="text-lg font-bold text-ink tracking-tight">
                                    {tripId ? 'Plan Your Itinerary' : 'Plan a New Adventure'}
                                </h3>
                                <p className="text-xs text-ink-muted">Set your destination, dates, and budget</p>
                            </div>
                        </div>

                        {error && (
                            <div className="mb-4 rounded-xl border border-danger/25 bg-danger-soft/70 px-3.5 py-2.5 text-xs font-medium text-danger-ink">
                                {error}
                            </div>
                        )}

                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div className="space-y-1.5">
                                <label className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">Destination</label>
                                <div className="relative">
                                    <MapPin size={17} strokeWidth={1.75} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted" />
                                    <input
                                        type="text"
                                        required
                                        disabled={isLoading}
                                        value={destination}
                                        onChange={(e) => setDestination(e.target.value)}
                                        placeholder="e.g. Goa, Tokyo, Jaipur"
                                        className="input-field pl-10 pr-4"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div className="space-y-1.5">
                                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">Start Date</label>
                                    <div className="relative">
                                        <Calendar size={17} strokeWidth={1.75} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted" />
                                        <input
                                            type="date"
                                            required
                                            disabled={isLoading}
                                            value={startDate}
                                            onChange={(e) => handleStartDateChange(e.target.value)}
                                            className="input-field pl-10 pr-3 tabular-nums"
                                        />
                                    </div>
                                </div>
                                <div className="space-y-1.5">
                                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">End Date</label>
                                    <div className="relative">
                                        <Calendar size={17} strokeWidth={1.75} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted" />
                                        <input
                                            type="date"
                                            required
                                            disabled={isLoading}
                                            min={startDate || todayStr}
                                            value={endDate}
                                            onChange={(e) => handleEndDateChange(e.target.value)}
                                            className="input-field pl-10 pr-3 tabular-nums"
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div className="space-y-1.5">
                                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">Budget ({defaultCurrency})</label>
                                    <div className="relative">
                                        <IndianRupee size={17} strokeWidth={1.75} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted" />
                                        <input
                                            type="number"
                                            required
                                            min="1"
                                            disabled={isLoading}
                                            value={budget}
                                            onChange={(e) => setBudget(e.target.value)}
                                            placeholder="1000"
                                            className="input-field pl-10 pr-3 font-mono tabular-nums"
                                        />
                                    </div>
                                </div>
                                <div className="space-y-1.5">
                                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">Travelers</label>
                                    <div className="relative">
                                        <Users size={17} strokeWidth={1.75} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted" />
                                        <input
                                            type="number"
                                            required
                                            min="1"
                                            disabled={isLoading}
                                            value={travelerCount}
                                            onChange={(e) => setTravelerCount(e.target.value)}
                                            placeholder="1"
                                            className="input-field pl-10 pr-3 font-mono tabular-nums"
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="pt-2 flex gap-3">
                                {!isLoading && (
                                    <button type="button" onClick={onClose} className="btn-secondary flex-1 min-h-11 text-sm">
                                        Cancel
                                    </button>
                                )}
                                <button type="submit" disabled={isLoading} className="btn-primary flex-[2] min-h-11 text-sm">
                                    {isLoading ? (
                                        <>
                                            <Loader2 size={16} className="animate-spin" />
                                            <span>Creating Trip...</span>
                                        </>
                                    ) : (
                                        <>
                                            <Sparkles size={16} strokeWidth={1.85} />
                                            <span>{tripId ? 'Save Trip Details' : 'Create Trip'}</span>
                                        </>
                                    )}
                                </button>
                            </div>
                        </form>

                        {isLoading && (
                            <div className="absolute inset-0 bg-surface/95 flex flex-col items-start justify-center p-6 text-left z-20 rounded-2xl">
                                <Loader2 size={28} className="animate-spin text-primary-ink mb-3" />
                                <h4 className="text-base font-bold text-ink">Setting up your trip...</h4>
                                <p className="text-xs text-ink-muted mt-1 leading-relaxed">
                                    Creating your day-by-day workspace so you can plan activities and track expenses.
                                </p>
                            </div>
                        )}
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
};

export default NewTripModal;
