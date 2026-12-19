import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Bell } from 'lucide-react';
import { collection, query, onSnapshot, orderBy, limit } from "firebase/firestore";
import { db } from '../firebase';
import { appId } from '../constants';
import {
    subscribeToNotifications,
    markAllAsRead,
    markAsRead,
    getNotificationTimestampMs
} from '../services/notificationService';
import ActivityFeed from './ActivityFeed';
import { AnimatePresence } from 'motion/react';

const getLastReadStorageKey = (uid) => (uid ? `tripify_last_read_time_${uid}` : 'tripify_last_read_time');

const readStoredLastRead = (uid) => {
    const perUserRaw = localStorage.getItem(getLastReadStorageKey(uid));
    if (perUserRaw !== null) return Number(perUserRaw) || 0;
    return Number(localStorage.getItem('tripify_last_read_time') || 0) || 0;
};

const NotificationBell = ({ user, tripId, setCurrentTripId, setCurrentView }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [unreadCount, setUnreadCount] = useState(0);
    const [activities, setActivities] = useState([]); // Trip activities
    const [notifications, setNotifications] = useState([]); // User notifications (Invites)
    const [mergedFeed, setMergedFeed] = useState([]);
    const [lastReadTime, setLastReadTime] = useState(() => readStoredLastRead(user?.uid));
    const bellRef = useRef(null);

    useEffect(() => {
        setLastReadTime(readStoredLastRead(user?.uid));
    }, [user?.uid]);

    // Close on click outside
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (bellRef.current && !bellRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    // Listen to activities
    useEffect(() => {
        if (!user) return;

        let q;
        if (tripId) {
            // Context-specific (inside a trip)
            q = query(
                collection(db,'artifacts', appId,'trips', tripId,'activities'),
                orderBy('timestamp','desc'),
                limit(50)
            );
        } else {
            // Global (all shared trips)
            // DISABLED: Requires complex Collection Group Index + Security Rules for'groups'.
            // Re-enabling this requires updating logic to mirror'collaborators' onto activity docs.
            // setActivities([]);
            return;

            /*
            q = query(
                collectionGroup(db,'activities'),
                where('collaborators','array-contains', user.uid),
                orderBy('timestamp','desc'),
                limit(20)
            );
            */
        }

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const newActivities = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));

            // Filter out my own actions for global view (notification noise)
            const filteredActivities = tripId
                ? newActivities
                : newActivities.filter(a => a.performedBy !== user.uid);

            setActivities(filteredActivities);
        }, (error) => {
            console.error("Notification listener error (check indexes):", error);
        });

        return () => unsubscribe();
    }, [user, tripId]);

    // Listen to Global User Notifications (Invites)
    useEffect(() => {
        if (!user) return;
        const unsubscribe = subscribeToNotifications(user.uid, (newNotifications) => {
            setNotifications(newNotifications);
        });
        return () => unsubscribe();
    }, [user]);

    // Merge and Calculate Unread
    useEffect(() => {
        // Merge activities and notifications
        const normalizedNotifications = notifications.map(n => ({
            ...n,
            isNotification: true, // Flag to distinguish
            userName: n.senderName, // Map for ActivityFeed
            // message is already there
        }));

        const allItems = [...activities, ...normalizedNotifications].sort((a, b) => {
            return getNotificationTimestampMs(b.timestamp) - getNotificationTimestampMs(a.timestamp); // Descending
        });

        setMergedFeed(allItems);

        // Unread Activities (exclude user's own actions to avoid self-notification noise)
        const unreadActivitiesCount = activities.filter(
            a => a.performedBy !== user?.uid && getNotificationTimestampMs(a.timestamp) > lastReadTime
        ).length;

        // Unread Notifications (Boolean based)
        const unreadNotificationsCount = notifications.filter(n => !n.read).length;

        setUnreadCount(unreadActivitiesCount + unreadNotificationsCount);
    }, [activities, notifications, lastReadTime, user?.uid]);

    const handleMarkAllAsRead = useCallback(() => {
        const maxActivityTs = activities.reduce(
            (max, a) => Math.max(max, getNotificationTimestampMs(a.timestamp)),
            0
        );
        const nextLastRead = Math.max(Date.now(), maxActivityTs);
        setLastReadTime(nextLastRead);
        localStorage.setItem(getLastReadStorageKey(user?.uid), nextLastRead.toString());

        const unreadIds = notifications.filter(n => !n.read).map(n => n.id);
        setNotifications(prev => prev.map(n => (n.read ? n : { ...n, read: true })));
        setUnreadCount(0);

        if (user?.uid) {
            markAllAsRead(user.uid, unreadIds);
        }
    }, [activities, notifications, user?.uid]);

    const handleItemClick = useCallback((item) => {
        if (item?.isNotification && !item.read && user?.uid) {
            setNotifications(prev => prev.map(n => (n.id === item.id ? { ...n, read: true } : n)));
            markAsRead(user.uid, item.id);
        }
    }, [user?.uid]);

    const handleToggle = () => {
        const opening = !isOpen;
        setIsOpen(opening);
        if (opening) {
            handleMarkAllAsRead();
        }
    };

    return (
        <div className="relative" ref={bellRef}>
            <button
                onClick={handleToggle}
                className={`min-w-11 min-h-11 flex items-center justify-center rounded-lg transition-colors relative ${isOpen ? 'text-primary-ink' : 'text-ink-muted hover:text-ink'}`}
                aria-label="Notifications"
            >
                <Bell size={19} strokeWidth={1.75} />
                {unreadCount > 0 && (
                    <span className="absolute top-1.5 right-1.5 min-w-[18px] h-[18px] px-1 bg-gold rounded-full border border-surface flex items-center justify-center text-[10px] font-bold text-white tabular-nums">
                        {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                )}
            </button>

            <AnimatePresence>
                {isOpen && (
                    <ActivityFeed
                        activities={mergedFeed}
                        unreadCount={unreadCount}
                        onMarkAllAsRead={handleMarkAllAsRead}
                        onItemClick={handleItemClick}
                        setCurrentTripId={setCurrentTripId}
                        setCurrentView={setCurrentView}
                        onClose={() => setIsOpen(false)}
                    />
                )}
            </AnimatePresence>
        </div>
    );
};

export default NotificationBell;
