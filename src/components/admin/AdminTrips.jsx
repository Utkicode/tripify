import React, { useState, useMemo } from 'react';
import { Search, Trash2, Users as UsersIcon } from 'lucide-react';
import { formatMoneyCompact, formatShortDate } from './adminUtils';

const AdminTrips = ({ trips = [], users = [], onDeleteTrip }) => {
    const [searchQuery, setSearchQuery] = useState('');
    const [filter, setFilter] = useState('all');

    const userMap = useMemo(() => {
        const m = new Map();
        users.forEach((u) => m.set(u.uid, u));
        return m;
    }, [users]);

    const filtered = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return trips.filter((t) => {
            if (filter === 'active' && t.isCompleted) return false;
            if (filter === 'completed' && !t.isCompleted) return false;
            if (filter === 'group' && (t.collaborators?.length || 0) <= 1) return false;
            if (filter === 'solo' && (t.collaborators?.length || 0) > 1) return false;
            if (!q) return true;
            const owner = userMap.get(t.ownerId);
            return (
                (t.tripName || '').toLowerCase().includes(q) ||
                (t.destination || '').toLowerCase().includes(q) ||
                (owner?.email || '').toLowerCase().includes(q) ||
                (owner?.displayName || '').toLowerCase().includes(q) ||
                (t.id || '').toLowerCase().includes(q)
            );
        });
    }, [trips, filter, searchQuery, userMap]);

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap gap-1.5">
                {[
                    { id: 'all', label: 'All Trips', count: trips.length },
                    { id: 'active', label: 'Active', count: trips.filter((t) => !t.isCompleted).length },
                    { id: 'completed', label: 'Completed', count: trips.filter((t) => t.isCompleted).length },
                    { id: 'group', label: 'Group', count: trips.filter((t) => (t.collaborators?.length || 0) > 1).length },
                    { id: 'solo', label: 'Solo', count: trips.filter((t) => (t.collaborators?.length || 0) <= 1).length },
                ].map((tab) => (
                    <button
                        key={tab.id}
                        type="button"
                        onClick={() => setFilter(tab.id)}
                        className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors inline-flex items-center gap-1.5 ${
                            filter === tab.id
                                ? 'bg-[#0F172A] text-white border-[#0F172A]'
                                : 'bg-surface text-ink-muted border-line hover:text-ink hover:border-line-strong'
                        }`}
                    >
                        {tab.label}
                        <span className={`tabular-nums text-[11px] ${filter === tab.id ? 'text-white/75' : 'text-ink-muted'}`}>
                            {tab.count}
                        </span>
                    </button>
                ))}
            </div>

            <div className="bg-surface border border-line rounded-xl p-3">
                <div className="relative">
                    <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted" />
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search by trip name, destination, owner name or email..."
                        className="w-full min-h-10 pl-9 pr-3 rounded-lg bg-surface-soft border border-line focus:bg-surface focus:border-primary outline-none text-sm text-ink placeholder:text-ink-muted"
                    />
                </div>
            </div>

            <div className="bg-surface border border-line rounded-xl overflow-hidden">
                {filtered.length === 0 ? (
                    <div className="py-16 px-4 text-center">
                        <p className="text-sm font-semibold text-ink">No trips found</p>
                        <p className="text-xs text-ink-muted mt-1">Try adjusting your search or filter.</p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="border-b border-line bg-surface-soft text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                                    <th className="py-3 px-4">Trip</th>
                                    <th className="py-3 px-3">Owner</th>
                                    <th className="py-3 px-3">Dates</th>
                                    <th className="py-3 px-3 text-right">Group</th>
                                    <th className="py-3 px-3">Budget Usage</th>
                                    <th className="py-3 px-3">Status</th>
                                    <th className="py-3 px-4 text-right">Action</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-line">
                                {filtered.map((t) => {
                                    const owner = userMap.get(t.ownerId);
                                    const pct = t.budget > 0 ? Math.min(100, Math.round((t.spent / t.budget) * 100)) : 0;
                                    const overBudget = t.budget > 0 && t.spent > t.budget;
                                    return (
                                        <tr key={t.id} className="hover:bg-surface-soft/70 transition-colors">
                                            <td className="py-3 px-4 max-w-[240px]">
                                                <div className="text-sm font-semibold text-ink truncate">{t.tripName}</div>
                                                <div className="text-xs text-ink-muted truncate">{t.destination} · {t.dayCount || 0} days</div>
                                            </td>
                                            <td className="py-3 px-3 text-xs max-w-[180px]">
                                                <div className="font-semibold text-ink truncate">{owner?.displayName || 'Unknown'}</div>
                                                <div className="text-ink-muted truncate">{owner?.email || t.ownerId.slice(0, 10)}</div>
                                            </td>
                                            <td className="py-3 px-3 text-xs text-ink-muted whitespace-nowrap tabular-nums">
                                                {t.startDate ? formatShortDate(t.startDate) : 'Draft'}
                                            </td>
                                            <td className="py-3 px-3 text-xs text-ink text-right tabular-nums">
                                                <span className="inline-flex items-center gap-1 justify-end">
                                                    <UsersIcon size={12} className="text-ink-muted" />
                                                    {Math.max(t.collaborators?.length || 0, t.travelerCount || 1)}
                                                </span>
                                            </td>
                                            <td className="py-3 px-3 min-w-[150px]">
                                                <div className="flex items-center justify-between text-[11px] mb-1 tabular-nums">
                                                    <span className={overBudget ? 'font-bold text-danger-ink' : 'font-semibold text-ink'}>
                                                        {formatMoneyCompact(t.spent, t.currency)}
                                                    </span>
                                                    <span className="text-ink-muted">
                                                        / {formatMoneyCompact(t.budget, t.currency)}
                                                    </span>
                                                </div>
                                                <div className="h-1.5 bg-surface-soft rounded-full overflow-hidden">
                                                    <div
                                                        className={`h-full rounded-full ${overBudget ? 'bg-danger' : 'bg-primary'}`}
                                                        style={{ width: `${pct}%` }}
                                                    />
                                                </div>
                                            </td>
                                            <td className="py-3 px-3">
                                                <span className={`inline-flex items-center px-2 py-0.5 rounded-full border text-[11px] font-semibold ${
                                                    t.isCompleted
                                                        ? 'bg-surface-soft text-ink-muted border-line'
                                                        : 'bg-[#E0F2FE] text-[#00355F] border-[#BAE6FD]'
                                                }`}>
                                                    {t.isCompleted ? 'Completed' : 'Active'}
                                                </span>
                                            </td>
                                            <td className="py-3 px-4 text-right">
                                                <button
                                                    type="button"
                                                    onClick={() => onDeleteTrip(t)}
                                                    className="inline-flex items-center justify-center min-w-8 min-h-8 rounded-lg text-ink-muted hover:text-danger-ink hover:bg-[#FEE2E2]/60 transition-colors"
                                                    aria-label={`Delete trip ${t.tripName}`}
                                                    title="Delete Trip"
                                                >
                                                    <Trash2 size={15} />
                                                </button>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
};

export default AdminTrips;
