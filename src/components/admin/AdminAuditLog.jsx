import React, { useState } from 'react';
import { History, ShieldCheck, Database, KeyRound, Mail, Copy, Check } from 'lucide-react';
import { appId } from '../../constants';
import { toMillis } from '../../services/adminService';
import {
    isEmailTransportConfigured,
    USER_VERIFICATION_EMAIL_SUBJECT,
    USER_VERIFICATION_EMAIL_TEMPLATE,
    USER_PASSWORD_RESET_TEMPLATE,
} from '../../services/emailService';
import { formatDateTime, copyToClipboard } from './adminUtils';

const ACTION_BADGE = {
    'feedback.updated': 'bg-[#E0F2FE] text-[#0B4F6C] border-[#BAE6FD]',
    'feedback.dev_updated': 'bg-[#EDE9FE] text-[#5B21B6] border-[#DDD6FE]',
    'feedback.deleted': 'bg-[#FEE2E2] text-[#991B1B] border-[#FECACA]',
    'user.created': 'bg-[#DCFCE7] text-[#166534] border-[#BBF7D0]',
    'user.updated': 'bg-[#E0F2FE] text-[#0B4F6C] border-[#BAE6FD]',
    'user.role_updated': 'bg-[#EDE9FE] text-[#5B21B6] border-[#DDD6FE]',
    'user.suspended': 'bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]',
    'user.restored': 'bg-[#DCFCE7] text-[#166534] border-[#BBF7D0]',
    'user.deleted': 'bg-[#FEE2E2] text-[#991B1B] border-[#FECACA]',
    'trip.deleted': 'bg-[#FEE2E2] text-[#991B1B] border-[#FECACA]',
};

