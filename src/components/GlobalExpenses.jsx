import { useMemo, useState, useEffect, useCallback } from 'react';
import { useProfile } from '../context/ProfileContext';
import { getCurrencySymbol } from '../utils/currency';
import { calculateGlobalStats } from '../utils/analytics';
import ExpenseAnalytics from './dashboard/ExpenseAnalytics';
import AddExpenseModal from './AddExpenseModal';
import {
    Download, Loader2, Wallet, Tag, Calendar,
    ChevronDown, ChevronUp, ArrowUpRight, Plus
} from 'lucide-react';
import { CATEGORIES } from '../constants';
import { generateExpenseReport, fetchAllExpenses } from '../utils/pdfGenerator';
import { LoadingSkeleton } from './common/LoadingSkeleton';
import Pagination from './ui/Pagination';

const TRANSACTIONS_PAGE_SIZE = 10;

const formatShortDate = (iso) => {
    if (!iso) return '';
    const d = new Date(`${iso}T00:00:00`);
    return isNaN(d.getTime()) ? iso : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};

const getTripComparisonInsight = (trip, symbol) => {
    const budget = Number(trip.budget) || 0;
    const planned = Number(trip.totalItineraryEstimate) || 0;
    const actual = Number(trip.totalActualSpend) || 0;

    if (actual === 0 && planned === 0 && budget === 0) {
        return 'No budget, itinerary estimates, or expenses recorded yet.';
    }
    if (actual === 0 && planned > 0) {
        return `Itinerary estimates ${symbol}${planned.toLocaleString()} across ${trip.plannedActivitiesCount || 0} planned activities.`;
    }
    if (budget > 0 && actual > budget) {
        return `Spent ${symbol}${(actual - budget).toLocaleString()} over your ${symbol}${budget.toLocaleString()} trip budget.`;
    }
    if (planned > 0 && actual > planned) {
        const budgetLeft = budget > 0 ? ` · ${symbol}${(budget - actual).toLocaleString()} left in budget` : '';
        return `${symbol}${(actual - planned).toLocaleString()} above itinerary plan${budgetLeft}.`;
    }
    if (planned > 0 && actual <= planned) {
        const budgetLeft = budget > 0 ? ` · ${symbol}${(budget - actual).toLocaleString()} left in budget` : '';
        return `${symbol}${(planned - actual).toLocaleString()} under itinerary plan${budgetLeft}.`;
    }
    if (budget > 0) {
        return `${symbol}${(budget - actual).toLocaleString()} remaining from your ${symbol}${budget.toLocaleString()} budget.`;
    }
    return `Total actual spend of ${symbol}${actual.toLocaleString()} logged.`;
};

