import React, { useState, useEffect } from 'react';
import { ArrowLeft, Users, Calendar, Share2, Plus, MapPin, CheckCircle, Sparkles, Loader2 } from 'lucide-react';
import { doc, onSnapshot, updateDoc, collection, query, orderBy, writeBatch, deleteField, addDoc } from "firebase/firestore";
import { db } from '../firebase';
import { appId, createInitialDays, createInitialTravelers } from '../constants';
import { getCurrencySymbol } from '../utils/currency';
import Planner from './Planner';
import Travelers from './Travelers';
import Insights from './Insights';
import Expenses from './Expenses';
import TripMap from './TripMap';
import NotificationBell from './NotificationBell';
import { motion, AnimatePresence } from 'motion/react';

import InviteModal from './InviteModal';
import { useConfirm } from '../context/ConfirmContext';
import { useProfile } from '../context/ProfileContext';
import { plannerService, getImageUrl } from '../services/plannerService';
import LazyImage from './ui/LazyImage';

const TripDetail = ({ user, tripId, setCurrentTripId, initialTab, clearInitialTab }) => {
    const [tripName, setTripName] = useState('My Trip');
    const [destination, setDestination] = useState('');
    const [days, setDays] = useState([]);
    const [travelers, setTravelers] = useState([]);
    const [collaborators, setCollaborators] = useState([]); // Track who has access
    const [activeTab, setActiveTab] = useState(initialTab || 'itinerary');
    const [budget, setBudget] = useState(0);
    const [syncStatus, setSyncStatus] = useState('synced');
    const [detailLoading, setDetailLoading] = useState(false);
    const [isInviteOpen, setIsInviteOpen] = useState(false);
    const hasUnsavedChanges = React.useRef(false);
    const [daysLoading, setDaysLoading] = useState(true); // Track sub-collection load
    const [tripData, setTripData] = useState(null);
    const [currency, setCurrency] = useState('INR');
    const [actualCost, setActualCost] = useState(0);
    const [expensesCount, setExpensesCount] = useState(0);
    const [expenses, setExpenses] = useState([]);
    const [expensesLoading, setExpensesLoading] = useState(true);
    const [focusedMapLocation, setFocusedMapLocation] = useState(null);
    const [plannerSelectedDayId, setPlannerSelectedDayId] = useState(null);
    const confirm = useConfirm();
    const { profile } = useProfile();
    const [isRegenerating, setIsRegenerating] = useState(false);
    const [regeneratingDayId, setRegeneratingDayId] = useState(null);
    const currencySymbol = getCurrencySymbol(currency || profile?.behavior?.defaultCurrency || 'INR');

    const handleRegenerateItinerary = async () => {
        if (!user || !tripId || isRegenerating) return;

        const isPro = profile?.tier === 'pro' || profile?.isPro === true;
        const currentRegenCount = tripData?.regenerationCount || 0;

        if (!isPro && currentRegenCount >= 1) {
            confirm({
                title: 'Regeneration Limit Reached',
                message: 'Free-tier users are capped at 1 AI regeneration per trip. Upgrade to Pro for unlimited AI planning!',
                confirmLabel: 'OK',
                cancelLabel: 'Close',
                isDestructive: false,
                onConfirm: () => { }
            });
            return;
        }

        confirm({
            title: 'Regenerate Itinerary?',
            message: 'This replaces your current itinerary — continue?',
            confirmLabel: 'Regenerate',
            cancelLabel: 'Cancel',
            isDestructive: true,
            onConfirm: async () => {
                setIsRegenerating(true);
                try {
                    const startDateVal = tripData?.startDate || (days.length > 0 ? days[0].date : '');
                    const endDateVal = tripData?.endDate || (days.length > 0 ? days[days.length - 1].date : '');

                    if (!destination) {
                        throw new Error('Destination is required to generate an itinerary.');
                    }
                    if (!startDateVal || !endDateVal) {
                        throw new Error('Trip dates are required to generate an itinerary.');
                    }

                    const data = await plannerService.generateItinerary({
                        destination,
                        start_date: startDateVal,
                        end_date: endDateVal,
                        budget: budget || 1000,
                        traveler_count: travelers.length || 1
                    });

                    await plannerService.persistItinerary(
                        tripId,
                        destination,
                        startDateVal,
                        endDateVal,
                        budget,
                        data.draft
                    );

                    const tripRef = doc(db, 'artifacts', appId, 'trips', tripId);
                    await updateDoc(tripRef, {
                        regenerationCount: currentRegenCount + 1,
                        updatedAt: Date.now()
                    });

                    await addDoc(collection(db, 'artifacts', appId, 'trips', tripId, 'activities'), {
                        text: `regenerated the itinerary using AI`,
                        type: 'update',
                        timestamp: Date.now(),
                        performedBy: user.uid,
                        userName: user.displayName || 'Traveler',
                        collaborators: collaborators
                    });
                } catch (err) {
                    console.error("Regeneration failed:", err);
                    confirm({
                        title: 'Regeneration Error',
                        message: err.message || 'Failed to regenerate itinerary. Please try again.',
                        confirmLabel: 'OK',
                        cancelLabel: '',
                        isDestructive: false,
                        onConfirm: () => { }
                    });
                } finally {
                    setIsRegenerating(false);
                }
            }
        });
    };

    const handleRegenerateDay = async (dayId, dayIndex) => {
        if (!user || !tripId || regeneratingDayId) return;

        const isPro = profile?.tier === 'pro' || profile?.isPro === true;
        const currentRegenCount = tripData?.regenerationCount || 0;

        if (!isPro && currentRegenCount >= 1) {
            confirm({
                title: 'Regeneration Limit Reached',
                message: 'Free-tier users are capped at 1 AI regeneration per trip. Upgrade to Pro for unlimited AI planning!',
                confirmLabel: 'OK',
                cancelLabel: 'Close',
                isDestructive: false,
                onConfirm: () => { }
            });
            return;
        }

        confirm({
            title: `Regenerate Day ${dayIndex + 1}?`,
            message: `This replaces Day ${dayIndex + 1}\'s activities — the rest of your itinerary stays intact.`,
            confirmLabel: 'Regenerate',
            cancelLabel: 'Cancel',
            isDestructive: false,
            onConfirm: async () => {
                setRegeneratingDayId(dayId);
                try {
                    const startDateVal = tripData?.startDate || (days.length > 0 ? days[0].date : '');
                    const endDateVal = tripData?.endDate || (days.length > 0 ? days[days.length - 1].date : '');

                    if (!destination) throw new Error('Destination is required.');
                    if (!startDateVal || !endDateVal) throw new Error('Trip dates are required.');

                    await plannerService.regenerateSingleDay(
                        tripId,
                        dayId,
                        dayIndex,
                        destination,
                        startDateVal,
                        endDateVal,
                        budget || 1000,
                        travelers.length || 1
                    );

                    const tripRef = doc(db, 'artifacts', appId, 'trips', tripId);
                    await updateDoc(tripRef, {
                        regenerationCount: currentRegenCount + 1,
                        updatedAt: Date.now()
                    });

                    await addDoc(collection(db, 'artifacts', appId, 'trips', tripId, 'activities'), {
                        text: `regenerated Day ${dayIndex + 1} using AI`,
                        type: 'update',
                        timestamp: Date.now(),
                        performedBy: user.uid,
                        userName: user.displayName || 'Traveler',
                        collaborators: collaborators
                    });
                } catch (err) {
                    console.error('Day regeneration failed:', err);
                    confirm({
                        title: 'Regeneration Error',
                        message: err.message || 'Failed to regenerate this day. Please try again.',
                        confirmLabel: 'OK',
                        cancelLabel: '',
                        isDestructive: false,
                        onConfirm: () => { }
                    });
                } finally {
                    setRegeneratingDayId(null);
                }
            }
        });
    };

    // --- Data Sync: Fetch Detail ---
    // --- Data Sync: Fetch Detail & Days ---
    useEffect(() => {
        if (!user || !tripId) return;
        setDetailLoading(true);
        setDaysLoading(true); // Reset on ID change

        const tripRef = doc(db, 'artifacts', appId, 'trips', tripId);

        // 1. Metadata Listener
        const unsubscribeTrip = onSnapshot(tripRef, async (docSnap) => {
            // Ignore updates if we have unsaved local changes to prevent reversion
            if (hasUnsavedChanges.current) return;

            if (docSnap.exists()) {
                const data = docSnap.data();
                setTripData(data);
                setDetailLoading(false);
                if (data.currency) setCurrency(data.currency);

                // --- Lazy Migration Check ---
                if (data.days && Array.isArray(data.days) && data.days.length > 0) {
                    console.log("Migrating legacy days to sub-collections...");
                    try {
                        const batch = writeBatch(db);
                        const daysCollectionRef = collection(db, 'artifacts', appId, 'trips', tripId, 'days');

                        data.days.forEach(day => {
                            const newDayRef = doc(daysCollectionRef, String(day.id));
                            batch.set(newDayRef, day);
                        });

                        // Remove'days' from main doc
                        batch.update(tripRef, { days: deleteField() });
                        await batch.commit();
                        console.log("Migration successful.");
                    } catch (err) {
                        console.error("Migration failed:", err);
                    }
                    return; // Stop here, let the listeners pick up the new state
                }

                // Normal Metadata Update
                if (JSON.stringify(data.travelers) !== JSON.stringify(travelers)) setTravelers(data.travelers || createInitialTravelers());
                if (data.tripName && data.tripName !== tripName) setTripName(data.tripName);
                if (data.destination && data.destination !== destination) setDestination(data.destination || '');
                if (data.budget !== undefined && data.budget !== budget) setBudget(data.budget);
                if (data.collaborators) setCollaborators(data.collaborators);
            } else {
                setDetailLoading(false);
                setTripData(null);
            }
        }, (error) => {
            console.error("Error fetching trip details:", error);
            setDetailLoading(false);
        });

        // 2. Days Sub-collection Listener
        const daysQuery = query(
            collection(db, 'artifacts', appId, 'trips', tripId, 'days'),
            orderBy('id', 'asc') // Ensure consistent order
        );

        const unsubscribeDays = onSnapshot(daysQuery, (snapshot) => {
            const daysData = snapshot.docs.map(doc => doc.data());
            // Update days from sub-collection. 
            // Note: We do NOT set hasUnsavedChanges here, as this is the source of truth.
            if (JSON.stringify(daysData) !== JSON.stringify(days)) {
                setDays(daysData.length > 0 ? daysData : createInitialDays()); // Fallback if truly empty? Should be handled by migration or creation.
                // For now, let's just display.
            }
            setDaysLoading(false); // Data loaded (or empty confirmed)
        });

        // 3. Expenses Sub-collection Listener
        setExpensesLoading(true);
        const expensesQuery = query(
            collection(db, 'artifacts', appId, 'trips', tripId, 'expenses')
        );

        const unsubscribeExpenses = onSnapshot(expensesQuery, (snapshot) => {
            const expensesData = snapshot.docs.map(d => ({
                id: d.id,
                ...d.data()
            }));
            expensesData.sort((a, b) => {
                if ((b.date || '') > (a.date || '')) return 1;
                if ((b.date || '') < (a.date || '')) return -1;
                const tA = a.createdAt?.toMillis ? a.createdAt.toMillis() : (a.createdAt || 0);
                const tB = b.createdAt?.toMillis ? b.createdAt.toMillis() : (b.createdAt || 0);
                return tB - tA;
            });
            const spendingOnly = expensesData.filter(item => item.category !== 'Settlement' && item.splitType !== 'SETTLEMENT');
            const computedActualCost = spendingOnly.reduce((sum, item) => sum + Number(item.amount || 0), 0);
            setExpenses(expensesData);
            setActualCost(computedActualCost);
            setExpensesCount(spendingOnly.length);
            setExpensesLoading(false);
        }, (error) => {
            console.error("Error listening to expenses:", error);
            setExpensesLoading(false);
        });

        return () => {
            unsubscribeTrip();
            unsubscribeDays();
            unsubscribeExpenses();
        };
    }, [user, tripId]); // Removed dependencies to prevent listener recreation

    const isCompleted = !!tripData?.isCompleted;
    const isOwner = tripData?.ownerId === user?.uid;

    const hasItineraryItems = days.some(day => day.items && day.items.length > 0);
    const hasExpenses = expensesCount > 0;
    const isMarkCompleteDisabled = !hasItineraryItems || !hasExpenses;

    const totalActivitiesCount = days.reduce((sum, d) => sum + (d.items?.length || 0), 0);
    const pinnedLocationsCount = days.reduce(
        (sum, d) => sum + (d.items?.filter(i => Number.isFinite(Number(i.location?.lat)) && Number.isFinite(Number(i.location?.lon ?? i.location?.lng))).length || 0),
        0
    );

    const formatShortDateRange = () => {
        const datedDays = days.map(d => d.date).filter(Boolean).sort();
        const start = tripData?.startDate || datedDays[0];
        const end = tripData?.endDate || datedDays[datedDays.length - 1];
        if (!start) return `${days.length} ${days.length === 1 ? 'Day' : 'Days'}`;
        const fmt = (iso) => {
            const d = new Date(`${iso}T00:00:00`);
            return isNaN(d.getTime()) ? iso : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        };
        if (!end || start === end) return fmt(start);
        return `${fmt(start)} – ${fmt(end)}`;
    };

    const handleOpenLocationOnMap = (location, dayId) => {
        const lat = Number(location?.lat);
        const lon = Number(location?.lon ?? location?.lng);
        if (!Number.isFinite(lat) || !Number.isFinite(lon)) return;
        setFocusedMapLocation({ ...location, lat, lon, dayId });
        setActiveTab('map');
    };

    const handleAddPlaceToDay = async (dayId, place) => {
        if (!user || !tripId || isCompleted || !place) return;
        const targetDay = days.find(d => String(d.id) === String(dayId));
        if (!targetDay) return;

        const newItem = {
            id: crypto.randomUUID(),
            name: place.name || 'Saved Place',
            amount: '',
            isEstimate: false,
            category: 'Activity',
            time: '12:00',
            notes: place.address && place.address !== place.name ? place.address : '',
            location: {
                name: place.name,
                address: place.address || place.name,
                lat: Number(place.lat),
                lon: Number(place.lon)
            }
        };

        const updatedItems = [...(targetDay.items || []), newItem].sort((a, b) =>
            (a.time || '').localeCompare(b.time || '')
        );
        const dayRef = doc(db, 'artifacts', appId, 'trips', tripId, 'days', String(targetDay.id));
        await updateDoc(dayRef, { items: updatedItems });
        await addDoc(collection(db, 'artifacts', appId, 'trips', tripId, 'activities'), {
            text: `added "${newItem.name}" to ${targetDay.dayName || 'itinerary'} from Map`,
            type: 'add',
            timestamp: Date.now(),
            performedBy: user.uid,
            userName: user.displayName || 'Traveler',
            collaborators
        });
    };

    const handleGoToDayInPlanner = (dayId) => {
        setPlannerSelectedDayId(dayId);
        setActiveTab('itinerary');
    };

    const handleCompleteTrip = () => {
        confirm({
            title: 'Complete Trip?',
            message: 'Are you sure you want to mark this trip as completed? This will lock editing and set the trip workspace to read-only.',
            confirmLabel: 'Complete Trip',
            cancelLabel: 'Cancel',
            isDestructive: false,
            onConfirm: async () => {
                if (!user || !tripId) return;
                try {
                    const docRef = doc(db, 'artifacts', appId, 'trips', tripId);
                    await updateDoc(docRef, {
                        isCompleted: true,
                        updatedAt: Date.now()
                    });
                    await addDoc(collection(db, 'artifacts', appId, 'trips', tripId, 'activities'), {
                        text: `marked the trip as completed`,
                        type: 'update',
                        timestamp: Date.now(),
                        performedBy: user.uid,
                        userName: user.displayName || 'Traveler',
                        collaborators: collaborators
                    });
                } catch (error) {
                    console.error("Failed to complete trip:", error);
                }
            }
        });
    };

    const handleReopenTrip = async () => {
        if (!user || !tripId) return;
        try {
            const docRef = doc(db, 'artifacts', appId, 'trips', tripId);
            await updateDoc(docRef, {
                isCompleted: false,
                updatedAt: Date.now()
            });
            await addDoc(collection(db, 'artifacts', appId, 'trips', tripId, 'activities'), {
                text: `reopened the trip`,
                type: 'update',
                timestamp: Date.now(),
                performedBy: user.uid,
                userName: user.displayName || 'Traveler',
                collaborators: collaborators
            });
        } catch (error) {
            console.error("Failed to reopen trip:", error);
        }
    };

    // Wrappers to track USER changes
    const handleSetDays = (newDays) => {
        hasUnsavedChanges.current = true;
        setDays(newDays);
    };

    const handleSetTravelers = (newTravelers) => {
        hasUnsavedChanges.current = true;
        setTravelers(newTravelers);
    };

    const handleUpdateTripInfo = (field, value) => {
        hasUnsavedChanges.current = true;
        if (field === 'tripName') setTripName(value);
        if (field === 'destination') setDestination(value);
        if (field === 'budget') setBudget(Number(value));
    };

    // --- Data Sync: Save Changes (Metadata Only) ---
    useEffect(() => {
        // Only save if explicitly marked as unsaved (user action)
        if (!user || !tripId || detailLoading || !hasUnsavedChanges.current || isCompleted) return;

        const saveData = async () => {
            setSyncStatus('saving');
            try {
                const docRef = doc(db, 'artifacts', appId, 'trips', tripId);
                const totalCost = actualCost;

                await updateDoc(docRef, {
                    // days, // REMOVED: Days are now in sub-collection
                    travelers,
                    tripName,
                    destination,
                    budget,
                    updatedAt: Date.now(),
                    totalCost,
                    travelerCount: travelers.length,
                    dayCount: days ? days.length : 0
                });
                setSyncStatus('synced');
                hasUnsavedChanges.current = false; // Sync complete
            } catch (error) {
                console.error("Save error:", error);
                setSyncStatus('error');
            }
        };

        const timer = setTimeout(saveData, 1000);
        return () => clearTimeout(timer);
    }, [travelers, tripName, destination, budget, user, tripId, days, isCompleted, actualCost]);

    // --- Data Sync: Keep trip document stats in sync with days/travelers sub-collection data ---
    useEffect(() => {
        if (!user || !tripId || detailLoading || !tripData) return;

        const dayDates = days ? days.map(d => d.date).filter(Boolean) : [];
        const computedStartDate = dayDates.length > 0 ? dayDates.reduce((min, d) => d < min ? d : min, dayDates[0]) : null;
        const computedEndDate = dayDates.length > 0 ? dayDates.reduce((max, d) => d > max ? d : max, dayDates[0]) : null;
        const computedTotalCost = actualCost;
        const computedDayCount = days ? days.length : 0;
        const computedTravelerCount = travelers ? travelers.length : 0;
        const computedDaysWithActivitiesCount = days ? days.filter(day => day.items && day.items.length > 0).length : 0;

        // Check if anything actually changed to prevent redundant writes
        const hasChanged =
            computedTotalCost !== (tripData.totalCost || 0) ||
            computedDayCount !== (tripData.dayCount || 0) ||
            computedTravelerCount !== (tripData.travelerCount || 0) ||
            computedStartDate !== (tripData.startDate || null) ||
            computedEndDate !== (tripData.endDate || null) ||
            computedDaysWithActivitiesCount !== (tripData.daysWithActivitiesCount || 0);

        if (hasChanged) {
            const updateObj = {
                totalCost: computedTotalCost,
                dayCount: computedDayCount,
                travelerCount: computedTravelerCount,
                daysWithActivitiesCount: computedDaysWithActivitiesCount,
                updatedAt: Date.now()
            };
            if (computedStartDate) updateObj.startDate = computedStartDate;
            if (computedEndDate) updateObj.endDate = computedEndDate;

            const docRef = doc(db, 'artifacts', appId, 'trips', tripId);
            updateDoc(docRef, updateObj).catch(err => console.error("Error syncing stats to trip:", err));
        }
    }, [days, travelers, tripData, user, tripId, detailLoading, actualCost]);

    // --- Deep Link Handling ---
    useEffect(() => {
        if (initialTab) {
            setActiveTab(initialTab);
            if (clearInitialTab) clearInitialTab();
        }
    }, [initialTab, clearInitialTab]);

    if (!detailLoading && !tripData) {
        return (
            <div className="flex items-center justify-center min-h-screen bg-[#F8F9FA] px-4">
                <div className="text-left max-w-md w-full border-y border-[#E2E8F0] py-6">
                    <h2 className="text-lg font-bold text-[#0F172A]">Trip Not Found</h2>
                    <p className="text-[#475569] mt-1 text-sm">This trip doesn&apos;t exist or you don&apos;t have access.</p>
                    <button onClick={() => { setCurrentTripId(null); }}
                        className="btn-primary mt-4 min-h-11 px-5 py-2.5 rounded-lg text-sm">
                        Back to My Trips
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen w-full overflow-x-hidden bg-[#F8F9FA] text-[#0F172A] font-sans">
            <div className="max-w-md mx-auto min-h-screen flex flex-col bg-[#F8F9FA] md:border-x md:border-[#E2E8F0]">
                {/* Top Navigation Bar (h-14) */}
                <div className="bg-[#F8F9FA] border-b border-[#E2E8F0] sticky top-0 z-30 px-3 h-14 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-1 min-w-0">
                        <button
                            onClick={() => setCurrentTripId(null)}
                            className="min-w-11 min-h-11 -ml-1.5 flex items-center justify-center rounded-lg text-[#475569] hover:text-[#0F172A] transition-colors shrink-0"
                            title="Back to Dashboard"
                        >
                            <ArrowLeft size={20} strokeWidth={1.75} />
                        </button>
                        <div className="flex flex-col justify-center flex-1 min-w-0">
                            <input
                                type="text"
                                value={tripName}
                                onChange={(e) => handleUpdateTripInfo('tripName', e.target.value)}
                                disabled={isCompleted}
                                className={`text-base font-bold text-[#0F172A] border-none bg-transparent focus:ring-0 p-0 w-full min-w-0 text-ellipsis placeholder:text-[#475569] text-left tracking-tight ${isCompleted ? 'cursor-default' : 'cursor-text'}`}
                                placeholder="Untitled Trip"
                            />
                        </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                        {!isCompleted && syncStatus !== 'synced' && (
                            <span className={`text-[11px] font-medium px-2 py-0.5 rounded-full border ${syncStatus === 'error'
                                ? 'text-[#DC2626] bg-[#FFFFFF] border-[#E2E8F0]'
                                : 'text-[#475569] bg-[#F1F5F9] border-[#E2E8F0]'
                                }`}>
                                {syncStatus === 'saving' ? 'Saving…' : 'Sync error'}
                            </span>
                        )}
                        {isCompleted ? (
                            <span className="flex items-center gap-1 px-2.5 py-1 bg-[#F1F5F9] border border-[#E2E8F0] text-[#0B4F6C] rounded-full text-[11px] font-medium uppercase tracking-wider">
                                <CheckCircle size={13} strokeWidth={1.75} />
                                <span>Done</span>
                            </span>
                        ) : (
                            <button
                                onClick={handleCompleteTrip}
                                disabled={isMarkCompleteDisabled}
                                className={`min-h-11 flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors border ${isMarkCompleteDisabled
                                    ? 'text-[#475569] bg-[#F1F5F9] border-[#E2E8F0] cursor-not-allowed opacity-60'
                                    : 'text-[#0B4F6C] bg-[#FFFFFF] border-[#E2E8F0] hover:border-[#0B4F6C] cursor-pointer'
                                    }`}
                                title={isMarkCompleteDisabled ? 'Add at least one itinerary activity and one expense to complete the trip' : 'Complete Trip'}
                            >
                                <CheckCircle size={14} strokeWidth={1.75} />
                                <span className="hidden xs:inline">Complete</span>
                            </button>
                        )}

                        {!isCompleted && (
                            <button
                                onClick={() => setIsInviteOpen(true)}
                                className="min-w-11 min-h-11 flex items-center justify-center text-[#475569] hover:text-[#0F172A] rounded-lg transition-colors"
                                aria-label="Share trip"
                            >
                                <Share2 size={18} strokeWidth={1.75} />
                            </button>
                        )}

                        <NotificationBell user={user} tripId={tripId} />
                    </div>
                </div>

                {/* Content Area */}
                <div className="flex-1 overflow-hidden flex flex-col">
                    {/* Cover Band */}
                    <div
                        className="h-36 relative shrink-0 transition-all z-10 overflow-hidden border-b border-[#E2E8F0]"
                        style={{ backgroundColor: '#0F172A' }}
                    >
                        {(tripData?.imageUrl || (tripData?.destination || destination)) && (
                            <LazyImage
                                src={getImageUrl(tripData?.imageUrl || `/media/destination?q=${encodeURIComponent((tripData?.destination || destination).replace(/\s*\([^)]*\)\s*$/, '').trim())}`)}
                                alt={tripData?.destination || destination || 'Trip destination'}
                                className="absolute inset-0 w-full h-full object-cover"
                            />
                        )}
                        <div className="absolute inset-0 bg-black/50" />
                        <div className="absolute bottom-0 left-0 w-full p-4 flex justify-between items-end">
                            <div className="text-white w-full flex flex-col gap-2">
                                <div>
                                    <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5 mb-1 text-white/85 text-[11px] font-medium uppercase tracking-wider tabular-nums">
                                        <span className="inline-flex items-center gap-1"><Calendar size={12} strokeWidth={1.75} /> {formatShortDateRange()}</span>
                                        <span>·</span>
                                        <span className="inline-flex items-center gap-1"><Users size={12} strokeWidth={1.75} /> {travelers.length}</span>
                                        {budget > 0 && (
                                            <>
                                                <span>·</span>
                                                <span className={actualCost > budget ? 'text-red-300 font-semibold' : ''}>
                                                    {currencySymbol}{actualCost.toLocaleString()} / {currencySymbol}{Number(budget).toLocaleString()}
                                                </span>
                                            </>
                                        )}
                                    </div>
                                    <div className="flex items-center gap-1.5">
                                        <MapPin size={16} strokeWidth={1.75} className="text-white/80 shrink-0" />
                                        <input
                                            type="text"
                                            value={destination}
                                            onChange={(e) => handleUpdateTripInfo('destination', e.target.value)}
                                            disabled={isCompleted}
                                            placeholder="Add Destination"
                                            className={`bg-transparent border-none text-lg font-bold text-white placeholder-white/50 p-0 focus:ring-0 w-full tracking-tight ${isCompleted ? 'cursor-default' : 'cursor-text'}`}
                                        />
                                    </div>
                                </div>

                                {!isCompleted && destination && activeTab === 'itinerary' && (
                                    <button
                                        onClick={handleRegenerateItinerary}
                                        disabled={isRegenerating}
                                        className="min-h-11 px-3.5 py-2 bg-[#0B4F6C] hover:bg-[#083D54] text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors shrink-0 w-fit disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        {isRegenerating ? (
                                            <Loader2 size={14} strokeWidth={1.75} className="animate-spin text-white" />
                                        ) : (
                                            <Sparkles size={14} strokeWidth={1.75} className="text-[#F59E0B]" />
                                        )}
                                        <span>{isRegenerating ? 'Regenerating...' : 'Regenerate Itinerary'}</span>
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Horizontal Scrollable Pill Tabs — sticky below h-14 header */}
                    <div className="border-b border-[#E2E8F0] bg-[#F8F9FA] px-4 py-2.5 z-20 sticky top-14">
                        <div className="flex items-center gap-2 overflow-x-auto flex-nowrap scrollbar-hide">
                            {[
                                { id: 'itinerary', label: 'Itinerary', meta: totalActivitiesCount > 0 ? String(totalActivitiesCount) : null },
                                { id: 'expenses', label: 'Expenses', meta: expensesCount > 0 ? String(expensesCount) : null },
                                { id: 'map', label: 'Map', meta: pinnedLocationsCount > 0 ? String(pinnedLocationsCount) : null },
                                { id: 'travelers', label: 'Travelers', meta: travelers.length > 0 ? String(travelers.length) : null }
                            ].map(tab => (
                                <button
                                    key={tab.id}
                                    onClick={() => setActiveTab(tab.id)}
                                    className={`min-h-11 px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap border transition-colors shrink-0 inline-flex items-center gap-1.5 ${activeTab === tab.id
                                        ? 'bg-[#0B4F6C] text-white border-[#0B4F6C]'
                                        : 'bg-[#F1F5F9] text-[#475569] border-[#E2E8F0] hover:text-[#0F172A]'
                                        }`}
                                >
                                    <span>{tab.label}</span>
                                    {tab.meta && (
                                        <span className={`text-[10px] tabular-nums px-1.5 py-0.5 rounded-full ${activeTab === tab.id ? 'bg-white/20 text-white' : 'bg-[#FFFFFF] text-[#0F172A] border border-[#E2E8F0]'}`}>
                                            {tab.meta}
                                        </span>
                                    )}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Read-Only Status Banner */}
                    {isCompleted && (
                        <div className="bg-[#0F172A] text-white px-4 py-3 flex items-center justify-between gap-3 text-xs font-medium border-b border-[#E2E8F0] shrink-0">
                            <div className="flex items-center gap-2 min-w-0">
                                <CheckCircle size={15} strokeWidth={1.75} className="text-[#0B4F6C] shrink-0" />
                                <span className="truncate">Trip completed (read-only).</span>
                            </div>
                            {isOwner && (
                                <button
                                    onClick={handleReopenTrip}
                                    className="min-h-11 bg-[#0B4F6C] hover:bg-[#083D54] text-white px-3.5 py-2 rounded-lg text-xs font-semibold shrink-0"
                                >
                                    Reopen
                                </button>
                            )}
                        </div>
                    )}

                    {/* Main Tab Content */}
                    <div className="flex-1 overflow-y-auto overflow-x-hidden px-4 py-5">
                        <div className="pb-16">
                            <AnimatePresence mode="wait">
                                <motion.div
                                    key={activeTab}
                                    initial={activeTab === 'map' ? { opacity: 0 } : { opacity: 0, y: 8 }}
                                    animate={activeTab === 'map' ? { opacity: 1 } : { opacity: 1, y: 0 }}
                                    exit={activeTab === 'map' ? { opacity: 0 } : { opacity: 0, y: -8 }}
                                    transition={{ duration: 0.16, ease: 'easeOut' }}
                                >
                                    {activeTab === 'itinerary' && (
                                        <Planner
                                            days={days}
                                            setDays={handleSetDays}
                                            user={user}
                                            tripId={tripId}
                                            collaborators={collaborators}
                                            isLoading={detailLoading || daysLoading}
                                            isCompleted={isCompleted}
                                            isRegenerating={isRegenerating}
                                            regeneratingDayId={regeneratingDayId}
                                            onRegenerateDay={handleRegenerateDay}
                                            travelers={travelers}
                                            currencyCode={currency}
                                            onOpenLocationOnMap={handleOpenLocationOnMap}
                                            externalSelectedDayId={plannerSelectedDayId}
                                            clearExternalSelectedDayId={() => setPlannerSelectedDayId(null)}
                                        />
                                    )}
                                    {activeTab === 'travelers' && (
                                        <Travelers
                                            travelers={travelers}
                                            setTravelers={handleSetTravelers}
                                            isCompleted={isCompleted}
                                            tripId={tripId}
                                            user={user}
                                            ownerId={tripData?.ownerId}
                                            collaborators={collaborators}
                                            expenses={expenses}
                                            currencyCode={currency}
                                            onOpenInvite={() => setIsInviteOpen(true)}
                                        />
                                    )}
                                    {activeTab === 'expenses' && (
                                        <Expenses
                                            days={days}
                                            user={user}
                                            tripId={tripId}
                                            budget={budget}
                                            onUpdateTripInfo={handleUpdateTripInfo}
                                            travelers={travelers}
                                            currencyCode={currency}
                                            isCompleted={isCompleted}
                                            expensesProp={expenses}
                                            expensesLoadingProp={expensesLoading}
                                        />
                                    )}
                                    {activeTab === 'map' && (
                                        <TripMap
                                            days={days}
                                            destination={destination}
                                            focusedLocation={focusedMapLocation}
                                            clearFocusedLocation={() => setFocusedMapLocation(null)}
                                            onAddPlaceToDay={handleAddPlaceToDay}
                                            onGoToDay={handleGoToDayInPlanner}
                                            isCompleted={isCompleted}
                                        />
                                    )}
                                </motion.div>
                            </AnimatePresence>
                        </div>
                    </div>
                </div>

                {/* Invite Modal */}
                <InviteModal
                    isOpen={isInviteOpen}
                    onClose={() => setIsInviteOpen(false)}
                    tripId={tripId}
                    tripName={tripName}
                    currentUser={user}
                    currentCollaborators={collaborators}
                />
            </div>
        </div>
    );
};

export default TripDetail;
