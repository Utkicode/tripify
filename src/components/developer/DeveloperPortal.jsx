import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import {
    Code2,
    Mail,
    Lock,
    Eye,
    EyeOff,
    ArrowLeft,
    LogOut,
    RefreshCw,
    Search,
    X,
    Save,
    CheckCircle2,
    AlertTriangle,
    Loader2,
    Monitor,
    Clock,
    Shield,
} from 'lucide-react';
import { auth } from '../../firebase';
import { AUTH_ERROR_MESSAGES } from '../../utils/validation';
import {
    checkIsDeveloper,
    fetchDeveloperAssignedBugs,
    updateBugAsDeveloper,
    parseUserAgent,
} from '../../services/adminService';
import {
    BUG_STATUS_META,
    BUG_CATEGORY_META,
    BUG_SEVERITY_META,
    PillBadge,
    formatDateTime,
    formatRelativeTime,
} from '../admin/adminUtils';

const DeveloperPortal = ({ onBackToApp }) => {
    const [authUser, setAuthUser] = useState(null);
    const [authChecked, setAuthChecked] = useState(false);
    const [roleState, setRoleState] = useState({ checking: false, isDeveloper: false, isAdmin: false });

    // Login form state
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [loginBusy, setLoginBusy] = useState(false);
    const [loginError, setLoginError] = useState('');

    // Portal state
    const [bugs, setBugs] = useState([]);
    const [loadingBugs, setLoadingBugs] = useState(false);
    const [loadError, setLoadError] = useState('');
    const [searchQuery, setSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [selectedId, setSelectedId] = useState(null);

    const [draftStatus, setDraftStatus] = useState('new');
    const [draftDevNotes, setDraftDevNotes] = useState('');
    const [saving, setSaving] = useState(false);
    const [toast, setToast] = useState(null);

    const showToast = useCallback((message, type = 'success') => {
        setToast({ message, type, id: Date.now() });
    }, []);

    useEffect(() => {
        if (!toast) return undefined;
        const timer = setTimeout(() => setToast(null), 3500);
        return () => clearTimeout(timer);
    }, [toast]);

    useEffect(() => {
        const unsub = onAuthStateChanged(auth, async (u) => {
            setAuthUser(u);
            setAuthChecked(true);
            if (!u) {
                setRoleState({ checking: false, isDeveloper: false, isAdmin: false });
                return;
            }
            setRoleState({ checking: true, isDeveloper: false, isAdmin: false });
            const res = await checkIsDeveloper(u);
            setRoleState({ checking: false, isDeveloper: res.isDeveloper, isAdmin: res.isAdmin });
        });
        return () => unsub();
    }, []);

    const loadBugs = useCallback(async () => {
        if (!authUser) return;
        setLoadingBugs(true);
        setLoadError('');
        try {
            const list = await fetchDeveloperAssignedBugs(authUser.uid);
            setBugs(list);
        } catch (err) {
            setLoadError(err.message || 'Unable to load assigned bugs. Make sure firestore.rules are deployed.');
        } finally {
            setLoadingBugs(false);
        }
    }, [authUser]);

    useEffect(() => {
        if (roleState.isDeveloper) {
            loadBugs();
        }
    }, [roleState.isDeveloper, loadBugs]);

    const selectedBug = useMemo(
        () => bugs.find((b) => b.id === selectedId) || null,
        [bugs, selectedId]
    );

    useEffect(() => {
        if (selectedBug) {
            setDraftStatus(selectedBug.status === 'resolved' ? 'fixed' : (selectedBug.status || 'new'));
            setDraftDevNotes(selectedBug.developerNotes || '');
        }
    }, [selectedBug]);

    const filtered = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return bugs.filter((b) => {
            if (statusFilter !== 'all' && b.status !== statusFilter) return false;
            if (!q) return true;
            return (
                b.title.toLowerCase().includes(q) ||
                b.description.toLowerCase().includes(q) ||
                (b.adminNotes || '').toLowerCase().includes(q) ||
                (b.developerNotes || '').toLowerCase().includes(q)
            );
        });
    }, [bugs, searchQuery, statusFilter]);

    const counts = useMemo(() => ({
        all: bugs.length,
        new: bugs.filter((b) => b.status === 'new').length,
        in_progress: bugs.filter((b) => b.status === 'in_progress').length,
        fixed: bugs.filter((b) => b.status === 'fixed' || b.status === 'resolved').length,
        dismissed: bugs.filter((b) => b.status === 'dismissed').length,
    }), [bugs]);

    const handleLogin = async (e) => {
        e.preventDefault();
        setLoginBusy(true);
        setLoginError('');
        try {
            await signInWithEmailAndPassword(auth, email.trim(), password);
        } catch (err) {
            setLoginError(AUTH_ERROR_MESSAGES[err.code] || err.message || 'Sign-in failed.');
        } finally {
            setLoginBusy(false);
        }
    };

    const handleSave = async (overrideStatus = null) => {
        if (!selectedBug) return;
        const targetStatus = overrideStatus || draftStatus;
        setSaving(true);
        try {
            await updateBugAsDeveloper(
                selectedBug,
                { status: targetStatus, developerNotes: draftDevNotes.trim() },
                authUser
            );
            showToast(targetStatus === 'fixed' ? 'Marked as Fixed for PM verification.' : 'Bug update saved.');
            setSelectedId(null);
            await loadBugs();
        } catch (err) {
            showToast(err.message || 'Failed to update bug.', 'error');
        } finally {
            setSaving(false);
        }
    };

    const handleSignOut = async () => {
        await signOut(auth);
        setBugs([]);
        setSelectedId(null);
    };

    if (!authChecked || roleState.checking) {
        return (
            <div className="min-h-screen bg-app text-ink flex items-center justify-center p-4">
                <div className="flex flex-col items-center gap-3">
                    <Loader2 size={24} className="animate-spin text-primary-ink" />
                    <p className="text-xs font-semibold text-ink-muted">Checking developer access...</p>
                </div>
            </div>
        );
    }

    // Not signed in
    if (!authUser) {
        return (
            <div className="min-h-screen bg-app text-ink flex items-center justify-center p-4">
                <div className="w-full max-w-md">
                    <button
                        type="button"
                        onClick={onBackToApp}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-muted hover:text-ink mb-4 transition-colors"
                    >
                        <ArrowLeft size={15} />
                        Back to TravelCFO
                    </button>

                    <div className="bg-surface border border-line rounded-2xl p-6 sm:p-8">
                        <div className="flex items-center gap-3 mb-6">
                            <div className="w-11 h-11 rounded-xl bg-[#5B21B6] text-white flex items-center justify-center shrink-0">
                                <Code2 size={22} strokeWidth={1.75} />
                            </div>
                            <div>
                                <h1 className="text-xl font-bold text-ink tracking-tight">Developer Portal</h1>
                                <p className="text-xs text-ink-muted mt-0.5">Assigned Bugs &amp; Fix Tracking</p>
                            </div>
                        </div>

                        <form onSubmit={handleLogin} className="space-y-4">
                            <div className="space-y-1.5">
                                <label className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                                    Developer Email
                                </label>
                                <div className="relative">
                                    <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted" />
                                    <input
                                        type="email"
                                        required
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        placeholder="dev@travelcfo.app"
                                        autoComplete="email"
                                        className="w-full min-h-11 pl-10 pr-3.5 py-2.5 rounded-lg bg-surface-soft border border-line focus:bg-surface focus:border-primary outline-none text-sm font-medium text-ink"
                                    />
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <label className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                                    Password
                                </label>
                                <div className="relative">
                                    <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted" />
                                    <input
                                        type={showPassword ? 'text' : 'password'}
                                        required
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        placeholder="Enter password"
                                        autoComplete="current-password"
                                        className="w-full min-h-11 pl-10 pr-11 py-2.5 rounded-lg bg-surface-soft border border-line focus:bg-surface focus:border-primary outline-none text-sm font-medium text-ink"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword((prev) => !prev)}
                                        className="absolute right-1 top-1/2 -translate-y-1/2 min-w-10 min-h-10 flex items-center justify-center text-ink-muted hover:text-ink"
                                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                                    >
                                        {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                    </button>
                                </div>
                            </div>

                            {loginError && (
                                <div className="rounded-lg border border-[#FECACA] bg-[#FEE2E2] px-3 py-2.5 text-xs font-medium text-[#991B1B]">
                                    {loginError}
                                </div>
                            )}

                            <button
                                type="submit"
                                disabled={loginBusy}
                                className="btn-primary w-full min-h-11 py-3 rounded-lg text-sm flex items-center justify-center gap-2 disabled:opacity-70"
                            >
                                {loginBusy ? <Loader2 size={16} className="animate-spin" /> : null}
                                {loginBusy ? 'Signing in...' : 'Sign in to Developer Portal'}
                            </button>
                        </form>
                    </div>
                </div>
            </div>
        );
    }

    // Signed in without authorized access
    if (!roleState.isDeveloper) {
        return (
            <div className="min-h-screen bg-app text-ink flex items-center justify-center p-4">
                <div className="w-full max-w-md bg-surface border border-line rounded-2xl p-6 sm:p-8 text-center">
                    <div className="w-12 h-12 mx-auto rounded-2xl bg-surface-soft border border-line text-ink-muted flex items-center justify-center mb-4">
                        <Lock size={22} strokeWidth={1.75} />
                    </div>
                    <h1 className="text-xl font-bold text-ink tracking-tight">Access restricted</h1>
                    <p className="text-sm text-ink-muted leading-relaxed mt-2 mb-6">
                        You don&apos;t have permission to view this page with your current account. If you believe this is a mistake, please contact support.
                    </p>
                    <div className="flex flex-col sm:flex-row gap-2.5">
                        <button
                            type="button"
                            onClick={onBackToApp}
                            className="btn-primary flex-1 text-sm py-2.5 rounded-lg inline-flex items-center justify-center gap-1.5"
                        >
                            <ArrowLeft size={16} />
                            Go to Home
                        </button>
                        <button
                            type="button"
                            onClick={handleSignOut}
                            className="btn-secondary flex-1 text-sm py-2.5 rounded-lg inline-flex items-center justify-center gap-1.5"
                        >
                            <LogOut size={16} />
                            Switch Account
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-app text-ink flex flex-col">
            {/* Top Bar */}
            <header className="sticky top-0 z-30 h-16 bg-[#0F172A] text-white px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-[#5B21B6] flex items-center justify-center shrink-0">
                        <Code2 size={18} />
                    </div>
                    <div className="min-w-0 leading-none">
                        <div className="font-extrabold text-base tracking-tight truncate">TravelCFO Developer</div>
                        <div className="text-[11px] text-white/55 truncate mt-1">{authUser.displayName || authUser.email}</div>
                    </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                    {roleState.isAdmin && (
                        <a
                            href="/admin"
                            className="hidden sm:inline-flex items-center gap-1.5 min-h-9 px-3 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold text-white transition-colors"
                        >
                            <Shield size={14} />
                            Admin
                        </a>
                    )}
                    <button
                        type="button"
                        onClick={loadBugs}
                        disabled={loadingBugs}
                        className="inline-flex items-center gap-1.5 min-h-9 px-3 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold text-white transition-colors disabled:opacity-60"
                    >
                        <RefreshCw size={14} className={loadingBugs ? 'animate-spin' : ''} />
                        <span className="hidden sm:inline">Refresh</span>
                    </button>
                    <button
                        type="button"
                        onClick={handleSignOut}
                        title="Sign out"
                        className="inline-flex items-center justify-center min-w-9 min-h-9 rounded-lg bg-white/10 hover:bg-white/15 text-white/80 hover:text-white transition-colors"
                        aria-label="Sign out"
                    >
                        <LogOut size={15} />
                    </button>
                </div>
            </header>

            <main className="flex-1 w-full max-w-6xl mx-auto p-4 sm:p-6 lg:p-8 space-y-5">
                {loadError && (
                    <div className="bg-[#FEF3C7] border border-[#FDE68A] rounded-xl px-4 py-3 text-xs text-[#92400E] flex items-start gap-2.5">
                        <AlertTriangle size={16} className="shrink-0 mt-0.5" />
                        <span>{loadError}</span>
                    </div>
                )}

                {/* KPI Strip */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {[
                        { label: 'Assigned to Me', value: counts.all, color: 'text-ink' },
                        { label: 'New', value: counts.new, color: 'text-[#92400E]' },
                        { label: 'In Progress', value: counts.in_progress, color: 'text-primary-ink' },
                        { label: 'Fixed / Resolved', value: counts.fixed, color: 'text-[#166534]' },
                    ].map((stat) => (
                        <div key={stat.label} className="bg-surface border border-line rounded-xl p-4">
                            <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">{stat.label}</div>
                            <div className={`text-2xl font-extrabold tabular-nums mt-1 ${stat.color}`}>{stat.value}</div>
                        </div>
                    ))}
                </div>

                {/* Filters */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex flex-wrap gap-1.5">
                        {[
                            { id: 'all', label: 'All' },
                            { id: 'new', label: 'New' },
                            { id: 'in_progress', label: 'In Progress' },
                            { id: 'fixed', label: 'Fixed' },
                            { id: 'dismissed', label: 'Dismissed' },
                        ].map((tab) => (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => setStatusFilter(tab.id)}
                                className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${
                                    statusFilter === tab.id
                                        ? 'bg-[#0F172A] text-white border-[#0F172A]'
                                        : 'bg-surface text-ink-muted border-line hover:text-ink'
                                }`}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>

                    <div className="relative sm:w-72">
                        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted" />
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search assigned bugs..."
                            className="w-full min-h-10 pl-9 pr-3 rounded-lg bg-surface border border-line focus:border-primary outline-none text-sm text-ink"
                        />
                    </div>
                </div>

                {/* Assigned Bugs Table */}
                <div className="bg-surface border border-line rounded-xl overflow-hidden">
                    {loadingBugs && bugs.length === 0 ? (
                        <div className="py-20 flex flex-col items-center gap-2 text-ink-muted">
                            <Loader2 size={22} className="animate-spin text-primary-ink" />
                            <span className="text-xs font-semibold">Loading assigned bugs...</span>
                        </div>
                    ) : filtered.length === 0 ? (
                        <div className="py-16 px-4 text-center">
                            <CheckCircle2 size={28} className="mx-auto mb-2 text-ink-muted/50" />
                            <p className="text-sm font-semibold text-ink">
                                {bugs.length === 0 ? 'No bugs assigned to you yet' : 'No matching bugs'}
                            </p>
                            <p className="text-xs text-ink-muted mt-1">
                                {bugs.length === 0
                                    ? 'When a product manager assigns a bug to you in /admin, it will show up here.'
                                    : 'Try adjusting your search or filter.'}
                            </p>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="border-b border-line bg-surface-soft text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                                        <th className="py-3 px-4">Bug</th>
                                        <th className="py-3 px-3">Type</th>
                                        <th className="py-3 px-3">Severity</th>
                                        <th className="py-3 px-3">Status</th>
                                        <th className="py-3 px-3">Device</th>
                                        <th className="py-3 px-4 text-right">Assigned</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-line">
                                    {filtered.map((bug) => (
                                        <tr
                                            key={bug.id}
                                            onClick={() => setSelectedId(bug.id)}
                                            className={`cursor-pointer transition-colors ${
                                                selectedId === bug.id ? 'bg-[#EDE9FE]/50' : 'hover:bg-surface-soft/70'
                                            }`}
                                        >
                                            <td className="py-3 px-4 max-w-sm">
                                                <div className="text-sm font-semibold text-ink truncate">{bug.title}</div>
                                                <div className="text-xs text-ink-muted truncate mt-0.5">{bug.description}</div>
                                            </td>
                                            <td className="py-3 px-3">
                                                <PillBadge meta={BUG_CATEGORY_META[bug.category]} fallback={bug.category} />
                                            </td>
                                            <td className="py-3 px-3">
                                                <PillBadge meta={BUG_SEVERITY_META[bug.severity]} fallback={bug.severity} />
                                            </td>
                                            <td className="py-3 px-3">
                                                <PillBadge meta={BUG_STATUS_META[bug.status]} fallback={bug.status} />
                                            </td>
                                            <td className="py-3 px-3 text-xs text-ink-muted whitespace-nowrap">
                                                {parseUserAgent(bug.userAgent)}
                                            </td>
                                            <td className="py-3 px-4 text-xs text-ink-muted text-right whitespace-nowrap tabular-nums">
                                                {formatRelativeTime(bug.assignedAt || bug.timestamp)}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </main>

            {/* Bug Detail & Fix Update Drawer */}
            {selectedBug && (
                <div className="fixed inset-0 z-50 flex justify-end bg-black/35" onClick={() => setSelectedId(null)}>
                    <div
                        className="w-full max-w-lg h-full bg-surface border-l border-line flex flex-col overflow-hidden"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="px-5 py-4 border-b border-line flex items-start justify-between gap-3">
                            <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-1.5 mb-2">
                                    <PillBadge meta={BUG_CATEGORY_META[selectedBug.category]} fallback={selectedBug.category} />
                                    <PillBadge meta={BUG_SEVERITY_META[selectedBug.severity]} fallback={selectedBug.severity} />
                                    <PillBadge meta={BUG_STATUS_META[selectedBug.status]} fallback={selectedBug.status} />
                                </div>
                                <h2 className="text-lg font-bold text-ink leading-snug">{selectedBug.title}</h2>
                            </div>
                            <button
                                type="button"
                                onClick={() => setSelectedId(null)}
                                className="min-w-9 min-h-9 rounded-lg flex items-center justify-center text-ink-muted hover:text-ink hover:bg-surface-soft"
                                aria-label="Close"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <div className="flex-1 overflow-y-auto p-5 space-y-5">
                            <div>
                                <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted mb-1.5">
                                    User Report
                                </div>
                                <div className="bg-surface-soft border border-line rounded-xl p-3.5 text-sm text-ink whitespace-pre-wrap leading-relaxed">
                                    {selectedBug.description || 'No details provided.'}
                                </div>
                            </div>

                            {selectedBug.adminNotes && (
                                <div className="rounded-xl border border-[#BAE6FD] bg-[#E0F2FE]/55 p-3.5 space-y-1">
                                    <div className="text-[11px] font-semibold uppercase tracking-wider text-[#0B4F6C]">
                                        PM Notes
                                    </div>
                                    <p className="text-xs text-ink whitespace-pre-wrap leading-relaxed">
                                        {selectedBug.adminNotes}
                                    </p>
                                </div>
                            )}

                            <div className="grid grid-cols-2 gap-3 text-xs">
                                <div className="bg-surface-soft border border-line rounded-lg p-3">
                                    <div className="flex items-center gap-1.5 text-ink-muted mb-0.5">
                                        <Monitor size={13} />
                                        Device
                                    </div>
                                    <div className="font-semibold text-ink">{parseUserAgent(selectedBug.userAgent)}</div>
                                </div>
                                <div className="bg-surface-soft border border-line rounded-lg p-3">
                                    <div className="flex items-center gap-1.5 text-ink-muted mb-0.5">
                                        <Clock size={13} />
                                        Reported
                                    </div>
                                    <div className="font-semibold text-ink tabular-nums">{formatDateTime(selectedBug.timestamp)}</div>
                                </div>
                            </div>

                            <div className="pt-4 border-t border-line space-y-4">
                                <h3 className="text-sm font-bold text-ink">Developer Resolution</h3>
                                {selectedBug.status === 'resolved' && (
                                    <div className="rounded-lg border border-[#BBF7D0] bg-[#DCFCE7]/60 px-3 py-2 text-xs font-medium text-[#166534]">
                                        This bug has been verified as Resolved by the PM.
                                    </div>
                                )}

                                <div className="space-y-1.5">
                                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                                        Status
                                    </label>
                                    <select
                                        value={draftStatus}
                                        onChange={(e) => setDraftStatus(e.target.value)}
                                        disabled={selectedBug.status === 'resolved'}
                                        className="w-full min-h-10 px-3 rounded-lg bg-surface-soft border border-line text-sm font-semibold text-ink outline-none focus:border-primary disabled:opacity-60"
                                    >
                                        <option value="new">New</option>
                                        <option value="in_progress">In Progress</option>
                                        <option value="fixed">Fixed (Ready for PM check)</option>
                                        <option value="dismissed">Cannot Reproduce / Dismissed</option>
                                    </select>
                                </div>

                                <div className="space-y-1.5">
                                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                                        Developer Notes
                                    </label>
                                    <textarea
                                        rows={4}
                                        value={draftDevNotes}
                                        onChange={(e) => setDraftDevNotes(e.target.value)}
                                        disabled={selectedBug.status === 'resolved'}
                                        placeholder="Explain the root cause, fix commit/PR link, or what to test..."
                                        className="w-full px-3 py-2.5 rounded-lg bg-surface-soft border border-line focus:bg-surface focus:border-primary outline-none text-sm text-ink resize-none leading-relaxed disabled:opacity-60"
                                    />
                                </div>
                            </div>
                        </div>

                        {selectedBug.status !== 'resolved' && (
                            <div className="px-5 py-4 border-t border-line bg-surface flex items-center justify-between gap-2.5">
                                <button
                                    type="button"
                                    disabled={saving}
                                    onClick={() => handleSave('fixed')}
                                    className="min-h-10 px-3.5 rounded-lg border border-[#DDD6FE] bg-[#EDE9FE] hover:bg-[#DDD6FE] text-[#5B21B6] text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-60"
                                >
                                    <CheckCircle2 size={14} />
                                    Mark Fixed
                                </button>
                                <button
                                    type="button"
                                    disabled={saving}
                                    onClick={() => handleSave()}
                                    className="btn-primary min-h-10 py-2 px-4 rounded-lg text-xs inline-flex items-center gap-1.5 disabled:opacity-70"
                                >
                                    {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                                    Save Update
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Toast */}
            {toast && (
                <div className="fixed bottom-5 right-5 z-[80]">
                    <div
                        className={`px-4 py-2.5 rounded-xl border text-xs font-semibold flex items-center gap-2 ${
                            toast.type === 'error'
                                ? 'bg-[#FEE2E2] border-[#FECACA] text-[#991B1B]'
                                : 'bg-[#0F172A] border-[#0F172A] text-white'
                        }`}
                    >
                        {toast.type === 'error' ? <AlertTriangle size={14} /> : <CheckCircle2 size={14} className="text-[#4ADE80]" />}
                        {toast.message}
                    </div>
                </div>
            )}
        </div>
    );
};

export default DeveloperPortal;
