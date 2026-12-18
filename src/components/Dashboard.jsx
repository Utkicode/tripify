import React from 'react';
import { ArrowRight, Plus } from 'lucide-react';
import { useProfile } from '../context/ProfileContext';
import { getCurrencySymbol } from '../utils/currency';
import { EMPTY_STATE_MESSAGES } from './dashboard/SmartExamples';

import NBAWidget from './dashboard/NBAWidget';
import InsightCard from './dashboard/InsightCard';
import TripStoryCard from './dashboard/TripStoryCard';
import SmartTipWidget from './dashboard/SmartTipWidget';
import { calculateGlobalStats, calculateTripStats } from '../utils/analytics';

import { DashboardSkeleton } from './common/LoadingSkeleton';

const Dashboard = ({ tripsList, setCurrentTripId, createNewTrip, setCurrentView, setTargetTab, isLoading }) => {
    const { profile, user } = useProfile();

    const currencyCode = profile?.behavior?.defaultCurrency || 'INR';
    const currencySymbol = getCurrencySymbol(currencyCode);
    const displayName = profile?.identity?.displayName || user?.displayName || 'Traveler';
    const firstName = displayName.split(' ')[0];

    const { totalBudget, totalSpent } = React.useMemo(() => calculateGlobalStats(tripsList), [tripsList]);

    const processedTripsList = React.useMemo(() => {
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

    const enrichedTrips = React.useMemo(() => {
        return processedTripsList.map(trip => {
            const stats = calculateTripStats(trip);
            return { ...trip, ...stats, totalCost: stats.spent };
        });
    }, [processedTripsList]);

    if (isLoading) return <DashboardSkeleton />;

    const totalTrips = processedTripsList.length;

    const upcomingTrips = processedTripsList
        .filter(t => !t.isArchived)
        .sort((a, b) => (a.startDate || 0) - (b.startDate || 0))
        .slice(0, 3);

    const activeHeroTrip = enrichedTrips.find(t => !t.isArchived && !t.isCompleted) || enrichedTrips[0] || null;
    const heroBudget = activeHeroTrip ? (activeHeroTrip.budget || totalBudget) : totalBudget;
    const heroSpent = activeHeroTrip ? (activeHeroTrip.spent || 0) : totalSpent;
    const heroRemaining = heroBudget > 0 ? heroBudget - heroSpent : null;

    const handleNBAAction = (action) => {
        if (action.action === 'create_trip') {
            createNewTrip();
        } else if (action.id && action.id.startsWith('add_dest_')) {
            createNewTrip(action.tripId);
        } else if (action.tripId) {
            setCurrentTripId(action.tripId);
            if (action.action === 'view_trip_expenses') setTargetTab('expenses');
            if (action.action === 'view_trip_itinerary') setTargetTab('itinerary');
        }
    };

    const handleTipAction = (action) => {
        if (upcomingTrips.length === 0) {
            createNewTrip();
            return;
        }

        const tripId = upcomingTrips[0].id;
        let tab = 'itinerary';

        switch (action) {
            case 'view_expenses': tab = 'expenses'; break;
            case 'view_files': tab = 'files'; break;
            case 'open_checklist': tab = 'itinerary'; break;
            case 'view_itinerary': tab = 'itinerary'; break;
            default: return;
        }

        setTargetTab(tab);
        setCurrentTripId(tripId);
    };

    const formatMoney = (amount) => {
        return `${currencySymbol}${(amount || 0).toLocaleString()}`;
    };

    const greeting = (() => {
        const hours = new Date().getHours();
        if (hours < 12) return 'Good Morning';
        if (hours < 18) return 'Good Afternoon';
        return 'Good Evening';
    })();

    return (
        <div className="space-y-6 pb-8 overflow-x-hidden text-left">
            {/* 1. Left-aligned Header */}
            <header className="flex items-end justify-between gap-3">
                <div className="text-left min-w-0">
                    <p className="text-[11px] font-medium uppercase tracking-wider text-[#475569] mb-0.5">
                        {greeting}
                    </p>
                    <h1 className="text-2xl font-bold text-[#0F172A] tracking-tight leading-tight truncate">
                        Hello, {firstName}.
                    </h1>
                </div>

                <button
                    onClick={createNewTrip}
                    className="btn-primary min-h-11 px-4 py-2.5 rounded-lg flex items-center gap-1.5 shrink-0 text-sm"
                >
                    <Plus size={16} strokeWidth={1.75} />
                    <span>New Trip</span>
                </button>
            </header>

            {/* 2. Single Hero Summary Card (bg-white ONLY for this summary card) */}
            <section aria-label="Active trip budget summary" className="bg-white border border-[#E2E8F0] rounded-2xl p-4 text-left">
                <div className="flex items-start justify-between gap-3 pb-4 border-b border-[#E2E8F0]">
                    <div className="text-left min-w-0">
                        <p className="text-[11px] font-medium uppercase tracking-wider text-[#475569] mb-1 truncate">
                            {activeHeroTrip ? `Active Trip · ${activeHeroTrip.tripName || activeHeroTrip.destination || 'Untitled'}` : 'Total Budget Overview'}
                        </p>
                        <p className="text-3xl font-bold text-[#0F172A] tabular-nums tracking-tight leading-none">
                            {formatMoney(heroSpent)}
                        </p>
                        <p className="text-xs text-[#475569] mt-1.5 tabular-nums">
                            {heroBudget > 0 ? (
                                <>
                                    of {formatMoney(heroBudget)} budgeted
                                    {heroRemaining !== null && (
                                        <span className={heroRemaining >= 0 ? ' text-[#0B4F6C] font-medium' : ' text-[#DC2626] font-medium'}>
                                            {' '}· {heroRemaining >= 0 ? `${formatMoney(heroRemaining)} left` : `${formatMoney(Math.abs(heroRemaining))} over`}
                                        </span>
                                    )}
                                </>
                            ) : (
                                'No budget limit set yet'
                            )}
                        </p>
                    </div>

                    {activeHeroTrip && (
                        <button
                            onClick={() => { setTargetTab('expenses'); setCurrentTripId(activeHeroTrip.id); }}
                            className="min-h-11 px-3 py-2 rounded-lg bg-[#F1F5F9] border border-[#E2E8F0] text-xs font-semibold text-[#0F172A] hover:border-[#0B4F6C] inline-flex items-center gap-1 shrink-0"
                        >
                            Wallet <ArrowRight size={13} strokeWidth={1.75} />
                        </button>
                    )}
                </div>

                {/* Divider-separated metric strip */}
                <div className="pt-3 divide-y divide-[#E2E8F0]">
                    <InsightCard
                        label="Active Trips"
                        value={totalTrips}
                        subtext="Planned adventures"
                        trend="up"
                        trendLabel="+1"
                    />
                    <InsightCard
                        label="Total Budget"
                        value={formatMoney(totalBudget)}
                        subtext="Across all trips"
                    />
                    <InsightCard
                        label="Actual Spent"
                        value={formatMoney(totalSpent)}
                        subtext="Recorded spend"
                        trend={totalSpent > totalBudget ? 'down' : 'up'}
                        trendLabel={totalSpent > totalBudget ? 'Over Budget' : 'Under Budget'}
                    />
                </div>
            </section>

            {/* 3. Flat Recommendations & Tips */}
            <section className="border-t border-[#E2E8F0]">
                <NBAWidget
                    trips={enrichedTrips}
                    user={user}
                    onActionClick={handleNBAAction}
                />
                <SmartTipWidget onViewTip={handleTipAction} />
            </section>

            {/* 4. Full-Bleed Trips List (1px bottom borders) */}
            <section className="space-y-2">
                <div className="flex justify-between items-center">
                    <div className="text-left">
                        <h2 className="text-base font-bold text-[#0F172A] tracking-tight">
                            Your Adventures
                        </h2>
                        <p className="text-[11px] font-medium uppercase tracking-wider text-[#475569]">
                            Recent itineraries
                        </p>
                    </div>
                    {tripsList.length > 3 && (
                        <button
                            onClick={() => setCurrentView('trips')}
                            className="min-h-11 px-2 font-semibold text-[#0B4F6C] hover:underline inline-flex items-center gap-1 text-xs shrink-0"
                        >
                            View All <ArrowRight size={14} strokeWidth={1.75} />
                        </button>
                    )}
                </div>

                {upcomingTrips.length === 0 ? (
                    <div className="border-y border-[#E2E8F0] py-6 text-left">
                        <p className="text-[11px] font-medium uppercase tracking-wider text-[#475569] mb-1">
                            No Trips Planned
                        </p>
                        <h3 className="text-base font-bold text-[#0F172A] mb-1">
                            {EMPTY_STATE_MESSAGES.no_trips.headline}
                        </h3>
                        <p className="text-[#475569] mb-4 leading-relaxed text-sm">
                            {EMPTY_STATE_MESSAGES.no_trips.subhead}
                        </p>
                        <button
                            onClick={createNewTrip}
                            className="btn-primary min-h-11 px-5 py-2.5 rounded-lg text-sm"
                        >
                            {EMPTY_STATE_MESSAGES.no_trips.cta}
                        </button>
                    </div>
                ) : (
                    <div className="border-y border-[#E2E8F0]">
                        {upcomingTrips.map(trip => (
                            <TripStoryCard
                                key={trip.id}
                                trip={trip}
                                onClick={setCurrentTripId}
                            />
                        ))}
                    </div>
                )}
            </section>
        </div>
    );
};

export default Dashboard;
