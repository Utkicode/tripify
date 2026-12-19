import { initializeApp, getApps } from 'firebase/app';
import {
    getAuth,
    createUserWithEmailAndPassword,
    updateProfile as updateAuthProfile,
    signOut as firebaseSignOut,
} from 'firebase/auth';
import {
    collection,
    doc,
    getDoc,
    getDocs,
    setDoc,
    updateDoc,
    deleteDoc,
    addDoc,
    writeBatch,
    arrayRemove,
    query,
    where,
} from 'firebase/firestore';
import { db, firebaseConfig } from '../firebase';
import { appId } from '../constants';
import { suggestBugSeverity } from '../utils/bugSeverity';

const USERS_PATH = ['artifacts', appId, 'users'];
const TRIPS_PATH = ['artifacts', appId, 'trips'];
const FEEDBACK_PATH = ['feedback'];
const ADMINS_PATH = ['admin'];
const DEVELOPERS_PATH = ['developers'];
const BLOCKED_PATH = ['blockedUsers'];
const AUDIT_PATH = ['auditLogs'];

export { suggestBugSeverity };

/**
 * Normalize timestamps from Firestore Timestamp, number (ms), or ISO string into epoch ms.
 */
export const toMillis = (value) => {
    if (!value) return 0;
    if (typeof value === 'number') return value;
    if (typeof value === 'string') {
        const parsed = Date.parse(value);
        return Number.isNaN(parsed) ? 0 : parsed;
    }
    if (typeof value?.toMillis === 'function') return value.toMillis();
    if (typeof value?.seconds === 'number') return value.seconds * 1000;
    return 0;
};

/**
 * Safely parse a browser User-Agent string into a concise OS / Browser summary.
 */
