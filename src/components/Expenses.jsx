import React, { useState, useEffect, useMemo } from 'react';
import { Tag, SlidersHorizontal, Plus, Trash2, Pencil, Users, CheckCircle, X, Utensils, ArrowLeftRight, Car, Home, Store } from 'lucide-react';
import { addDoc, collection } from 'firebase/firestore';
import { db } from '../firebase';
import { appId } from '../constants';
import { motion, AnimatePresence } from 'motion/react';
import { CATEGORIES } from '../constants';
import { ExpenseService } from '../services/ExpenseService';
import AddExpenseModal from './AddExpenseModal';
import { calculateTripBalances, calculateSettlements } from '../utils/expenseUtils';
import { getCurrencySymbol } from '../utils/currency.js';
import { useProfile } from '../context/ProfileContext';
import { useConfirm } from '../context/ConfirmContext';
import Pagination from './ui/Pagination';

const EXPENSES_PAGE_SIZE = 10;

const CATEGORY_ICONS = {
    Transport: Car,
    Stay: Home,
    Food: Utensils,
    Activity: SlidersHorizontal,
    Misc: Store,
};

const isSettlementExpense = (e) => e?.category === 'Settlement' || e?.splitType === 'SETTLEMENT';

const Expenses = ({
    days = [],
    user,
    tripId,
    budget = 0,
    onUpdateTripInfo,
    travelers = [],
    currencyCode: currencyProp,
    isCompleted = false,
    expensesProp = null,
    expensesLoadingProp = null,
}) => {
    const { profile } = useProfile();
    const confirm = useConfirm();
    const currencyCode = currencyProp || profile?.behavior?.defaultCurrency || 'INR';
    const symbol = getCurrencySymbol(currencyCode);
    const [localExpenses, setLocalExpenses] = useState([]);
    const [localLoading, setLocalLoading] = useState(true);
    const [filterCategory, setFilterCategory] = useState('All');
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [isEditingBudget, setIsEditingBudget] = useState(false);
    const [tempBudget, setTempBudget] = useState(budget);
    const [viewMode, setViewMode] = useState('transactions');
    const [showSettlementModal, setShowSettlementModal] = useState(false);
    const [settlingIdx, setSettlingIdx] = useState(null);
    const [txPage, setTxPage] = useState(1);

    const expenses = expensesProp !== null ? expensesProp : localExpenses;
    const loading = expensesProp !== null ? Boolean(expensesLoadingProp) : localLoading;

    useEffect(() => {
        if (expensesProp !== null) return;
        if (!user || !tripId) return;
        const unsubscribe = ExpenseService.subscribeToExpenses(
            user.uid,
            tripId,
            (data) => { setLocalExpenses(data); setLocalLoading(false); },
            (error) => { console.error("Expense sync error:", error); setLocalLoading(false); }
        );
        return () => unsubscribe();
    }, [user, tripId, expensesProp]);

    useEffect(() => { setTempBudget(budget); }, [budget]);

    const getDayName = (expense) => {
        if (expense.dayId === 'pre-trip') return 'Pre-Trip';
        if (expense.dayId) {
            const byIdIdx = days.findIndex(d => String(d.id) === String(expense.dayId));
            if (byIdIdx !== -1) return `Day ${byIdIdx + 1}`;
        }
        if (expense.date) {
            const byDateIdx = days.findIndex(d => d.date === expense.date);
            if (byDateIdx !== -1) return `Day ${byDateIdx + 1}`;
            const firstTripDate = days.find(d => d.date)?.date;
            if (firstTripDate && expense.date < firstTripDate) return 'Pre-Trip';
        }
        return 'Trip Day';
    };

    const openDeleteModal = (expense) => {
        confirm({
            title: 'Delete Expense?',
            message: `Remove "${expense.description || expense.category}" (${symbol}${Number(expense.amount).toLocaleString()})? This will update trip totals and balances.`,
            confirmLabel: 'Delete',
            isDestructive: true,
            onConfirm: async () => {
                await ExpenseService.deleteExpense(user.uid, tripId, expense.id);
                try {
                    const collaboratorIds = Array.from(new Set([user.uid, ...travelers.map(t => t.id)]));
                    await addDoc(collection(db, 'artifacts', appId, 'trips', tripId, 'activities'), {
                        text: `deleted expense: ${expense.description || expense.category} (${symbol}${Number(expense.amount).toLocaleString()})`,
                        type: 'delete',
                        timestamp: Date.now(),
                        performedBy: user.uid,
                        userName: user.displayName || 'Traveler',
                        collaborators: collaboratorIds
                    });
                } catch (err) {
                    console.error('Failed to log expense deletion', err);
                }
            }
        });
    };

    const handleSaveBudget = () => {
        onUpdateTripInfo('budget', Number(tempBudget));
        setIsEditingBudget(false);
    };

    const enrichedExpenses = useMemo(
        () => expenses.map(e => ({ ...e, dayName: getDayName(e), isSettlement: isSettlementExpense(e) })),
        [expenses, days]
    );
    const spendingExpenses = useMemo(
        () => enrichedExpenses.filter(e => !e.isSettlement),
        [enrichedExpenses]
    );
    const hasSettlements = enrichedExpenses.some(e => e.isSettlement);

    const totalCost = spendingExpenses.reduce((acc, item) => acc + Number(item.amount), 0);
    const avgDaily = days.length > 0 ? Math.round(totalCost / days.length) : 0;
    const plannedTotal = useMemo(
        () => days.reduce((sum, d) => sum + (d.items || []).reduce((s, i) => s + (Number(i.amount) || 0), 0), 0),
        [days]
    );

    const categoryBreakdown = useMemo(() => {
        if (totalCost <= 0) return [];
        const totals = {};
        spendingExpenses.forEach(e => {
            const cat = e.category || 'Misc';
            totals[cat] = (totals[cat] || 0) + (Number(e.amount) || 0);
        });
        return Object.entries(totals)
            .map(([name, amount]) => {
                const catMeta = CATEGORIES.find(c => c.name === name);
                return {
                    name,
                    amount,
                    pct: Math.round((amount / totalCost) * 100),
                    color: catMeta?.color || '#64748b'
                };
            })
            .filter(c => c.amount > 0)
            .sort((a, b) => b.amount - a.amount);
    }, [spendingExpenses, totalCost]);

    const { balances, spending, myBalance } = useMemo(
        () => calculateTripBalances(expenses, travelers, user.uid),
        [expenses, travelers, user.uid]
    );
    const settlements = useMemo(() => calculateSettlements(balances), [balances]);

    const handleMarkSettled = (settlement, idx) => {
        const fromName = settlement.from === user.uid ? 'You' : (travelers.find(t => t.id === settlement.from)?.name || 'Someone');
        const toName = settlement.to === user.uid ? 'You' : (travelers.find(t => t.id === settlement.to)?.name || 'Someone');

        confirm({
            title: 'Record Settlement?',
            message: `Confirm that ${fromName} paid ${toName} ${symbol}${settlement.amount.toLocaleString()}? This updates trip balances without inflating trip spending.`,
            confirmLabel: 'Mark Paid',
            isDestructive: false,
            onConfirm: async () => {
                setSettlingIdx(idx);
                try {
                    await ExpenseService.addExpense(user.uid, tripId, {
                        amount: Number(settlement.amount),
                        category: 'Settlement',
                        description: `Settlement: ${fromName} → ${toName}`,
                        date: new Date().toISOString().split('T')[0],
                        currency: currencyCode,
                        userName: user.displayName || user.email,
                        userId: user.uid,
                        paidBy: settlement.from,
                        splitType: 'SETTLEMENT',
                        splitDetails: { [settlement.to]: Number(settlement.amount) }
                    });
                } finally {
                    setSettlingIdx(null);
                }
            }
        });
    };

    const budgetStats = ExpenseService.calculateStats(expenses, budget);
    const isBudgetSet = budget > 0;
    const perPersonBudget = travelers.length > 0 && isBudgetSet ? Math.round(budget / travelers.length) : 0;
    const budgetPct = isBudgetSet ? Math.min(Math.round(budgetStats.percentageUsed), 100) : 0;
    const isOverBudget = isBudgetSet && budgetStats.remaining < 0;

    const filteredExpenses = filterCategory === 'All'
        ? enrichedExpenses
        : enrichedExpenses.filter(e => e.category === filterCategory);

    const totalTxPages = Math.max(1, Math.ceil(filteredExpenses.length / EXPENSES_PAGE_SIZE));
    const safeTxPage = Math.min(txPage, totalTxPages);
    const paginatedExpenses = useMemo(() => {
        const start = (safeTxPage - 1) * EXPENSES_PAGE_SIZE;
        return filteredExpenses.slice(start, start + EXPENSES_PAGE_SIZE);
    }, [filteredExpenses, safeTxPage]);

    useEffect(() => {
        setTxPage(1);
    }, [filterCategory]);

    useEffect(() => {
        if (txPage > totalTxPages) {
            setTxPage(totalTxPages);
        }
    }, [txPage, totalTxPages]);

    if (loading) {
        return <div className="py-10 text-left text-ink-muted text-sm">Loading expenses...</div>;
    }

    return (
        <div className="space-y-5 relative overflow-x-hidden text-left">

            {/* ── SINGLE HERO SUMMARY CARD (bg-surface) ── */}
            <motion.div
                initial={{ y: 6, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.16, ease: 'easeOut' }}
                className="bg-surface border border-line rounded-2xl p-4 text-left"
            >
                <div className="flex flex-col gap-3 pb-4 border-b border-line">
                    <div className="flex items-start justify-between gap-3">
                        <div>
                            <p className="text-[11px] font-medium uppercase tracking-wider text-ink-muted mb-1">Trip Wallet</p>
                            <div className="text-3xl font-bold text-ink tabular-nums tracking-tight leading-none">
                                {symbol}{totalCost.toLocaleString()}
                            </div>
                            <p className="text-xs text-ink-muted mt-1.5 tabular-nums">
                                Total spent · {spendingExpenses.length} expense{spendingExpenses.length !== 1 ? 's' : ''}
                            </p>
                            {plannedTotal > 0 && (
                                <p className="text-[11px] font-medium uppercase tracking-wider text-ink-muted mt-1 tabular-nums">
                                    Itinerary Est. {symbol}{plannedTotal.toLocaleString()}
                                    {totalCost > 0 && (
                                        <span className={totalCost > plannedTotal ? ' text-danger-ink' : ' text-primary-ink'}>
                                            {' '}· {totalCost > plannedTotal ? `+${symbol}${(totalCost - plannedTotal).toLocaleString()} over plan` : `${symbol}${(plannedTotal - totalCost).toLocaleString()} under plan`}
                                        </span>
                                    )}
                                </p>
                            )}
                        </div>

                        {!isCompleted && (
                            <button
                                onClick={() => setIsAddModalOpen(true)}
                                className="btn-primary min-h-11 px-4 py-2 rounded-lg text-xs flex items-center gap-1.5 shrink-0"
                            >
                                <Plus size={15} strokeWidth={1.75} />
                                <span>Log</span>
                            </button>
                        )}
                    </div>

                    <div className="flex bg-surface-soft border border-line rounded-full p-1 gap-1">
                        {['transactions', 'balances'].map(mode => (
                            <button
                                key={mode}
                                onClick={() => setViewMode(mode)}
                                className={`flex-1 min-h-10 px-3 py-2 text-xs font-semibold rounded-full capitalize transition-colors ${
                                    viewMode === mode
                                        ? 'bg-primary text-white'
                                        : 'text-ink-muted hover:text-ink'
                                }`}
                            >
                                {mode}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Inline Stats Strip */}
                <div className="pt-3 divide-y divide-line">
                    <div className="py-2.5 flex items-center justify-between">
                        <span className="text-[11px] font-medium uppercase tracking-wider text-ink-muted">Daily Avg</span>
                        <span className="text-ink font-bold text-base tabular-nums tracking-tight">
                            {symbol}{avgDaily.toLocaleString()}
                        </span>
                    </div>

                    {travelers.length > 1 ? (
                        <div className="py-2.5 flex items-center justify-between">
                            <div>
                                <p className="text-[11px] font-medium uppercase tracking-wider text-ink-muted">My Position</p>
                                <p className="text-[11px] uppercase font-medium tracking-wider text-ink-muted">
                                    {myBalance > 0 ? 'you are owed' : myBalance < 0 ? 'you owe' : 'all square'}
                                </p>
                            </div>
                            <span className={`font-bold text-base tabular-nums tracking-tight ${myBalance > 0 ? 'text-primary-ink' : myBalance < 0 ? 'text-danger-ink' : 'text-ink-muted'}`}>
                                {myBalance === 0 ? 'Settled' : `${myBalance > 0 ? '+' : '-'}${symbol}${Math.abs(myBalance).toLocaleString()}`}
                            </span>
                        </div>
                    ) : (
                        <div className="py-2.5 flex items-center justify-between">
                            <span className="text-[11px] font-medium uppercase tracking-wider text-ink-muted">Solo Trip</span>
                            <span className="text-ink text-sm font-semibold">{travelers.length > 0 ? travelers[0]?.name || 'You' : 'You'}</span>
                        </div>
                    )}

                    <div className="pt-2.5">
                        <div className="flex justify-between items-center gap-2">
                            <div className="min-w-0">
                                <p className="text-[11px] font-medium uppercase tracking-wider text-ink-muted">Budget</p>
                                {isBudgetSet ? (
                                    <p className="text-ink font-bold text-base tabular-nums tracking-tight">
                                        {symbol}{budget.toLocaleString()}
                                        {perPersonBudget > 0 && (
                                            <span className="text-ink-muted text-xs font-medium ml-1.5">
                                                ({symbol}{perPersonBudget.toLocaleString()}/p)
                                            </span>
                                        )}
                                    </p>
                                ) : (
                                    <p className="text-ink-muted text-sm">No budget set</p>
                                )}
                            </div>
                            {!isCompleted && (
                                <button
                                    onClick={() => setIsEditingBudget(!isEditingBudget)}
                                    className="min-w-11 min-h-11 -mr-2 flex items-center justify-center rounded-lg text-ink-muted hover:text-ink transition-colors"
                                    aria-label="Edit budget"
                                >
                                    <Pencil size={15} strokeWidth={1.75} />
                                </button>
                            )}
                        </div>

                        {isBudgetSet && (
                            <div className="mt-2">
                                <div className="h-1.5 bg-surface-soft rounded-full overflow-hidden mb-1.5">
                                    <div
                                        className={`h-full rounded-full transition-all duration-300 ${isOverBudget ? 'bg-danger' : 'bg-primary'}`}
                                        style={{ width: `${budgetPct}%` }}
                                    />
                                </div>
                                <p className="text-[11px] uppercase tracking-wider font-medium text-ink-muted tabular-nums">
                                    {budgetPct}% used ·{' '}
                                    {isOverBudget
                                        ? <span className="text-danger-ink">Over by {symbol}{Math.abs(budgetStats.remaining).toLocaleString()}</span>
                                        : <span className="text-primary-ink">{symbol}{budgetStats.remaining.toLocaleString()} left</span>
                                    }
                                </p>
                            </div>
                        )}

                        <AnimatePresence>
                            {isEditingBudget && (
                                <motion.div
                                    initial={{ opacity: 0, height: 0 }}
                                    animate={{ opacity: 1, height: 'auto' }}
                                    exit={{ opacity: 0, height: 0 }}
                                    className="mt-3 flex items-center gap-2 overflow-hidden"
                                >
                                    <input
                                        type="number"
                                        value={tempBudget}
                                        onChange={(e) => setTempBudget(e.target.value)}
                                        className="flex-1 px-3 py-2 bg-surface-soft text-ink border border-line rounded-lg text-base font-medium outline-none focus:border-primary min-w-0 min-h-11 tabular-nums"
                                        placeholder="Enter budget"
                                        autoFocus
                                    />
                                    <button onClick={handleSaveBudget} className="btn-primary min-h-11 px-4 py-2 rounded-lg text-xs shrink-0">Save</button>
                                    <button onClick={() => setIsEditingBudget(false)} className="min-w-11 min-h-11 flex items-center justify-center rounded-lg border border-line text-ink-muted hover:text-ink transition-colors shrink-0" aria-label="Cancel">
                                        <X size={15} strokeWidth={1.75} />
                                    </button>
                                </motion.div>
                            )}
                        </AnimatePresence>

                        {!isBudgetSet && !isEditingBudget && !isCompleted && (
                            <button onClick={() => setIsEditingBudget(true)} className="mt-1 min-h-11 text-primary-ink text-xs font-semibold flex items-center gap-1 hover:underline">
                                <Plus size={13} strokeWidth={1.75} /> Set a budget
                            </button>
                        )}
                    </div>
                </div>
            </motion.div>

            {/* ── TRANSACTIONS VIEW ── */}
            {viewMode === 'transactions' ? (
                <>
                    {categoryBreakdown.length > 0 && (
                        <div className="bg-surface border border-line rounded-xl p-3.5 space-y-2.5">
                            <div className="flex items-center justify-between gap-2">
                                <span className="text-[11px] font-medium uppercase tracking-wider text-ink-muted">Spending Breakdown</span>
                                {filterCategory !== 'All' && (
                                    <button
                                        onClick={() => setFilterCategory('All')}
                                        className="text-[11px] font-semibold text-primary-ink hover:underline"
                                    >
                                        Clear filter
                                    </button>
                                )}
                            </div>
                            <div className="h-2 w-full rounded-full overflow-hidden flex bg-surface-soft">
                                {categoryBreakdown.map(cat => (
                                    <div
                                        key={cat.name}
                                        style={{ width: `${Math.max(cat.pct, 3)}%`, backgroundColor: cat.color }}
                                        title={`${cat.name}: ${symbol}${cat.amount.toLocaleString()} (${cat.pct}%)`}
                                    />
                                ))}
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                                {categoryBreakdown.map(cat => {
                                    const active = filterCategory === cat.name;
                                    return (
                                        <button
                                            key={cat.name}
                                            onClick={() => setFilterCategory(active ? 'All' : cat.name)}
                                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors tabular-nums ${active
                                                ? 'bg-primary text-white border-primary'
                                                : 'bg-surface-soft text-ink border-line hover:border-primary'
                                                }`}
                                        >
                                            <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: active ? '#ffffff' : cat.color }} />
                                            <span>{cat.name}</span>
                                            <span className={active ? 'text-white/80' : 'text-ink-muted'}>{cat.pct}%</span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    <div className="flex items-center gap-2 overflow-x-auto flex-nowrap pb-1 scrollbar-hide">
                        <CategoryFilterPill
                            active={filterCategory === 'All'}
                            onClick={() => setFilterCategory('All')}
                            label="All"
                        />
                        {CATEGORIES.map(cat => (
                            <CategoryFilterPill
                                key={cat.name}
                                active={filterCategory === cat.name}
                                onClick={() => setFilterCategory(cat.name)}
                                label={cat.name}
                            />
                        ))}
                        {hasSettlements && (
                            <CategoryFilterPill
                                active={filterCategory === 'Settlement'}
                                onClick={() => setFilterCategory('Settlement')}
                                label="Settlements"
                            />
                        )}
                    </div>

                    <div>
                        {filteredExpenses.length === 0 ? (
                            <div className="border-y border-line py-6 text-left">
                                {filterCategory === 'All' ? (
                                    <div className="space-y-2.5">
                                        <p className="text-[11px] font-medium uppercase tracking-wider text-ink-muted">No Activity</p>
                                        <h3 className="text-base font-bold text-ink">No expenses yet</h3>
                                        <p className="text-sm text-ink-muted">
                                            Planned itinerary costs appear here once you log actual expenses.
                                        </p>
                                        {!isCompleted && (
                                            <button
                                                onClick={() => setIsAddModalOpen(true)}
                                                className="btn-primary min-h-11 px-4 py-2 rounded-lg font-semibold text-sm inline-flex items-center gap-1.5"
                                            >
                                                <Plus size={15} strokeWidth={1.75} /> Add First Expense
                                            </button>
                                        )}
                                    </div>
                                ) : (
                                    <p className="text-sm text-ink-muted">No <strong className="text-ink">{filterCategory}</strong> expenses found.</p>
                                )}
                            </div>
                        ) : (
                            <>
                                <div className="border-y border-line">
                                    {paginatedExpenses.map((expense) => {
                                        const payerId = expense.paidBy || expense.userId;
                                        const payer = payerId === user.uid
                                            ? 'You'
                                            : (travelers.find(t => t.id === payerId)?.name || 'Someone');
                                        const splitObj = expense.splitDetails || {};
                                        const splitKeys = Object.keys(splitObj);
                                        const isMultiSplit = splitKeys.length > 1;
                                        const myShare = Number(splitObj[user.uid] || 0);
                                        const totalAmt = Number(expense.amount || 0);
                                        const CatIcon = expense.isSettlement ? ArrowLeftRight : (CATEGORY_ICONS[expense.category] || Tag);

                                        let personalBadge = null;
                                        if (expense.isSettlement) {
                                            personalBadge = <span className="text-[11px] font-semibold text-primary-ink">Debt transfer</span>;
                                        } else if (splitKeys.length > 0 && travelers.length > 1) {
                                            if (payerId === user.uid) {
                                                const lent = Math.max(0, Math.round((totalAmt - myShare) * 100) / 100);
                                                if (lent > 0) {
                                                    personalBadge = <span className="text-[11px] font-semibold text-primary-ink tabular-nums">· Lent {symbol}{lent.toLocaleString()}</span>;
                                                }
                                            } else if (myShare > 0) {
                                                personalBadge = <span className="text-[11px] font-semibold text-danger-ink tabular-nums">· Your share {symbol}{myShare.toLocaleString()}</span>;
                                            } else {
                                                personalBadge = <span className="text-[11px] font-medium text-ink-muted">· Not in split</span>;
                                            }
                                        }

                                        return (
                                            <div
                                                key={expense.id}
                                                className="py-3.5 flex items-center justify-between gap-3 group hover:bg-surface-soft/50 transition-colors text-left border-b border-line last:border-b-0"
                                            >
                                                <div className="flex items-start gap-3 min-w-0 flex-1">
                                                    <div
                                                        className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${expense.isSettlement ? 'bg-secondary-soft text-secondary-ink' : 'text-white'}`}
                                                        style={!expense.isSettlement ? { backgroundColor: (CATEGORIES.find(c => c.name === expense.category)?.color || '#475569') } : undefined}
                                                    >
                                                        <CatIcon size={16} strokeWidth={1.85} />
                                                    </div>

                                                    <div className="min-w-0 flex-1 text-left">
                                                        <div className="font-semibold text-ink text-sm leading-snug truncate">
                                                            {expense.description || 'Untitled Expense'}
                                                        </div>
                                                        <div className="text-[11px] font-medium text-ink-muted uppercase tracking-wider mt-0.5 flex flex-wrap items-center gap-x-1.5 tabular-nums">
                                                            <span>{expense.category}</span>
                                                            {!expense.isSettlement && (
                                                                <>
                                                                    <span>·</span>
                                                                    <span>{expense.dayName}</span>
                                                                </>
                                                            )}
                                                            <span>·</span>
                                                            <span>{expense.date}</span>
                                                        </div>
                                                        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-ink-muted">
                                                            <span>
                                                                Paid by <span className="text-ink font-semibold">{payer}</span>
                                                            </span>
                                                            {isMultiSplit && (
                                                                <span className="text-[11px] font-medium uppercase tracking-wider text-ink-muted">
                                                                    · Split ({splitKeys.length})
                                                                </span>
                                                            )}
                                                            {personalBadge}
                                                        </div>
                                                    </div>
                                                </div>

                                                <div className="flex items-center gap-0.5 shrink-0">
                                                    <div className="text-right mr-1">
                                                        <div className={`font-bold text-sm tabular-nums tracking-tight ${expense.isSettlement ? 'text-primary-ink' : 'text-ink'}`}>
                                                            {symbol}{totalAmt.toLocaleString()}
                                                        </div>
                                                    </div>
                                                    {!isCompleted && (
                                                        <button
                                                            onClick={() => openDeleteModal(expense)}
                                                            className="min-w-10 min-h-11 flex items-center justify-center text-ink-muted hover:text-danger-ink rounded-lg transition-colors"
                                                            title="Delete"
                                                            aria-label="Delete expense"
                                                        >
                                                            <Trash2 size={15} strokeWidth={1.75} />
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                                <Pagination
                                    currentPage={safeTxPage}
                                    totalItems={filteredExpenses.length}
                                    pageSize={EXPENSES_PAGE_SIZE}
                                    onPageChange={setTxPage}
                                />
                            </>
                        )}
                    </div>
                </>
            ) : (
                // ── BALANCES VIEW ──
                <div className="space-y-6 text-left">
                    <div>
                        <h3 className="text-sm font-bold text-ink mb-2 flex items-center gap-2 tracking-tight">
                            <Users size={16} strokeWidth={1.75} className="text-primary-ink" /> Trip Balances
                        </h3>
                        {travelers.length === 0 ? (
                            <p className="text-ink-muted text-sm py-4 border-y border-line">Add travelers to see split balances.</p>
                        ) : (
                            <div className="border-y border-line">
                                {travelers.map(t => {
                                    const bal = balances[t.id] || 0;
                                    const isOwed = bal > 0;
                                    const isMe = t.id === user.uid;

                                    return (
                                        <div key={t.id} className="flex items-center justify-between py-3 border-b border-line last:border-b-0">
                                            <div className="flex items-center gap-3">
                                                <div className="w-9 h-9 rounded-full bg-surface-soft border border-line flex items-center justify-center font-bold text-ink text-xs">
                                                    {t.name?.[0]?.toUpperCase() || '?'}
                                                </div>
                                                <p className="font-semibold text-ink text-sm">
                                                    {isMe ? 'You' : t.name}
                                                </p>
                                            </div>

                                            <div className="text-right">
                                                {bal === 0 ? (
                                                    <span className="text-ink-muted text-[11px] font-medium uppercase tracking-wider">Settled</span>
                                                ) : (
                                                    <>
                                                        <p className={`font-bold text-sm tabular-nums tracking-tight ${isOwed ? 'text-primary-ink' : 'text-danger-ink'}`}>
                                                            {isOwed ? '+' : '-'}{symbol}{Math.abs(bal).toLocaleString()}
                                                        </p>
                                                        <p className={`text-[11px] uppercase font-medium tracking-wider ${isOwed ? 'text-primary-ink' : 'text-danger-ink'}`}>
                                                            {isOwed ? 'is owed' : 'owes'}
                                                        </p>
                                                    </>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>

                    <div className="border-y border-line py-4 flex flex-col gap-3">
                        <div className="flex items-start gap-3">
                            <div className="w-9 h-9 bg-surface-soft border border-line rounded-lg flex items-center justify-center shrink-0">
                                <ArrowLeftRight size={17} strokeWidth={1.75} className="text-primary-ink" />
                            </div>
                            <div className="text-left">
                                <h3 className="text-sm font-bold text-ink">Settlement Plan</h3>
                                <p className="text-ink-muted text-xs mt-0.5 tabular-nums">
                                    Clear all debts in <strong className="text-ink">{settlements.length}</strong> transaction{settlements.length !== 1 ? 's' : ''}.
                                </p>
                            </div>
                        </div>
                        <button
                            onClick={() => setShowSettlementModal(true)}
                            className="btn-secondary min-h-11 px-4 py-2 rounded-lg text-sm w-full"
                        >
                            View Plan
                        </button>
                    </div>
                </div>
            )}

            <AddExpenseModal
                isOpen={isAddModalOpen}
                onClose={() => setIsAddModalOpen(false)}
                user={user}
                tripId={tripId}
                travelers={travelers}
                days={days}
            />

            {/* Settlement Bottom Sheet */}
            <AnimatePresence>
                {showSettlementModal && (
                    <div className="fixed inset-0 z-[9999] flex items-end sm:items-center justify-center p-0 sm:p-4">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="absolute inset-0 bg-black/50 backdrop-blur-[2px]"
                            onClick={() => setShowSettlementModal(false)}
                        />
                        <motion.div
                            initial={{ y: '100%' }}
                            animate={{ y: 0 }}
                            exit={{ y: '100%' }}
                            transition={{ duration: 0.2, ease: 'easeOut' }}
                            className="bg-surface w-full max-w-md rounded-t-2xl sm:rounded-2xl border border-line p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:pb-5 relative z-10 text-left max-h-[85vh] overflow-y-auto"
                        >
                            <div className="flex items-center justify-between mb-4">
                                <div className="flex items-center gap-2.5">
                                    <div className="w-9 h-9 bg-surface-soft border border-line rounded-lg flex items-center justify-center">
                                        <ArrowLeftRight size={17} strokeWidth={1.75} className="text-primary-ink" />
                                    </div>
                                    <h3 className="text-base font-bold text-ink tracking-tight">Settlement Plan</h3>
                                </div>
                                <button onClick={() => setShowSettlementModal(false)} className="min-w-11 min-h-11 flex items-center justify-center text-ink-muted hover:text-ink rounded-lg transition-colors" aria-label="Close">
                                    <X size={18} strokeWidth={1.75} />
                                </button>
                            </div>

                            {settlements.length === 0 ? (
                                <div className="py-5 text-left">
                                    <CheckCircle size={28} strokeWidth={1.75} className="mb-2 text-primary-ink" />
                                    <p className="text-ink font-medium text-sm">All settled up! No transactions needed.</p>
                                </div>
                            ) : (
                                <div className="border-y border-line">
                                    {settlements.map((s, idx) => {
                                        const fromName = travelers.find(t => t.id === s.from)?.name || 'Someone';
                                        const toName = travelers.find(t => t.id === s.to)?.name || 'Someone';
                                        const isMeFrom = s.from === user.uid;
                                        const isMeTo = s.to === user.uid;

                                        return (
                                            <div key={idx} className="flex items-center justify-between gap-3 py-3 border-b border-line last:border-b-0">
                                                <div className="text-sm min-w-0">
                                                    <span className={`font-semibold ${isMeFrom ? 'text-danger-ink' : 'text-ink'}`}>
                                                        {isMeFrom ? 'You' : fromName}
                                                    </span>
                                                    <span className="text-ink-muted mx-1.5">pays</span>
                                                    <span className={`font-semibold ${isMeTo ? 'text-primary-ink' : 'text-ink'}`}>
                                                        {isMeTo ? 'You' : toName}
                                                    </span>
                                                    <div className="font-bold text-ink tabular-nums tracking-tight mt-0.5">
                                                        {symbol}{s.amount.toLocaleString()}
                                                    </div>
                                                </div>
                                                {!isCompleted && (
                                                    <button
                                                        onClick={() => handleMarkSettled(s, idx)}
                                                        disabled={settlingIdx === idx}
                                                        className="min-h-11 px-3 py-1.5 rounded-lg bg-surface-soft border border-line hover:border-primary text-primary-ink text-xs font-semibold shrink-0 transition-colors disabled:opacity-50"
                                                    >
                                                        {settlingIdx === idx ? 'Saving...' : 'Mark Paid'}
                                                    </button>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                            <p className="text-xs text-ink-muted mt-4">
                                Tap &quot;Mark Paid&quot; after settling via UPI/Cash to record the transfer without inflating your trip spending.
                            </p>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
};

const CategoryFilterPill = ({ active, onClick, label }) => {
    return (
        <button
            onClick={onClick}
            className={`min-h-11 px-4 py-2 rounded-full text-xs font-medium whitespace-nowrap border transition-colors shrink-0 ${
                active
                    ? 'bg-primary text-white border-primary'
                    : 'bg-surface-soft text-ink-muted border-line hover:text-ink'
            }`}
        >
            {label}
        </button>
    );
};

export default Expenses;
