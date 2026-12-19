import React, { useMemo } from 'react';
import {
    Users,
    Map as MapIcon,
    Bug,
    Wallet,
    ArrowUpRight,
    CheckCircle2,
    AlertOctagon,
    UserX,
    Sparkles,
    Share2,
} from 'lucide-react';
import {
    ResponsiveContainer,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    Tooltip,
    PieChart,
    Pie,
    Cell,
    AreaChart,
    Area,
    CartesianGrid,
} from 'recharts';
import {
    BUG_SEVERITY_META,
    BUG_STATUS_META,
    PillBadge,
    formatMoneyCompact,
    formatRelativeTime,
} from './adminUtils';

const CHART_COLORS = ['#0B4F6C', '#D97706', '#0F172A', '#64748B', '#DC2626', '#0EA5E9'];

const KpiCard = ({ label, value, sub, icon: Icon, accent = 'teal', onClick }) => {
    const accentClasses = {
        teal: 'bg-[#E0F2FE] text-[#0B4F6C] border-[#BAE6FD]',
        amber: 'bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]',
        red: 'bg-[#FEE2E2] text-[#991B1B] border-[#FECACA]',
        navy: 'bg-surface-soft text-ink border-line',
    };

    return (
        <button
            type="button"
            onClick={onClick}
            className="text-left bg-surface border border-line hover:border-line-strong rounded-xl p-5 transition-colors group"
        >
            <div className="flex items-start justify-between gap-3 mb-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-ink-muted">{label}</span>
                <span className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 ${accentClasses[accent]}`}>
                    <Icon size={18} strokeWidth={1.75} />
                </span>
            </div>
            <div className="text-2xl sm:text-3xl font-extrabold text-ink tracking-tight tabular-nums leading-none">
                {value}
            </div>
            <div className="mt-2 flex items-center justify-between gap-2">
                <span className="text-xs text-ink-muted truncate">{sub}</span>
                {onClick && (
                    <ArrowUpRight size={14} className="text-ink-muted group-hover:text-primary-ink shrink-0 transition-colors" />
                )}
            </div>
        </button>
    );
};

const AdminOverview = ({ users = [], trips = [], feedback = [], onNavigate }) => {
    const stats = useMemo(() => {
        const now = Date.now();
        const weekAgo = now - 7 * 86_400_000;

        const openBugs = feedback.filter((b) => b.status === 'new' || b.status === 'in_progress' || b.status === 'fixed');
        const criticalBugs = openBugs.filter((b) => b.severity === 'critical');
        const resolvedBugs = feedback.filter((b) => b.status === 'resolved');
        const suspendedUsers = users.filter((u) => u.isBlocked);
        const newUsersWeek = users.filter((u) => u.createdAt >= weekAgo);
        const completeProfiles = users.filter((u) => u.isProfileComplete);
        const avgCompleteness =
            users.length > 0
                ? Math.round((users.reduce((s, u) => s + (u.completenessScore || 0), 0) / users.length) * 100)
                : 0;

        const totalBudget = trips.reduce((s, t) => s + (t.budget || 0), 0);
        const totalSpent = trips.reduce((s, t) => s + (t.spent || 0), 0);
        const activeTrips = trips.filter((t) => !t.isCompleted).length;
        const completedTrips = trips.filter((t) => t.isCompleted).length;
        const sharedTrips = trips.filter((t) => (t.collaborators?.length || 0) > 1).length;
        const aiUsersCount = users.filter((u) => u.proTipsUsage && Number(u.proTipsUsage.count) > 0).length;

        // Top destinations
        const destMap = new Map();
        trips.forEach((t) => {
            const key = (t.destination || 'Unspecified').trim();
            if (!key || key === 'Unspecified') return;
            destMap.set(key, (destMap.get(key) || 0) + 1);
        });
        const topDestinations = Array.from(destMap.entries())
            .map(([name, count]) => ({ name: name.length > 16 ? `${name.slice(0, 15)}…` : name, count }))
            .sort((a, b) => b.count - a.count)
            .slice(0, 6);

        // Bug status breakdown
        const bugStatusData = [
            { name: 'New', value: feedback.filter((b) => b.status === 'new').length, color: '#D97706' },
            { name: 'In Progress', value: feedback.filter((b) => b.status === 'in_progress').length, color: '#0B4F6C' },
            { name: 'Fixed (Dev)', value: feedback.filter((b) => b.status === 'fixed').length, color: '#7C3AED' },
            { name: 'Resolved', value: feedback.filter((b) => b.status === 'resolved').length, color: '#16A34A' },
            { name: 'Dismissed', value: feedback.filter((b) => b.status === 'dismissed').length, color: '#94A3B8' },
        ].filter((d) => d.value > 0);

        // Currency distribution
        const currencyMap = new Map();
        users.forEach((u) => {
            const cur = u.defaultCurrency || 'INR';
            currencyMap.set(cur, (currencyMap.get(cur) || 0) + 1);
        });
        const currencyData = Array.from(currencyMap.entries())
            .map(([name, value]) => ({ name, value }))
            .sort((a, b) => b.value - a.value)
            .slice(0, 5);

        // Travel pace preferences
        const paceMap = new Map();
        users.forEach((u) => {
            const pace = u.travelPace && u.travelPace !== 'UNSET' ? u.travelPace : 'UNSET';
            paceMap.set(pace, (paceMap.get(pace) || 0) + 1);
        });
        const paceData = Array.from(paceMap.entries()).map(([name, count]) => ({ name, count }));

        // Trips created over last 6 months
        const monthBuckets = [];
        for (let i = 5; i >= 0; i -= 1) {
            const d = new Date();
            d.setDate(1);
            d.setMonth(d.getMonth() - i);
            const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
            const label = d.toLocaleDateString('en-US', { month: 'short' });
            monthBuckets.push({ key, label, trips: 0, users: 0 });
        }
        const bucketMap = new Map(monthBuckets.map((b) => [b.key, b]));
        trips.forEach((t) => {
            if (!t.createdAt) return;
            const d = new Date(t.createdAt);
            const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
            const bucket = bucketMap.get(key);
            if (bucket) bucket.trips += 1;
        });
        users.forEach((u) => {
            if (!u.createdAt) return;
            const d = new Date(u.createdAt);
            const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
            const bucket = bucketMap.get(key);
            if (bucket) bucket.users += 1;
        });

        return {
            openBugs,
            criticalBugs,
            resolvedBugs,
            suspendedUsers,
            newUsersWeek,
            completeProfiles,
            avgCompleteness,
            totalBudget,
            totalSpent,
            activeTrips,
            completedTrips,
            sharedTrips,
            aiUsersCount,
            topDestinations,
            bugStatusData,
            currencyData,
            paceData,
            monthBuckets,
        };
    }, [users, trips, feedback]);

    const recentBugs = feedback.slice(0, 5);
    const recentUsers = users.slice(0, 5);

    return (
        <div className="space-y-6">
            {/* Primary KPIs */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <KpiCard
                    label="Total Users"
                    value={users.length.toLocaleString('en-IN')}
                    sub={`+${stats.newUsersWeek.length} in last 7 days · ${stats.completeProfiles.length} onboarded`}
                    icon={Users}
                    accent="navy"
                    onClick={() => onNavigate('users')}
                />
                <KpiCard
                    label="Total Trips"
                    value={trips.length.toLocaleString('en-IN')}
                    sub={`${stats.activeTrips} active · ${stats.completedTrips} completed`}
                    icon={MapIcon}
                    accent="teal"
                    onClick={() => onNavigate('trips')}
                />
                <KpiCard
                    label="Budget Tracked"
                    value={formatMoneyCompact(stats.totalBudget, 'INR')}
                    sub={`${formatMoneyCompact(stats.totalSpent, 'INR')} spent recorded`}
                    icon={Wallet}
                    accent="teal"
                    onClick={() => onNavigate('trips')}
                />
                <KpiCard
                    label="Open Bug Reports"
                    value={stats.openBugs.length.toLocaleString('en-IN')}
                    sub={
                        stats.criticalBugs.length > 0
                            ? `${stats.criticalBugs.length} critical · ${stats.resolvedBugs.length} resolved`
                            : `${feedback.length} total · ${stats.resolvedBugs.length} resolved`
                    }
                    icon={Bug}
                    accent={stats.criticalBugs.length > 0 ? 'red' : 'amber'}
                    onClick={() => onNavigate('bugs')}
                />
            </div>

            {/* Product Health Strip */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="bg-surface border border-line rounded-xl px-4 py-3 flex items-center gap-3">
                    <Share2 size={16} className="text-primary-ink shrink-0" />
                    <div className="min-w-0">
                        <div className="text-xs text-ink-muted">Shared Group Trips</div>
                        <div className="text-sm font-bold text-ink tabular-nums">
                            {stats.sharedTrips} <span className="font-normal text-ink-muted">({trips.length ? Math.round((stats.sharedTrips / trips.length) * 100) : 0}%)</span>
                        </div>
                    </div>
                </div>
                <div className="bg-surface border border-line rounded-xl px-4 py-3 flex items-center gap-3">
                    <CheckCircle2 size={16} className="text-[#166534] shrink-0" />
                    <div className="min-w-0">
                        <div className="text-xs text-ink-muted">Avg Profile Score</div>
                        <div className="text-sm font-bold text-ink tabular-nums">{stats.avgCompleteness}%</div>
                    </div>
                </div>
                <div className="bg-surface border border-line rounded-xl px-4 py-3 flex items-center gap-3">
                    <Sparkles size={16} className="text-gold-ink shrink-0" />
                    <div className="min-w-0">
                        <div className="text-xs text-ink-muted">AI Pro Tips Users</div>
                        <div className="text-sm font-bold text-ink tabular-nums">{stats.aiUsersCount}</div>
                    </div>
                </div>
                <div className="bg-surface border border-line rounded-xl px-4 py-3 flex items-center gap-3">
                    <UserX size={16} className="text-danger-ink shrink-0" />
                    <div className="min-w-0">
                        <div className="text-xs text-ink-muted">Suspended Users</div>
                        <div className="text-sm font-bold text-ink tabular-nums">{stats.suspendedUsers.length}</div>
                    </div>
                </div>
            </div>

            {/* Growth & Bug Triage Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <div className="lg:col-span-2 bg-surface border border-line rounded-xl p-5">
                    <div className="flex items-center justify-between mb-4">
                        <div>
                            <h2 className="text-base font-bold text-ink tracking-tight">Growth Trend</h2>
                            <p className="text-xs text-ink-muted mt-0.5">New users &amp; trips created over the last 6 months</p>
                        </div>
                    </div>
                    <div className="h-64 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={stats.monthBuckets} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                                <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#475569' }} axisLine={false} tickLine={false} />
                                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#475569' }} axisLine={false} tickLine={false} />
                                <Tooltip
                                    contentStyle={{
                                        background: '#FFFFFF',
                                        border: '1px solid #E2E8F0',
                                        borderRadius: '10px',
                                        fontSize: '12px',
                                    }}
                                />
                                <Area type="monotone" dataKey="trips" name="Trips" stroke="#0B4F6C" fill="#0B4F6C" fillOpacity={0.12} strokeWidth={2} />
                                <Area type="monotone" dataKey="users" name="New Users" stroke="#D97706" fill="#D97706" fillOpacity={0.1} strokeWidth={2} />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                <div className="bg-surface border border-line rounded-xl p-5">
                    <h2 className="text-base font-bold text-ink tracking-tight">Bug Report Status</h2>
                    <p className="text-xs text-ink-muted mt-0.5 mb-4">{feedback.length} total submissions</p>
                    {stats.bugStatusData.length > 0 ? (
                        <>
                            <div className="h-44 w-full">
                                <ResponsiveContainer width="100%" height="100%">
                                    <PieChart>
                                        <Pie
                                            data={stats.bugStatusData}
                                            dataKey="value"
                                            nameKey="name"
                                            cx="50%"
                                            cy="50%"
                                            innerRadius={44}
                                            outerRadius={68}
                                            paddingAngle={3}
                                        >
                                            {stats.bugStatusData.map((entry) => (
                                                <Cell key={entry.name} fill={entry.color} />
                                            ))}
                                        </Pie>
                                        <Tooltip
                                            contentStyle={{
                                                background: '#FFFFFF',
                                                border: '1px solid #E2E8F0',
                                                borderRadius: '10px',
                                                fontSize: '12px',
                                            }}
                                        />
                                    </PieChart>
                                </ResponsiveContainer>
                            </div>
                            <div className="grid grid-cols-2 gap-2 mt-3">
                                {stats.bugStatusData.map((item) => (
                                    <div key={item.name} className="flex items-center justify-between text-xs bg-surface-soft rounded-lg px-2.5 py-1.5 border border-line">
                                        <span className="inline-flex items-center gap-1.5 text-ink-muted truncate">
                                            <span className="w-2 h-2 rounded-full shrink-0" style={{ background: item.color }} />
                                            {item.name}
                                        </span>
                                        <span className="font-bold text-ink tabular-nums">{item.value}</span>
                                    </div>
                                ))}
                            </div>
                        </>
                    ) : (
                        <div className="h-52 flex flex-col items-center justify-center text-center text-ink-muted">
                            <CheckCircle2 size={28} className="mb-2 opacity-50" />
                            <p className="text-xs font-medium">No bug reports yet</p>
                        </div>
                    )}
                </div>
            </div>

            {/* Secondary Insights Row */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="bg-surface border border-line rounded-xl p-5">
                    <h2 className="text-base font-bold text-ink tracking-tight">Top Destinations</h2>
                    <p className="text-xs text-ink-muted mt-0.5 mb-4">Most planned places across all trips</p>
                    {stats.topDestinations.length > 0 ? (
                        <div className="h-56 w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={stats.topDestinations} layout="vertical" margin={{ top: 0, right: 16, left: 8, bottom: 0 }}>
                                    <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} />
                                    <YAxis type="category" dataKey="name" width={100} tick={{ fontSize: 12, fill: '#0F172A' }} axisLine={false} tickLine={false} />
                                    <Tooltip
                                        contentStyle={{
                                            background: '#FFFFFF',
                                            border: '1px solid #E2E8F0',
                                            borderRadius: '10px',
                                            fontSize: '12px',
                                        }}
                                    />
                                    <Bar dataKey="count" name="Trips" fill="#0B4F6C" radius={[0, 6, 6, 0]} barSize={20} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    ) : (
                        <div className="h-44 flex items-center justify-center text-xs text-ink-muted">
                            No destination data available yet
                        </div>
                    )}
                </div>

                <div className="bg-surface border border-line rounded-xl p-5 flex flex-col justify-between gap-4">
                    <div>
                        <h2 className="text-base font-bold text-ink tracking-tight">User Preferences Snapshot</h2>
                        <p className="text-xs text-ink-muted mt-0.5 mb-4">Default currencies &amp; travel styles</p>

                        <div className="space-y-4">
                            <div>
                                <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted mb-2">
                                    Default Currency
                                </div>
                                <div className="space-y-2">
                                    {stats.currencyData.length > 0 ? stats.currencyData.map((cur, idx) => {
                                        const pct = users.length ? Math.round((cur.value / users.length) * 100) : 0;
                                        return (
                                            <div key={cur.name} className="space-y-1">
                                                <div className="flex justify-between text-xs">
                                                    <span className="font-semibold text-ink">{cur.name}</span>
                                                    <span className="text-ink-muted tabular-nums">{cur.value} users ({pct}%)</span>
                                                </div>
                                                <div className="h-2 bg-surface-soft rounded-full overflow-hidden">
                                                    <div
                                                        className="h-full rounded-full"
                                                        style={{ width: `${pct}%`, background: CHART_COLORS[idx % CHART_COLORS.length] }}
                                                    />
                                                </div>
                                            </div>
                                        );
                                    }) : (
                                        <p className="text-xs text-ink-muted">No users yet</p>
                                    )}
                                </div>
                            </div>

                            <div className="pt-3 border-t border-line">
                                <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted mb-2">
                                    Travel Pace
                                </div>
                                <div className="flex flex-wrap gap-2">
                                    {stats.paceData.map((p) => (
                                        <div key={p.name} className="px-3 py-1.5 rounded-lg bg-surface-soft border border-line text-xs">
                                            <span className="font-semibold text-ink">{p.name}</span>
                                            <span className="ml-1.5 text-ink-muted tabular-nums">{p.count}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Recent Activity Panels */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="bg-surface border border-line rounded-xl p-5">
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-base font-bold text-ink tracking-tight">Recent Bug Reports</h2>
                        <button
                            type="button"
                            onClick={() => onNavigate('bugs')}
                            className="text-xs font-semibold text-primary-ink hover:underline"
                        >
                            View all
                        </button>
                    </div>
                    {recentBugs.length > 0 ? (
                        <div className="divide-y divide-line">
                            {recentBugs.map((bug) => (
                                <button
                                    key={bug.id}
                                    type="button"
                                    onClick={() => onNavigate('bugs', bug.id)}
                                    className="w-full py-3 first:pt-0 last:pb-0 text-left hover:bg-surface-soft/50 transition-colors rounded-lg px-2 -mx-2 flex items-start justify-between gap-3"
                                >
                                    <div className="min-w-0">
                                        <div className="text-sm font-semibold text-ink truncate">{bug.title}</div>
                                        <div className="text-xs text-ink-muted truncate mt-0.5">
                                            {bug.userEmail} · {formatRelativeTime(bug.timestamp)}
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-1.5 shrink-0">
                                        {bug.severity === 'critical' && (
                                            <AlertOctagon size={14} className="text-danger-ink" />
                                        )}
                                        <PillBadge meta={BUG_SEVERITY_META[bug.severity]} fallback={bug.severity} />
                                        <PillBadge meta={BUG_STATUS_META[bug.status]} fallback={bug.status} />
                                    </div>
                                </button>
                            ))}
                        </div>
                    ) : (
                        <p className="text-xs text-ink-muted py-6 text-center">No user reports submitted yet.</p>
                    )}
                </div>

                <div className="bg-surface border border-line rounded-xl p-5">
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-base font-bold text-ink tracking-tight">Recent Users</h2>
                        <button
                            type="button"
                            onClick={() => onNavigate('users')}
                            className="text-xs font-semibold text-primary-ink hover:underline"
                        >
                            Manage users
                        </button>
                    </div>
                    {recentUsers.length > 0 ? (
                        <div className="divide-y divide-line">
                            {recentUsers.map((u) => (
                                <button
                                    key={u.uid}
                                    type="button"
                                    onClick={() => onNavigate('users', u.uid)}
                                    className="w-full py-3 first:pt-0 last:pb-0 text-left hover:bg-surface-soft/50 transition-colors rounded-lg px-2 -mx-2 flex items-center justify-between gap-3"
                                >
                                    <div className="flex items-center gap-3 min-w-0">
                                        <div className="w-9 h-9 rounded-full bg-[#0F172A] text-white text-xs font-bold flex items-center justify-center shrink-0">
                                            {(u.displayName || u.email || 'U')[0].toUpperCase()}
                                        </div>
                                        <div className="min-w-0">
                                            <div className="text-sm font-semibold text-ink truncate">{u.displayName}</div>
                                            <div className="text-xs text-ink-muted truncate">{u.email || u.uid}</div>
                                        </div>
                                    </div>
                                    <div className="text-right shrink-0">
                                        <div className="text-xs font-semibold text-ink tabular-nums">
                                            {Math.round((u.completenessScore || 0) * 100)}%
                                        </div>
                                        <div className="text-[11px] text-ink-muted">{formatRelativeTime(u.createdAt)}</div>
                                    </div>
                                </button>
                            ))}
                        </div>
                    ) : (
                        <p className="text-xs text-ink-muted py-6 text-center">No users found.</p>
                    )}
                </div>
            </div>
        </div>
    );
};

export default AdminOverview;