export const parseUserAgent = (ua = '') => {
    if (!ua) return 'Unknown device';
    let os = 'Unknown OS';
    if (/iPhone|iPad|iPod/i.test(ua)) os = 'iOS';
    else if (/Android/i.test(ua)) os = 'Android';
    else if (/Mac OS X/i.test(ua)) os = 'macOS';
    else if (/Windows/i.test(ua)) os = 'Windows';
    else if (/Linux/i.test(ua)) os = 'Linux';

    let browser = 'Browser';
    if (/Edg\//i.test(ua)) browser = 'Edge';
    else if (/Chrome\//i.test(ua) && !/Edg\//i.test(ua)) browser = 'Chrome';
    else if (/Safari\//i.test(ua) && !/Chrome\//i.test(ua)) browser = 'Safari';
    else if (/Firefox\//i.test(ua)) browser = 'Firefox';

    return `${browser} · ${os}`;
};

/**
 * Escape a cell for safe CSV export (also guards against spreadsheet formula injection).
 */
const escapeCsvCell = (value) => {
    let str = value === null || value === undefined ? '' : String(value);
    if (/^[=+\-@\t\r]/.test(str)) {
        str = `'${str}`;
    }
    if (/[",\n\r]/.test(str)) {
        return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
};

export const exportToCSV = (rows, filename) => {
    if (!Array.isArray(rows) || rows.length === 0) return;
    const headers = Object.keys(rows[0]);
    const csvLines = [
        headers.map(escapeCsvCell).join(','),
        ...rows.map((row) => headers.map((h) => escapeCsvCell(row[h])).join(',')),
    ];
    const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
};

/**
 * Delete all documents in a subcollection using chunked batches (max 400 per batch).
 */
const deleteSubcollection = async (pathSegments) => {
    const colRef = collection(db, ...pathSegments);
    const snap = await getDocs(colRef);
    if (snap.empty) return 0;

    let deleted = 0;
    const docs = snap.docs;
    for (let i = 0; i < docs.length; i += 400) {
        const batch = writeBatch(db);
        docs.slice(i, i + 400).forEach((d) => batch.delete(d.ref));
        await batch.commit();
        deleted += Math.min(400, docs.length - i);
    }
    return deleted;
};

/**
 * Record an immutable admin audit log entry (best-effort so primary action isn't reverted).
 */
export const logAdminAction = async ({ adminUser, action, targetType, targetId, targetLabel, details = '' }) => {
    try {
        await addDoc(collection(db, ...AUDIT_PATH), {
            action,
            targetType,
            targetId: String(targetId || ''),
            targetLabel: String(targetLabel || ''),
            details: String(details || '').slice(0, 500),
            adminUid: adminUser?.uid || 'unknown',
            adminEmail: adminUser?.email || 'unknown',
            appId,
            timestamp: Date.now(),
        });
    } catch (err) {
        console.warn('Audit log write failed:', err);
    }
};

/**
 * Check if a signed-in Firebase user is an admin via custom claim OR `admin/{uid}` document.
 */
export const checkIsAdmin = async (authUser) => {
    if (!authUser) return { isAdmin: false, source: null };

    try {
        const tokenResult = await authUser.getIdTokenResult(true);
        if (tokenResult?.claims?.admin === true) {
            return { isAdmin: true, source: 'claim' };
        }
    } catch (err) {
        console.warn('Token claim check failed:', err);
    }

    try {
        const adminDoc = await getDoc(doc(db, ...ADMINS_PATH, authUser.uid));
        if (adminDoc.exists()) {
            const role = adminDoc.data()?.role;
            if (!role || role === 'admin') {
                return { isAdmin: true, source: 'firestore', role: 'admin' };
            }
        }
    } catch (err) {
        // Permission denied or missing doc means not admin (or rules not deployed yet)
        if (err?.code === 'permission-denied') {
            return { isAdmin: false, source: 'permission-denied', error: err.message };
        }
        console.warn('Admin doc check failed:', err);
    }

    return { isAdmin: false, source: null };
};

/**
 * Check if a signed-in Firebase user has developer access (or admin access).
 */
export const checkIsDeveloper = async (authUser) => {
    if (!authUser) return { isDeveloper: false, isAdmin: false, source: null };

    try {
        const tokenResult = await authUser.getIdTokenResult(true);
        if (tokenResult?.claims?.developer === true) {
            return { isDeveloper: true, isAdmin: Boolean(tokenResult?.claims?.admin), source: 'claim' };
        }
        if (tokenResult?.claims?.admin === true) {
            return { isDeveloper: true, isAdmin: true, source: 'admin-claim' };
        }
    } catch (err) {
        console.warn('Developer claim check failed:', err);
    }

    try {
        const devDoc = await getDoc(doc(db, ...DEVELOPERS_PATH, authUser.uid));
        if (devDoc.exists()) {
            return { isDeveloper: true, isAdmin: false, source: 'developer-doc' };
        }
    } catch (err) {
        if (err?.code !== 'permission-denied') {
            console.warn('Developer doc check failed:', err);
        }
    }

    // Admins can also view /developer
    const adminCheck = await checkIsAdmin(authUser);
    if (adminCheck.isAdmin) {
        return { isDeveloper: true, isAdmin: true, source: 'admin-doc' };
    }

    return { isDeveloper: false, isAdmin: false, source: null };
};

/**
 * Check whether the currently signed-in user is suspended/removed by an admin.
 */
export const checkUserBlocked = async (uid) => {
    if (!uid) return { blocked: false, reason: '' };
    try {
        const snap = await getDoc(doc(db, ...BLOCKED_PATH, uid));
        if (snap.exists()) {
            const data = snap.data();
            return {
                blocked: true,
                reason: data?.reason || 'This account has been suspended by an administrator.',
                blockedAt: toMillis(data?.blockedAt),
            };
        }
    } catch (err) {
        // Fail open on transient network/missing-rule errors so normal users aren't locked out
        if (err?.code !== 'permission-denied') {
            console.warn('Blocked user check skipped:', err);
        }
    }
    return { blocked: false, reason: '' };
};

/**
 * Normalize a feedback/bug report document (supports both new FeedbackModal and legacy payloads).
 */
const normalizeFeedbackDoc = (d) => {
    const data = d.data() || {};
    const title = data.title || (data.text ? data.text.slice(0, 72) : 'Untitled Report');
    const description = data.description || data.text || '';
    const category = data.category || (data.rating ? 'other' : 'bug');
    const timestamp = toMillis(data.timestamp || data.createdAt);
    const suggestion = suggestBugSeverity(title, description, category);
    const hasExplicitSeverity = typeof data.severity === 'string' && data.severity.length > 0;
    const severitySource = data.severitySource || (hasExplicitSeverity ? 'legacy' : 'unset');

    return {
        id: d.id,
        appId: data.appId || appId,
        title,
        description,
        category,
        severity: hasExplicitSeverity ? data.severity : suggestion.severity,
        severitySource,
        suggestedSeverity: suggestion.severity,
        suggestedSeverityReason: suggestion.reason,
        status: data.status || 'new',
        rating: typeof data.rating === 'number' ? data.rating : null,
        userEmail: data.userEmail || 'unknown',
        userId: data.userId || 'anonymous',
        userAgent: data.userAgent || '',
        adminNotes: data.adminNotes || '',
        developerNotes: data.developerNotes || '',
        assignedTo: data.assignedTo || '',
        assignedToName: data.assignedToName || '',
        assignedToEmail: data.assignedToEmail || '',
        assignedAt: toMillis(data.assignedAt),
        fixedAt: toMillis(data.fixedAt),
        timestamp,
        updatedAt: toMillis(data.updatedAt),
        updatedBy: data.updatedBy || '',
    };
};

/**
 * Normalize a user profile document from `artifacts/{appId}/users/{uid}`.
 */
const normalizeUserDoc = (d, blockedMap, devSet = new Set()) => {
    const data = d.data() || {};
    const blocked = blockedMap.get(d.id);
    const displayName =
        data.identity?.displayName ||
        data.displayName ||
        data.name ||
        'Unnamed Traveler';
    const email = data.identity?.email || data.email || '';
    const createdAt = toMillis(data.metadata?.createdAt || data.createdAt || data.updatedAt);
    const updatedAt = toMillis(data.updatedAt || data.metadata?.updatedAt);
    const completenessScore =
        typeof data.metadata?.completenessScore === 'number'
            ? data.metadata.completenessScore
            : typeof data.completenessScore === 'number'
                ? data.completenessScore
                : 0;
    const role =
        data.role === 'admin'
            ? 'admin'
            : (devSet.has(d.id) || data.role === 'developer')
                ? 'developer'
                : 'user';

    return {
        uid: d.id,
        displayName,
        email,
        role,
        phoneNumber: data.identity?.phoneNumber || '',
        homeCity: data.identity?.homeCity || '',
        bio: data.identity?.bio || '',
        photoURL: data.identity?.photoURL || data.photoURL || null,
        upiId: data.identity?.upiId || '',
        travelPace: data.preferences?.travelPace || 'UNSET',
        dayStartTime: data.preferences?.dayStartTime || '',
        transportPreference: data.preferences?.transportPreference || 'UNSET',
        dietaryRestrictions: Array.isArray(data.preferences?.dietaryRestrictions)
            ? data.preferences.dietaryRestrictions
            : [],
        defaultCurrency: data.behavior?.defaultCurrency || 'INR',
        defaultPaymentMode: data.behavior?.defaultPaymentMode || 'UNSET',
        dailyBudgetSoftLimit: Number(data.behavior?.dailyBudgetSoftLimit) || 0,
        completenessScore,
        isProfileComplete: Boolean(data.isProfileComplete || completenessScore > 0.3),
        proTipsUsage: data.metadata?.proTipsUsage || null,
        createdAt,
        updatedAt,
        isBlocked: Boolean(blocked),
        blockedReason: blocked?.reason || '',
        blockedAt: blocked ? toMillis(blocked.blockedAt) : 0,
        status: blocked ? 'suspended' : (data.status || 'active'),
        raw: data,
    };
};

/**
 * Normalize a trip document from `artifacts/{appId}/trips/{tripId}`.
 */
const normalizeTripDoc = (d) => {
    const data = d.data() || {};
    const destination =
        typeof data.destination === 'string'
            ? data.destination
            : data.destination?.name || 'Unspecified';
    const budget = Number(data.budget) || 0;
    const spent = Number(data.totalCost) || 0;
    return {
        id: d.id,
        tripName: data.tripName || data.name || 'Untitled Trip',
        destination,
        ownerId: data.ownerId || '',
        collaborators: Array.isArray(data.collaborators) ? data.collaborators : [],
        travelerCount: Number(data.travelerCount) || (Array.isArray(data.travelers) ? data.travelers.length : 1),
        dayCount: Number(data.dayCount) || (Array.isArray(data.days) ? data.days.length : 0),
        startDate: data.startDate || '',
        endDate: data.endDate || '',
        budget,
        spent,
        currency: data.currency || 'INR',
        isCompleted: Boolean(data.isCompleted),
        createdAt: toMillis(data.createdAt),
        updatedAt: toMillis(data.updatedAt),
    };
};

/**
 * Fetch all admin dashboard datasets in parallel with graceful partial error reporting.
 */
export const fetchAdminDashboardData = async () => {
    const [usersRes, tripsRes, feedbackRes, blockedRes, auditRes, devsRes] = await Promise.allSettled([
        getDocs(collection(db, ...USERS_PATH)),
        getDocs(collection(db, ...TRIPS_PATH)),
        getDocs(collection(db, ...FEEDBACK_PATH)),
        getDocs(collection(db, ...BLOCKED_PATH)),
        getDocs(collection(db, ...AUDIT_PATH)),
        getDocs(collection(db, ...DEVELOPERS_PATH)),
    ]);

    const errors = [];

    const blockedMap = new Map();
    if (blockedRes.status === 'fulfilled') {
        blockedRes.value.docs.forEach((d) => blockedMap.set(d.id, d.data() || {}));
    } else {
        errors.push({ section: 'blockedUsers', message: blockedRes.reason?.message || 'Unable to load blocked users' });
    }

    const devMap = new Map();
    if (devsRes.status === 'fulfilled') {
        devsRes.value.docs.forEach((d) => devMap.set(d.id, d.data() || {}));
    } else {
        errors.push({ section: 'developers', message: devsRes.reason?.message || 'Unable to load developers' });
    }
    const devSet = new Set(devMap.keys());

    const users =
        usersRes.status === 'fulfilled'
            ? usersRes.value.docs
                  .map((d) => normalizeUserDoc(d, blockedMap, devSet))
                  .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
            : [];
    if (usersRes.status === 'rejected') {
        errors.push({ section: 'users', message: usersRes.reason?.message || 'Unable to load users' });
    }

    // Build merged developers list (works even if a dev has no consumer profile doc)
    const userByUid = new Map(users.map((u) => [u.uid, u]));
    const developers = [];
    devMap.forEach((data, uid) => {
        const u = userByUid.get(uid);
        if (u?.isBlocked) return;
        developers.push({
            uid,
            displayName: data.displayName || u?.displayName || data.email || 'Developer',
            email: data.email || u?.email || '',
        });
    });
    developers.sort((a, b) => a.displayName.localeCompare(b.displayName));

    const trips =
        tripsRes.status === 'fulfilled'
            ? tripsRes.value.docs
                  .map(normalizeTripDoc)
                  .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
            : [];
    if (tripsRes.status === 'rejected') {
        errors.push({ section: 'trips', message: tripsRes.reason?.message || 'Unable to load trips' });
    }

    const feedback =
        feedbackRes.status === 'fulfilled'
            ? feedbackRes.value.docs
                  .map(normalizeFeedbackDoc)
                  .sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0))
            : [];
    if (feedbackRes.status === 'rejected') {
        errors.push({ section: 'feedback', message: feedbackRes.reason?.message || 'Unable to load bug reports' });
    }

    const auditLogs =
        auditRes.status === 'fulfilled'
            ? auditRes.value.docs
                  .map((d) => ({ id: d.id, ...(d.data() || {}) }))
                  .sort((a, b) => toMillis(b.timestamp) - toMillis(a.timestamp))
            : [];
    if (auditRes.status === 'rejected') {
        errors.push({ section: 'auditLogs', message: auditRes.reason?.message || 'Unable to load audit logs' });
    }

    // Add blocked tombstones for users whose profile doc was already deleted
    const existingUids = new Set(users.map((u) => u.uid));
    const removedUsers = [];
    blockedMap.forEach((data, uid) => {
        if (!existingUids.has(uid) && data.removed) {
            removedUsers.push({
                uid,
                email: data.email || '',
                displayName: data.displayName || 'Deleted User',
                reason: data.reason || 'Removed by admin',
                blockedAt: toMillis(data.blockedAt),
            });
        }
    });

    return {
        users,
        developers,
        removedUsers,
        trips,
        feedback,
        auditLogs,
        errors,
        loadedAt: Date.now(),
    };
};

/**
 * Fetch bugs assigned to a specific developer (matches Firestore rule `assignedTo == uid`).
 */
export const fetchDeveloperAssignedBugs = async (devUid) => {
    if (!devUid) return [];
    const q = query(collection(db, ...FEEDBACK_PATH), where('assignedTo', '==', devUid));
    const snap = await getDocs(q);
    return snap.docs
        .map(normalizeFeedbackDoc)
        .sort((a, b) => (b.assignedAt || b.timestamp || 0) - (a.assignedAt || a.timestamp || 0));
};

/**
 * Update a bug's status & developer notes as an assigned developer.
 */
export const updateBugAsDeveloper = async (bug, { status, developerNotes }, devUser) => {
    const allowed = ['new', 'in_progress', 'fixed', 'dismissed'];
    if (!allowed.includes(status)) {
        throw new Error('Invalid status for developer update.');
    }

    const now = Date.now();
    const payload = {
        status,
        developerNotes: String(developerNotes || '').slice(0, 2000),
        updatedAt: now,
        updatedBy: devUser?.email || devUser?.uid || 'developer',
        ...(status === 'fixed' ? { fixedAt: now } : {}),
    };

    await updateDoc(doc(db, ...FEEDBACK_PATH, bug.id), payload);

    await logAdminAction({
        adminUser: devUser,
        action: 'feedback.dev_updated',
        targetType: 'feedback',
        targetId: bug.id,
        targetLabel: bug.title,
        details: `status: ${status}${developerNotes ? `, notes: ${String(developerNotes).slice(0, 120)}` : ''}`,
    });
};

/**
 * Create a new Firebase Auth + Firestore user from the Admin Portal without signing out the admin.
 * Uses a secondary named Firebase app instance.
 */
export const createUserAsAdmin = async ({ displayName, email, password, role = 'user' }, adminUser) => {
    const cleanName = String(displayName || '').trim();
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanPassword = String(password || '');

    if (!cleanName) throw new Error('Full name is required.');
    if (!cleanEmail) throw new Error('Email address is required.');
    if (cleanPassword.length < 8) throw new Error('Password must be at least 8 characters.');
    if (!['user', 'developer'].includes(role)) throw new Error('Role must be user or developer.');

    const secondaryName = 'admin-user-creator';
    const existing = getApps().find((a) => a.name === secondaryName);
    const secondaryApp = existing || initializeApp(firebaseConfig, secondaryName);
    const secondaryAuth = getAuth(secondaryApp);

    let newUid = '';
    try {
        const cred = await createUserWithEmailAndPassword(secondaryAuth, cleanEmail, cleanPassword);
        newUid = cred.user.uid;
        await updateAuthProfile(cred.user, { displayName: cleanName });
    } finally {
        await firebaseSignOut(secondaryAuth).catch(() => {});
    }

    const now = Date.now();
    // Create Firestore user profile using primary (admin) Firestore session
    await setDoc(doc(db, ...USERS_PATH, newUid), {
        identity: {
            displayName: cleanName,
            email: cleanEmail,
            phoneNumber: '',
            bio: '',
            photoURL: null,
        },
        preferences: {
            travelPace: 'MODERATE',
            dayStartTime: '09:00',
            transportPreference: 'PUBLIC',
            dietaryRestrictions: [],
        },
        behavior: {
            defaultCurrency: 'INR',
            defaultPaymentMode: 'CREDIT',
            dailyBudgetSoftLimit: 0,
            receiptAutoLink: true,
        },
        metadata: {
            createdAt: now,
            version: 1,
            completenessScore: 0.5,
        },
        displayName: cleanName,
        email: cleanEmail,
        role,
        status: 'active',
        isProfileComplete: true,
        createdBy: adminUser?.email || adminUser?.uid || 'admin',
        updatedAt: now,
    });

    if (role === 'developer') {
        await setDoc(doc(db, ...DEVELOPERS_PATH, newUid), {
            uid: newUid,
            displayName: cleanName,
            email: cleanEmail,
            role: 'developer',
            createdAt: now,
            createdBy: adminUser?.email || adminUser?.uid || 'admin',
        });
    }

    await logAdminAction({
        adminUser,
        action: 'user.created',
        targetType: 'user',
        targetId: newUid,
        targetLabel: cleanEmail,
        details: `Created with role: ${role} (${cleanName})`,
    });

    return { uid: newUid, displayName: cleanName, email: cleanEmail, role };
};

/**
 * Update a user's profile details from the Admin Portal.
 * Note: Login email is kept read-only because changing Firebase Auth email requires Admin SDK.
 */
export const updateUserDetailsAsAdmin = async (targetUser, fields, adminUser) => {
    if (!targetUser?.uid) throw new Error('Invalid user.');

    const cleanName = String(fields.displayName || '').trim();
    if (!cleanName) throw new Error('Display name is required.');

    const budgetLimit = Math.max(0, Number(fields.dailyBudgetSoftLimit) || 0);
    const now = Date.now();

    const payload = {
        displayName: cleanName,
        'identity.displayName': cleanName,
        'identity.phoneNumber': String(fields.phoneNumber || '').trim(),
        'identity.homeCity': String(fields.homeCity || '').trim(),
        'identity.upiId': String(fields.upiId || '').trim(),
        'identity.bio': String(fields.bio || '').trim(),
        'behavior.defaultCurrency': String(fields.defaultCurrency || 'INR').trim().toUpperCase(),
        'behavior.defaultPaymentMode': String(fields.defaultPaymentMode || 'CREDIT').trim(),
        'behavior.dailyBudgetSoftLimit': budgetLimit,
        'preferences.travelPace': String(fields.travelPace || 'MODERATE').trim(),
        'preferences.transportPreference': String(fields.transportPreference || 'PUBLIC').trim(),
        updatedAt: now,
    };

    await updateDoc(doc(db, ...USERS_PATH, targetUser.uid), payload);

    // Keep developer directory display name in sync
    if (targetUser.role === 'developer') {
        await updateDoc(doc(db, ...DEVELOPERS_PATH, targetUser.uid), {
            displayName: cleanName,
        }).catch(() => {});
    }

    await logAdminAction({
        adminUser,
        action: 'user.updated',
        targetType: 'user',
        targetId: targetUser.uid,
        targetLabel: targetUser.email || cleanName || targetUser.uid,
        details: `Updated profile details (${cleanName}, ${payload['behavior.defaultCurrency']})`,
    });
};

/**
 * Promote or demote an existing user between 'user' and 'developer'.
 */
export const setUserRole = async (targetUser, newRole, adminUser) => {
    if (!targetUser?.uid) throw new Error('Invalid user.');
    if (!['user', 'developer'].includes(newRole)) throw new Error('Invalid role.');

    const devRef = doc(db, ...DEVELOPERS_PATH, targetUser.uid);
    const userRef = doc(db, ...USERS_PATH, targetUser.uid);

    if (newRole === 'developer') {
        await setDoc(devRef, {
            uid: targetUser.uid,
            displayName: targetUser.displayName || '',
            email: targetUser.email || '',
            role: 'developer',
            createdAt: Date.now(),
            createdBy: adminUser?.email || adminUser?.uid || 'admin',
        });
    } else {
        await deleteDoc(devRef).catch(() => {});
    }

    await updateDoc(userRef, { role: newRole, updatedAt: Date.now() }).catch(() => {});

    await logAdminAction({
        adminUser,
        action: 'user.role_updated',
        targetType: 'user',
        targetId: targetUser.uid,
        targetLabel: targetUser.email || targetUser.displayName || targetUser.uid,
        details: `Role changed to: ${newRole}`,
    });
};

/**
 * Update a bug report / feedback item's status, severity, or PM notes.
 */
export const updateFeedbackItem = async (feedbackItem, updates, adminUser) => {
    const ref = doc(db, ...FEEDBACK_PATH, feedbackItem.id);
    const payload = {
        ...updates,
        updatedAt: Date.now(),
        updatedBy: adminUser?.email || adminUser?.uid || 'admin',
    };
    await updateDoc(ref, payload);

    await logAdminAction({
        adminUser,
        action: 'feedback.updated',
        targetType: 'feedback',
        targetId: feedbackItem.id,
        targetLabel: feedbackItem.title,
        details: Object.entries(updates)
            .map(([k, v]) => `${k}: ${String(v).slice(0, 80)}`)
            .join(', '),
    });
};

/**
 * Delete a bug report / feedback item permanently.
 */
export const deleteFeedbackItem = async (feedbackItem, adminUser) => {
    await deleteDoc(doc(db, ...FEEDBACK_PATH, feedbackItem.id));
    await logAdminAction({
        adminUser,
        action: 'feedback.deleted',
        targetType: 'feedback',
        targetId: feedbackItem.id,
        targetLabel: feedbackItem.title,
        details: `Reporter: ${feedbackItem.userEmail || feedbackItem.userId}`,
    });
};

/**
 * Suspend or restore a user account via `blockedUsers/{uid}`.
 */
export const setUserSuspended = async (targetUser, suspend, reason, adminUser) => {
    if (!targetUser?.uid) throw new Error('Invalid user.');
    if (targetUser.uid === adminUser?.uid) {
        throw new Error('You cannot suspend your own admin account.');
    }

    const blockedRef = doc(db, ...BLOCKED_PATH, targetUser.uid);
    const userRef = doc(db, ...USERS_PATH, targetUser.uid);

    if (suspend) {
        await setDoc(blockedRef, {
            uid: targetUser.uid,
            email: targetUser.email || '',
            displayName: targetUser.displayName || '',
            reason: reason?.trim() || 'Suspended by administrator',
            blockedAt: Date.now(),
            blockedBy: adminUser?.email || adminUser?.uid || 'admin',
            removed: false,
        });
        await updateDoc(userRef, { status: 'suspended', updatedAt: Date.now() }).catch(() => {});
    } else {
        await deleteDoc(blockedRef);
        await updateDoc(userRef, { status: 'active', updatedAt: Date.now() }).catch(() => {});
    }

    await logAdminAction({
        adminUser,
        action: suspend ? 'user.suspended' : 'user.restored',
        targetType: 'user',
        targetId: targetUser.uid,
        targetLabel: targetUser.email || targetUser.displayName || targetUser.uid,
        details: suspend ? (reason?.trim() || 'No reason provided') : 'Access restored',
    });
};

/**
 * Delete a single trip and all of its subcollections (days, activities, expenses).
 */
export const deleteTripAsAdmin = async (trip, adminUser) => {
    if (!trip?.id) throw new Error('Invalid trip.');
    await Promise.all([
        deleteSubcollection([...TRIPS_PATH, trip.id, 'days']),
        deleteSubcollection([...TRIPS_PATH, trip.id, 'activities']),
        deleteSubcollection([...TRIPS_PATH, trip.id, 'expenses']),
    ]);
    await deleteDoc(doc(db, ...TRIPS_PATH, trip.id));

    await logAdminAction({
        adminUser,
        action: 'trip.deleted',
        targetType: 'trip',
        targetId: trip.id,
        targetLabel: trip.tripName || trip.destination || trip.id,
        details: `Owner UID: ${trip.ownerId}`,
    });
};

/**
 * Delete a user's Firestore profile, notifications, and optionally owned trips.
 * Also writes a tombstone in `blockedUsers/{uid}` because client SDK cannot delete Firebase Auth users directly.
 */
export const deleteUserDataAsAdmin = async (targetUser, allTrips, { deleteOwnedTrips = true } = {}, adminUser) => {
    if (!targetUser?.uid) throw new Error('Invalid user.');
    if (targetUser.uid === adminUser?.uid) {
        throw new Error('You cannot delete your own admin account.');
    }

    const uid = targetUser.uid;
    let deletedTripsCount = 0;
    let detachedTripsCount = 0;

    // 1. Delete user's notifications subcollection
    await deleteSubcollection([...USERS_PATH, uid, 'notifications']);

    // 2. Handle trips owned by or shared with this user
    const ownedTrips = (allTrips || []).filter((t) => t.ownerId === uid);
    const sharedTrips = (allTrips || []).filter(
        (t) => t.ownerId !== uid && Array.isArray(t.collaborators) && t.collaborators.includes(uid)
    );

    if (deleteOwnedTrips) {
        for (const trip of ownedTrips) {
            await Promise.all([
                deleteSubcollection([...TRIPS_PATH, trip.id, 'days']),
                deleteSubcollection([...TRIPS_PATH, trip.id, 'activities']),
                deleteSubcollection([...TRIPS_PATH, trip.id, 'expenses']),
            ]);
            await deleteDoc(doc(db, ...TRIPS_PATH, trip.id));
            deletedTripsCount += 1;
        }
    }

    for (const trip of sharedTrips) {
        await updateDoc(doc(db, ...TRIPS_PATH, trip.id), {
            collaborators: arrayRemove(uid),
        }).catch(() => {});
        detachedTripsCount += 1;
    }

    // 3. Delete profile document & developer entry if present
    await deleteDoc(doc(db, ...USERS_PATH, uid));
    await deleteDoc(doc(db, ...DEVELOPERS_PATH, uid)).catch(() => {});

    // 4. Write blocked tombstone so Auth credentials cannot re-enter the app until deleted in Firebase Console
    await setDoc(doc(db, ...BLOCKED_PATH, uid), {
        uid,
        email: targetUser.email || '',
        displayName: targetUser.displayName || '',
        reason: 'This account has been deleted by an administrator.',
        blockedAt: Date.now(),
        blockedBy: adminUser?.email || adminUser?.uid || 'admin',
        removed: true,
    });

    await logAdminAction({
        adminUser,
        action: 'user.deleted',
        targetType: 'user',
        targetId: uid,
        targetLabel: targetUser.email || targetUser.displayName || uid,
        details: `Deleted ${deletedTripsCount} owned trips, detached from ${detachedTripsCount} shared trips. Tombstone added.`,
    });

    return { deletedTripsCount, detachedTripsCount };
};
