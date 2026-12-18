import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MapPin, Calendar, CurrencyInr, Users, X, SpinnerGap, Sparkle } from '@phosphor-icons/react';
import { collection, addDoc, doc, updateDoc, getDocs, writeBatch } from 'firebase/firestore';
import { db } from '../firebase';
import { appId } from '../constants';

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
        if (endDate && value && endDate < value) {
            setEndDate('');
        }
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
                const batch = writeBatch(db);
                existingDaysSnap.docs.forEach((dayDoc) => batch.delete(dayDoc.ref));
                dayEntries.forEach((dayObj) => {
                    const dayRef = doc(daysColRef, String(dayObj.id));
                    batch.set(dayRef, dayObj);
                });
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
            console.error("Failed to create trip:", err);
            setError(err.message || 'An unexpected error occurred while creating the trip.');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
                    {/* Backdrop */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="absolute inset-0 bg-black/50 backdrop-blur-md"
                        onClick={isLoading ? undefined : onClose}
                    />

                    {/* Modal Content */}
                    <motion.div
                        initial={{ scale: 0.95, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0.95, opacity: 0 }}
                        className="bg-white w-full max-w-lg rounded-[2.5rem] p-8 md:p-10 relative z-10 shadow-2xl border border-slate-100 overflow-hidden"
                    >
                        {/* Custom Close Button */}
                        {!isLoading && (
                            <button
                                onClick={onClose}
                                className="absolute top-6 right-6 p-2 rounded-full hover:bg-slate-50 text-slate-400 hover:text-slate-600 transition-colors"
                            >
                                <X size={20} />
                            </button>
                        )}

                        <div className="flex items-center gap-3.5 mb-6">
                            <div className="w-12 h-12 rounded-2xl bg-orange-50 text-[#FF6B35] flex items-center justify-center shadow-inner">
                                <Sparkle size={24} weight="fill" />
                            </div>
                            <div>
                                <h3 className="text-2xl font-black text-slate-900 tracking-tight">
                                    {tripId ? 'Plan Your Itinerary' : 'Plan a New Adventure'}
                                </h3>
                                <p className="text-sm text-slate-500 font-semibold">Set your destination, dates, and budget</p>
                            </div>
                        </div>

                        {error && (
                            <div className="mb-5 rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-bold text-red-700 leading-snug">
                                {error}
                            </div>
                        )}

                        <form onSubmit={handleSubmit} className="space-y-6">
                            {/* Destination */}
                            <div className="space-y-2">
                                <label className="block text-xs font-black uppercase tracking-widest text-slate-400">Destination</label>
                                <div className="relative">
                                    <MapPin size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                                    <input
                                        type="text"
                                        required
                                        disabled={isLoading}
                                        value={destination}
                                        onChange={(e) => setDestination(e.target.value)}
                                        placeholder="e.g. Paris, Tokyo, Bali"
                                        className="w-full pl-12 pr-4 py-3.5 bg-slate-50/50 border border-slate-200 focus:border-[#FF6B35] focus:bg-white rounded-2xl outline-none font-bold text-slate-800 placeholder:text-slate-400 transition-all focus:ring-0"
                                    />
                                </div>
                            </div>

                            {/* Dates */}
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <label className="block text-xs font-black uppercase tracking-widest text-slate-400">Start Date</label>
                                    <div className="relative">
                                        <Calendar size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                                        <input
                                            type="date"
                                            required
                                            disabled={isLoading}
                                            value={startDate}
                                            onChange={(e) => handleStartDateChange(e.target.value)}
                                            className="w-full pl-12 pr-4 py-3.5 bg-slate-50/50 border border-slate-200 focus:border-[#FF6B35] focus:bg-white rounded-2xl outline-none font-bold text-slate-800 placeholder:text-slate-400 transition-all focus:ring-0 text-sm"
                                        />
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <label className="block text-xs font-black uppercase tracking-widest text-slate-400">End Date</label>
                                    <div className="relative">
                                        <Calendar size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                                        <input
                                            type="date"
                                            required
                                            disabled={isLoading}
                                            min={startDate || todayStr}
                                            value={endDate}
                                            onChange={(e) => handleEndDateChange(e.target.value)}
                                            className="w-full pl-12 pr-4 py-3.5 bg-slate-50/50 border border-slate-200 focus:border-[#FF6B35] focus:bg-white rounded-2xl outline-none font-bold text-slate-800 placeholder:text-slate-400 transition-all focus:ring-0 text-sm"
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* Budget & Travelers */}
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <label className="block text-xs font-black uppercase tracking-widest text-slate-400">Budget (INR)</label>
                                    <div className="relative">
                                        <CurrencyInr size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                                        <input
                                            type="number"
                                            required
                                            min="1"
                                            disabled={isLoading}
                                            value={budget}
                                            onChange={(e) => setBudget(e.target.value)}
                                            placeholder="1000"
                                            className="w-full pl-12 pr-4 py-3.5 bg-slate-50/50 border border-slate-200 focus:border-[#FF6B35] focus:bg-white rounded-2xl outline-none font-bold text-slate-800 placeholder:text-slate-400 transition-all focus:ring-0"
                                        />
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <label className="block text-xs font-black uppercase tracking-widest text-slate-400">Travelers</label>
                                    <div className="relative">
                                        <Users size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                                        <input
                                            type="number"
                                            required
                                            min="1"
                                            disabled={isLoading}
                                            value={travelerCount}
                                            onChange={(e) => setTravelerCount(e.target.value)}
                                            placeholder="1"
                                            className="w-full pl-12 pr-4 py-3.5 bg-slate-50/50 border border-slate-200 focus:border-[#FF6B35] focus:bg-white rounded-2xl outline-none font-bold text-slate-800 placeholder:text-slate-400 transition-all focus:ring-0"
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* Action Buttons */}
                            <div className="pt-4 flex gap-4">
                                {!isLoading && (
                                    <button
                                        type="button"
                                        onClick={onClose}
                                        className="flex-1 py-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-2xl transition-colors text-sm"
                                    >
                                        Cancel
                                    </button>
                                )}
                                <button
                                    type="submit"
                                    disabled={isLoading}
                                    className="flex-[2] py-4 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-2xl shadow-xl shadow-slate-900/10 transition-all flex items-center justify-center gap-2 text-sm disabled:opacity-80 disabled:cursor-not-allowed"
                                >
                                    {isLoading ? (
                                        <>
                                            <SpinnerGap size={18} className="animate-spin text-white" />
                                            <span>Creating Trip...</span>
                                        </>
                                    ) : (
                                        <>
                                            <Sparkle size={18} weight="fill" className="text-amber-400" />
                                            <span>{tripId ? 'Save Trip Details' : 'Create Trip'}</span>
                                        </>
                                    )}
                                </button>
                            </div>
                        </form>

                        {/* Loading Overlay Decor */}
                        {isLoading && (
                            <div className="absolute inset-0 bg-white/70 backdrop-blur-[1px] flex flex-col items-center justify-center p-8 text-center z-20">
                                <motion.div
                                    animate={{ rotate: 360 }}
                                    transition={{ repeat: Infinity, duration: 1.5, ease: "linear" }}
                                    className="text-[#FF6B35] mb-4"
                                >
                                    <Sparkle size={48} weight="fill" />
                                </motion.div>
                                <h4 className="text-lg font-black text-slate-950">Setting up your trip...</h4>
                                <p className="text-xs text-slate-500 max-w-xs mt-2 leading-relaxed">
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