const AdminAuditLog = ({ auditLogs = [], adminUser, roleSource }) => {
    const [copiedKey, setCopiedKey] = useState('');
    const emailConfigured = isEmailTransportConfigured();

    const handleCopy = async (key, content) => {
        const ok = await copyToClipboard(content);
        if (ok) {
            setCopiedKey(key);
            setTimeout(() => setCopiedKey(''), 2000);
        }
    };

    return (
        <div className="space-y-6">
            {/* System & Security Snapshot */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-surface border border-line rounded-xl p-4 flex items-start gap-3">
                    <Database size={18} className="text-primary-ink shrink-0 mt-0.5" />
                    <div className="min-w-0">
                        <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">Firestore App ID</div>
                        <code className="text-sm font-mono font-semibold text-ink break-all">{appId}</code>
                        <div className="text-[11px] text-ink-muted mt-0.5">artifacts/{appId}/...</div>
                    </div>
                </div>
                <div className="bg-surface border border-line rounded-xl p-4 flex items-start gap-3">
                    <ShieldCheck size={18} className="text-[#166534] shrink-0 mt-0.5" />
                    <div className="min-w-0">
                        <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">Admin Session</div>
                        <div className="text-sm font-semibold text-ink truncate">{adminUser?.email || adminUser?.uid}</div>
                        <div className="text-[11px] text-ink-muted mt-0.5">
                            Verified via {roleSource === 'claim' ? 'Auth custom claim' : 'admin collection'}
                        </div>
                    </div>
                </div>
                <div className="bg-surface border border-line rounded-xl p-4 flex items-start gap-3">
                    <KeyRound size={18} className="text-gold-ink shrink-0 mt-0.5" />
                    <div className="min-w-0">
                        <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">Access Model</div>
                        <div className="text-sm font-semibold text-ink">Immutable Audit Trail</div>
                        <div className="text-[11px] text-ink-muted mt-0.5">Logs cannot be edited or deleted client-side</div>
                    </div>
                </div>
            </div>

            {/* Audit Log Table */}
            <div className="bg-surface border border-line rounded-xl overflow-hidden">
                <div className="px-5 py-4 border-b border-line flex items-center gap-2">
                    <History size={16} className="text-primary-ink" />
                    <h2 className="text-base font-bold text-ink tracking-tight">Recent Admin Actions</h2>
                    <span className="text-xs text-ink-muted tabular-nums">({auditLogs.length})</span>
                </div>

                {auditLogs.length === 0 ? (
                    <div className="py-14 px-4 text-center text-xs text-ink-muted">
                        No admin actions logged yet. Bug triage updates, suspensions, and deletions will appear here automatically.
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="border-b border-line bg-surface-soft text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                                    <th className="py-3 px-4">Action</th>
                                    <th className="py-3 px-3">Target</th>
                                    <th className="py-3 px-3">Details</th>
                                    <th className="py-3 px-3">Admin</th>
                                    <th className="py-3 px-4 text-right">Time</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-line">
                                {auditLogs.map((log) => (
                                    <tr key={log.id} className="hover:bg-surface-soft/50 transition-colors">
                                        <td className="py-3 px-4 whitespace-nowrap">
                                            <span className={`inline-flex items-center px-2 py-0.5 rounded-full border text-[11px] font-semibold font-mono ${ACTION_BADGE[log.action] || 'bg-surface-soft text-ink-muted border-line'}`}>
                                                {log.action}
                                            </span>
                                        </td>
                                        <td className="py-3 px-3 text-xs max-w-[200px]">
                                            <div className="font-semibold text-ink truncate">{log.targetLabel || log.targetId}</div>
                                            <div className="text-[11px] text-ink-muted font-mono truncate">{log.targetId}</div>
                                        </td>
                                        <td className="py-3 px-3 text-xs text-ink-muted max-w-xs truncate">
                                            {log.details || '—'}
                                        </td>
                                        <td className="py-3 px-3 text-xs text-ink-muted max-w-[160px] truncate">
                                            {log.adminEmail || log.adminUid}
                                        </td>
                                        <td className="py-3 px-4 text-xs text-ink-muted text-right whitespace-nowrap tabular-nums">
                                            {formatDateTime(toMillis(log.timestamp))}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Branded Email Templates & Setup */}
            <div className="bg-surface border border-line rounded-xl p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5">
                        <Mail size={18} className="text-primary-ink shrink-0 mt-0.5" />
                        <div>
                            <h2 className="text-base font-bold text-ink tracking-tight">Email Templates &amp; Notifications</h2>
                            <p className="text-xs text-ink-muted mt-0.5">
                                Fix &quot;Tripify&quot; branding in Firebase Auth signup emails and configure developer bug alerts.
                            </p>
                        </div>
                    </div>
                    <span className={`inline-flex items-center px-2.5 py-1 rounded-full border text-[11px] font-semibold ${
                        emailConfigured
                            ? 'bg-[#DCFCE7] text-[#166534] border-[#BBF7D0]'
                            : 'bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]'
                    }`}>
                        {emailConfigured ? 'Auto-email connected' : 'Queue + mailto mode'}
                    </span>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <div className="bg-surface-soft border border-line rounded-xl p-4 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                            <div>
                                <div className="text-xs font-bold text-ink">User Verification Email</div>
                                <div className="text-[11px] text-ink-muted">Firebase Console → Authentication → Templates</div>
                            </div>
                            <button
                                type="button"
                                onClick={() => handleCopy('verify', USER_VERIFICATION_EMAIL_TEMPLATE)}
                                className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-surface border border-line hover:border-line-strong text-[11px] font-semibold text-ink"
                            >
                                {copiedKey === 'verify' ? <Check size={12} className="text-[#166534]" /> : <Copy size={12} />}
                                {copiedKey === 'verify' ? 'Copied' : 'Copy HTML'}
                            </button>
                        </div>
                        <div className="text-[11px] text-ink-muted">
                            <strong>Subject:</strong> {USER_VERIFICATION_EMAIL_SUBJECT}
                        </div>
                        <pre className="bg-surface border border-line rounded-lg p-2.5 text-[11px] font-mono text-ink overflow-x-auto whitespace-pre-wrap max-h-36">
                            {USER_VERIFICATION_EMAIL_TEMPLATE}
                        </pre>
                    </div>

                    <div className="bg-surface-soft border border-line rounded-xl p-4 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                            <div>
                                <div className="text-xs font-bold text-ink">Password Reset Email</div>
                                <div className="text-[11px] text-ink-muted">Firebase Console → Authentication → Templates</div>
                            </div>
                            <button
                                type="button"
                                onClick={() => handleCopy('reset', USER_PASSWORD_RESET_TEMPLATE)}
                                className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-surface border border-line hover:border-line-strong text-[11px] font-semibold text-ink"
                            >
                                {copiedKey === 'reset' ? <Check size={12} className="text-[#166534]" /> : <Copy size={12} />}
                                {copiedKey === 'reset' ? 'Copied' : 'Copy HTML'}
                            </button>
                        </div>
                        <div className="text-[11px] text-ink-muted">
                            <strong>Sign-off:</strong> Thanks and regards, Travel CFO Team
                        </div>
                        <pre className="bg-surface border border-line rounded-lg p-2.5 text-[11px] font-mono text-ink overflow-x-auto whitespace-pre-wrap max-h-36">
                            {USER_PASSWORD_RESET_TEMPLATE}
                        </pre>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AdminAuditLog;
