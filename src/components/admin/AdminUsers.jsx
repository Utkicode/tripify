import React, { useState, useMemo, useEffect } from 'react';
import {
    Search,
    Download,
    X,
    Ban,
    CheckCircle2,
    Trash2,
    Copy,
    Check,
    ShieldAlert,
    Map as MapIcon,
    Bug,
    Info,
    UserPlus,
    Code2,
    KeyRound,
    Loader2,
    Pencil,
    Save,
} from 'lucide-react';
import { exportToCSV } from '../../services/adminService';
import {
    USER_STATUS_META,
    USER_ROLE_META,
    BUG_STATUS_META,
    PillBadge,
    formatDateTime,
    formatRelativeTime,
    formatMoneyCompact,
    copyToClipboard,
} from './adminUtils';

const generateStrongPassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%';
    const arr = new Uint32Array(14);
    crypto.getRandomValues(arr);
    return Array.from(arr, (n) => chars[n % chars.length]).join('');
};

const AdminUsers = ({
    users = [],
    removedUsers = [],
    trips = [],
    feedback = [],
    adminUid,
    initialSelectedId = null,
    onToggleSuspend,
    onDeleteUser,
    onCreateUser,
    onUpdateUser,
    onChangeRole,
}) => {
    const [searchQuery, setSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [currencyFilter, setCurrencyFilter] = useState('all');
    const [selectedUid, setSelectedUid] = useState(initialSelectedId);
    const [copiedUid, setCopiedUid] = useState(false);

    // Edit User Details State
    const [isEditingUser, setIsEditingUser] = useState(false);
    const [editDraft, setEditDraft] = useState({});
    const [savingUser, setSavingUser] = useState(false);
    const [editError, setEditError] = useState('');

    // Create User Modal State
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [newName, setNewName] = useState('');
    const [newEmail, setNewEmail] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [newRole, setNewRole] = useState('developer');
    const [creating, setCreating] = useState(false);
    const [createError, setCreateError] = useState('');
    const [createdAccount, setCreatedAccount] = useState(null);
    const [copiedCreds, setCopiedCreds] = useState(false);

    useEffect(() => {
        if (initialSelectedId) setSelectedUid(initialSelectedId);
    }, [initialSelectedId]);

    // Precompute trip counts and bug counts per user
    const userMetrics = useMemo(() => {
        const owned = new Map();
        const joined = new Map();
        const bugs = new Map();

        trips.forEach((t) => {
            if (t.ownerId) owned.set(t.ownerId, (owned.get(t.ownerId) || 0) + 1);
            (t.collaborators || []).forEach((uid) => {
                joined.set(uid, (joined.get(uid) || 0) + 1);
            });
        });
        feedback.forEach((b) => {
            if (b.userId) bugs.set(b.userId, (bugs.get(b.userId) || 0) + 1);
        });
        return { owned, joined, bugs };
    }, [trips, feedback]);

    const currencies = useMemo(() => {
        const set = new Set(users.map((u) => u.defaultCurrency || 'INR'));
        return Array.from(set).sort();
    }, [users]);

    const filtered = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return users.filter((u) => {
            if (statusFilter === 'active' && u.isBlocked) return false;
            if (statusFilter === 'suspended' && !u.isBlocked) return false;
            if (statusFilter === 'developers' && u.role !== 'developer') return false;
            if (statusFilter === 'incomplete' && u.isProfileComplete) return false;
            if (currencyFilter !== 'all' && u.defaultCurrency !== currencyFilter) return false;
            if (!q) return true;
            return (
                (u.displayName || '').toLowerCase().includes(q) ||
                (u.email || '').toLowerCase().includes(q) ||
                (u.homeCity || '').toLowerCase().includes(q) ||
                (u.uid || '').toLowerCase().includes(q)
            );
        });
    }, [users, searchQuery, statusFilter, currencyFilter]);

    const selectedUser = useMemo(
        () => users.find((u) => u.uid === selectedUid) || null,
        [users, selectedUid]
    );

    useEffect(() => {
        setIsEditingUser(false);
        setEditError('');
        if (selectedUser) {
            setEditDraft({
                displayName: selectedUser.displayName || '',
                phoneNumber: selectedUser.phoneNumber || '',
                homeCity: selectedUser.homeCity || '',
                upiId: selectedUser.upiId || '',
                bio: selectedUser.bio || '',
                defaultCurrency: selectedUser.defaultCurrency || 'INR',
                defaultPaymentMode: selectedUser.defaultPaymentMode === 'UNSET' ? 'CREDIT' : (selectedUser.defaultPaymentMode || 'CREDIT'),
                travelPace: selectedUser.travelPace === 'UNSET' ? 'MODERATE' : (selectedUser.travelPace || 'MODERATE'),
                transportPreference: selectedUser.transportPreference === 'UNSET' ? 'PUBLIC' : (selectedUser.transportPreference || 'PUBLIC'),
                dailyBudgetSoftLimit: selectedUser.dailyBudgetSoftLimit || 0,
            });
        }
    }, [selectedUser]);

    const handleSaveUserEdit = async (e) => {
        e.preventDefault();
        if (!selectedUser || !onUpdateUser) return;
        setEditError('');
        setSavingUser(true);
        try {
            const ok = await onUpdateUser(selectedUser, editDraft);
            if (ok !== false) {
                setIsEditingUser(false);
            }
        } catch (err) {
            setEditError(err.message || 'Failed to save user details.');
        } finally {
            setSavingUser(false);
        }
    };

    const selectedUserTrips = useMemo(() => {
        if (!selectedUser) return [];
        return trips.filter(
            (t) => t.ownerId === selectedUser.uid || (t.collaborators || []).includes(selectedUser.uid)
        );
    }, [selectedUser, trips]);

    const selectedUserBugs = useMemo(() => {
        if (!selectedUser) return [];
        return feedback.filter((b) => b.userId === selectedUser.uid);
    }, [selectedUser, feedback]);

    const handleCopyUid = async (uid) => {
        const ok = await copyToClipboard(uid);
        if (ok) {
            setCopiedUid(true);
            setTimeout(() => setCopiedUid(false), 1800);
        }
    };

    const openCreateModal = () => {
        setNewName('');
        setNewEmail('');
        setNewPassword(generateStrongPassword());
        setNewRole('developer');
        setCreateError('');
        setCreatedAccount(null);
        setCopiedCreds(false);
        setShowCreateModal(true);
    };

    const handleCreateSubmit = async (e) => {
        e.preventDefault();
        setCreateError('');
        setCreating(true);
        try {
            const res = await onCreateUser({
                displayName: newName,
                email: newEmail,
                password: newPassword,
                role: newRole,
            });
            setCreatedAccount({ ...res, password: newPassword });
        } catch (err) {
            setCreateError(err.message || 'Failed to create user.');
        } finally {
            setCreating(false);
        }
    };

    const handleCopyCredentials = async () => {
        if (!createdAccount) return;
        const route = createdAccount.role === 'developer' ? '/developer' : '/';
        const text = `TravelCFO Login\nRole: ${createdAccount.role}\nURL: ${window.location.origin}${route}\nEmail: ${createdAccount.email}\nPassword: ${createdAccount.password}`;
        const ok = await copyToClipboard(text);
        if (ok) {
            setCopiedCreds(true);
            setTimeout(() => setCopiedCreds(false), 2000);
        }
    };

    const handleExport = () => {
        const rows = filtered.map((u) => ({
            UID: u.uid,
            Name: u.displayName,
            Email: u.email,
            Role: u.role || 'user',
            Phone: u.phoneNumber,
            HomeCity: u.homeCity,
            Currency: u.defaultCurrency,
            TravelPace: u.travelPace,
            CompletenessPct: Math.round((u.completenessScore || 0) * 100),
            OwnedTrips: userMetrics.owned.get(u.uid) || 0,
            JoinedTrips: userMetrics.joined.get(u.uid) || 0,
            BugReports: userMetrics.bugs.get(u.uid) || 0,
            Status: u.isBlocked ? 'suspended' : 'active',
            JoinedAt: formatDateTime(u.createdAt),
        }));
        exportToCSV(rows, `travelcfo-users-${new Date().toISOString().slice(0, 10)}.csv`);
    };

    return (
        <div className="space-y-4">
            {/* Firebase Auth Deletion Transparency Banner */}
            <div className="bg-[#E0F2FE]/60 border border-[#BAE6FD] rounded-xl px-4 py-3 flex items-start gap-2.5 text-xs text-[#00355F]">
                <Info size={16} className="shrink-0 mt-0.5" />
                <div className="leading-relaxed">
                    <strong>How user deletion works:</strong> Deleting a user removes their Firestore profile, notifications, and (optionally) owned trips, and immediately blocks their access via <code className="font-mono">blockedUsers</code>. To also delete their login email from Firebase Authentication, remove their UID in <strong>Firebase Console → Authentication</strong>.
                </div>
            </div>

            {/* Filter Chips + Actions */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-1.5">
                    {[
                        { id: 'all', label: 'All Users', count: users.length },
                        { id: 'developers', label: 'Developers', count: users.filter((u) => u.role === 'developer').length },
                        { id: 'active', label: 'Active', count: users.filter((u) => !u.isBlocked).length },
                        { id: 'suspended', label: 'Suspended', count: users.filter((u) => u.isBlocked).length },
                        { id: 'incomplete', label: 'Incomplete', count: users.filter((u) => !u.isProfileComplete).length },
                    ].map((tab) => (
                        <button
                            key={tab.id}
                            type="button"
                            onClick={() => setStatusFilter(tab.id)}
                            className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors inline-flex items-center gap-1.5 ${
                                statusFilter === tab.id
                                    ? 'bg-[#0F172A] text-white border-[#0F172A]'
                                    : 'bg-surface text-ink-muted border-line hover:text-ink hover:border-line-strong'
                            }`}
                        >
                            {tab.label}
                            <span className={`tabular-nums text-[11px] ${statusFilter === tab.id ? 'text-white/75' : 'text-ink-muted'}`}>
                                {tab.count}
                            </span>
                        </button>
                    ))}
                </div>

                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={handleExport}
                        disabled={filtered.length === 0}
                        className="btn-secondary text-xs py-2 px-3 min-h-9 rounded-lg inline-flex items-center gap-1.5 disabled:opacity-50"
                    >
                        <Download size={14} />
                        Export CSV
                    </button>
                    <button
                        type="button"
                        onClick={openCreateModal}
                        className="btn-primary text-xs py-2 px-3.5 min-h-9 rounded-lg inline-flex items-center gap-1.5"
                    >
                        <UserPlus size={14} />
                        Create User
                    </button>
                </div>
            </div>

            {/* Search & Currency */}
            <div className="bg-surface border border-line rounded-xl p-3 flex flex-col sm:flex-row gap-2.5">
                <div className="relative flex-1">
                    <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted" />
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search by name, email, home city, or UID..."
                        className="w-full min-h-10 pl-9 pr-3 rounded-lg bg-surface-soft border border-line focus:bg-surface focus:border-primary outline-none text-sm text-ink placeholder:text-ink-muted"
                    />
                </div>
                <select
                    value={currencyFilter}
                    onChange={(e) => setCurrencyFilter(e.target.value)}
                    className="min-h-10 px-3 rounded-lg bg-surface-soft border border-line text-xs font-semibold text-ink outline-none focus:border-primary"
                >
                    <option value="all">All Currencies</option>
                    {currencies.map((c) => (
                        <option key={c} value={c}>{c}</option>
                    ))}
                </select>
            </div>

            {/* Users Table */}
            <div className="bg-surface border border-line rounded-xl overflow-hidden">
                {filtered.length === 0 ? (
                    <div className="py-16 px-4 text-center">
                        <p className="text-sm font-semibold text-ink">No matching users</p>
                        <p className="text-xs text-ink-muted mt-1">Adjust your search or status filter.</p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="border-b border-line bg-surface-soft text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                                    <th className="py-3 px-4">User</th>
                                    <th className="py-3 px-3">Role</th>
                                    <th className="py-3 px-3">Status</th>
                                    <th className="py-3 px-3 text-right">Trips</th>
                                    <th className="py-3 px-3 text-right">Bugs</th>
                                    <th className="py-3 px-3">Profile</th>
                                    <th className="py-3 px-3">Currency</th>
                                    <th className="py-3 px-4 text-right">Joined</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-line">
                                {filtered.map((u) => {
                                    const isSelf = u.uid === adminUid;
                                    const tripCount = userMetrics.joined.get(u.uid) || 0;
                                    const bugCount = userMetrics.bugs.get(u.uid) || 0;
                                    const pct = Math.round((u.completenessScore || 0) * 100);
                                    return (
                                        <tr
                                            key={u.uid}
                                            onClick={() => setSelectedUid(u.uid)}
                                            className={`cursor-pointer transition-colors ${
                                                selectedUid === u.uid ? 'bg-[#E0F2FE]/45' : 'hover:bg-surface-soft/70'
                                            }`}
                                        >
                                            <td className="py-3 px-4">
                                                <div className="flex items-center gap-3 min-w-[200px]">
                                                    <div className={`w-9 h-9 rounded-full text-white text-xs font-bold flex items-center justify-center shrink-0 ${u.isBlocked ? 'bg-danger' : 'bg-[#0F172A]'}`}>
                                                        {(u.displayName || u.email || 'U')[0].toUpperCase()}
                                                    </div>
                                                    <div className="min-w-0">
                                                        <div className="text-sm font-semibold text-ink truncate flex items-center gap-1.5">
                                                            {u.displayName}
                                                            {isSelf && (
                                                                <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-[#E0F2FE] text-[#00355F]">You</span>
                                                            )}
                                                        </div>
                                                        <div className="text-xs text-ink-muted truncate">{u.email || u.uid}</div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="py-3 px-3">
                                                <PillBadge meta={USER_ROLE_META[u.role || 'user']} fallback={u.role} />
                                            </td>
                                            <td className="py-3 px-3">
                                                <PillBadge meta={USER_STATUS_META[u.isBlocked ? 'suspended' : 'active']} />
                                            </td>
                                            <td className="py-3 px-3 text-xs font-semibold text-ink text-right tabular-nums">{tripCount}</td>
                                            <td className="py-3 px-3 text-xs font-semibold text-ink text-right tabular-nums">{bugCount}</td>
                                            <td className="py-3 px-3 min-w-[100px]">
                                                <div className="flex items-center gap-2">
                                                    <div className="flex-1 h-1.5 bg-surface-soft rounded-full overflow-hidden">
                                                        <div
                                                            className="h-full rounded-full bg-primary"
                                                            style={{ width: `${pct}%` }}
                                                        />
                                                    </div>
                                                    <span className="text-[11px] font-semibold text-ink-muted tabular-nums w-8 text-right">{pct}%</span>
                                                </div>
                                            </td>
                                            <td className="py-3 px-3 text-xs font-semibold text-ink">{u.defaultCurrency}</td>
                                            <td className="py-3 px-4 text-xs text-ink-muted text-right whitespace-nowrap tabular-nums">
                                                {formatRelativeTime(u.createdAt)}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Deleted User Tombstones (pending Auth cleanup) */}
            {removedUsers.length > 0 && (
                <div className="bg-surface border border-line rounded-xl p-4">
                    <div className="flex items-center gap-2 mb-3">
                        <ShieldAlert size={16} className="text-gold-ink" />
                        <h3 className="text-sm font-bold text-ink">Deleted Accounts (Blocked Tombstones)</h3>
                        <span className="text-xs text-ink-muted">({removedUsers.length})</span>
                    </div>
                    <p className="text-xs text-ink-muted mb-3">
                        These users&apos; Firestore data has been deleted and login access is blocked. Delete their UIDs in Firebase Console → Authentication to finish full removal.
                    </p>
                    <div className="divide-y divide-line border border-line rounded-lg overflow-hidden">
                        {removedUsers.map((r) => (
                            <div key={r.uid} className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs bg-surface-soft/40">
                                <div className="min-w-0">
                                    <span className="font-semibold text-ink">{r.displayName}</span>
                                    <span className="text-ink-muted ml-2">{r.email}</span>
                                    <code className="block font-mono text-[11px] text-ink-muted truncate">{r.uid}</code>
                                </div>
                                <span className="text-ink-muted shrink-0 tabular-nums">{formatRelativeTime(r.blockedAt)}</span>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* User Detail Drawer */}
            {selectedUser && (
                <div className="fixed inset-0 z-50 flex justify-end bg-black/35" onClick={() => setSelectedUid(null)}>
                    <div
                        className="w-full max-w-lg h-full bg-surface border-l border-line flex flex-col overflow-hidden"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="px-5 py-4 border-b border-line flex items-start justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                                <div className={`w-12 h-12 rounded-full text-white text-base font-bold flex items-center justify-center shrink-0 ${selectedUser.isBlocked ? 'bg-danger' : 'bg-[#0F172A]'}`}>
                                    {(selectedUser.displayName || selectedUser.email || 'U')[0].toUpperCase()}
                                </div>
                                <div className="min-w-0">
                                    <div className="flex items-center gap-2 flex-wrap">
                                        <h2 className="text-lg font-bold text-ink truncate">{selectedUser.displayName}</h2>
                                        <PillBadge meta={USER_ROLE_META[selectedUser.role || 'user']} />
                                        <PillBadge meta={USER_STATUS_META[selectedUser.isBlocked ? 'suspended' : 'active']} />
                                    </div>
                                    <p className="text-xs text-ink-muted truncate">{selectedUser.email || 'No email'}</p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setSelectedUid(null)}
                                className="min-w-9 min-h-9 rounded-lg flex items-center justify-center text-ink-muted hover:text-ink hover:bg-surface-soft transition-colors"
                                aria-label="Close drawer"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <div className="flex-1 overflow-y-auto p-5 space-y-5">
                            {selectedUser.isBlocked && (
                                <div className="rounded-xl border border-[#FECACA] bg-[#FEE2E2]/60 p-3.5 text-xs text-[#991B1B]">
                                    <div className="font-bold mb-0.5">Account Suspended</div>
                                    <div>{selectedUser.blockedReason || 'No reason provided.'}</div>
                                    <div className="mt-1 opacity-75">Since {formatDateTime(selectedUser.blockedAt)}</div>
                                </div>
                            )}

                            {/* UID Row */}
                            <div className="bg-surface-soft border border-line rounded-xl p-3 flex items-center justify-between gap-2">
                                <div className="min-w-0">
                                    <div className="text-[10px] font-semibold uppercase tracking-wider text-ink-muted">Firebase UID</div>
                                    <code className="font-mono text-xs text-ink break-all">{selectedUser.uid}</code>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => handleCopyUid(selectedUser.uid)}
                                    className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-surface border border-line text-xs font-semibold text-ink hover:border-line-strong"
                                >
                                    {copiedUid ? <Check size={13} className="text-[#166534]" /> : <Copy size={13} />}
                                    {copiedUid ? 'Copied' : 'Copy'}
                                </button>
                            </div>

                            {/* Profile Grid / Edit Form */}
                            {isEditingUser ? (
                                <form id="admin-edit-user-form" onSubmit={handleSaveUserEdit} className="space-y-3 bg-surface-soft/60 border border-line rounded-xl p-4">
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs font-bold text-ink">Edit User Details</span>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setIsEditingUser(false);
                                                setEditError('');
                                            }}
                                            className="text-xs font-semibold text-ink-muted hover:text-ink"
                                        >
                                            Cancel
                                        </button>
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                                        <div className="space-y-1 sm:col-span-2">
                                            <label className="block text-[10px] font-semibold uppercase tracking-wider text-ink-muted">Full Name</label>
                                            <input
                                                type="text"
                                                required
                                                value={editDraft.displayName}
                                                onChange={(e) => setEditDraft((prev) => ({ ...prev, displayName: e.target.value }))}
                                                className="w-full min-h-9 px-3 rounded-lg bg-surface border border-line focus:border-primary outline-none text-sm text-ink"
                                            />
                                        </div>

                                        <div className="space-y-1 sm:col-span-2">
                                            <label className="block text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                                                Email <span className="normal-case font-normal">(read-only login email)</span>
                                            </label>
                                            <input
                                                type="email"
                                                disabled
                                                value={selectedUser.email || ''}
                                                className="w-full min-h-9 px-3 rounded-lg bg-surface-muted/60 border border-line text-sm text-ink-muted cursor-not-allowed"
                                            />
                                        </div>

                                        <div className="space-y-1">
                                            <label className="block text-[10px] font-semibold uppercase tracking-wider text-ink-muted">Home City</label>
                                            <input
                                                type="text"
                                                value={editDraft.homeCity}
                                                onChange={(e) => setEditDraft((prev) => ({ ...prev, homeCity: e.target.value }))}
                                                className="w-full min-h-9 px-3 rounded-lg bg-surface border border-line focus:border-primary outline-none text-sm text-ink"
                                            />
                                        </div>

                                        <div className="space-y-1">
                                            <label className="block text-[10px] font-semibold uppercase tracking-wider text-ink-muted">Phone</label>
                                            <input
                                                type="text"
                                                value={editDraft.phoneNumber}
                                                onChange={(e) => setEditDraft((prev) => ({ ...prev, phoneNumber: e.target.value }))}
                                                className="w-full min-h-9 px-3 rounded-lg bg-surface border border-line focus:border-primary outline-none text-sm text-ink"
                                            />
                                        </div>

                                        <div className="space-y-1">
                                            <label className="block text-[10px] font-semibold uppercase tracking-wider text-ink-muted">Default Currency</label>
                                            <select
                                                value={editDraft.defaultCurrency}
                                                onChange={(e) => setEditDraft((prev) => ({ ...prev, defaultCurrency: e.target.value }))}
                                                className="w-full min-h-9 px-2.5 rounded-lg bg-surface border border-line focus:border-primary outline-none text-sm font-medium text-ink"
                                            >
                                                {['INR', 'USD', 'EUR', 'GBP', 'JPY', 'AED', 'SGD', 'AUD', 'CAD', 'THB'].map((c) => (
                                                    <option key={c} value={c}>{c}</option>
                                                ))}
                                            </select>
                                        </div>

                                        <div className="space-y-1">
                                            <label className="block text-[10px] font-semibold uppercase tracking-wider text-ink-muted">Payment Mode</label>
                                            <select
                                                value={editDraft.defaultPaymentMode}
                                                onChange={(e) => setEditDraft((prev) => ({ ...prev, defaultPaymentMode: e.target.value }))}
                                                className="w-full min-h-9 px-2.5 rounded-lg bg-surface border border-line focus:border-primary outline-none text-sm font-medium text-ink"
                                            >
                                                <option value="UPI">UPI</option>
                                                <option value="CREDIT">Credit Card</option>
                                                <option value="DEBIT">Debit Card</option>
                                                <option value="CASH">Cash</option>
                                            </select>
                                        </div>

                                        <div className="space-y-1">
                                            <label className="block text-[10px] font-semibold uppercase tracking-wider text-ink-muted">Travel Pace</label>
                                            <select
                                                value={editDraft.travelPace}
                                                onChange={(e) => setEditDraft((prev) => ({ ...prev, travelPace: e.target.value }))}
                                                className="w-full min-h-9 px-2.5 rounded-lg bg-surface border border-line focus:border-primary outline-none text-sm font-medium text-ink"
                                            >
                                                <option value="RELAXED">Relaxed</option>
                                                <option value="MODERATE">Moderate</option>
                                                <option value="PACKED">Packed</option>
                                            </select>
                                        </div>

                                        <div className="space-y-1">
                                            <label className="block text-[10px] font-semibold uppercase tracking-wider text-ink-muted">Transport</label>
                                            <select
                                                value={editDraft.transportPreference}
                                                onChange={(e) => setEditDraft((prev) => ({ ...prev, transportPreference: e.target.value }))}
                                                className="w-full min-h-9 px-2.5 rounded-lg bg-surface border border-line focus:border-primary outline-none text-sm font-medium text-ink"
                                            >
                                                <option value="PUBLIC">Public Transit</option>
                                                <option value="PRIVATE">Private / Taxi</option>
                                                <option value="WALKING">Walking</option>
                                            </select>
                                        </div>

                                        <div className="space-y-1">
                                            <label className="block text-[10px] font-semibold uppercase tracking-wider text-ink-muted">Daily Budget Limit</label>
                                            <input
                                                type="number"
                                                min="0"
                                                value={editDraft.dailyBudgetSoftLimit}
                                                onChange={(e) => setEditDraft((prev) => ({ ...prev, dailyBudgetSoftLimit: e.target.value }))}
                                                className="w-full min-h-9 px-3 rounded-lg bg-surface border border-line focus:border-primary outline-none text-sm text-ink tabular-nums"
                                            />
                                        </div>

                                        <div className="space-y-1">
                                            <label className="block text-[10px] font-semibold uppercase tracking-wider text-ink-muted">UPI ID</label>
                                            <input
                                                type="text"
                                                value={editDraft.upiId}
                                                onChange={(e) => setEditDraft((prev) => ({ ...prev, upiId: e.target.value }))}
                                                className="w-full min-h-9 px-3 rounded-lg bg-surface border border-line focus:border-primary outline-none text-sm text-ink"
                                            />
                                        </div>

                                        <div className="space-y-1 sm:col-span-2">
                                            <label className="block text-[10px] font-semibold uppercase tracking-wider text-ink-muted">Travel Notes / Bio</label>
                                            <textarea
                                                rows={2}
                                                value={editDraft.bio}
                                                onChange={(e) => setEditDraft((prev) => ({ ...prev, bio: e.target.value }))}
                                                className="w-full px-3 py-2 rounded-lg bg-surface border border-line focus:border-primary outline-none text-sm text-ink resize-none"
                                            />
                                        </div>
                                    </div>

                                    {editError && (
                                        <div className="rounded-lg border border-[#FECACA] bg-[#FEE2E2] px-3 py-2 text-xs font-medium text-[#991B1B]">
                                            {editError}
                                        </div>
                                    )}

                                    <div className="flex justify-end gap-2 pt-1">
                                        <button
                                            type="button"
                                            disabled={savingUser}
                                            onClick={() => {
                                                setIsEditingUser(false);
                                                setEditError('');
                                            }}
                                            className="btn-secondary min-h-9 py-1.5 px-3 rounded-lg text-xs"
                                        >
                                            Cancel
                                        </button>
                                        <button
                                            type="submit"
                                            disabled={savingUser}
                                            className="btn-primary min-h-9 py-1.5 px-3.5 rounded-lg text-xs inline-flex items-center gap-1.5 disabled:opacity-70"
                                        >
                                            {savingUser ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />}
                                            Save Details
                                        </button>
                                    </div>
                                </form>
                            ) : (
                                <div className="space-y-2.5">
                                    <div className="flex items-center justify-between">
                                        <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">Profile Details</span>
                                        <button
                                            type="button"
                                            onClick={() => setIsEditingUser(true)}
                                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-line bg-surface hover:border-line-strong text-xs font-semibold text-primary-ink transition-colors"
                                        >
                                            <Pencil size={12} />
                                            Edit Details
                                        </button>
                                    </div>
                                    <div className="grid grid-cols-2 gap-3 text-xs">
                                        {[
                                            ['Home City', selectedUser.homeCity || '—'],
                                            ['Phone', selectedUser.phoneNumber || '—'],
                                            ['Default Currency', selectedUser.defaultCurrency],
                                            ['Payment Mode', selectedUser.defaultPaymentMode],
                                            ['Travel Pace', selectedUser.travelPace],
                                            ['Transport', selectedUser.transportPreference],
                                            ['Daily Budget Limit', selectedUser.dailyBudgetSoftLimit ? formatMoneyCompact(selectedUser.dailyBudgetSoftLimit, selectedUser.defaultCurrency) : '—'],
                                            ['Profile Score', `${Math.round((selectedUser.completenessScore || 0) * 100)}%`],
                                            ['UPI ID', selectedUser.upiId || '—'],
                                            ['Joined', formatDateTime(selectedUser.createdAt)],
                                        ].map(([k, v]) => (
                                            <div key={k} className="bg-surface-soft border border-line rounded-lg p-2.5">
                                                <div className="text-[10px] font-semibold uppercase tracking-wider text-ink-muted">{k}</div>
                                                <div className="font-semibold text-ink mt-0.5 truncate">{v}</div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* User Trips */}
                            <div className="pt-3 border-t border-line">
                                <div className="flex items-center gap-1.5 text-sm font-bold text-ink mb-2.5">
                                    <MapIcon size={15} className="text-primary-ink" />
                                    Trips ({selectedUserTrips.length})
                                </div>
                                {selectedUserTrips.length > 0 ? (
                                    <div className="space-y-2">
                                        {selectedUserTrips.slice(0, 6).map((t) => (
                                            <div key={t.id} className="bg-surface-soft border border-line rounded-lg px-3 py-2 flex items-center justify-between gap-2 text-xs">
                                                <div className="min-w-0">
                                                    <div className="font-semibold text-ink truncate">{t.tripName}</div>
                                                    <div className="text-ink-muted truncate">{t.destination} · {t.ownerId === selectedUser.uid ? 'Owner' : 'Collaborator'}</div>
                                                </div>
                                                <span className="font-semibold text-ink tabular-nums shrink-0">
                                                    {formatMoneyCompact(t.budget, t.currency)}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <p className="text-xs text-ink-muted">No trips created or joined.</p>
                                )}
                            </div>

                            {/* User Bug Reports */}
                            <div className="pt-3 border-t border-line">
                                <div className="flex items-center gap-1.5 text-sm font-bold text-ink mb-2.5">
                                    <Bug size={15} className="text-gold-ink" />
                                    Submitted Reports ({selectedUserBugs.length})
                                </div>
                                {selectedUserBugs.length > 0 ? (
                                    <div className="space-y-2">
                                        {selectedUserBugs.map((b) => (
                                            <div key={b.id} className="bg-surface-soft border border-line rounded-lg px-3 py-2 flex items-center justify-between gap-2 text-xs">
                                                <span className="font-semibold text-ink truncate">{b.title}</span>
                                                <PillBadge meta={BUG_STATUS_META[b.status]} fallback={b.status} />
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <p className="text-xs text-ink-muted">No bug reports submitted.</p>
                                )}
                            </div>
                        </div>

                        {/* Actions Footer */}
                        {selectedUser.uid !== adminUid && (
                            <div className="px-5 py-4 border-t border-line bg-surface flex flex-wrap items-center justify-between gap-2">
                                <div className="flex flex-wrap gap-2">
                                    <button
                                        type="button"
                                        onClick={() => onChangeRole(selectedUser, selectedUser.role === 'developer' ? 'user' : 'developer')}
                                        className="min-h-10 px-3 rounded-lg border border-[#DDD6FE] bg-[#EDE9FE]/70 hover:bg-[#EDE9FE] text-[#5B21B6] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                                    >
                                        <Code2 size={14} />
                                        {selectedUser.role === 'developer' ? 'Set as User' : 'Make Developer'}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => onToggleSuspend(selectedUser)}
                                        className={`min-h-10 px-3 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                                            selectedUser.isBlocked
                                                ? 'border-[#BBF7D0] bg-[#DCFCE7] text-[#166534] hover:bg-[#BBF7D0]'
                                                : 'border-[#FDE68A] bg-[#FEF3C7] text-[#92400E] hover:bg-[#FDE68A]'
                                        }`}
                                    >
                                        {selectedUser.isBlocked ? <CheckCircle2 size={14} /> : <Ban size={14} />}
                                        {selectedUser.isBlocked ? 'Restore' : 'Suspend'}
                                    </button>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => onDeleteUser(selectedUser, () => setSelectedUid(null))}
                                    className="min-h-10 px-3 rounded-lg bg-danger hover:bg-danger-hover text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                                >
                                    <Trash2 size={14} />
                                    Delete
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Create User Modal */}
            {showCreateModal && (
                <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/45" onClick={() => !creating && setShowCreateModal(false)}>
                    <div
                        className="w-full max-w-md bg-surface border border-line rounded-2xl p-6 space-y-4"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-start justify-between gap-3">
                            <div>
                                <h3 className="text-base font-bold text-ink">Create New User</h3>
                                <p className="text-xs text-ink-muted mt-0.5">
                                    Creates a real Firebase Auth account without signing you out.
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setShowCreateModal(false)}
                                className="min-w-8 min-h-8 flex items-center justify-center rounded-lg text-ink-muted hover:text-ink"
                                aria-label="Close"
                            >
                                <X size={16} />
                            </button>
                        </div>

                        {createdAccount ? (
                            <div className="space-y-4">
                                <div className="rounded-xl border border-[#BBF7D0] bg-[#DCFCE7]/60 p-4 space-y-2 text-xs text-[#166534]">
                                    <div className="font-bold flex items-center gap-1.5">
                                        <CheckCircle2 size={15} />
                                        Account created ({createdAccount.role})
                                    </div>
                                    <div className="space-y-1 font-mono text-[11px] text-ink bg-surface border border-line rounded-lg p-3">
                                        <div><strong>Email:</strong> {createdAccount.email}</div>
                                        <div><strong>Password:</strong> {createdAccount.password}</div>
                                        <div><strong>Portal:</strong> {createdAccount.role === 'developer' ? '/developer' : '/'}</div>
                                    </div>
                                    <p className="text-[11px] text-[#166534]/90">
                                        Copy these credentials now — passwords are not stored in Firestore.
                                    </p>
                                </div>
                                <div className="flex gap-2">
                                    <button
                                        type="button"
                                        onClick={handleCopyCredentials}
                                        className="btn-primary flex-1 min-h-10 py-2 rounded-lg text-xs inline-flex items-center justify-center gap-1.5"
                                    >
                                        {copiedCreds ? <Check size={14} /> : <Copy size={14} />}
                                        {copiedCreds ? 'Copied!' : 'Copy Credentials'}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setShowCreateModal(false)}
                                        className="btn-secondary min-h-10 py-2 px-4 rounded-lg text-xs"
                                    >
                                        Done
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <form onSubmit={handleCreateSubmit} className="space-y-3.5">
                                <div className="space-y-1.5">
                                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">Role</label>
                                    <div className="grid grid-cols-2 gap-2">
                                        {[
                                            { id: 'developer', label: 'Developer', sub: 'Access /developer bugs' },
                                            { id: 'user', label: 'Normal User', sub: 'Standard TravelCFO app' },
                                        ].map((r) => (
                                            <button
                                                key={r.id}
                                                type="button"
                                                onClick={() => setNewRole(r.id)}
                                                className={`text-left p-2.5 rounded-xl border transition-colors ${
                                                    newRole === r.id
                                                        ? 'border-primary bg-[#E0F2FE]/50'
                                                        : 'border-line bg-surface-soft hover:border-line-strong'
                                                }`}
                                            >
                                                <div className="text-xs font-bold text-ink">{r.label}</div>
                                                <div className="text-[10px] text-ink-muted mt-0.5">{r.sub}</div>
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div className="space-y-1">
                                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">Full Name</label>
                                    <input
                                        type="text"
                                        required
                                        value={newName}
                                        onChange={(e) => setNewName(e.target.value)}
                                        placeholder="Alex Rivera"
                                        className="w-full min-h-10 px-3 rounded-lg bg-surface-soft border border-line focus:bg-surface focus:border-primary outline-none text-sm text-ink"
                                    />
                                </div>

                                <div className="space-y-1">
                                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">Email</label>
                                    <input
                                        type="email"
                                        required
                                        value={newEmail}
                                        onChange={(e) => setNewEmail(e.target.value)}
                                        placeholder="dev@travelcfo.app"
                                        className="w-full min-h-10 px-3 rounded-lg bg-surface-soft border border-line focus:bg-surface focus:border-primary outline-none text-sm text-ink"
                                    />
                                </div>

                                <div className="space-y-1">
                                    <div className="flex items-center justify-between">
                                        <label className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">Initial Password</label>
                                        <button
                                            type="button"
                                            onClick={() => setNewPassword(generateStrongPassword())}
                                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary-ink hover:underline"
                                        >
                                            <KeyRound size={11} />
                                            Generate
                                        </button>
                                    </div>
                                    <input
                                        type="text"
                                        required
                                        minLength={8}
                                        value={newPassword}
                                        onChange={(e) => setNewPassword(e.target.value)}
                                        className="w-full min-h-10 px-3 rounded-lg bg-surface-soft border border-line focus:bg-surface focus:border-primary outline-none font-mono text-xs text-ink"
                                    />
                                </div>

                                {createError && (
                                    <div className="rounded-lg border border-[#FECACA] bg-[#FEE2E2] px-3 py-2 text-xs font-medium text-[#991B1B]">
                                        {createError}
                                    </div>
                                )}

                                <div className="flex justify-end gap-2 pt-2">
                                    <button
                                        type="button"
                                        disabled={creating}
                                        onClick={() => setShowCreateModal(false)}
                                        className="btn-secondary min-h-10 py-2 px-4 rounded-lg text-xs"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={creating}
                                        className="btn-primary min-h-10 py-2 px-4 rounded-lg text-xs inline-flex items-center gap-1.5 disabled:opacity-70"
                                    >
                                        {creating ? <Loader2 size={14} className="animate-spin" /> : <UserPlus size={14} />}
                                        Create Account
                                    </button>
                                </div>
                            </form>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default AdminUsers;
