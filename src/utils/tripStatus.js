/**
 * Shared trip status classification, date formatting, and section ordering helpers.
 * Buckets non-archived trips into: active, upcoming, completed.
 */

const ONE_DAY_MS = 24 * 60 * 60 * 1000;

export const getLocalTodayIso = () => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
};

const parseIsoUtcMs = (iso) => {
    if (!iso || typeof iso !== 'string') return null;
    const match = iso.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!match) return null;
    return Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
};

export const classifyTripStatus = (trip, todayIso = getLocalTodayIso()) => {
    if (trip?.isCompleted) return 'completed';
    if (trip?.startDate && trip.startDate > todayIso) return 'upcoming';
    return 'active';
};

export const formatTripDateRange = (startDate, endDate) => {
    if (!startDate) return 'Dates TBD';
    const startMs = parseIsoUtcMs(startDate);
    if (startMs === null) return 'Dates TBD';

    const startObj = new Date(startMs);
    const startYear = startObj.getUTCFullYear();
    const startFmt = startObj.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        timeZone: 'UTC'
    });

    if (!endDate) return startFmt;
    const endMs = parseIsoUtcMs(endDate);
    if (endMs === null || endMs === startMs) return startFmt;

    const endObj = new Date(endMs);
    const endYear = endObj.getUTCFullYear();
    const endFmt = endObj.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        ...(endYear !== startYear ? { year: 'numeric' } : {}),
        timeZone: 'UTC'
    });

    if (endYear !== startYear) {
        const startWithYear = startObj.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
            timeZone: 'UTC'
        });
        return `${startWithYear} – ${endFmt}`;
    }

    return `${startFmt} – ${endFmt}`;
};

export const getTripTimingMeta = (trip, status, todayIso = getLocalTodayIso()) => {
    const dateRange = formatTripDateRange(trip?.startDate, trip?.endDate);
    const todayMs = parseIsoUtcMs(todayIso);

    if (status === 'completed') {
        return { label: 'Completed', tone: 'muted', dateRange };
    }

    if (status === 'upcoming') {
        const startMs = parseIsoUtcMs(trip?.startDate);
        if (startMs !== null && todayMs !== null) {
            const daysAway = Math.round((startMs - todayMs) / ONE_DAY_MS);
            if (daysAway === 1) return { label: 'Tomorrow', tone: 'amber', dateRange };
            if (daysAway > 1) return { label: `In ${daysAway}d`, tone: 'navy', dateRange };
        }
        return { label: 'Upcoming', tone: 'navy', dateRange };
    }

    // Active
    if (trip?.endDate && trip.endDate < todayIso) {
        return { label: 'Wrap up', tone: 'amber', dateRange };
    }
    if (trip?.startDate) {
        return { label: 'Ongoing', tone: 'teal', dateRange };
    }
    return { label: 'Active', tone: 'teal', dateRange };
};

export const partitionTrips = (tripsList = [], todayIso = getLocalTodayIso()) => {
    const active = [];
    const upcoming = [];
    const completed = [];

    tripsList.forEach((trip) => {
        if (trip?.isArchived) return;
        const status = classifyTripStatus(trip, todayIso);
        if (status === 'completed') completed.push(trip);
        else if (status === 'upcoming') upcoming.push(trip);
        else active.push(trip);
    });

    active.sort((a, b) => (a.startDate || '9999-12-31').localeCompare(b.startDate || '9999-12-31'));
    upcoming.sort((a, b) => (a.startDate || '9999-12-31').localeCompare(b.startDate || '9999-12-31'));
    completed.sort((a, b) => {
        const keyA = a.endDate || a.startDate || '';
        const keyB = b.endDate || b.startDate || '';
        return keyB.localeCompare(keyA);
    });

    return { active, upcoming, completed };
};
