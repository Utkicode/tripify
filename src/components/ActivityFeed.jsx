import React, { useState } from 'react';
import { motion } from 'motion/react';
import { CheckCircle, Plus, Trash2, Pencil, FileText, UserPlus } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

const ActivityFeed = ({ activities, setCurrentTripId, setCurrentView, onClose }) => {
    const [filter, setFilter] = useState('All');

    const handleActivityClick = (activity) => {
        if (activity.tripId) {
            if (setCurrentTripId && setCurrentView) {
                setCurrentTripId(activity.tripId);
                setCurrentView('dashboard');
                onClose();
            }
        }
    };

    const filteredActivities = activities.filter(activity => {
        if (filter === 'All') return true;
        const activityDate = activity.timestamp;
        const now = Date.now();
        const oneDay = 24 * 60 * 60 * 1000;

        if (filter === '3d') return (now - activityDate) <= (3 * oneDay);
        if (filter === '7d') return (now - activityDate) <= (7 * oneDay);
        if (filter === '30d') return (now - activityDate) <= (30 * oneDay);
        return true;
    });

    const getIcon = (type) => {
        switch (type) {
            case 'add': return <Plus size={14} strokeWidth={1.75} className="text-[#0B4F6C]" />;
            case 'delete': return <Trash2 size={14} strokeWidth={1.75} className="text-[#DC2626]" />;
            case 'edit': return <Pencil size={14} strokeWidth={1.75} className="text-[#0F172A]" />;
            case 'file': return <FileText size={14} strokeWidth={1.75} className="text-[#0B4F6C]" />;
            case 'trip_invite': return <UserPlus size={14} strokeWidth={1.75} className="text-[#0B4F6C]" />;
            default: return <CheckCircle size={14} strokeWidth={1.75} className="text-[#0B4F6C]" />;
        }
    };

    return (
        <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            className="fixed top-14 inset-x-0 z-50 px-4"
        >
            <div className="max-w-md mx-auto bg-[#FFFFFF] rounded-xl border border-[#E2E8F0] overflow-hidden text-left">
                <div className="p-4 border-b border-[#E2E8F0]">
                    <div className="flex justify-between items-center mb-3">
                        <h3 className="font-bold text-sm text-[#0F172A] tracking-tight">Activity</h3>
                        <span className="text-[11px] font-medium uppercase tracking-wider text-[#475569] tabular-nums">
                            {filteredActivities.length} items
                        </span>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                        {['All', '3d', '7d', '30d'].map(f => (
                            <button
                                key={f}
                                onClick={() => setFilter(f)}
                                className={`min-h-11 px-3 py-1.5 text-xs rounded-full font-medium transition-colors border ${
                                    filter === f
                                        ? 'bg-[#0B4F6C] text-white border-[#0B4F6C]'
                                        : 'bg-[#F1F5F9] text-[#475569] border-[#E2E8F0] hover:text-[#0F172A]'
                                }`}
                            >
                                {f === 'All' ? 'All' : `Last ${f.replace('d', ' Days')}`}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="max-h-64 overflow-y-auto divide-y divide-[#E2E8F0]">
                    {filteredActivities.length === 0 ? (
                        <div className="text-left p-6 text-[#475569]">
                            <p className="text-sm">No recent activity</p>
                            {filter !== 'All' && (
                                <button onClick={() => setFilter('All')} className="min-h-11 inline-flex items-center text-xs font-semibold text-[#0B4F6C] mt-1 hover:underline">
                                    Clear Filter
                                </button>
                            )}
                        </div>
                    ) : (
                        filteredActivities.map((activity) => (
                            <div
                                key={activity.id}
                                onClick={() => handleActivityClick(activity)}
                                className={`px-4 py-3 hover:bg-[#F8F9FA] transition-colors flex gap-3 ${activity.tripId ? 'cursor-pointer' : ''}`}
                            >
                                <div className="mt-0.5 w-8 h-8 rounded-lg bg-[#F1F5F9] border border-[#E2E8F0] flex items-center justify-center shrink-0">
                                    {getIcon(activity.type)}
                                </div>
                                <div className="flex-1 min-w-0 text-left">
                                    <p className="text-sm text-[#0F172A] leading-snug">
                                        <span className="font-semibold">{activity.userName || activity.user || 'Someone'}</span> {activity.text || activity.message}
                                    </p>
                                    <p className="text-[11px] uppercase tracking-wider font-medium text-[#475569] mt-1 tabular-nums">
                                        {activity.timestamp ? formatDistanceToNow(activity.timestamp, { addSuffix: true }) : 'Just now'}
                                    </p>
                                </div>
                            </div>
                        ))
                    )}
                </div>

                <div className="border-t border-[#E2E8F0]">
                    <button onClick={onClose} className="min-h-11 w-full px-4 text-left text-xs font-semibold text-[#0B4F6C] hover:bg-[#F8F9FA] transition-colors">
                        Close activity
                    </button>
                </div>
            </div>
        </motion.div>
    );
};

export default ActivityFeed;
