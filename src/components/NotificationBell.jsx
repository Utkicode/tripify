import React, { useState, useEffect, useRef } from 'react';
import { Bell } from 'lucide-react';
import { collection, query, where, onSnapshot, orderBy, limit, collectionGroup } from "firebase/firestore";
import { db } from '../firebase';
import { appId } from '../constants';
import { subscribeToNotifications, markAllAsRead } from '../services/notificationService';
import ActivityFeed from './ActivityFeed';
import { AnimatePresence } from 'motion/react';

const NotificationBell = ({ user, tripId, setCurrentTripId, setCurrentView }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [unreadCount, setUnreadCount] = useState(0);
    const [activities, setActivities] = useState([]); // Trip activities
    const [notifications, setNotifications] = useState([]); // User notifications (Invites)
    const [mergedFeed, setMergedFeed] = useState([]);
    const bellRef = useRef(null);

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
            const tA = a.timestamp?.toMillis ? a.timestamp.toMillis() : (a.timestamp || 0);
            const tB = b.timestamp?.toMillis ? b.timestamp.toMillis() : (b.timestamp || 0);
            return tB - tA; // Descending
        });

        setMergedFeed(allItems);

        if (!isOpen) {
            const lastReadStr = localStorage.getItem('tripify_last_read_time');
            const lastRead = lastReadStr ? Number(lastReadStr) : 0;

            // Unread Activities (Timestamp based)
            const unreadActivitiesCount = activities.filter(a => (a.timestamp || 0) > lastRead).length;

            // Unread Notifications (Boolean based)
            const unreadNotificationsCount = notifications.filter(n => !n.read).length;

            setUnreadCount(unreadActivitiesCount + unreadNotificationsCount);
        }
    }, [activities, notifications, isOpen]);

    const handleToggle = () => {
        setIsOpen(!isOpen);
        if (!isOpen) {
            // Opening: Mark all as read
            setUnreadCount(0);
            localStorage.setItem('tripify_last_read_time', Date.now().toString());

            // Mark server-side notifications as read
            if (user) {
                markAllAsRead(user.uid);
            }
        }
    };

    return (
        <div className="relative" ref={bellRef}>
            <button
                onClick={handleToggle}
                className={`min-w-11 min-h-11 flex items-center justify-center rounded-lg transition-colors relative ${isOpen ? 'text-[#0B4F6C]' : 'text-[#475569] hover:text-[#0F172A]'}`}
                aria-label="Notifications"
            >
                <Bell size={19} strokeWidth={1.75} />
                {unreadCount > 0 && (
                    <span className="absolute top-1.5 right-1.5 min-w-[18px] h-[18px] px-1 bg-[#D97706] rounded-full border border-[#FFFFFF] flex items-center justify-center text-[10px] font-bold text-white tabular-nums">
                        {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                )}
            </button>

            <AnimatePresence>
                {isOpen && (
                    <ActivityFeed
                        activities={mergedFeed}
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
