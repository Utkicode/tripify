import React, { useState, useMemo, useEffect } from 'react';
import {
    Search,
    Download,
    Trash2,
    X,
    Copy,
    Check,
    Monitor,
    Clock,
    Mail,
    Save,
    Loader2,
    Star,
    Code2,
    Sparkles,
} from 'lucide-react';
import { parseUserAgent, exportToCSV } from '../../services/adminService';
import {
    BUG_STATUS_META,
    BUG_CATEGORY_META,
    BUG_SEVERITY_META,
    PillBadge,
    formatDateTime,
    formatRelativeTime,
    copyToClipboard,
} from './adminUtils';

const AdminBugs = ({ feedback = [], developers = [], initialSelectedId = null, onUpdateBug, onDeleteBug }) => {
    const [searchQuery, setSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [categoryFilter, setCategoryFilter] = useState('all');
    const [severityFilter, setSeverityFilter] = useState('all');
    const [assigneeFilter, setAssigneeFilter] = useState('all');
    const [sortBy, setSortBy] = useState('newest');
    const [selectedId, setSelectedId] = useState(initialSelectedId);

    const [draftStatus, setDraftStatus] = useState('new');
    const [draftSeverity, setDraftSeverity] = useState('medium');
    const [draftNotes, setDraftNotes] = useState('');
    const [draftAssignee, setDraftAssignee] = useState('');
    const [saving, setSaving] = useState(false);
    const [copiedField, setCopiedField] = useState('');

    useEffect(() => {
        if (initialSelectedId) setSelectedId(initialSelectedId);
    }, [initialSelectedId]);

    const selectedBug = useMemo(
        () => feedback.find((b) => b.id === selectedId) || null,
        [feedback, selectedId]
    );

    useEffect(() => {
        if (selectedBug) {
            setDraftStatus(selectedBug.status || 'new');
            setDraftSeverity(selectedBug.severity || 'medium');
            setDraftNotes(selectedBug.adminNotes || '');
            setDraftAssignee(selectedBug.assignedTo || '');
        }
    }, [selectedBug]);

    const filtered = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        const items = feedback.filter((item) => {
            if (statusFilter !== 'all' && item.status !== statusFilter) return false;
            if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
            if (severityFilter !== 'all' && item.severity !== severityFilter) return false;
            if (assigneeFilter === 'unassigned' && item.assignedTo) return false;
            if (assigneeFilter !== 'all' && assigneeFilter !== 'unassigned' && item.assignedTo !== assigneeFilter) {
                return false;
            }
            if (!q) return true;
            return (
                item.title.toLowerCase().includes(q) ||
                item.description.toLowerCase().includes(q) ||
                (item.userEmail || '').toLowerCase().includes(q) ||
                (item.userId || '').toLowerCase().includes(q) ||
                (item.adminNotes || '').toLowerCase().includes(q) ||
                (item.developerNotes || '').toLowerCase().includes(q) ||
                (item.assignedToName || '').toLowerCase().includes(q)
            );
        });

        items.sort((a, b) => {
            if (sortBy === 'oldest') return (a.timestamp || 0) - (b.timestamp || 0);
            if (sortBy === 'severity') {
                const rankA = BUG_SEVERITY_META[a.severity]?.rank || 0;
                const rankB = BUG_SEVERITY_META[b.severity]?.rank || 0;
                if (rankB !== rankA) return rankB - rankA;
            }
            return (b.timestamp || 0) - (a.timestamp || 0);
        });
        return items;
    }, [feedback, searchQuery, statusFilter, categoryFilter, severityFilter, assigneeFilter, sortBy]);

    const counts = useMemo(() => ({
        all: feedback.length,
        new: feedback.filter((b) => b.status === 'new').length,
        in_progress: feedback.filter((b) => b.status === 'in_progress').length,
        fixed: feedback.filter((b) => b.status === 'fixed').length,
        resolved: feedback.filter((b) => b.status === 'resolved').length,
        dismissed: feedback.filter((b) => b.status === 'dismissed').length,
    }), [feedback]);

    const handleSaveChanges = async () => {
        if (!selectedBug) return;
        setSaving(true);
        try {
            const dev = developers.find((d) => d.uid === draftAssignee);
            const severityChanged = draftSeverity !== selectedBug.severity;
            const assigneeChanged = draftAssignee !== (selectedBug.assignedTo || '');

            const updates = {
                status: draftStatus,
                severity: draftSeverity,
                severitySource: severityChanged ? 'manual' : (selectedBug.severitySource === 'unset' ? 'manual' : selectedBug.severitySource),
                adminNotes: draftNotes.trim(),
                assignedTo: draftAssignee || '',
                assignedToName: dev?.displayName || (draftAssignee ? selectedBug.assignedToName : ''),
                assignedToEmail: dev?.email || (draftAssignee ? selectedBug.assignedToEmail : ''),
                ...(assigneeChanged ? { assignedAt: draftAssignee ? Date.now() : 0 } : {}),
            };

            const ok = await onUpdateBug(selectedBug, updates);
            if (ok !== false) {
                setSelectedId(null);
            }
        } finally {
            setSaving(false);
        }
    };

    const handleCopy = async (label, val) => {
        const ok = await copyToClipboard(val);
        if (ok) {
            setCopiedField(label);
            setTimeout(() => setCopiedField(''), 1800);
        }
    };

    const handleExport = () => {
        const rows = filtered.map((b) => ({
            ID: b.id,
            Title: b.title,
            Category: b.category,
            Severity: b.severity,
            SeveritySource: b.severitySource,
            Status: b.status,
            AssignedTo: b.assignedToName || b.assignedToEmail || 'Unassigned',
            ReporterEmail: b.userEmail,
            ReporterUID: b.userId,
            Description: b.description,
            AdminNotes: b.adminNotes,
            DeveloperNotes: b.developerNotes,
            Device: parseUserAgent(b.userAgent),
            SubmittedAt: formatDateTime(b.timestamp),
        }));
        exportToCSV(rows, `travelcfo-bug-reports-${new Date().toISOString().slice(0, 10)}.csv`);
    };

    return (
        <div className="space-y-4">
            {/* Status Filter Chips */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-1.5">
                    {[
                        { id: 'all', label: 'All' },
                        { id: 'new', label: 'New' },
                        { id: 'in_progress', label: 'In Progress' },
                        { id: 'fixed', label: 'Fixed (Dev)' },
                        { id: 'resolved', label: 'Resolved' },
                        { id: 'dismissed', label: 'Dismissed' },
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
                                {counts[tab.id]}
                            </span>
                        </button>
                    ))}
                </div>

                <button
                    type="button"
                    onClick={handleExport}
                    disabled={filtered.length === 0}
                    className="btn-secondary text-xs py-2 px-3 min-h-9 rounded-lg inline-flex items-center gap-1.5 disabled:opacity-50"
                >
                    <Download size={14} />
                    Export CSV
                </button>
            </div>

            {/* Search & Filters */}
            <div className="bg-surface border border-line rounded-xl p-3 flex flex-col xl:flex-row gap-2.5">
                <div className="relative flex-1">
                    <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted" />
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search title, description, reporter, developer, or notes..."
                        className="w-full min-h-10 pl-9 pr-3 rounded-lg bg-surface-soft border border-line focus:bg-surface focus:border-primary outline-none text-sm text-ink placeholder:text-ink-muted"
                    />
                </div>
                <div className="flex flex-wrap gap-2">
                    <select
                        value={categoryFilter}
                        onChange={(e) => setCategoryFilter(e.target.value)}
                        className="min-h-10 px-3 rounded-lg bg-surface-soft border border-line text-xs font-semibold text-ink outline-none focus:border-primary"
                    >
                        <option value="all">All Types</option>
                        <option value="bug">Bug</option>
                        <option value="feature">Feature</option>
                        <option value="ux">UX</option>
                        <option value="other">Other</option>
                    </select>
                    <select
                        value={severityFilter}
                        onChange={(e) => setSeverityFilter(e.target.value)}
                        className="min-h-10 px-3 rounded-lg bg-surface-soft border border-line text-xs font-semibold text-ink outline-none focus:border-primary"
                    >
                        <option value="all">All Severities</option>
                        <option value="critical">Critical</option>
                        <option value="high">High</option>
                        <option value="medium">Medium</option>
                        <option value="low">Low</option>
                    </select>
                    <select
                        value={assigneeFilter}
                        onChange={(e) => setAssigneeFilter(e.target.value)}
                        className="min-h-10 px-3 rounded-lg bg-surface-soft border border-line text-xs font-semibold text-ink outline-none focus:border-primary"
                    >
                        <option value="all">All Assignees</option>
                        <option value="unassigned">Unassigned</option>
                        {developers.map((d) => (
                            <option key={d.uid} value={d.uid}>{d.displayName}</option>
                        ))}
                    </select>
                    <select
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value)}
                        className="min-h-10 px-3 rounded-lg bg-surface-soft border border-line text-xs font-semibold text-ink outline-none focus:border-primary"
                    >
                        <option value="newest">Newest First</option>
                        <option value="oldest">Oldest First</option>
                        <option value="severity">Highest Severity</option>
                    </select>
                </div>
            </div>

            {/* Table */}
            <div className="bg-surface border border-line rounded-xl overflow-hidden">
                {filtered.length === 0 ? (
                    <div className="py-16 px-4 text-center">
                        <p className="text-sm font-semibold text-ink">No bug reports match your filters</p>
                        <p className="text-xs text-ink-muted mt-1">
                            {feedback.length === 0
                                ? 'When users submit feedback via "Report a bug", it will appear here in real time.'
                                : 'Try clearing your search or changing status filters.'}
                        </p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="border-b border-line bg-surface-soft text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                                    <th className="py-3 px-4">Report</th>
                                    <th className="py-3 px-3">Type</th>
                                    <th className="py-3 px-3">Severity</th>
                                    <th className="py-3 px-3">Status</th>
                                    <th className="py-3 px-3">Assignee</th>
                                    <th className="py-3 px-4 text-right">Submitted</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-line">
                                {filtered.map((item) => {
                                    const active = item.id === selectedId;
                                    const isAuto = item.severitySource === 'auto' || item.severitySource === 'unset';
                                    return (
                                        <tr
                                            key={item.id}
                                            onClick={() => setSelectedId(item.id)}
                                            className={`cursor-pointer transition-colors ${
                                                active ? 'bg-[#E0F2FE]/45' : 'hover:bg-surface-soft/70'
                                            }`}
                                        >
                                            <td className="py-3 px-4 max-w-xs">
                                                <div className="text-sm font-semibold text-ink truncate">{item.title}</div>
                                                <div className="text-xs text-ink-muted truncate mt-0.5">{item.description}</div>
                                            </td>
                                            <td className="py-3 px-3">
                                                <PillBadge meta={BUG_CATEGORY_META[item.category]} fallback={item.category} />
                                            </td>
                                            <td className="py-3 px-3">
                                                <div className="inline-flex items-center gap-1">
                                                    <PillBadge meta={BUG_SEVERITY_META[item.severity]} fallback={item.severity} />
                                                    {isAuto && (
                                                        <span className="text-[10px] font-semibold text-ink-muted" title="Auto-suggested severity (PM can override)">
                                                            auto
                                                        </span>
                                                    )}
                                                </div>
                                            </td>
                                            <td className="py-3 px-3">
                                                <PillBadge meta={BUG_STATUS_META[item.status]} fallback={item.status} />
                                            </td>
                                            <td className="py-3 px-3 text-xs whitespace-nowrap">
                                                {item.assignedTo ? (
                                                    <span className="inline-flex items-center gap-1.5 font-semibold text-[#5B21B6] bg-[#EDE9FE] border border-[#DDD6FE] px-2 py-0.5 rounded-full text-[11px]">
                                                        <Code2 size={11} />
                                                        {item.assignedToName || item.assignedToEmail || 'Developer'}
                                                    </span>
                                                ) : (
                                                    <span className="text-ink-muted">Unassigned</span>
                                                )}
                                            </td>
                                            <td className="py-3 px-4 text-xs text-ink-muted text-right whitespace-nowrap tabular-nums">
                                                {formatRelativeTime(item.timestamp)}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Detail Drawer */}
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
                                className="min-w-9 min-h-9 rounded-lg flex items-center justify-center text-ink-muted hover:text-ink hover:bg-surface-soft transition-colors"
                                aria-label="Close drawer"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <div className="flex-1 overflow-y-auto p-5 space-y-5">
                            <div>
                                <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted mb-1.5">
                                    Description
                                </div>
                                <div className="bg-surface-soft border border-line rounded-xl p-3.5 text-sm text-ink whitespace-pre-wrap leading-relaxed">
                                    {selectedBug.description || 'No details provided.'}
                                </div>
                            </div>

                            {selectedBug.rating !== null && (
                                <div className="flex items-center gap-2 text-xs text-ink-muted">
                                    <Star size={14} className="text-gold-ink fill-[#D97706]" />
                                    <span>Legacy rating: <strong className="text-ink">{selectedBug.rating} / 5</strong></span>
                                </div>
                            )}

                            {/* Developer Update Summary (read-only for PM) */}
                            {(selectedBug.developerNotes || selectedBug.fixedAt > 0) && (
                                <div className="rounded-xl border border-[#DDD6FE] bg-[#EDE9FE]/55 p-3.5 space-y-1.5">
                                    <div className="flex items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-wider text-[#5B21B6]">
                                        <span className="inline-flex items-center gap-1.5">
                                            <Code2 size={13} />
                                            Developer Update
                                        </span>
                                        {selectedBug.fixedAt > 0 && (
                                            <span className="normal-case font-medium">Fixed {formatRelativeTime(selectedBug.fixedAt)}</span>
                                        )}
                                    </div>
                                    <p className="text-xs text-ink whitespace-pre-wrap leading-relaxed">
                                        {selectedBug.developerNotes || 'Marked fixed with no additional notes.'}
                                    </p>
                                </div>
                            )}

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                                <div className="bg-surface-soft border border-line rounded-lg p-3 space-y-1">
                                    <div className="flex items-center gap-1.5 text-ink-muted font-medium">
                                        <Mail size={13} />
                                        Reporter Email
                                    </div>
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="font-semibold text-ink truncate">{selectedBug.userEmail}</span>
                                        <button
                                            type="button"
                                            onClick={() => handleCopy('email', selectedBug.userEmail)}
                                            className="text-ink-muted hover:text-ink shrink-0"
                                            aria-label="Copy email"
                                        >
                                            {copiedField === 'email' ? <Check size={13} className="text-[#166534]" /> : <Copy size={13} />}
                                        </button>
                                    </div>
                                </div>
                                <div className="bg-surface-soft border border-line rounded-lg p-3 space-y-1">
                                    <div className="flex items-center gap-1.5 text-ink-muted font-medium">
                                        <Clock size={13} />
                                        Submitted
                                    </div>
                                    <div className="font-semibold text-ink tabular-nums">
                                        {formatDateTime(selectedBug.timestamp)}
                                    </div>
                                </div>
                                <div className="bg-surface-soft border border-line rounded-lg p-3 space-y-1 sm:col-span-2">
                                    <div className="flex items-center gap-1.5 text-ink-muted font-medium">
                                        <Monitor size={13} />
                                        Environment &amp; Reporter UID
                                    </div>
                                    <div className="font-semibold text-ink">{parseUserAgent(selectedBug.userAgent)}</div>
                                    <div className="flex items-center justify-between gap-2 pt-1">
                                        <code className="font-mono text-[11px] text-ink-muted truncate">{selectedBug.userId}</code>
                                        <button
                                            type="button"
                                            onClick={() => handleCopy('uid', selectedBug.userId)}
                                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary-ink shrink-0"
                                        >
                                            {copiedField === 'uid' ? <Check size={12} /> : <Copy size={12} />}
                                            {copiedField === 'uid' ? 'Copied' : 'Copy UID'}
                                        </button>
                                    </div>
                                </div>
                            </div>

                            {/* PM Triage Controls */}
                            <div className="pt-4 border-t border-line space-y-4">
                                <h3 className="text-sm font-bold text-ink">PM Triage &amp; Assignment</h3>

                                {/* Smart Severity Suggestion */}
                                {selectedBug.suggestedSeverity && (
                                    <div className="rounded-lg border border-line bg-surface-soft px-3 py-2 flex items-center justify-between gap-2 text-xs">
                                        <div className="min-w-0">
                                            <span className="inline-flex items-center gap-1 font-semibold text-ink">
                                                <Sparkles size={12} className="text-gold-ink" />
                                                Suggested: <span className="capitalize">{selectedBug.suggestedSeverity}</span>
                                            </span>
                                            <span className="block text-[11px] text-ink-muted truncate">
                                                {selectedBug.suggestedSeverityReason}
                                                {selectedBug.severitySource === 'manual' ? ' · Overridden manually' : ' · Auto-classified'}
                                            </span>
                                        </div>
                                        {draftSeverity !== selectedBug.suggestedSeverity && (
                                            <button
                                                type="button"
                                                onClick={() => setDraftSeverity(selectedBug.suggestedSeverity)}
                                                className="shrink-0 px-2 py-1 rounded-md border border-line bg-surface text-[11px] font-semibold text-primary-ink hover:border-primary"
                                            >
                                                Apply
                                            </button>
                                        )}
                                    </div>
                                )}

                                <div className="grid grid-cols-2 gap-3">
                                    <div className="space-y-1.5">
                                        <label className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">Status</label>
                                        <select
                                            value={draftStatus}
                                            onChange={(e) => setDraftStatus(e.target.value)}
                                            className="w-full min-h-10 px-3 rounded-lg bg-surface-soft border border-line text-sm font-semibold text-ink outline-none focus:border-primary"
                                        >
                                            <option value="new">New</option>
                                            <option value="in_progress">In Progress</option>
                                            <option value="fixed">Fixed (Dev)</option>
                                            <option value="resolved">Resolved (Verified)</option>
                                            <option value="dismissed">Dismissed</option>
                                        </select>
                                    </div>
                                    <div className="space-y-1.5">
                                        <label className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">Severity</label>
                                        <select
                                            value={draftSeverity}
                                            onChange={(e) => setDraftSeverity(e.target.value)}
                                            className="w-full min-h-10 px-3 rounded-lg bg-surface-soft border border-line text-sm font-semibold text-ink outline-none focus:border-primary"
                                        >
                                            <option value="low">Low</option>
                                            <option value="medium">Medium</option>
                                            <option value="high">High</option>
                                            <option value="critical">Critical</option>
                                        </select>
                                    </div>
                                </div>

                                <div className="space-y-1.5">
                                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                                        Assign to Developer
                                    </label>
                                    <select
                                        value={draftAssignee}
                                        onChange={(e) => setDraftAssignee(e.target.value)}
                                        className="w-full min-h-10 px-3 rounded-lg bg-surface-soft border border-line text-sm font-semibold text-ink outline-none focus:border-primary"
                                    >
                                        <option value="">Unassigned</option>
                                        {developers.map((dev) => (
                                            <option key={dev.uid} value={dev.uid}>
                                                {dev.displayName} ({dev.email || dev.uid.slice(0, 8)})
                                            </option>
                                        ))}
                                    </select>
                                    {developers.length === 0 && (
                                        <p className="text-[11px] text-ink-muted">
                                            No developers yet. Create or promote one in the <strong>Users</strong> tab.
                                        </p>
                                    )}
                                </div>

                                <div className="space-y-1.5">
                                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">PM Notes (visible to assigned dev)</label>
                                    <textarea
                                        rows={3}
                                        value={draftNotes}
                                        onChange={(e) => setDraftNotes(e.target.value)}
                                        placeholder="Add reproduction steps, expected behavior, priority context..."
                                        className="w-full px-3 py-2.5 rounded-lg bg-surface-soft border border-line focus:bg-surface focus:border-primary outline-none text-sm text-ink resize-none leading-relaxed"
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="px-5 py-4 border-t border-line bg-surface flex items-center justify-between gap-2.5">
                            <button
                                type="button"
                                onClick={() => onDeleteBug(selectedBug, () => setSelectedId(null))}
                                className="min-h-10 px-3.5 rounded-lg border border-[#FECACA] bg-[#FEE2E2]/60 hover:bg-[#FEE2E2] text-danger-ink text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                            >
                                <Trash2 size={14} />
                                Delete
                            </button>
                            <button
                                type="button"
                                onClick={handleSaveChanges}
                                disabled={saving}
                                className="btn-primary min-h-10 py-2 px-4 rounded-lg text-xs inline-flex items-center gap-1.5 disabled:opacity-70"
                            >
                                {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                                Save Changes
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AdminBugs;
