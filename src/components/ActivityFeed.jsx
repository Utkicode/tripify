import React, { useState } from 'react';
import { motion } from 'motion/react';
import { CheckCircle, Plus, Trash2, Pencil, FileText, UserPlus, Check } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { getNotificationTimestampMs } from '../services/notificationService';

const ActivityFeed = ({
    activities,
    unreadCount = 0,
    onMarkAllAsRead,
    onItemClick,
    setCurrentTripId,
    setCurrentView,
    onClose
}) => {
    const [filter, setFilter] = useState('All');

    const handleActivityClick = (activity) => {
        onItemClick?.(activity);
        if (activity.tripId && setCurrentTripId && setCurrentView) {
            setCurrentTripId(activity.tripId);
            setCurrentView('dashboard');
            onClose();
        }
    };

    const filteredActivities = activities.filter((activity) => {
        if (filter === 'All') return true;
        const activityDate = getNotificationTimestampMs(activity.timestamp);
        if (!activityDate) return false;
        const now = Date.now();
        const oneDay = 24 * 60 * 60 * 1000;

        if (filter === '3d') return (now - activityDate) <= (3 * oneDay);
        if (filter === '7d') return (now - activityDate) <= (7 * oneDay);
        if (filter === '30d') return (now - activityDate) <= (30 * oneDay);
        return true;
    });

    const getIcon = (type) => {
        switch (type) {
            case 'add': return <Plus size={14} strokeWidth={1.85} className="text-primary-ink" />;
            case 'delete': return <Trash2 size={14} strokeWidth={1.85} className="text-danger-ink" />;
            case 'edit': return <Pencil size={14} strokeWidth={1.85} className="text-ink" />;
            case 'file': return <FileText size={14} strokeWidth={1.85} className="text-primary-ink" />;
            case 'trip_invite':
            case 'invite':
                return <UserPlus size={14} strokeWidth={1.85} className="text-secondary" />;
            default: return <CheckCircle size={14} strokeWidth={1.85} className="text-primary-ink" />;
        }
    };

    return (
        <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            className="fixed top-16 inset-x-0 z-50 px-4"
        >
            <div className="max-w-6xl mx-auto flex justify-end">
                <div className="w-full max-w-md bg-surface rounded-2xl border border-line overflow-hidden text-left shadow-card-hover">
                    <div className="p-4 border-b border-line">
                        <div className="flex justify-between items-center gap-2 mb-3">
                            <div className="flex items-center gap-2">
                                <h3 className="font-bold text-sm text-ink tracking-tight">Activity</h3>
                                <span className="text-[11px] font-mono font-medium text-ink-muted bg-surface-soft px-2 py-0.5 rounded-full tabular-nums">
                                    {filteredActivities.length}
                                </span>
                            </div>
                            {activities.length > 0 && onMarkAllAsRead && (
                                unreadCount > 0 ? (
                                    <button
                                        type="button"
                                        onClick={onMarkAllAsRead}
                                        className="inline-flex items-center gap-1 text-xs font-semibold text-primary-ink hover:underline py-1 px-2 rounded-full"
                                    >
                                        <Check size={13} strokeWidth={2} />
                                        Mark all read
                                    </button>
                                ) : (
                                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-ink-muted">
                                        <Check size={12} strokeWidth={2} />
                                        All read
                                    </span>
                                )
                            )}
                        </div>

                        <div className="flex flex-wrap gap-1.5">
                            {['All', '3d', '7d', '30d'].map((f) => (
                                <button
                                    key={f}
                                    type="button"
                                    onClick={() => setFilter(f)}
                                    className={`min-h-9 px-3 py-1 text-xs rounded-full font-semibold transition-colors border ${
                                        filter === f
                                            ? 'bg-primary text-white border-primary'
                                            : 'bg-surface-soft text-ink-muted border-line hover:text-ink'
                                    }`}
                                >
                                    {f === 'All' ? 'All' : `Last ${f.replace('d', ' Days')}`}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="max-h-72 overflow-y-auto divide-y divide-line">
                        {filteredActivities.length === 0 ? (
                            <div className="text-center p-6 text-ink-muted">
                                <p className="text-sm">No recent activity</p>
                                {filter !== 'All' && (
                                    <button
                                        type="button"
                                        onClick={() => setFilter('All')}
                                        className="min-h-10 inline-flex items-center text-xs font-semibold text-primary-ink mt-1 hover:underline"
                                    >
                                        Clear Filter
                                    </button>
                                )}
                            </div>
                        ) : (
                            filteredActivities.map((activity) => (
                                <div
                                    key={activity.id}
                                    onClick={() => handleActivityClick(activity)}
                                    className={`px-4 py-3 hover:bg-surface-soft transition-colors flex gap-3 ${activity.tripId ? 'cursor-pointer' : ''}`}
                                >
                                    <div className="mt-0.5 w-8 h-8 rounded-full bg-surface-soft border border-line flex items-center justify-center shrink-0">
                                        {getIcon(activity.type)}
                                    </div>
                                    <div className="flex-1 min-w-0 text-left">
                                        <p className="text-sm text-ink leading-snug">
                                            <span className="font-semibold">{activity.userName || activity.user || 'Someone'}</span>{' '}
                                            {activity.text || activity.message}
                                        </p>
                                        <p className="text-[11px] font-mono text-ink-muted mt-1 tabular-nums">
                                            {(() => {
                                                const tsMs = getNotificationTimestampMs(activity.timestamp);
                                                return tsMs ? formatDistanceToNow(tsMs, { addSuffix: true }) : 'Just now';
                                            })()}
                                        </p>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>

                    <div className="border-t border-line">
                        <button
                            type="button"
                            onClick={onClose}
                            className="min-h-11 w-full px-4 text-center text-xs font-semibold text-primary-ink hover:bg-surface-soft transition-colors"
                        >
                            Close activity
                        </button>
                    </div>
                </div>
            </div>
        </motion.div>
    );
};

export default ActivityFeed;
