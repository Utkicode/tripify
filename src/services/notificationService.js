import { collection, addDoc, query, where, onSnapshot, orderBy, limit, serverTimestamp, updateDoc, doc, writeBatch, getDocs } from "firebase/firestore";
import { db } from '../firebase';
import { appId } from '../constants';
import { validateNotificationData } from '../utils/validation.js';
import { logError } from '../utils/logger.js';

// Session-level pending read IDs prevent unread badge flicker across component remounts
// while Firestore batch updates are in flight.
const pendingReadByUser = new Map();

export const getNotificationTimestampMs = (ts) => {
    if (!ts) return 0;
    if (typeof ts === 'number') return Number.isFinite(ts) ? ts : 0;
    if (typeof ts.toMillis === 'function') return ts.toMillis();
    if (typeof ts.seconds === 'number') return ts.seconds * 1000;
    const parsed = new Date(ts).getTime();
    return Number.isFinite(parsed) ? parsed : 0;
};

const getPendingReadSet = (userId) => {
    let set = pendingReadByUser.get(userId);
    if (!set) {
        set = new Set();
        pendingReadByUser.set(userId, set);
    }
    return set;
};

// Send a notification to a specific user
export const sendNotification = async (toUserId, notificationData) => {
    try {
        const validation = validateNotificationData(notificationData);
        if (!validation.valid) throw new Error(validation.errors.join('; '));

        const notificationsRef = collection(db, 'artifacts', appId, 'users', toUserId, 'notifications');

        await addDoc(notificationsRef, {
            ...notificationData,
            timestamp: serverTimestamp(),
            read: false
        });

        return { success: true };
    } catch (error) {
        logError("Error sending notification:", error);
        return { success: false, error };
    }
};

// Subscribe to a user's notifications
export const subscribeToNotifications = (userId, callback) => {
    const notificationsRef = collection(db, 'artifacts', appId, 'users', userId, 'notifications');

    // Order by timestamp desc
    const q = query(
        notificationsRef,
        orderBy('timestamp', 'desc'),
        limit(50)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
        const pendingSet = pendingReadByUser.get(userId);
        const notifications = snapshot.docs.map(d => {
            const data = d.data();
            if (data.read && pendingSet) {
                pendingSet.delete(d.id);
            }
            const isPendingRead = pendingSet ? pendingSet.has(d.id) : false;
            return {
                id: d.id,
                ...data,
                read: Boolean(data.read) || isPendingRead
            };
        });

        callback(notifications);
    }, (error) => {
        logError("Error subscribing to notifications:", error);
    });

    return unsubscribe;
};

// Mark a single notification as read
export const markAsRead = async (userId, notificationId) => {
    if (!userId || !notificationId) return;
    const pendingSet = getPendingReadSet(userId);
    pendingSet.add(notificationId);
    try {
        const notificationRef = doc(db, 'artifacts', appId, 'users', userId, 'notifications', notificationId);
        await updateDoc(notificationRef, {
            read: true
        });
    } catch (error) {
        pendingSet.delete(notificationId);
        logError("Error marking notification as read:", error);
    }
};

// Mark all notifications as read
export const markAllAsRead = async (userId, notificationIds = []) => {
    if (!userId) return false;
    const pendingSet = getPendingReadSet(userId);
    const trackedIds = notificationIds.filter(Boolean);
    trackedIds.forEach((id) => pendingSet.add(id));

    try {
        const notificationsRef = collection(db, 'artifacts', appId, 'users', userId, 'notifications');
        const q = query(notificationsRef, where('read', '==', false));
        const snapshot = await getDocs(q);

        const refsByPath = new Map();
        snapshot.docs.forEach((d) => {
            pendingSet.add(d.id);
            refsByPath.set(d.ref.path, d.ref);
        });
        trackedIds.forEach((id) => {
            const ref = doc(notificationsRef, id);
            refsByPath.set(ref.path, ref);
        });

        const unreadRefs = Array.from(refsByPath.values());
        const CHUNK_SIZE = 400; // Stay under Firestore's 500 limit
        for (let i = 0; i < unreadRefs.length; i += CHUNK_SIZE) {
            const chunk = unreadRefs.slice(i, i + CHUNK_SIZE);
            const batch = writeBatch(db);
            chunk.forEach((ref) => batch.update(ref, { read: true }));
            await batch.commit();
        }
        return true;
    } catch (error) {
        trackedIds.forEach((id) => pendingSet.delete(id));
        logError("Error marking all as read:", error);
        return false;
    }
};
