import React from 'react';
import { Wallet, Plus, AlertCircle, CheckCircle } from 'lucide-react';
import { CATEGORIES } from '../../constants';

const ExpenseAnalytics = ({
    totalBudget = 0,
    totalPlanned = 0,
    totalSpent = 0,
    categoryTotals = {},
    plannedCategoryTotals = {},
    currencySymbol = '₹',
    onAddExpense,
    tripsCount = 0
}) => {
    const budgetRemaining = totalBudget - totalSpent;
    const isOverBudget = totalBudget > 0 && totalSpent > totalBudget;
    const budgetPct = totalBudget > 0 ? Math.min(Math.round((totalSpent / totalBudget) * 100), 100) : 0;

    const planDiff = totalPlanned - totalSpent;
    const isOverPlan = totalPlanned > 0 && totalSpent > totalPlanned;

    // Build simple category rows combining Actual and Planned
    const categoryRows = CATEGORIES.map(cat => {
        const actual = Number(categoryTotals[cat.name] || 0);
        const planned = Number(plannedCategoryTotals[cat.name] || 0);
        return {
            name: cat.name,
            color: cat.color,
            actual,
            planned
        };
    })
        .filter(row => row.actual > 0 || row.planned > 0)
        .sort((a, b) => Math.max(b.actual, b.planned) - Math.max(a.actual, a.planned));

    const maxCategoryVal = categoryRows.reduce((max, r) => Math.max(max, r.actual, r.planned), 0);

    return (
        <div className="bg-surface border border-line rounded-2xl p-4 text-left space-y-5">
            {/* 1. Headline Spend & 3-Way Summary */}
            <div className="pb-4 border-b border-line space-y-4">
                <div className="flex items-start justify-between gap-3">
                    <div>
                        <div className="flex items-center gap-1.5 mb-1">
                            <Wallet size={15} strokeWidth={1.75} className="text-primary-ink" />
                            <span className="text-[11px] font-medium uppercase tracking-wider text-ink-muted">
                                Actual Spent ({tripsCount} {tripsCount === 1 ? 'trip' : 'trips'})
                            </span>
                        </div>
                        <h3 className="text-3xl font-bold text-ink tabular-nums tracking-tight leading-none">
                            {currencySymbol}{totalSpent.toLocaleString()}
                        </h3>
                    </div>

                    {onAddExpense && (
                        <button
                            onClick={onAddExpense}
                            className="btn-primary min-h-11 flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs shrink-0"
                        >
                            <Plus size={14} strokeWidth={1.75} />
                            <span>Log</span>
                        </button>
                    )}
                </div>

                {/* 3-Column Plain-English Strip: Budget vs Itinerary Plan vs Actual */}
                <div className="grid grid-cols-3 gap-2 bg-app border border-line rounded-xl p-3">
                    <div>
                        <p className="text-[10px] font-medium uppercase tracking-wider text-ink-muted">Trip Budget</p>
                        <p className="text-sm font-bold text-ink tabular-nums mt-0.5">
                            {totalBudget > 0 ? `${currencySymbol}${totalBudget.toLocaleString()}` : 'Not set'}
                        </p>
                    </div>
                    <div className="border-l border-line pl-2.5">
                        <p className="text-[10px] font-medium uppercase tracking-wider text-ink-muted">Itinerary Plan</p>
                        <p className="text-sm font-bold text-ink tabular-nums mt-0.5">
                            {totalPlanned > 0 ? `${currencySymbol}${totalPlanned.toLocaleString()}` : '—'}
                        </p>
                    </div>
                    <div className="border-l border-line pl-2.5">
                        <p className="text-[10px] font-medium uppercase tracking-wider text-ink-muted">Actual Spent</p>
                        <p className={`text-sm font-bold tabular-nums mt-0.5 ${isOverBudget ? 'text-danger-ink' : 'text-primary-ink'}`}>
                            {currencySymbol}{totalSpent.toLocaleString()}
                        </p>
                    </div>
                </div>

                {/* Simple Budget Bar + Plain-English Status */}
                {totalBudget > 0 && (
                    <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                            <span className="text-ink-muted font-medium tabular-nums">
                                {budgetPct}% of budget used
                            </span>
                            {isOverBudget ? (
                                <span className="inline-flex items-center gap-1 font-semibold text-danger-ink tabular-nums">
                                    <AlertCircle size={13} strokeWidth={1.75} />
                                    Over by {currencySymbol}{Math.abs(budgetRemaining).toLocaleString()}
                                </span>
                            ) : (
                                <span className="inline-flex items-center gap-1 font-semibold text-primary-ink tabular-nums">
                                    <CheckCircle size={13} strokeWidth={1.75} />
                                    {currencySymbol}{budgetRemaining.toLocaleString()} left
                                </span>
                            )}
                        </div>
                        <div className="h-2 bg-surface-soft rounded-full overflow-hidden">
                            <div
                                className={`h-full rounded-full transition-all duration-300 ${isOverBudget ? 'bg-danger' : 'bg-primary'}`}
                                style={{ width: `${budgetPct}%` }}
                            />
                        </div>
                    </div>
                )}

                {totalPlanned > 0 && (
                    <p className="text-xs text-ink-muted">
                        {totalSpent === 0 ? (
                            <>Your planned itinerary estimates <strong className="text-ink">{currencySymbol}{totalPlanned.toLocaleString()}</strong> across trips—no actual expenses logged yet.</>
                        ) : isOverPlan ? (
                            <>Actual spending is <strong className="text-danger-ink">{currencySymbol}{Math.abs(planDiff).toLocaleString()} higher</strong> than your planned itinerary estimate.</>
                        ) : (
                            <>Actual spending is <strong className="text-primary-ink">{currencySymbol}{planDiff.toLocaleString()} lower</strong> than your planned itinerary estimate.</>
                        )}
                    </p>
                )}
            </div>

            {/* 2. Simple Horizontal Category Bars (Plan vs Actual) */}
            <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                    <p className="text-[11px] font-medium uppercase tracking-wider text-ink-muted">
                        By Category (Actual vs. Plan)
                    </p>
                    {categoryRows.length > 0 && totalPlanned > 0 && (
                        <div className="flex items-center gap-3 text-[10px] font-medium uppercase tracking-wider text-ink-muted">
                            <span className="inline-flex items-center gap-1">
                                <span className="w-2 h-2 rounded-sm bg-primary" /> Actual
                            </span>
                            <span className="inline-flex items-center gap-1">
                                <span className="w-2 h-2 rounded-sm bg-[#D6D3CD]" /> Planned
                            </span>
                        </div>
                    )}
                </div>

                {categoryRows.length === 0 ? (
                    <div className="py-3 text-left">
                        <p className="text-sm font-semibold text-ink">No spending or estimates yet</p>
                        <p className="text-xs text-ink-muted mt-0.5">
                            Add planned costs in your Itinerary or log actual expenses to compare categories here.
                        </p>
                    </div>
                ) : (
                    <div className="space-y-3">
                        {categoryRows.map(row => {
                            const actualWidth = maxCategoryVal > 0 ? Math.round((row.actual / maxCategoryVal) * 100) : 0;
                            const plannedWidth = maxCategoryVal > 0 ? Math.round((row.planned / maxCategoryVal) * 100) : 0;

                            return (
                                <div key={row.name} className="space-y-1">
                                    <div className="flex items-center justify-between gap-2 text-xs">
                                        <span className="inline-flex items-center gap-2 font-semibold text-ink">
                                            <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: row.color }} />
                                            {row.name}
                                        </span>
                                        <span className="tabular-nums text-ink-muted">
                                            <strong className="text-ink">{currencySymbol}{row.actual.toLocaleString()}</strong>
                                            {row.planned > 0 && (
                                                <span> / Est. {currencySymbol}{row.planned.toLocaleString()}</span>
                                            )}
                                        </span>
                                    </div>
                                    <div className="space-y-1">
                                        <div className="h-2 bg-surface-soft rounded-full overflow-hidden">
                                            <div
                                                className="h-full rounded-full transition-all duration-300"
                                                style={{
                                                    width: `${row.actual > 0 ? Math.max(actualWidth, 3) : 0}%`,
                                                    backgroundColor: row.color
                                                }}
                                            />
                                        </div>
                                        {row.planned > 0 && (
                                            <div className="h-1 bg-app rounded-full overflow-hidden">
                                                <div
                                                    className="h-full rounded-full bg-[#D6D3CD] transition-all duration-300"
                                                    style={{ width: `${Math.max(plannedWidth, 3)}%` }}
                                                />
                                            </div>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
};

export default ExpenseAnalytics;
