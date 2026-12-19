import React, { useState, useEffect, useCallback } from 'react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import {
    LayoutDashboard,
    Bug,
    Users,
    Map as MapIcon,
    History,
    RefreshCw,
    LogOut,
    ArrowLeft,
    Shield,
    Menu,
    X,
    AlertTriangle,
    CheckCircle2,
    Loader2,
    Code2,
    Mail,
    Copy,
    Check,
    ExternalLink,
} from 'lucide-react';
import { auth } from '../../firebase';
import {
    checkIsAdmin,
    fetchAdminDashboardData,
    updateFeedbackItem,
    deleteFeedbackItem,
    setUserSuspended,
    deleteUserDataAsAdmin,
    deleteTripAsAdmin,
    createUserAsAdmin,
    setUserRole,
    updateUserDetailsAsAdmin,
} from '../../services/adminService';
import { sendBugAssignedNotification } from '../../services/emailService';
import { copyToClipboard } from './adminUtils';
import AdminLogin from './AdminLogin';
import AdminOverview from './AdminOverview';
import AdminBugs from './AdminBugs';
import AdminUsers from './AdminUsers';
import AdminTrips from './AdminTrips';
import AdminAuditLog from './AdminAuditLog';

const NAV_ITEMS = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'bugs', label: 'Bug Reports', icon: Bug },
    { id: 'users', label: 'Users', icon: Users },
    { id: 'trips', label: 'Trips', icon: MapIcon },
    { id: 'audit', label: 'Audit Log', icon: History },
];