const GlobalExpenses = ({ tripsList, setCurrentTripId = null }) => {
    const { profile, user } = useProfile();
    const [isGenerating, setIsGenerating] = useState(false);
    const [enrichedTrips, setEnrichedTrips] = useState([]);
    const [isLoadingData, setIsLoadingData] = useState(true);
    const [expenseModalConfig, setExpenseModalConfig] = useState({ isOpen: false, tripId: null });
    const [showTripSelector, setShowTripSelector] = useState(false);
    const [expandedTripIds, setExpandedTripIds] = useState({});
    const [txTripFilter, setTxTripFilter] = useState('all');
    const [txPage, setTxPage] = useState(1);

    const currencyCode = profile?.behavior?.defaultCurrency || 'INR';
    const currencySymbol = getCurrencySymbol(currencyCode);

    const loadExpenses = useCallback(async () => {
        if (!tripsList || tripsList.length === 0) {
            setEnrichedTrips([]);
            setIsLoadingData(false);
            return;
        }

        setIsLoadingData(true);
        try {
            const data = await fetchAllExpenses(tripsList);
            setEnrichedTrips(data);
        } catch (error) {
            console.error("Failed to load global expenses:", error);
        } finally {
            setIsLoadingData(false);
        }
    }, [tripsList]);

    useEffect(() => {
        loadExpenses();
    }, [loadExpenses]);

    const { totalBudget, totalSpent, totalPlanned, categoryTotals, plannedCategoryTotals } = useMemo(
        () => calculateGlobalStats(enrichedTrips),
        [enrichedTrips]
    );

    const allTransactions = useMemo(() => {
        const txs = [];
        enrichedTrips.forEach(trip => {
            if (trip.expenses) {
                txs.push(...trip.expenses);
            }
        });
        return txs.sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));
    }, [enrichedTrips]);

    const filteredTransactions = useMemo(() => {
        if (txTripFilter === 'all') return allTransactions;
        return allTransactions.filter(tx => String(tx.tripId) === String(txTripFilter));
    }, [allTransactions, txTripFilter]);

    const totalTxPages = Math.max(1, Math.ceil(filteredTransactions.length / TRANSACTIONS_PAGE_SIZE));
    const safeTxPage = Math.min(txPage, totalTxPages);
    const paginatedTransactions = useMemo(() => {
        const start = (safeTxPage - 1) * TRANSACTIONS_PAGE_SIZE;
        return filteredTransactions.slice(start, start + TRANSACTIONS_PAGE_SIZE);
    }, [filteredTransactions, safeTxPage]);

    useEffect(() => {
        setTxPage(1);
    }, [txTripFilter]);

    useEffect(() => {
        if (txPage > totalTxPages) {
            setTxPage(totalTxPages);
        }
    }, [txPage, totalTxPages]);

    const activeTrips = useMemo(
        () => (tripsList || []).filter(t => !t.isCompleted),
        [tripsList]
    );

    const selectedModalTrip = useMemo(
        () => enrichedTrips.find(t => t.id === expenseModalConfig.tripId) || tripsList?.find(t => t.id === expenseModalConfig.tripId) || null,
        [enrichedTrips, tripsList, expenseModalConfig.tripId]
    );

    const handleAddExpenseClick = () => {
        if (activeTrips.length === 0) return;
        if (activeTrips.length === 1) {
            setExpenseModalConfig({ isOpen: true, tripId: activeTrips[0].id });
        } else {
            setShowTripSelector(true);
        }
    };

    const toggleTripExpanded = (tripId) => {
        setExpandedTripIds(prev => ({ ...prev, [tripId]: !prev[tripId] }));
    };

    const handleExport = async () => {
        setIsGenerating(true);
        try {
            await generateExpenseReport(user, profile, tripsList, profile?.behavior?.defaultCurrency);
        } catch (error) {
            console.error("Export failed:", error);
            alert("Failed to generate report. Please try again.");
        } finally {
            setIsGenerating(false);
        }
    };

    if (isLoadingData) {
        return (
            <div className="w-full">
                <LoadingSkeleton count={3} height="h-32" />
            </div>
        );
    }

    if (!tripsList || tripsList.length === 0) {
        return (
            <div className="border-y border-line py-6 text-left mt-2">
                <p className="text-[11px] font-medium uppercase tracking-wider text-ink-muted mb-1">Overview</p>
                <h3 className="text-base font-bold text-ink mb-1">No Expenses Yet</h3>
                <p className="text-sm text-ink-muted">
                    Create a trip and log some expenses to see your global financial overview here.
                </p>
            </div>
        );
    }

    return (
        <div className="w-full space-y-6 overflow-x-hidden text-left">
            {/* 1. Left-aligned Header */}
            <header className="flex items-end justify-between gap-3">
                <div className="text-left min-w-0">
                    <p className="text-[11px] font-medium uppercase tracking-wider text-ink-muted mb-0.5">
                        Plan vs. Reality
                    </p>
                    <h1 className="text-2xl font-bold text-ink tracking-tight leading-tight">
                        Expenses &amp; Budgets
                    </h1>
                    <p className="text-xs text-ink-muted mt-0.5 tabular-nums">
                        Comparing {tripsList.length} trip{tripsList.length === 1 ? '' : 's'} · budget, itinerary plan &amp; actual spend
                    </p>
                </div>

                <button
                    onClick={handleExport}
                    disabled={isGenerating}
                    className="btn-primary min-h-11 flex items-center gap-1.5 px-4 py-2 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed text-xs shrink-0"
                >
                    {isGenerating ? <Loader2 size={15} strokeWidth={1.75} className="animate-spin" /> : <Download size={15} strokeWidth={1.75} />}
                    <span>{isGenerating ? 'Exporting...' : 'Export'}</span>
                </button>
            </header>

            {/* 2. Simple Overview Card: Budget vs Itinerary Plan vs Actual */}
            <ExpenseAnalytics
                totalBudget={totalBudget}
                totalPlanned={totalPlanned}
                totalSpent={totalSpent}
                categoryTotals={categoryTotals}
                plannedCategoryTotals={plannedCategoryTotals}
                currencySymbol={currencySymbol}
                onAddExpense={activeTrips.length > 0 ? handleAddExpenseClick : null}
                tripsCount={tripsList.length}
            />

            {/* 3. Detailed Per-Trip Comparison */}
            <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                    <div>
                        <h3 className="text-sm font-bold text-ink tracking-tight">Trip-by-Trip Comparison</h3>
                        <p className="text-xs text-ink-muted">How each trip was planned vs. what it actually cost</p>
                    </div>
                </div>

                <div className="space-y-3">
                    {enrichedTrips.map(trip => {
                        const budget = Number(trip.budget) || 0;
                        const planned = Number(trip.totalItineraryEstimate) || 0;
                        const actual = Number(trip.totalActualSpend) || 0;
                        const scaleMax = Math.max(budget, planned, actual, 1);
                        const plannedBarPct = planned > 0 ? Math.max(Math.round((planned / scaleMax) * 100), 4) : 0;
                        const actualBarPct = actual > 0 ? Math.max(Math.round((actual / scaleMax) * 100), 4) : 0;
                        const isOverBudget = budget > 0 && actual > budget;
                        const isExpanded = Boolean(expandedTripIds[trip.id]);

                        const tripCategoryRows = CATEGORIES.map(cat => ({
                            name: cat.name,
                            color: cat.color,
                            planned: Number(trip.plannedCategoryTotals?.[cat.name] || 0),
                            actual: Number(trip.actualCategoryTotals?.[cat.name] || 0)
                        })).filter(c => c.planned > 0 || c.actual > 0);

                        const maxTripCatVal = tripCategoryRows.reduce((m, c) => Math.max(m, c.planned, c.actual), 0);

                        const statusLabel = trip.isCompleted
                            ? { text: 'Completed', cls: 'text-primary-ink bg-surface-soft' }
                            : isOverBudget
                                ? { text: 'Over Budget', cls: 'text-danger-ink bg-surface-soft' }
                                : budget > 0
                                    ? { text: 'On Track', cls: 'text-primary-ink bg-surface-soft' }
                                    : { text: 'No Budget', cls: 'text-ink-muted bg-surface-soft' };

                        return (
                            <div key={trip.id} className="bg-surface border border-line rounded-2xl p-4 space-y-3.5">
                                {/* Header */}
                                <div className="flex items-start justify-between gap-2">
                                    <div className="min-w-0">
                                        <div className="flex items-center gap-2 flex-wrap">
                                            <h4 className="font-bold text-ink text-base tracking-tight truncate">
                                                {trip.tripName || trip.destination || 'Untitled Trip'}
                                            </h4>
                                            <span className={`text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full border border-line ${statusLabel.cls}`}>
                                                {statusLabel.text}
                                            </span>
                                        </div>
                                        <p className="text-[11px] font-medium uppercase tracking-wider text-ink-muted mt-0.5 tabular-nums flex flex-wrap items-center gap-x-1.5">
                                            {trip.destination && <span>{trip.destination}</span>}
                                            {trip.startDate && (
                                                <>
                                                    {trip.destination && <span>·</span>}
                                                    <span>{formatShortDate(trip.startDate)}{trip.endDate ? ` – ${formatShortDate(trip.endDate)}` : ''}</span>
                                                </>
                                            )}
                                            <span>·</span>
                                            <span>{trip.plannedDaysCount}/{trip.totalDaysCount} days planned</span>
                                        </p>
                                    </div>

                                    {setCurrentTripId && (
                                        <button
                                            type="button"
                                            onClick={() => setCurrentTripId(trip.id)}
                                            className="min-h-9 px-2.5 py-1 rounded-lg bg-surface-soft border border-line hover:border-primary text-xs font-semibold text-primary-ink inline-flex items-center gap-1 shrink-0"
                                        >
                                            <span>Open</span>
                                            <ArrowUpRight size={13} strokeWidth={1.75} />
                                        </button>
                                    )}
                                </div>

                                {/* 3-Number Trip Snapshot */}
                                <div className="grid grid-cols-3 gap-2 bg-app border border-line rounded-xl p-2.5">
                                    <div>
                                        <p className="text-[10px] font-medium uppercase tracking-wider text-ink-muted">Budget</p>
                                        <p className="text-xs sm:text-sm font-bold text-ink tabular-nums mt-0.5">
                                            {budget > 0 ? `${currencySymbol}${budget.toLocaleString()}` : 'Not set'}
                                        </p>
                                    </div>
                                    <div className="border-l border-line pl-2">
                                        <p className="text-[10px] font-medium uppercase tracking-wider text-ink-muted">Planned Est.</p>
                                        <p className="text-xs sm:text-sm font-bold text-ink tabular-nums mt-0.5">
                                            {planned > 0 ? `${currencySymbol}${planned.toLocaleString()}` : '—'}
                                        </p>
                                    </div>
                                    <div className="border-l border-line pl-2">
                                        <p className="text-[10px] font-medium uppercase tracking-wider text-ink-muted">Actual</p>
                                        <p className={`text-xs sm:text-sm font-bold tabular-nums mt-0.5 ${isOverBudget ? 'text-danger-ink' : 'text-primary-ink'}`}>
                                            {currencySymbol}{actual.toLocaleString()}
                                        </p>
                                    </div>
                                </div>

                                {/* Simple Dual Comparison Graph (Planned vs Actual against Budget scale) */}
                                {(planned > 0 || actual > 0) && (
                                    <div className="space-y-2">
                                        {planned > 0 && (
                                            <div className="space-y-1">
                                                <div className="flex justify-between text-[11px] font-medium text-ink-muted tabular-nums">
                                                    <span>Itinerary Plan</span>
                                                    <span>{currencySymbol}{planned.toLocaleString()}</span>
                                                </div>
                                                <div className="h-2 bg-surface-soft rounded-full overflow-hidden">
                                                    <div
                                                        className="h-full rounded-full bg-[#9CA3AF] transition-all duration-300"
                                                        style={{ width: `${plannedBarPct}%` }}
                                                    />
                                                </div>
                                            </div>
                                        )}
                                        <div className="space-y-1">
                                            <div className="flex justify-between text-[11px] font-medium text-ink tabular-nums">
                                                <span>Actual Spent ({trip.expenses?.length || 0} logged)</span>
                                                <span className="font-bold">{currencySymbol}{actual.toLocaleString()}</span>
                                            </div>
                                            <div className="h-2 bg-surface-soft rounded-full overflow-hidden">
                                                <div
                                                    className={`h-full rounded-full transition-all duration-300 ${isOverBudget ? 'bg-danger' : 'bg-primary'}`}
                                                    style={{ width: `${actualBarPct}%` }}
                                                />
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* Plain-English Insight */}
                                <p className="text-xs text-ink-muted">
                                    {getTripComparisonInsight(trip, currencySymbol)}
                                </p>

                                {/* Footer Actions: Expand Category Breakdown + Log Expense */}
                                <div className="pt-2 border-t border-line flex items-center justify-between gap-2">
                                    <button
                                        type="button"
                                        onClick={() => toggleTripExpanded(trip.id)}
                                        className="min-h-10 text-xs font-semibold text-ink hover:text-primary-ink inline-flex items-center gap-1"
                                    >
                                        <span>{isExpanded ? 'Hide category comparison' : 'Compare by category'}</span>
                                        {isExpanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                                    </button>

                                    {!trip.isCompleted && (
                                        <button
                                            type="button"
                                            onClick={() => setExpenseModalConfig({ isOpen: true, tripId: trip.id })}
                                            className="min-h-10 px-3 py-1.5 rounded-lg bg-surface-soft border border-line hover:border-primary text-xs font-semibold text-ink inline-flex items-center gap-1"
                                        >
                                            <Plus size={13} strokeWidth={1.75} className="text-primary-ink" />
                                            <span>Log Expense</span>
                                        </button>
                                    )}
                                </div>

                                {/* Expanded Per-Trip Category Comparison */}
                                {isExpanded && (
                                    <div className="pt-3 border-t border-line space-y-2.5">
                                        {tripCategoryRows.length === 0 ? (
                                            <p className="text-xs text-ink-muted">
                                                No planned category estimates or expenses for this trip yet.
                                            </p>
                                        ) : (
                                            tripCategoryRows.map(cat => {
                                                const diff = cat.actual - cat.planned;
                                                const pWidth = maxTripCatVal > 0 && cat.planned > 0 ? Math.max(Math.round((cat.planned / maxTripCatVal) * 100), 4) : 0;
                                                const aWidth = maxTripCatVal > 0 && cat.actual > 0 ? Math.max(Math.round((cat.actual / maxTripCatVal) * 100), 4) : 0;
                                                return (
                                                    <div key={cat.name} className="space-y-1 text-xs">
                                                        <div className="flex items-center justify-between gap-2">
                                                            <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
                                                                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: cat.color }} />
                                                                {cat.name}
                                                            </span>
                                                            <span className="tabular-nums text-ink-muted">
                                                                Plan {currencySymbol}{cat.planned.toLocaleString()} ·{' '}
                                                                <strong className="text-ink">Actual {currencySymbol}{cat.actual.toLocaleString()}</strong>
                                                                {cat.planned > 0 && cat.actual > 0 && (
                                                                    <span className={diff > 0 ? ' text-danger-ink' : ' text-primary-ink'}>
                                                                        {' '}({diff > 0 ? `+${currencySymbol}${diff.toLocaleString()}` : `-${currencySymbol}${Math.abs(diff).toLocaleString()}`})
                                                                    </span>
                                                                )}
                                                            </span>
                                                        </div>
                                                        <div className="space-y-1">
                                                            <div className="h-1.5 bg-surface-soft rounded-full overflow-hidden">
                                                                <div className="h-full rounded-full" style={{ width: `${aWidth}%`, backgroundColor: cat.color }} />
                                                            </div>
                                                            {cat.planned > 0 && (
                                                                <div className="h-1 bg-app rounded-full overflow-hidden">
                                                                    <div className="h-full rounded-full bg-[#D6D3CD]" style={{ width: `${pWidth}%` }} />
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                );
                                            })
                                        )}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* 4. Recent Transactions with Trip Filter */}
            <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-ink tracking-tight">Recent Actual Expenses</h3>
                    {filteredTransactions.length > 0 && (
                        <span className="text-[11px] font-medium uppercase tracking-wider text-ink-muted tabular-nums">
                            {filteredTransactions.length} logged
                        </span>
                    )}
                </div>

                {enrichedTrips.length > 1 && (
                    <div className="flex items-center gap-1.5 overflow-x-auto flex-nowrap pb-1 scrollbar-hide">
                        <button
                            type="button"
                            onClick={() => setTxTripFilter('all')}
                            className={`min-h-10 px-3.5 py-1.5 rounded-full text-xs font-medium border whitespace-nowrap shrink-0 transition-colors ${txTripFilter === 'all'
                                ? 'bg-primary text-white border-primary'
                                : 'bg-surface-soft text-ink-muted border-line hover:text-ink'
                                }`}
                        >
                            All Trips
                        </button>
                        {enrichedTrips.map(t => (
                            <button
                                key={t.id}
                                type="button"
                                onClick={() => setTxTripFilter(t.id)}
                                className={`min-h-10 px-3.5 py-1.5 rounded-full text-xs font-medium border whitespace-nowrap shrink-0 transition-colors ${String(txTripFilter) === String(t.id)
                                    ? 'bg-primary text-white border-primary'
                                    : 'bg-surface-soft text-ink-muted border-line hover:text-ink'
                                    }`}
                            >
                                {t.tripName || t.destination || 'Trip'}
                            </button>
                        ))}
                    </div>
                )}

                <div className="border-y border-line">
                    {paginatedTransactions.length > 0 ? (
                        <div className="divide-y divide-line">
                            {paginatedTransactions.map((tx, idx) => (
                                <div key={tx.id || `${tx.date}-${idx}`} className="py-3 flex items-center justify-between hover:bg-surface-soft/50 transition-colors gap-3">
                                    <div className="flex items-center gap-3 min-w-0">
                                        <div className="w-9 h-9 rounded-lg border border-line bg-surface-soft text-primary-ink flex items-center justify-center shrink-0">
                                            <Tag size={15} strokeWidth={1.75} />
                                        </div>
                                        <div className="min-w-0 text-left">
                                            <p className="font-semibold text-ink text-sm truncate">{tx.activityName || tx.description || 'Expense'}</p>
                                            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 mt-0.5 text-[11px] uppercase tracking-wider text-ink-muted font-medium tabular-nums">
                                                <span className="inline-flex items-center gap-1"><Calendar size={11} strokeWidth={1.75} /> {tx.date ? new Date(tx.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Unknown Date'}</span>
                                                <span>·</span>
                                                <span>{tx.category || 'Other'}</span>
                                                <span>·</span>
                                                <span className="truncate max-w-[110px]">{tx.tripName}</span>
                                            </div>
                                        </div>
                                    </div>
                                    <p className="font-bold text-sm text-ink tabular-nums tracking-tight shrink-0">{currencySymbol}{(tx.cost || 0).toLocaleString()}</p>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="py-6 text-left text-ink-muted text-sm">
                            No actual expenses logged{txTripFilter !== 'all' ? ' for this trip' : ' across your trips'} yet.
                        </div>
                    )}
                </div>
                <Pagination
                    currentPage={safeTxPage}
                    totalItems={filteredTransactions.length}
                    pageSize={TRANSACTIONS_PAGE_SIZE}
                    onPageChange={setTxPage}
                />
            </div>

            {/* Add Expense Modal (passes selected trip's days & travelers, refreshes on close) */}
            <AddExpenseModal
                isOpen={expenseModalConfig.isOpen && !selectedModalTrip?.isCompleted}
                onClose={() => {
                    setExpenseModalConfig({ isOpen: false, tripId: null });
                    loadExpenses();
                }}
                user={user}
                tripId={expenseModalConfig.tripId}
                travelers={selectedModalTrip?.travelers || []}
                days={selectedModalTrip?.days || []}
            />

            {showTripSelector && (
                <div className="fixed inset-0 bg-black/40 flex items-end justify-center z-50 p-0">
                    <div className="bg-surface rounded-t-2xl p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] max-w-md w-full border-t border-x border-line text-left">
                        <div className="mb-3">
                            <h3 className="text-base font-bold text-ink tracking-tight">Select an Active Trip</h3>
                            {tripsList.some(t => t.isCompleted) && (
                                <p className="text-xs text-ink-muted mt-0.5">Completed trips are read-only and hidden here.</p>
                            )}
                        </div>
                        <div className="border-y border-line max-h-[60vh] overflow-y-auto divide-y divide-line">
                            {activeTrips.map(trip => (
                                <button
                                    key={trip.id}
                                    onClick={() => {
                                        setShowTripSelector(false);
                                        setExpenseModalConfig({ isOpen: true, tripId: trip.id });
                                    }}
                                    className="w-full min-h-11 text-left py-3 hover:bg-app transition-colors flex items-center gap-3"
                                >
                                    <div className="w-9 h-9 rounded-lg bg-surface-soft border border-line flex items-center justify-center text-primary-ink shrink-0">
                                        <Wallet size={17} strokeWidth={1.75} />
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <p className="font-semibold text-sm text-ink truncate">{trip.tripName || trip.destination || 'Untitled Trip'}</p>
                                        <p className="text-[11px] uppercase tracking-wider font-medium text-ink-muted tabular-nums">{trip.startDate ? new Date(trip.startDate).toLocaleDateString() : 'No date'}</p>
                                    </div>
                                </button>
                            ))}
                        </div>
                        <div className="pt-3">
                            <button
                                onClick={() => setShowTripSelector(false)}
                                className="btn-secondary w-full min-h-11 rounded-lg text-sm"
                            >
                                Cancel
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default GlobalExpenses;
