import React, { useState, useEffect, useMemo, Suspense, lazy } from 'react';
import { ArrowLeft, Users, Calendar, Share2, Plus, MapPin, CheckCircle } from 'lucide-react';
import { doc, onSnapshot, updateDoc, collection, query, orderBy, writeBatch, deleteField, addDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { appId, createInitialDays, createInitialTravelers } from '../constants';
import { getCurrencySymbol } from '../utils/currency';
import { calculateTripBalances } from '../utils/expenseUtils';
import NotificationBell from './NotificationBell';
import { motion, AnimatePresence } from 'motion/react';
import { useConfirm } from '../context/ConfirmContext';
import { useProfile } from '../context/ProfileContext';
import { getImageUrl } from '../services/plannerService';
import { fetchTripDaysWeather } from '../services/weatherService';
import LazyImage from './ui/LazyImage';
import { LoadingSkeleton } from './common/LoadingSkeleton';

// Lazy-load heavy tab modules & modals so Leaflet/editors load only on demand
const Planner = lazy(() => import('./Planner'));
const Travelers = lazy(() => import('./Travelers'));
const Expenses = lazy(() => import('./Expenses'));
const TripMap = lazy(() => import('./TripMap'));
const InviteModal = lazy(() => import('./InviteModal'));
const AddExpenseModal = lazy(() => import('./AddExpenseModal'));

const TripDetail = ({ user, tripId, setCurrentTripId, initialTab, clearInitialTab }) => {
    const [tripName, setTripName] = useState('My Trip');
    const [destination, setDestination] = useState('');
    const [days, setDays] = useState([]);
    const [travelers, setTravelers] = useState([]);
    const [collaborators, setCollaborators] = useState([]);
    const [activeTab, setActiveTab] = useState(initialTab || 'itinerary');
    const [budget, setBudget] = useState(0);
    const [syncStatus, setSyncStatus] = useState('synced');
    const [detailLoading, setDetailLoading] = useState(false);
    const [isInviteOpen, setIsInviteOpen] = useState(false);
    const [isQuickExpenseOpen, setIsQuickExpenseOpen] = useState(false);
    const hasUnsavedChanges = React.useRef(false);
    const [daysLoading, setDaysLoading] = useState(true);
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
    const [tripWeather, setTripWeather] = useState(null);
    const currencySymbol = getCurrencySymbol(currency || profile?.behavior?.defaultCurrency || 'INR');

    useEffect(() => {
        if (!user || !tripId) return;
        setDetailLoading(true);
        setDaysLoading(true);

        const tripRef = doc(db, 'artifacts', appId, 'trips', tripId);

        const unsubscribeTrip = onSnapshot(tripRef, async (docSnap) => {
            if (hasUnsavedChanges.current) return;

            if (docSnap.exists()) {
                const data = docSnap.data();
                setTripData(data);
                setDetailLoading(false);
                if (data.currency) setCurrency(data.currency);

                if (data.days && Array.isArray(data.days) && data.days.length > 0) {
                    try {
                        const batch = writeBatch(db);
                        const daysCollectionRef = collection(db, 'artifacts', appId, 'trips', tripId, 'days');
                        data.days.forEach((day) => {
                            const newDayRef = doc(daysCollectionRef, String(day.id));
                            batch.set(newDayRef, day);
                        });
                        batch.update(tripRef, { days: deleteField() });
                        await batch.commit();
                    } catch (err) {
                        console.error('Migration failed:', err);
                    }
                    return;
                }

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
            console.error('Error fetching trip details:', error);
            setDetailLoading(false);
        });

        const daysQuery = query(
            collection(db, 'artifacts', appId, 'trips', tripId, 'days'),
            orderBy('id', 'asc')
        );

        const unsubscribeDays = onSnapshot(daysQuery, (snapshot) => {
            const daysData = snapshot.docs.map((d) => d.data());
            if (JSON.stringify(daysData) !== JSON.stringify(days)) {
                setDays(daysData.length > 0 ? daysData : createInitialDays());
            }
            setDaysLoading(false);
        });

        setExpensesLoading(true);
        const expensesQuery = query(
            collection(db, 'artifacts', appId, 'trips', tripId, 'expenses')
        );

        const unsubscribeExpenses = onSnapshot(expensesQuery, (snapshot) => {
            const expensesData = snapshot.docs.map((d) => ({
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
            const spendingOnly = expensesData.filter((item) => item.category !== 'Settlement' && item.splitType !== 'SETTLEMENT');
            const computedActualCost = spendingOnly.reduce((sum, item) => sum + Number(item.amount || 0), 0);
            setExpenses(expensesData);
            setActualCost(computedActualCost);
            setExpensesCount(spendingOnly.length);
            setExpensesLoading(false);
        }, (error) => {
            console.error('Error listening to expenses:', error);
            setExpensesLoading(false);
        });

        return () => {
            unsubscribeTrip();
            unsubscribeDays();
            unsubscribeExpenses();
        };
    }, [user, tripId]);

    const isCompleted = !!tripData?.isCompleted;
    const isOwner = tripData?.ownerId === user?.uid;

    const hasItineraryItems = days.some((day) => day.items && day.items.length > 0);
    const hasExpenses = expensesCount > 0;
    const isMarkCompleteDisabled = !hasItineraryItems || !hasExpenses;

    const totalActivitiesCount = days.reduce((sum, d) => sum + (d.items?.length || 0), 0);
    const pinnedLocationsCount = days.reduce(
        (sum, d) => sum + (d.items?.filter((i) => Number.isFinite(Number(i.location?.lat)) && Number.isFinite(Number(i.location?.lon ?? i.location?.lng))).length || 0),
        0
    );
    const plannedTotal = useMemo(
        () => days.reduce((sum, d) => sum + (d.items || []).reduce((s, i) => s + (Number(i.amount) || 0), 0), 0),
        [days]
    );
    const avgDaily = days.length > 0 ? Math.round(actualCost / days.length) : 0;
    const { myBalance } = useMemo(
        () => calculateTripBalances(expenses, travelers, user?.uid),
        [expenses, travelers, user?.uid]
    );

    const daysWeatherKey = days.map((d) => {
        const pin = (d.items || []).find((i) =>
            Number.isFinite(Number(i?.location?.lat)) &&
            Number.isFinite(Number(i?.location?.lon ?? i?.location?.lng))
        );
        const coordsKey = pin ? `${Number(pin.location.lat).toFixed(3)},${Number(pin.location.lon ?? pin.location.lng).toFixed(3)}` : '';
        return `${d.id}:${d.date || ''}:${d.dayName || ''}:${coordsKey}`;
    }).join('|');

    useEffect(() => {
        if (detailLoading || daysLoading) return;
        if (!destination?.trim() && pinnedLocationsCount === 0) {
            setTripWeather(null);
            return;
        }
        let active = true;
        const timer = setTimeout(() => {
            fetchTripDaysWeather({
                destination,
                days,
                startDate: tripData?.startDate || null,
                endDate: tripData?.endDate || null
            })
                .then((data) => { if (active) setTripWeather(data); })
                .catch(() => { if (active) setTripWeather(null); });
        }, 450);

        return () => {
            active = false;
            clearTimeout(timer);
        };
    }, [destination, tripData?.startDate, tripData?.endDate, daysWeatherKey, pinnedLocationsCount, detailLoading, daysLoading]);

    const formatShortDateRange = () => {
        const datedDays = days.map((d) => d.date).filter(Boolean).sort();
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
        const targetDay = days.find((d) => String(d.id) === String(dayId));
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
                    await updateDoc(docRef, { isCompleted: true, updatedAt: Date.now() });
                    await addDoc(collection(db, 'artifacts', appId, 'trips', tripId, 'activities'), {
                        text: 'marked the trip as completed',
                        type: 'update',
                        timestamp: Date.now(),
                        performedBy: user.uid,
                        userName: user.displayName || 'Traveler',
                        collaborators
                    });
                } catch (error) {
                    console.error('Failed to complete trip:', error);
                }
            }
        });
    };

    const handleReopenTrip = async () => {
        if (!user || !tripId) return;
        try {
            const docRef = doc(db, 'artifacts', appId, 'trips', tripId);
            await updateDoc(docRef, { isCompleted: false, updatedAt: Date.now() });
            await addDoc(collection(db, 'artifacts', appId, 'trips', tripId, 'activities'), {
                text: 'reopened the trip',
                type: 'update',
                timestamp: Date.now(),
                performedBy: user.uid,
                userName: user.displayName || 'Traveler',
                collaborators
            });
        } catch (error) {
            console.error('Failed to reopen trip:', error);
        }
    };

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

    useEffect(() => {
        if (!user || !tripId || detailLoading || !hasUnsavedChanges.current || isCompleted) return;
        const saveData = async () => {
            setSyncStatus('saving');
            try {
                const docRef = doc(db, 'artifacts', appId, 'trips', tripId);
                await updateDoc(docRef, {
                    travelers,
                    tripName,
                    destination,
                    budget,
                    updatedAt: Date.now(),
                    totalCost: actualCost,
                    travelerCount: travelers.length,
                    dayCount: days ? days.length : 0
                });
                setSyncStatus('synced');
                hasUnsavedChanges.current = false;
            } catch (error) {
                console.error('Save error:', error);
                setSyncStatus('error');
            }
        };
        const timer = setTimeout(saveData, 1000);
        return () => clearTimeout(timer);
    }, [travelers, tripName, destination, budget, user, tripId, days, isCompleted, actualCost]);

    useEffect(() => {
        if (!user || !tripId || detailLoading || !tripData) return;
        const dayDates = days ? days.map((d) => d.date).filter(Boolean) : [];
        const computedStartDate = dayDates.length > 0 ? dayDates.reduce((min, d) => (d < min ? d : min), dayDates[0]) : null;
        const computedEndDate = dayDates.length > 0 ? dayDates.reduce((max, d) => (d > max ? d : max), dayDates[0]) : null;
        const computedTotalCost = actualCost;
        const computedDayCount = days ? days.length : 0;
        const computedTravelerCount = travelers ? travelers.length : 0;
        const computedDaysWithActivitiesCount = days ? days.filter((day) => day.items && day.items.length > 0).length : 0;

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
            updateDoc(docRef, updateObj).catch((err) => console.error('Error syncing stats to trip:', err));
        }
    }, [days, travelers, tripData, user, tripId, detailLoading, actualCost]);

    useEffect(() => {
        if (initialTab) {
            setActiveTab(initialTab);
            if (clearInitialTab) clearInitialTab();
        }
    }, [initialTab, clearInitialTab]);

    if (!detailLoading && !tripData) {
        return (
            <div className="flex items-center justify-center min-h-screen bg-app px-4">
                <div className="text-center max-w-md w-full bg-surface border border-line rounded-2xl p-6">
                    <h2 className="text-lg font-bold text-ink">Trip Not Found</h2>
                    <p className="text-ink-muted mt-1 text-sm">This trip doesn&apos;t exist or you don&apos;t have access.</p>
                    <button onClick={() => setCurrentTripId(null)} className="btn-primary mt-5 min-h-11 px-6 text-sm">
                        Back to My Trips
                    </button>
                </div>
            </div>
        );
    }

    const tabs = [
        { id: 'itinerary', label: 'Itinerary', meta: totalActivitiesCount > 0 ? String(totalActivitiesCount) : null },
        { id: 'expenses', label: 'Expenses', meta: expensesCount > 0 ? String(expensesCount) : null },
        { id: 'map', label: 'Map', meta: pinnedLocationsCount > 0 ? String(pinnedLocationsCount) : null },
        { id: 'travelers', label: 'Travelers', meta: travelers.length > 0 ? String(travelers.length) : null }
    ];

    const budgetNum = Number(budget) || 0;
    const budgetPct = budgetNum > 0 ? Math.min(100, Math.round((actualCost / budgetNum) * 100)) : 0;
    const isOverBudget = budgetNum > 0 && actualCost > budgetNum;

    return (
        <div className="min-h-screen w-full overflow-x-hidden bg-app text-ink flex flex-col">
            {/* Sticky Workspace Top Bar (h-16) */}
            <header className="bg-surface/95 backdrop-blur-sm border-b border-line sticky top-0 z-30 h-16">
                <div className="max-w-6xl mx-auto h-full px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-4">
                    <div className="flex items-center gap-1.5 sm:gap-2 flex-1 min-w-0">
                        <button
                            type="button"
                            onClick={() => setCurrentTripId(null)}
                            className="min-w-10 min-h-10 flex items-center justify-center rounded-full text-ink-muted hover:text-ink hover:bg-surface-soft transition-colors shrink-0"
                            title="Back to Dashboard"
                            aria-label="Back to Dashboard"
                        >
                            <ArrowLeft size={20} strokeWidth={1.85} />
                        </button>
                        <input
                            type="text"
                            value={tripName}
                            onChange={(e) => handleUpdateTripInfo('tripName', e.target.value)}
                            disabled={isCompleted}
                            className={`text-sm sm:text-base font-sans font-bold text-ink border-none bg-transparent focus:ring-0 p-0 w-full min-w-0 text-ellipsis placeholder:text-ink-muted text-left tracking-tight outline-none ${isCompleted ? 'cursor-default' : 'cursor-text'}`}
                            placeholder="Untitled Trip"
                        />
                    </div>

                    {/* Inline Desktop Tab Pills */}
                    <nav aria-label="Trip sections" className="hidden lg:flex items-center gap-1 bg-surface-soft border border-line rounded-full p-1 shrink-0">
                        {tabs.map((tab) => (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => setActiveTab(tab.id)}
                                className={`min-h-9 px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors inline-flex items-center gap-1.5 ${activeTab === tab.id
                                        ? 'bg-primary text-white'
                                        : 'text-ink-muted hover:text-ink'
                                    }`}
                            >
                                <span>{tab.label}</span>
                                {tab.meta && (
                                    <span className={`text-[10px] font-mono tabular-nums px-1.5 py-0.5 rounded-full ${activeTab === tab.id ? 'bg-white/20 text-white' : 'bg-surface text-ink border border-line'}`}>
                                        {tab.meta}
                                    </span>
                                )}
                            </button>
                        ))}
                    </nav>

                    <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
                        {!isCompleted && syncStatus !== 'synced' && (
                            <span
                                className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border hidden sm:inline-block ${syncStatus === 'error'
                                        ? 'text-danger-ink bg-danger-soft/60 border-danger/25'
                                        : 'text-ink-muted bg-surface-soft border-line'
                                    }`}
                            >
                                {syncStatus === 'saving' ? 'Saving…' : 'Sync error'}
                            </span>
                        )}

                        {isCompleted ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-secondary-soft text-secondary-ink rounded-full text-[11px] font-semibold uppercase tracking-wider">
                                <CheckCircle size={13} strokeWidth={2} />
                                <span>Done</span>
                            </span>
                        ) : (
                            <button
                                type="button"
                                onClick={handleCompleteTrip}
                                disabled={isMarkCompleteDisabled}
                                className={`min-h-9 inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-full transition-colors border ${isMarkCompleteDisabled
                                        ? 'text-ink-muted bg-surface-soft border-line cursor-not-allowed opacity-60'
                                        : 'text-secondary-ink bg-secondary-soft/70 border-secondary/20 hover:bg-secondary-soft cursor-pointer'
                                    }`}
                                title={isMarkCompleteDisabled ? 'Add at least one itinerary activity and one expense to complete the trip' : 'Complete Trip'}
                            >
                                <CheckCircle size={14} strokeWidth={1.85} />
                                <span className="hidden sm:inline">Complete</span>
                            </button>
                        )}

                        {!isCompleted && (
                            <button
                                type="button"
                                onClick={() => setIsQuickExpenseOpen(true)}
                                className="hidden sm:inline-flex btn-primary min-h-9 px-3.5 py-1.5 text-xs"
                            >
                                <Plus size={14} strokeWidth={2.2} />
                                <span>Log</span>
                            </button>
                        )}

                            {!isCompleted && isOwner && (
                        <button
                            type="button"
                            onClick={() => setIsInviteOpen(true)}
                            className="min-w-10 min-h-10 flex items-center justify-center text-ink-muted hover:text-ink hover:bg-surface-soft rounded-full transition-colors"
                            aria-label="Share trip"
                            title="Share trip"
                        >
                            <Share2 size={18} strokeWidth={1.75} />
                        </button>
                        )}

                        <NotificationBell user={user} tripId={tripId} />
                    </div>
                </div>
            </header>

            {/* Mobile / Tablet Sticky Tab Bar (< lg) */}
            <div className="lg:hidden border-b border-line bg-surface px-3 sm:px-6 z-20 sticky top-16">
                <div className="max-w-6xl mx-auto grid grid-cols-4 gap-1">
                    {tabs.map((tab) => {
                        const isActive = activeTab === tab.id;
                        return (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => setActiveTab(tab.id)}
                                className={`min-h-12 px-1 py-2.5 text-xs font-semibold border-b-2 transition-colors inline-flex items-center justify-center gap-1 whitespace-nowrap ${isActive
                                        ? 'border-primary text-primary-ink'
                                        : 'border-transparent text-ink-muted hover:text-ink'
                                    }`}
                            >
                                <span>{tab.label}</span>
                                {tab.meta && (
                                    <span className={`text-[10px] font-mono tabular-nums ${isActive ? 'text-primary-ink' : 'text-ink-muted'}`}>
                                        ({tab.meta})
                                    </span>
                                )}
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Completed Read-Only Banner */}
            {isCompleted && (
                <div className="bg-primary text-white border-b border-line shrink-0">
                    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-3 text-xs font-medium">
                        <div className="flex items-center gap-2 min-w-0">
                            <CheckCircle size={15} strokeWidth={2} className="text-accent shrink-0" />
                            <span className="truncate">Trip completed — workspace is read-only.</span>
                        </div>
                        {isOwner && (
                            <button
                                type="button"
                                onClick={handleReopenTrip}
                                className="min-h-9 bg-white text-[#00355F] hover:bg-white/90 px-4 py-1.5 rounded-full text-xs font-semibold shrink-0 transition-colors"
                            >
                                Reopen
                            </button>
                        )}
                    </div>
                </div>
            )}

            {/* Main Responsive Grid (8/4 on Desktop, stacked on Mobile) */}
            <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-5 sm:py-6 pb-16">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    {/* Right/Top Trip Summary Aside (ordered first on mobile, sticky right on desktop) */}
                    <aside className="lg:col-span-4 lg:order-2 lg:sticky lg:top-20 space-y-4 min-w-0">
                        <div className="bg-surface border border-line rounded-2xl overflow-hidden">
                            {/* Cover Image */}
                            <div className="h-28 lg:h-36 relative bg-surface-soft overflow-hidden border-b border-line">
                                {(tripData?.imageUrl || (tripData?.destination || destination)) && (
                                    <LazyImage
                                        src={getImageUrl(tripData?.imageUrl || `/media/destination?q=${encodeURIComponent((tripData?.destination || destination).replace(/\s*\([^)]*\)\s*$/, '').trim())}`)}
                                        alt={tripData?.destination || destination || 'Trip destination'}
                                        className="absolute inset-0 w-full h-full object-cover"
                                    />
                                )}
                                <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
                                <div className="absolute bottom-2.5 left-3.5 right-3.5 flex items-center gap-1.5 text-white">
                                    <MapPin size={14} strokeWidth={2} className="shrink-0" />
                                    <input
                                        type="text"
                                        value={destination}
                                        onChange={(e) => handleUpdateTripInfo('destination', e.target.value)}
                                        disabled={isCompleted}
                                        placeholder="Add Destination"
                                        className={`bg-transparent border-none text-base font-bold text-white placeholder-white/75 p-0 focus:ring-0 outline-none w-full tracking-tight drop-shadow-sm ${isCompleted ? 'cursor-default' : 'cursor-text'}`}
                                    />
                                </div>
                            </div>

                            {/* Summary Metrics */}
                            <div className="p-4 space-y-3.5 text-left">
                                <div className="flex items-center flex-wrap gap-x-2.5 gap-y-1 text-[11px] font-mono text-ink-muted tabular-nums">
                                    <span className="inline-flex items-center gap-1">
                                        <Calendar size={12} strokeWidth={1.75} /> {formatShortDateRange()}
                                    </span>
                                    <span>·</span>
                                    <span className="inline-flex items-center gap-1">
                                        <Users size={12} strokeWidth={1.75} /> {travelers.length} traveler{travelers.length === 1 ? '' : 's'}
                                    </span>
                                </div>

                                <div className="hidden lg:block pt-3 border-t border-line space-y-2.5">
                                    <div>
                                        <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                                            Total Spent (excl. settlements)
                                        </p>
                                        <p className={`text-2xl font-mono font-bold tabular-nums mt-0.5 ${isOverBudget ? 'text-danger-ink' : 'text-ink'}`}>
                                            {currencySymbol}{actualCost.toLocaleString()}
                                        </p>
                                        {plannedTotal > 0 && (
                                            <p className="text-[11px] font-mono text-ink-muted mt-0.5 tabular-nums">
                                                Plan {currencySymbol}{plannedTotal.toLocaleString()}
                                                {actualCost > 0 && (
                                                    <span className={actualCost > plannedTotal ? ' text-danger-ink font-semibold' : ' text-secondary font-semibold'}>
                                                        {' '}· {actualCost > plannedTotal ? `+${currencySymbol}${(actualCost - plannedTotal).toLocaleString()} over` : `${currencySymbol}${(plannedTotal - actualCost).toLocaleString()} under`}
                                                    </span>
                                                )}
                                            </p>
                                        )}
                                    </div>

                                    {budgetNum > 0 && (
                                        <div className="space-y-1">
                                            <div className="h-2 w-full bg-surface-muted rounded-full overflow-hidden">
                                                <div
                                                    className={`h-full rounded-full transition-all duration-300 ${isOverBudget ? 'bg-danger' : 'bg-primary'}`}
                                                    style={{ width: `${budgetPct}%` }}
                                                />
                                            </div>
                                            <p className="text-[11px] font-mono text-ink-muted tabular-nums">
                                                {budgetPct}% of {currencySymbol}{budgetNum.toLocaleString()} cap
                                            </p>
                                        </div>
                                    )}

                                    <div className="grid grid-cols-3 gap-2 pt-2 border-t border-line">
                                        <div>
                                            <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-muted">Daily Avg</p>
                                            <p className="text-xs font-mono font-bold text-ink tabular-nums mt-0.5">{currencySymbol}{avgDaily.toLocaleString()}</p>
                                        </div>
                                        <div className="border-l border-line pl-2">
                                            <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-muted">Position</p>
                                            <p className={`text-xs font-mono font-bold tabular-nums mt-0.5 ${myBalance > 0 ? 'text-secondary' : myBalance < 0 ? 'text-danger-ink' : 'text-ink-muted'}`}>
                                                {myBalance === 0 ? '₹0' : `${myBalance > 0 ? '+' : '-'}${currencySymbol}${Math.abs(myBalance).toLocaleString()}`}
                                            </p>
                                        </div>
                                        <div className="border-l border-line pl-2">
                                            <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-muted">Budget</p>
                                            <p className="text-xs font-mono font-bold text-ink tabular-nums mt-0.5">
                                                {budgetNum > 0 ? `${currencySymbol}${budgetNum.toLocaleString()}` : '—'}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </aside>

                    {/* Left/Main Active Tab Content */}
                    <section className="lg:col-span-8 lg:order-1 min-w-0">
                        <AnimatePresence mode="wait">
                            <motion.div
                                key={activeTab}
                                initial={activeTab === 'map' ? { opacity: 0 } : { opacity: 0, y: 6 }}
                                animate={activeTab === 'map' ? { opacity: 1 } : { opacity: 1, y: 0 }}
                                exit={activeTab === 'map' ? { opacity: 0 } : { opacity: 0, y: -6 }}
                                transition={{ duration: 0.16, ease: 'easeOut' }}
                            >
                                <Suspense fallback={<LoadingSkeleton count={3} height="h-28" />}>
                                    {activeTab === 'itinerary' && (
                                        <Planner
                                            days={days}
                                            setDays={handleSetDays}
                                            user={user}
                                            tripId={tripId}
                                            collaborators={collaborators}
                                            isLoading={detailLoading || daysLoading}
                                            isCompleted={isCompleted}
                                            travelers={travelers}
                                            currencyCode={currency}
                                            onOpenLocationOnMap={handleOpenLocationOnMap}
                                            externalSelectedDayId={plannerSelectedDayId}
                                            clearExternalSelectedDayId={() => setPlannerSelectedDayId(null)}
                                            tripWeather={tripWeather}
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
                                </Suspense>
                            </motion.div>
                        </AnimatePresence>
                    </section>
                </div>
            </main>

            <Suspense fallback={null}>
                {isInviteOpen && (
                    <InviteModal
                        isOpen={isInviteOpen}
                        onClose={() => setIsInviteOpen(false)}
                        tripId={tripId}
                        tripName={tripName}
                        currentUser={user}
                        currentCollaborators={collaborators}
                    />
                )}
                {isQuickExpenseOpen && !isCompleted && (
                    <AddExpenseModal
                        isOpen={isQuickExpenseOpen && !isCompleted}
                        onClose={() => setIsQuickExpenseOpen(false)}
                        user={user}
                        tripId={tripId}
                        travelers={travelers}
                        days={days}
                    />
                )}
            </Suspense>
        </div>
    );
};

export default TripDetail;