const AdminPortal = ({ onBackToApp }) => {
    const [authUser, setAuthUser] = useState(null);
    const [authChecked, setAuthChecked] = useState(false);
    const [adminState, setAdminState] = useState({ checking: false, isAdmin: false, source: null });

    const [activeSection, setActiveSection] = useState('overview');
    const [selectedEntityId, setSelectedEntityId] = useState(null);
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    const [data, setData] = useState({
        users: [],
        developers: [],
        removedUsers: [],
        trips: [],
        feedback: [],
        auditLogs: [],
        errors: [],
        loadedAt: 0,
    });
    const [loadingData, setLoadingData] = useState(false);
    const [toast, setToast] = useState(null);

    // Centered desktop confirmation / action dialog state
    const [dialog, setDialog] = useState(null);
    const [dialogReason, setDialogReason] = useState('');
    const [dialogDeleteTrips, setDialogDeleteTrips] = useState(true);
    const [dialogBusy, setDialogBusy] = useState(false);

    // Fallback email dispatch modal when no email provider env is configured
    const [emailPreview, setEmailPreview] = useState(null);
    const [copiedEmailPart, setCopiedEmailPart] = useState('');

    const showToast = useCallback((message, type = 'success') => {
        setToast({ message, type, id: Date.now() });
    }, []);

    useEffect(() => {
        if (!toast) return undefined;
        const timer = setTimeout(() => setToast(null), 3500);
        return () => clearTimeout(timer);
    }, [toast]);

    // Track auth & verify admin role
    useEffect(() => {
        const unsub = onAuthStateChanged(auth, async (u) => {
            setAuthUser(u);
            setAuthChecked(true);
            if (!u) {
                setAdminState({ checking: false, isAdmin: false, source: null });
                return;
            }
            setAdminState({ checking: true, isAdmin: false, source: null });
            const res = await checkIsAdmin(u);
            setAdminState({ checking: false, isAdmin: res.isAdmin, source: res.source });
        });
        return () => unsub();
    }, []);

    const loadData = useCallback(async () => {
        setLoadingData(true);
        try {
            const result = await fetchAdminDashboardData();
            setData(result);
        } catch (err) {
            showToast(err.message || 'Failed to load dashboard data.', 'error');
        } finally {
            setLoadingData(false);
        }
    }, [showToast]);

    useEffect(() => {
        if (adminState.isAdmin) {
            loadData();
        }
    }, [adminState.isAdmin, loadData]);

    const handleNavigate = (section, entityId = null) => {
        setActiveSection(section);
        setSelectedEntityId(entityId);
        setMobileMenuOpen(false);
    };

    // Bug Handlers
    const handleUpdateBug = async (bug, updates) => {
        try {
            await updateFeedbackItem(bug, updates, authUser);

            const newlyAssignedUid = updates.assignedTo && updates.assignedTo !== (bug.assignedTo || '')
                ? updates.assignedTo
                : '';

            if (newlyAssignedUid) {
                const developer = data.developers.find((d) => d.uid === newlyAssignedUid) || {
                    uid: newlyAssignedUid,
                    displayName: updates.assignedToName || 'Developer',
                    email: updates.assignedToEmail || '',
                };

                const mailResult = await sendBugAssignedNotification({
                    developer,
                    bug: { ...bug, ...updates },
                    adminUser: authUser,
                    pmNotes: updates.adminNotes || '',
                });

                if (mailResult.delivered) {
                    showToast(`Bug assigned & email sent to ${developer.email}.`);
                } else if (mailResult.email?.to) {
                    setEmailPreview(mailResult);
                    showToast('Bug assigned & email queued.');
                } else {
                    showToast('Bug assigned.');
                }
            } else {
                showToast('Bug report updated.');
            }

            await loadData();
            return true;
        } catch (err) {
            showToast(err.message || 'Failed to update bug report.', 'error');
            return false;
        }
    };

    const handleCopyEmailPart = async (key, content) => {
        const ok = await copyToClipboard(content);
        if (ok) {
            setCopiedEmailPart(key);
            setTimeout(() => setCopiedEmailPart(''), 2000);
        }
    };

    const handleDeleteBug = (bug, onDone) => {
        setDialog({
            type: 'delete-bug',
            title: 'Delete bug report?',
            message: `This will permanently remove "${bug.title}". This action cannot be undone.`,
            confirmLabel: 'Delete Report',
            destructive: true,
            payload: { bug, onDone },
        });
    };

    // User Handlers
    const handleToggleSuspend = (targetUser) => {
        if (targetUser.isBlocked) {
            setDialog({
                type: 'restore-user',
                title: 'Restore user access?',
                message: `Restore TravelCFO access for ${targetUser.displayName} (${targetUser.email || targetUser.uid})?`,
                confirmLabel: 'Restore Access',
                destructive: false,
                payload: { targetUser },
            });
        } else {
            setDialogReason('');
            setDialog({
                type: 'suspend-user',
                title: 'Suspend user account?',
                message: `Suspending ${targetUser.displayName} immediately blocks them from accessing TravelCFO.`,
                confirmLabel: 'Suspend User',
                destructive: true,
                showReasonInput: true,
                payload: { targetUser },
            });
        }
    };

    const handleDeleteUser = (targetUser, onDone) => {
        setDialogDeleteTrips(true);
        const ownedCount = data.trips.filter((t) => t.ownerId === targetUser.uid).length;
        setDialog({
            type: 'delete-user',
            title: 'Delete user data?',
            message: `Delete profile & notifications for ${targetUser.displayName} (${targetUser.email || targetUser.uid}) and block their account from signing back in. Remember to also remove their login email in Firebase Console → Authentication.`,
            confirmLabel: 'Delete User Data',
            destructive: true,
            ownedCount,
            payload: { targetUser, onDone },
        });
    };

    // Trip Handler
    const handleDeleteTrip = (trip) => {
        setDialog({
            type: 'delete-trip',
            title: 'Delete trip?',
            message: `Permanently delete "${trip.tripName}" (${trip.destination}) along with its days, activities, and expenses?`,
            confirmLabel: 'Delete Trip',
            destructive: true,
            payload: { trip },
        });
    };

    const executeDialogAction = async () => {
        if (!dialog) return;
        setDialogBusy(true);
        try {
            if (dialog.type === 'delete-bug') {
                await deleteFeedbackItem(dialog.payload.bug, authUser);
                dialog.payload.onDone?.();
                showToast('Bug report deleted.');
            } else if (dialog.type === 'suspend-user') {
                await setUserSuspended(dialog.payload.targetUser, true, dialogReason, authUser);
                showToast('User suspended.');
            } else if (dialog.type === 'restore-user') {
                await setUserSuspended(dialog.payload.targetUser, false, '', authUser);
                showToast('User access restored.');
            } else if (dialog.type === 'delete-user') {
                const res = await deleteUserDataAsAdmin(
                    dialog.payload.targetUser,
                    data.trips,
                    { deleteOwnedTrips: dialogDeleteTrips },
                    authUser
                );
                dialog.payload.onDone?.();
                showToast(`User deleted (${res.deletedTripsCount} trips removed).`);
            } else if (dialog.type === 'delete-trip') {
                await deleteTripAsAdmin(dialog.payload.trip, authUser);
                showToast('Trip deleted.');
            }
            setDialog(null);
            await loadData();
        } catch (err) {
            showToast(err.message || 'Action failed.', 'error');
        } finally {
            setDialogBusy(false);
        }
    };

    const handleCreateUser = async (payload) => {
        const res = await createUserAsAdmin(payload, authUser);
        showToast(`Created ${res.role} account: ${res.email}`);
        await loadData();
        return res;
    };

    const handleUpdateUserDetails = async (targetUser, fields) => {
        try {
            await updateUserDetailsAsAdmin(targetUser, fields, authUser);
            showToast(`Updated details for ${fields.displayName || targetUser.displayName}.`);
            await loadData();
            return true;
        } catch (err) {
            showToast(err.message || 'Failed to update user details.', 'error');
            return false;
        }
    };

    const handleChangeRole = async (targetUser, newRole) => {
        try {
            await setUserRole(targetUser, newRole, authUser);
            showToast(`${targetUser.displayName} is now a ${newRole}.`);
            await loadData();
        } catch (err) {
            showToast(err.message || 'Failed to update role.', 'error');
        }
    };

    const handleSignOut = async () => {
        await signOut(auth);
        setActiveSection('overview');
    };

    // Loading state while checking auth / admin role
    if (!authChecked || adminState.checking) {
        return (
            <div className="min-h-screen bg-app text-ink flex items-center justify-center p-4">
                <div className="flex flex-col items-center gap-3">
                    <Loader2 size={24} className="animate-spin text-primary-ink" />
                    <p className="text-xs font-semibold text-ink-muted">Verifying admin credentials...</p>
                </div>
            </div>
        );
    }

    // Not signed in or not an admin
    if (!authUser || !adminState.isAdmin) {
        return (
            <AdminLogin
                currentUser={authUser}
                accessDeniedReason={Boolean(authUser && !adminState.isAdmin)}
                onBackToApp={onBackToApp}
            />
        );
    }

    const openBugsCount = data.feedback.filter((b) => b.status === 'new' || b.status === 'in_progress' || b.status === 'fixed').length;
    const sectionTitle = NAV_ITEMS.find((i) => i.id === activeSection)?.label || 'Overview';

    const sidebarContent = (
        <div className="h-full flex flex-col px-4 py-5 bg-[#0F172A] text-white">
            {/* Brand */}
            <div className="flex items-center justify-between mb-7 px-1">
                <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-lg bg-[#D97706] flex items-center justify-center shrink-0">
                        <Shield size={19} strokeWidth={2} className="text-white" />
                    </div>
                    <div className="leading-none">
                        <div className="font-extrabold text-base tracking-tight text-white">TravelCFO</div>
                        <div className="text-[10px] font-semibold uppercase tracking-wider text-white/50 mt-1">
                            Admin Portal
                        </div>
                    </div>
                </div>
                <button
                    type="button"
                    onClick={() => setMobileMenuOpen(false)}
                    className="lg:hidden min-w-9 min-h-9 flex items-center justify-center rounded-lg text-white/60 hover:text-white"
                    aria-label="Close navigation"
                >
                    <X size={18} />
                </button>
            </div>

            {/* Nav */}
            <nav className="flex-1 space-y-1">
                {NAV_ITEMS.map((item) => {
                    const active = activeSection === item.id;
                    const Icon = item.icon;
                    return (
                        <button
                            key={item.id}
                            type="button"
                            onClick={() => handleNavigate(item.id)}
                            className={`w-full min-h-11 flex items-center justify-between gap-3 px-3 rounded-xl text-sm font-semibold transition-colors ${
                                active
                                    ? 'bg-[#D97706] text-white'
                                    : 'text-white/65 hover:text-white hover:bg-white/10'
                            }`}
                        >
                            <span className="flex items-center gap-2.5">
                                <Icon size={18} strokeWidth={1.75} />
                                {item.label}
                            </span>
                            {item.id === 'bugs' && openBugsCount > 0 && (
                                <span
                                    className={`text-[11px] font-bold px-2 py-0.5 rounded-full tabular-nums ${
                                        active ? 'bg-white/25 text-white' : 'bg-[#D97706] text-white'
                                    }`}
                                >
                                    {openBugsCount}
                                </span>
                            )}
                        </button>
                    );
                })}
            </nav>

            {/* Footer links */}
            <div className="pt-4 mt-4 border-t border-white/10 space-y-1">
                <a
                    href="/developer"
                    className="w-full min-h-10 px-3 rounded-lg text-xs font-semibold text-white/65 hover:text-white hover:bg-white/10 flex items-center gap-2 transition-colors"
                >
                    <Code2 size={15} />
                    Developer Portal
                </a>
                <button
                    type="button"
                    onClick={onBackToApp}
                    className="w-full min-h-10 px-3 rounded-lg text-xs font-semibold text-white/65 hover:text-white hover:bg-white/10 flex items-center gap-2 transition-colors"
                >
                    <ArrowLeft size={15} />
                    Back to Consumer App
                </button>
                <div className="flex items-center gap-2.5 px-2 pt-2">
                    <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-xs font-bold text-white shrink-0">
                        {(authUser.email || 'A')[0].toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-1">
                        <div className="text-xs font-semibold text-white truncate">{authUser.displayName || 'Admin'}</div>
                        <div className="text-[10px] text-white/50 truncate">{authUser.email}</div>
                    </div>
                    <button
                        type="button"
                        onClick={handleSignOut}
                        title="Sign out"
                        className="min-w-8 min-h-8 flex items-center justify-center rounded-lg text-white/50 hover:text-[#F59E0B] transition-colors"
                        aria-label="Sign out"
                    >
                        <LogOut size={16} />
                    </button>
                </div>
            </div>
        </div>
    );

    return (
        <div className="min-h-screen bg-app text-ink flex">
            {/* Desktop Sidebar */}
            <aside className="hidden lg:block w-64 shrink-0 h-screen sticky top-0">
                {sidebarContent}
            </aside>

            {/* Mobile Sidebar Drawer */}
            {mobileMenuOpen && (
                <div className="fixed inset-0 z-50 lg:hidden flex bg-black/40" onClick={() => setMobileMenuOpen(false)}>
                    <div className="w-64 h-full" onClick={(e) => e.stopPropagation()}>
                        {sidebarContent}
                    </div>
                </div>
            )}

            {/* Main Content */}
            <div className="flex-1 min-w-0 flex flex-col">
                <header className="sticky top-0 z-30 h-16 bg-surface border-b border-line px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                        <button
                            type="button"
                            onClick={() => setMobileMenuOpen(true)}
                            className="lg:hidden min-w-10 min-h-10 rounded-lg border border-line flex items-center justify-center text-ink"
                            aria-label="Open menu"
                        >
                            <Menu size={18} />
                        </button>
                        <div className="min-w-0">
                            <h1 className="text-lg sm:text-xl font-bold text-ink tracking-tight truncate">{sectionTitle}</h1>
                            {data.loadedAt > 0 && (
                                <p className="text-[11px] text-ink-muted tabular-nums hidden sm:block">
                                    Updated {new Date(data.loadedAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                                </p>
                            )}
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={loadData}
                        disabled={loadingData}
                        className="btn-secondary min-h-9 py-2 px-3 rounded-lg text-xs inline-flex items-center gap-1.5 disabled:opacity-60"
                    >
                        <RefreshCw size={14} className={loadingData ? 'animate-spin' : ''} />
                        <span className="hidden sm:inline">Refresh</span>
                    </button>
                </header>

                <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-5">
                    {/* Partial Permission / Rules Warning */}
                    {data.errors.length > 0 && (
                        <div className="bg-[#FEF3C7] border border-[#FDE68A] rounded-xl px-4 py-3 text-xs text-[#92400E] flex items-start gap-2.5">
                            <AlertTriangle size={16} className="shrink-0 mt-0.5" />
                            <div className="space-y-1">
                                <div className="font-bold">Some admin collections could not be loaded</div>
                                <div className="leading-relaxed">
                                    {data.errors.map((e) => `${e.section}: ${e.message}`).join(' · ')}.
                                    Make sure the updated <code className="font-mono">firestore.rules</code> are deployed (<code className="font-mono">firebase deploy --only firestore:rules</code>).
                                </div>
                            </div>
                        </div>
                    )}

                    {loadingData && data.loadedAt === 0 ? (
                        <div className="py-24 flex flex-col items-center justify-center gap-3 text-ink-muted">
                            <Loader2 size={24} className="animate-spin text-primary-ink" />
                            <p className="text-xs font-semibold">Loading TravelCFO operational data...</p>
                        </div>
                    ) : (
                        <>
                            {activeSection === 'overview' && (
                                <AdminOverview
                                    users={data.users}
                                    trips={data.trips}
                                    feedback={data.feedback}
                                    onNavigate={handleNavigate}
                                />
                            )}
                            {activeSection === 'bugs' && (
                                <AdminBugs
                                    feedback={data.feedback}
                                    developers={data.developers}
                                    initialSelectedId={selectedEntityId}
                                    onUpdateBug={handleUpdateBug}
                                    onDeleteBug={handleDeleteBug}
                                />
                            )}
                            {activeSection === 'users' && (
                                <AdminUsers
                                    users={data.users}
                                    removedUsers={data.removedUsers}
                                    trips={data.trips}
                                    feedback={data.feedback}
                                    adminUid={authUser.uid}
                                    initialSelectedId={selectedEntityId}
                                    onToggleSuspend={handleToggleSuspend}
                                    onDeleteUser={handleDeleteUser}
                                    onCreateUser={handleCreateUser}
                                    onUpdateUser={handleUpdateUserDetails}
                                    onChangeRole={handleChangeRole}
                                />
                            )}
                            {activeSection === 'trips' && (
                                <AdminTrips
                                    trips={data.trips}
                                    users={data.users}
                                    onDeleteTrip={handleDeleteTrip}
                                />
                            )}
                            {activeSection === 'audit' && (
                                <AdminAuditLog
                                    auditLogs={data.auditLogs}
                                    adminUser={authUser}
                                    roleSource={adminState.source}
                                />
                            )}
                        </>
                    )}
                </main>
            </div>

            {/* Confirmation / Moderation Modal */}
            {dialog && (
                <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/45" onClick={() => !dialogBusy && setDialog(null)}>
                    <div
                        className="w-full max-w-md bg-surface border border-line rounded-2xl p-6 space-y-4"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-start gap-3">
                            <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${dialog.destructive ? 'bg-[#FEE2E2] border-[#FECACA] text-danger-ink' : 'bg-[#DCFCE7] border-[#BBF7D0] text-[#166534]'}`}>
                                {dialog.destructive ? <AlertTriangle size={20} /> : <CheckCircle2 size={20} />}
                            </div>
                            <div>
                                <h3 className="text-base font-bold text-ink">{dialog.title}</h3>
                                <p className="text-xs text-ink-muted leading-relaxed mt-1">{dialog.message}</p>
                            </div>
                        </div>

                        {dialog.showReasonInput && (
                            <div className="space-y-1.5">
                                <label className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                                    Reason (shown to user)
                                </label>
                                <input
                                    type="text"
                                    value={dialogReason}
                                    onChange={(e) => setDialogReason(e.target.value)}
                                    placeholder="e.g. Spam reports, terms violation..."
                                    className="w-full min-h-10 px-3 rounded-lg bg-surface-soft border border-line focus:bg-surface focus:border-primary outline-none text-sm text-ink"
                                />
                            </div>
                        )}

                        {dialog.type === 'delete-user' && (
                            <label className="flex items-start gap-2.5 bg-surface-soft border border-line rounded-lg p-3 cursor-pointer text-xs text-ink">
                                <input
                                    type="checkbox"
                                    checked={dialogDeleteTrips}
                                    onChange={(e) => setDialogDeleteTrips(e.target.checked)}
                                    className="mt-0.5 rounded border-line-strong text-primary focus:ring-primary"
                                />
                                <span>
                                    Also delete <strong>{dialog.ownedCount}</strong> trip{dialog.ownedCount === 1 ? '' : 's'} owned by this user (including days, activities, and expenses)
                                </span>
                            </label>
                        )}

                        <div className="flex justify-end gap-2.5 pt-2">
                            <button
                                type="button"
                                disabled={dialogBusy}
                                onClick={() => setDialog(null)}
                                className="btn-secondary min-h-10 py-2 px-4 rounded-lg text-xs"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                disabled={dialogBusy}
                                onClick={executeDialogAction}
                                className={`min-h-10 py-2 px-4 rounded-lg text-xs font-semibold text-white inline-flex items-center gap-1.5 disabled:opacity-70 ${
                                    dialog.destructive ? 'bg-danger hover:bg-danger-hover' : 'bg-primary hover:bg-primary-hover'
                                }`}
                            >
                                {dialogBusy && <Loader2 size={14} className="animate-spin" />}
                                {dialog.confirmLabel}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Developer Assignment Email Dispatch Modal (when provider isn't configured yet) */}
            {emailPreview && (
                <div className="fixed inset-0 z-[75] flex items-center justify-center p-4 bg-black/45" onClick={() => setEmailPreview(null)}>
                    <div
                        className="w-full max-w-lg bg-surface border border-line rounded-2xl p-6 space-y-4"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-start justify-between gap-3">
                            <div className="flex items-start gap-3">
                                <div className="w-10 h-10 rounded-xl bg-[#E0F2FE] border border-[#BAE6FD] text-primary-ink flex items-center justify-center shrink-0">
                                    <Mail size={19} />
                                </div>
                                <div>
                                    <h3 className="text-base font-bold text-ink">Developer Email Ready</h3>
                                    <p className="text-xs text-ink-muted mt-0.5 leading-relaxed">
                                        Saved to Firestore <code className="font-mono">mail</code> queue for <strong>{emailPreview.email.to}</strong>. Connect EmailJS or a webhook in <code className="font-mono">.env</code> for automatic sending — or send it right now below.
                                    </p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setEmailPreview(null)}
                                className="min-w-8 min-h-8 flex items-center justify-center rounded-lg text-ink-muted hover:text-ink"
                                aria-label="Close"
                            >
                                <X size={16} />
                            </button>
                        </div>

                        <div className="bg-surface-soft border border-line rounded-xl p-3.5 text-xs space-y-1.5">
                            <div><span className="font-semibold text-ink-muted">To:</span> <span className="font-semibold text-ink">{emailPreview.email.to}</span></div>
                            <div><span className="font-semibold text-ink-muted">Subject:</span> <span className="font-semibold text-ink">{emailPreview.email.subject}</span></div>
                            <pre className="mt-2 pt-2 border-t border-line font-sans text-[12px] text-ink whitespace-pre-wrap max-h-48 overflow-y-auto leading-relaxed">
                                {emailPreview.email.text}
                            </pre>
                        </div>

                        <div className="flex flex-wrap gap-2 justify-between">
                            <div className="flex flex-wrap gap-2">
                                <button
                                    type="button"
                                    onClick={() => handleCopyEmailPart('text', emailPreview.email.text)}
                                    className="btn-secondary min-h-9 py-1.5 px-3 rounded-lg text-xs inline-flex items-center gap-1.5"
                                >
                                    {copiedEmailPart === 'text' ? <Check size={13} className="text-[#166534]" /> : <Copy size={13} />}
                                    {copiedEmailPart === 'text' ? 'Copied' : 'Copy Text'}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleCopyEmailPart('html', emailPreview.email.html)}
                                    className="btn-secondary min-h-9 py-1.5 px-3 rounded-lg text-xs inline-flex items-center gap-1.5"
                                >
                                    {copiedEmailPart === 'html' ? <Check size={13} className="text-[#166534]" /> : <Copy size={13} />}
                                    {copiedEmailPart === 'html' ? 'Copied HTML' : 'Copy HTML'}
                                </button>
                            </div>
                            <a
                                href={emailPreview.email.mailtoUrl}
                                onClick={() => setEmailPreview(null)}
                                className="btn-primary min-h-9 py-1.5 px-4 rounded-lg text-xs inline-flex items-center gap-1.5"
                            >
                                <ExternalLink size={13} />
                                Open in Email App
                            </a>
                        </div>
                    </div>
                </div>
            )}

            {/* Toast Notification */}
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

export default AdminPortal;
