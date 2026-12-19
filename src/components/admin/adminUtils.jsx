import React from 'react';
import { getCurrencySymbol } from '../../utils/currency';

export const BUG_STATUS_META = {
    new: { label: 'New', className: 'bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]' },
    in_progress: { label: 'In Progress', className: 'bg-[#E0F2FE] text-[#0B4F6C] border-[#BAE6FD]' },
    fixed: { label: 'Fixed (Dev)', className: 'bg-[#EDE9FE] text-[#5B21B6] border-[#DDD6FE]' },
    resolved: { label: 'Resolved', className: 'bg-[#DCFCE7] text-[#166534] border-[#BBF7D0]' },
    dismissed: { label: 'Dismissed', className: 'bg-surface-soft text-ink-muted border-line' },
};

export const USER_ROLE_META = {
    admin: { label: 'Admin', className: 'bg-[#0F172A] text-white border-[#0F172A]' },
    developer: { label: 'Developer', className: 'bg-[#EDE9FE] text-[#5B21B6] border-[#DDD6FE]' },
    user: { label: 'User', className: 'bg-surface-soft text-ink-muted border-line' },
};

export const BUG_CATEGORY_META = {
    bug: { label: 'Bug', className: 'bg-[#FEE2E2] text-[#991B1B] border-[#FECACA]' },
    feature: { label: 'Feature', className: 'bg-[#E0F2FE] text-[#0B4F6C] border-[#BAE6FD]' },
    ux: { label: 'UX', className: 'bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]' },
    other: { label: 'Other', className: 'bg-surface-soft text-ink-muted border-line' },
};

export const BUG_SEVERITY_META = {
    critical: { label: 'Critical', rank: 4, className: 'bg-[#FEE2E2] text-[#991B1B] border-[#FECACA]' },
    high: { label: 'High', rank: 3, className: 'bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]' },
    medium: { label: 'Medium', rank: 2, className: 'bg-surface-soft text-ink border-line' },
    low: { label: 'Low', rank: 1, className: 'bg-surface-soft text-ink-muted border-line' },
};

export const USER_STATUS_META = {
    active: { label: 'Active', className: 'bg-[#DCFCE7] text-[#166534] border-[#BBF7D0]' },
    suspended: { label: 'Suspended', className: 'bg-[#FEE2E2] text-[#991B1B] border-[#FECACA]' },
};

export const formatDateTime = (ms) => {
    if (!ms) return '—';
    try {
        return new Date(ms).toLocaleString('en-IN', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        });
    } catch {
        return '—';
    }
};

export const formatShortDate = (msOrStr) => {
    if (!msOrStr) return '—';
    try {
        const d = typeof msOrStr === 'number' ? new Date(msOrStr) : new Date(msOrStr);
        if (Number.isNaN(d.getTime())) return '—';
        return d.toLocaleDateString('en-IN', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
        });
    } catch {
        return '—';
    }
};

export const formatRelativeTime = (ms) => {
    if (!ms) return '—';
    const diff = Date.now() - ms;
    if (diff < 60_000) return 'Just now';
    if (diff < 3_600_000) return `${Math.floor(diff / 60_000)}m ago`;
    if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)}h ago`;
    if (diff < 604_800_000) return `${Math.floor(diff / 86_400_000)}d ago`;
    return formatShortDate(ms);
};

export const formatMoneyCompact = (amount, currency = 'INR') => {
    const num = Number(amount) || 0;
    const symbol = getCurrencySymbol(currency || 'INR');
    if (num >= 10_000_000) return `${symbol}${(num / 10_000_000).toFixed(2)}Cr`;
    if (num >= 100_000) return `${symbol}${(num / 100_000).toFixed(2)}L`;
    if (num >= 1_000) return `${symbol}${(num / 1_000).toFixed(1)}k`;
    return `${symbol}${Math.round(num).toLocaleString('en-IN')}`;
};

export const PillBadge = ({ meta, fallback }) => {
    const resolved = meta || { label: fallback || 'Unknown', className: 'bg-surface-soft text-ink-muted border-line' };
    return (
        <span className={`inline-flex items-center px-2 py-0.5 rounded-full border text-[11px] font-semibold leading-4 whitespace-nowrap ${resolved.className}`}>
            {resolved.label}
        </span>
    );
};

export const copyToClipboard = async (text) => {
    try {
        await navigator.clipboard.writeText(String(text || ''));
        return true;
    } catch {
        return false;
    }
};
