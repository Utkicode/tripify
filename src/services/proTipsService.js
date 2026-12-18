/**
 * Pro Tips API Service
 * Real-time AI-powered Tip of the Day & Pro Tips using Gemini (or optional backend proxy),
 * personalized to the user's saved preferences, active trips, and live weather context,
 * with daily caching and freemium usage limits.
 */

export const FREE_DAILY_AI_LIMIT = 3;
export const GEMINI_MODEL = 'gemini-3.5-flash-lite';
export const PRO_TIP_CATEGORIES = ['Money', 'Planning', 'Groups', 'On the Road'];

const QUOTA_STORAGE_PREFIX = 'travelcfo_protips_quota_v1_';
const CACHE_STORAGE_PREFIX = 'travelcfo_protips_cache_v1_';

const GEMINI_ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;

const PACE_LABELS = {
    RELAXED: 'Relaxed (1–2 stops/day)',
    MODERATE: 'Moderate (3–4 stops/day)',
    PACKED: 'Packed (see everything)'
};

const TRANSPORT_LABELS = {
    PUBLIC: 'Public transit (trains, metro, buses)',
    PRIVATE: 'Private / Taxi (cabs, rental car)',
    WALKING: 'Walking-heavy routes'
};

const PAYMENT_LABELS = {
    UPI: 'UPI',
    CREDIT: 'Credit Card',
    DEBIT: 'Debit Card',
    CASH: 'Cash'
};

export const getTodayDateKey = () => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
};

const getGeminiApiKey = () => (import.meta.env?.VITE_GEMINI_API_KEY || '').trim();
const getCustomApiUrl = () => (import.meta.env?.VITE_PRO_TIPS_API_URL || '').trim();

export const isProTipsApiConfigured = () => Boolean(getGeminiApiKey() || getCustomApiUrl());

/**
 * Simple deterministic string hash for cache invalidation when preferences or trips change.
 */
const hashString = (input) => {
    let hash = 5381;
    for (let i = 0; i < input.length; i += 1) {
        hash = ((hash << 5) + hash) ^ input.charCodeAt(i);
    }
    return (hash >>> 0).toString(36);
};

const getLocalQuota = (userId) => {
    if (!userId) return { date: getTodayDateKey(), count: 0 };
    try {
        const raw = localStorage.getItem(`${QUOTA_STORAGE_PREFIX}${userId}`);
        if (!raw) return { date: getTodayDateKey(), count: 0 };
        const parsed = JSON.parse(raw);
        if (parsed?.date !== getTodayDateKey()) {
            return { date: getTodayDateKey(), count: 0 };
        }
        return {
            date: parsed.date,
            count: Number.isFinite(Number(parsed.count)) ? Number(parsed.count) : 0
        };
    } catch {
        return { date: getTodayDateKey(), count: 0 };
    }
};

const saveLocalQuota = (userId, usage) => {
    if (!userId) return;
    try {
        localStorage.setItem(`${QUOTA_STORAGE_PREFIX}${userId}`, JSON.stringify(usage));
    } catch {
        // Ignore storage errors
    }
};

export const getQuotaStatus = (profile, userId) => {
    const today = getTodayDateKey();
    const remoteUsage = profile?.metadata?.proTipsUsage;
    const tier = remoteUsage?.tier === 'pro' ? 'pro' : 'free';
    const isPro = tier === 'pro';

    const remoteCount = remoteUsage?.date === today ? Number(remoteUsage.count || 0) : 0;
    const localCount = getLocalQuota(userId).count;
    const used = Math.max(remoteCount, localCount);

    const limit = isPro ? Infinity : FREE_DAILY_AI_LIMIT;
    const remaining = isPro ? Infinity : Math.max(0, FREE_DAILY_AI_LIMIT - used);

    return {
        tier,
        isPro,
        limit,
        used,
        remaining,
        isLimitReached: !isPro && remaining <= 0,
        date: today
    };
};

const recordAiGenerationUsage = async (userId, profile, updateProfile) => {
    const today = getTodayDateKey();
    const current = getQuotaStatus(profile, userId);
    const nextUsage = {
        tier: current.tier,
        date: today,
        count: current.used + 1,
        lastGeneratedAt: Date.now()
    };

    saveLocalQuota(userId, nextUsage);

    if (userId && typeof updateProfile === 'function') {
        try {
            await updateProfile({
                metadata: {
                    ...(profile?.metadata || {}),
                    proTipsUsage: nextUsage
                }
            });
        } catch (err) {
            console.warn('Could not sync Pro Tips quota to profile:', err);
        }
    }

    return nextUsage;
};

/**
 * Normalize user preferences + trips + weather into a clean context object.
 */
export const buildUserContext = ({
    profile,
    tripsList = [],
    selectedTripId = 'all',
    tripWeather = null,
    localWeather = null
}) => {
    const prefs = profile?.preferences || {};
    const behavior = profile?.behavior || {};

    const normalizedPrefs = {
        travelPace: prefs.travelPace || 'MODERATE',
        dayStartTime: prefs.dayStartTime || '09:00',
        transportPreference: prefs.transportPreference || 'PUBLIC',
        dietaryRestrictions: Array.isArray(prefs.dietaryRestrictions) ? prefs.dietaryRestrictions : [],
        defaultCurrency: behavior.defaultCurrency || 'INR',
        defaultPaymentMode: behavior.defaultPaymentMode || 'CREDIT',
        dailyBudgetSoftLimit: Number(behavior.dailyBudgetSoftLimit) || 0
    };

    const activeTrips = (tripsList || [])
        .filter((t) => !t.isArchived && !t.isCompleted)
        .map((t) => ({
            id: t.id,
            name: t.tripName || t.name || t.destination || 'Untitled Trip',
            destination: typeof t.destination === 'string'
                ? t.destination
                : (t.destination?.name || t.tripName || ''),
            startDate: t.startDate || '',
            endDate: t.endDate || '',
            budget: Number(t.budget) || 0,
            spent: Number(t.totalCost ?? t.spent) || 0,
            currency: t.currency || normalizedPrefs.defaultCurrency,
            travelerCount: Array.isArray(t.travelers) ? t.travelers.length : (Number(t.travelerCount) || 1),
            dayCount: Number(t.dayCount) || (Array.isArray(t.days) ? t.days.length : 0),
            isCompleted: false
        }))
        .sort((a, b) => (a.startDate || '9999-12-31').localeCompare(b.startDate || '9999-12-31'));

    const focusedTrip = selectedTripId && selectedTripId !== 'all'
        ? (activeTrips.find((t) => t.id === selectedTripId) || activeTrips[0] || null)
        : (activeTrips[0] || null);

    const tripsForPrompt = selectedTripId && selectedTripId !== 'all' && focusedTrip
        ? [focusedTrip]
        : activeTrips.slice(0, 4);

    const weatherSummary = {};
    if (tripWeather?.summary) {
        weatherSummary.destination = {
            label: tripWeather.summary.label,
            tempMin: tripWeather.summary.tempMin,
            tempMax: tripWeather.summary.tempMax,
            source: tripWeather.source
        };
    }
    if (localWeather) {
        weatherSummary.local = {
            temperature: localWeather.temperature,
            label: localWeather.label,
            uvIndex: localWeather.uvIndex
        };
    }

    const contextSignature = JSON.stringify({
        prefs: normalizedPrefs,
        selectedTripId: selectedTripId || 'all',
        trips: tripsForPrompt.map((t) => [t.id, t.destination, t.startDate, t.endDate, t.budget, t.spent, t.travelerCount])
    });

    return {
        today: getTodayDateKey(),
        preferences: normalizedPrefs,
        focusedTrip,
        trips: tripsForPrompt,
        totalTripsCount: activeTrips.length,
        weather: weatherSummary,
        contextHash: hashString(contextSignature)
    };
};

export const getCachedProTips = ({ userId, selectedTripId = 'all', contextHash }) => {
    if (!userId) return null;
    try {
        const key = `${CACHE_STORAGE_PREFIX}${userId}_${selectedTripId || 'all'}`;
        const raw = localStorage.getItem(key);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (parsed?.dateKey !== getTodayDateKey()) return null;
        if (contextHash && parsed?.contextHash !== contextHash) return null;
        return parsed;
    } catch {
        return null;
    }
};

export const getLatestTodayCachedProTips = (userId, selectedTripId = 'all') => {
    if (!userId) return null;
    try {
        const key = `${CACHE_STORAGE_PREFIX}${userId}_${selectedTripId || 'all'}`;
        const raw = localStorage.getItem(key);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (parsed?.dateKey !== getTodayDateKey()) return null;
        return parsed;
    } catch {
        return null;
    }
};

const saveCachedProTips = ({ userId, selectedTripId = 'all', payload }) => {
    if (!userId) return;
    try {
        const key = `${CACHE_STORAGE_PREFIX}${userId}_${selectedTripId || 'all'}`;
        localStorage.setItem(key, JSON.stringify(payload));
    } catch {
        // Ignore storage quota errors
    }
};

/**
 * Deterministic fallback tips using saved preferences + trips when API key is missing or offline.
 */
export const buildFallbackProTips = (context, reason = 'local_fallback') => {
    const { preferences, focusedTrip, trips, weather, today } = context;
    const dest = focusedTrip?.destination || focusedTrip?.name || null;
    const currency = focusedTrip?.currency || preferences.defaultCurrency || 'INR';
    const paceText = PACE_LABELS[preferences.travelPace] || preferences.travelPace;
    const transportText = TRANSPORT_LABELS[preferences.transportPreference] || preferences.transportPreference;

    const tipOfTheDay = focusedTrip
        ? {
            title: dest ? `Smart prep for ${dest} today` : `Plan around your ${preferences.dayStartTime} start`,
            tip: weather?.destination
                ? `With ${weather.destination.label.toLowerCase()} (${weather.destination.tempMin}°–${weather.destination.tempMax}°C) in ${dest} and your ${preferences.travelPace.toLowerCase()} pace starting at ${preferences.dayStartTime}, lock in your primary ${preferences.transportPreference === 'PUBLIC' ? 'transit route' : preferences.transportPreference === 'WALKING' ? 'walking loop' : 'cab pickup'} early and keep ${focusedTrip.budget > 0 ? `${currency} ${focusedTrip.budget.toLocaleString()} budget` : 'daily spend'} tracked in real time.`
                : `Your ${focusedTrip.name} trip (${focusedTrip.travelerCount} ${focusedTrip.travelerCount === 1 ? 'traveler' : 'travelers'}) fits a ${preferences.travelPace.toLowerCase()} pace starting at ${preferences.dayStartTime}. Pre-book high-demand tickets and log advance costs under Pre-Trip so daily burn stays accurate.`,
            category: weather?.destination ? 'On the Road' : 'Planning',
            reason: `Matched to ${focusedTrip.name} · ${preferences.travelPace.toLowerCase()} pace`,
            tripId: focusedTrip.id,
            tripName: focusedTrip.name,
            action: 'view_itinerary',
            ctaLabel: 'Open trip itinerary'
        }
        : {
            title: `Tailored for your ${preferences.travelPace.toLowerCase()} travel style`,
            tip: `You prefer starting days at ${preferences.dayStartTime} with ${transportText.toLowerCase()} and paying via ${PAYMENT_LABELS[preferences.defaultPaymentMode] || preferences.defaultPaymentMode}. Create your next trip with a destination and dates to unlock destination-specific daily tips.`,
            category: 'Planning',
            reason: `Based on saved profile preferences · ${today}`,
            tripId: null,
            tripName: null,
            action: 'none',
            ctaLabel: ''
        };

    const tips = [
        {
            id: 'fallback_money',
            category: 'Money',
            tag: preferences.dailyBudgetSoftLimit > 0 ? `Daily cap ${currency} ${preferences.dailyBudgetSoftLimit.toLocaleString()}` : `${currency} · ${PAYMENT_LABELS[preferences.defaultPaymentMode] || preferences.defaultPaymentMode}`,
            title: preferences.dailyBudgetSoftLimit > 0
                ? `Guard your ${currency} ${preferences.dailyBudgetSoftLimit.toLocaleString()} daily soft limit`
                : `Separate pre-trip bookings from daily ${currency} spend`,
            content: focusedTrip && focusedTrip.budget > 0
                ? `For ${focusedTrip.name}, ${focusedTrip.spent > 0 ? `you've logged ${currency} ${focusedTrip.spent.toLocaleString()} of ${currency} ${focusedTrip.budget.toLocaleString()}. ` : ''}Log ${PAYMENT_LABELS[preferences.defaultPaymentMode] || preferences.defaultPaymentMode} charges right at checkout so your daily burn rate stays honest.`
                : `Keep flights and stays in Pre-Trip estimates while logging real ${PAYMENT_LABELS[preferences.defaultPaymentMode] || preferences.defaultPaymentMode} payments as you go so your daily average isn't skewed.`
        },
        {
            id: 'fallback_planning',
            category: 'Planning',
            tag: paceText,
            title: `Build around a ${preferences.dayStartTime} start time`,
            content: dest
                ? `In ${dest}, schedule anchor sights right after ${preferences.dayStartTime} before midday crowds peak, and keep afternoons flexible to match your ${preferences.travelPace.toLowerCase()} pace.`
                : `Since you typically start at ${preferences.dayStartTime} with a ${preferences.travelPace.toLowerCase()} pace, cluster nearby pins on the Trip Map so you aren't backtracking across town.`
        },
        {
            id: 'fallback_groups',
            category: 'Groups',
            tag: focusedTrip ? `${focusedTrip.travelerCount} ${focusedTrip.travelerCount === 1 ? 'traveler' : 'travelers'}` : 'Group ready',
            title: focusedTrip && focusedTrip.travelerCount > 1
                ? `Keep ${focusedTrip.travelerCount} travelers synced on splits`
                : 'Collect traveler details before departure',
            content: focusedTrip && focusedTrip.travelerCount > 1
                ? `${focusedTrip.name} has ${focusedTrip.travelerCount} travelers. Log shared meals and rides once in Expenses and let Settlement Plan net balances at the end of the trip.`
                : 'Even on solo or duo trips, tagging payment modes and keeping digital receipts in one place makes post-trip expense review effortless.'
        },
        {
            id: 'fallback_road',
            category: 'On the Road',
            tag: preferences.transportPreference === 'PUBLIC' ? 'Transit' : preferences.transportPreference === 'WALKING' ? 'Walking' : 'Private Ride',
            title: preferences.transportPreference === 'PUBLIC'
                ? 'Check day passes & offline transit maps'
                : preferences.transportPreference === 'WALKING'
                    ? 'Pin walking clusters to save energy'
                    : 'Buffer pickup times during peak hours',
            content: dest
                ? `For ${dest}, match your ${transportText.toLowerCase()} preference by downloading offline maps on hotel Wi-Fi and checking local peak-hour congestion before leaving.`
                : `Match your ${transportText.toLowerCase()} preference by pinning key stops on the Map before leaving Wi-Fi and keeping one offline backup of bookings.`
        }
    ];

    if (trips.length > 1) {
        tips.push({
            id: 'fallback_multi_trip',
            category: 'Planning',
            tag: `${trips.length} active trips`,
            title: 'Keep upcoming trips cleanly separated',
            content: `You have ${trips.length} active trips (${trips.map(t => t.name).slice(0, 3).join(', ')}). Keep advance deposits tied to each specific trip so your dashboard overview stays accurate.`
        });
    }

    return {
        tipOfTheDay,
        proTips: tips,
        source: 'fallback',
        fallbackReason: reason,
        generatedAt: Date.now(),
        dateKey: today,
        contextHash: context.contextHash,
        contextSummary: {
            tripName: focusedTrip?.name || null,
            destination: dest,
            travelPace: preferences.travelPace,
            transportPreference: preferences.transportPreference,
            dayStartTime: preferences.dayStartTime
        }
    };
};

const RESPONSE_SCHEMA = {
    type: 'OBJECT',
    properties: {
        tipOfTheDay: {
            type: 'OBJECT',
            properties: {
                title: { type: 'STRING' },
                tip: { type: 'STRING' },
                category: { type: 'STRING', enum: ['Money', 'Planning', 'Groups', 'On the Road'] },
                reason: { type: 'STRING' },
                action: { type: 'STRING', enum: ['view_itinerary', 'view_expenses', 'none'] },
                ctaLabel: { type: 'STRING' }
            },
            required: ['title', 'tip', 'category', 'reason', 'action', 'ctaLabel']
        },
        proTips: {
            type: 'ARRAY',
            items: {
                type: 'OBJECT',
                properties: {
                    category: { type: 'STRING', enum: ['Money', 'Planning', 'Groups', 'On the Road'] },
                    tag: { type: 'STRING' },
                    title: { type: 'STRING' },
                    content: { type: 'STRING' }
                },
                required: ['category', 'tag', 'title', 'content']
            }
        }
    },
    required: ['tipOfTheDay', 'proTips']
};

const buildGeminiPrompt = (context) => {
    const { today, preferences, focusedTrip, trips, weather } = context;

    const prefsBlock = {
        travelPace: PACE_LABELS[preferences.travelPace] || preferences.travelPace,
        dayStartTime: preferences.dayStartTime,
        transportPreference: TRANSPORT_LABELS[preferences.transportPreference] || preferences.transportPreference,
        defaultCurrency: preferences.defaultCurrency,
        defaultPaymentMode: PAYMENT_LABELS[preferences.defaultPaymentMode] || preferences.defaultPaymentMode,
        dailyBudgetSoftLimit: preferences.dailyBudgetSoftLimit > 0
            ? `${preferences.defaultCurrency} ${preferences.dailyBudgetSoftLimit}`
            : 'Not set',
        dietaryRestrictions: preferences.dietaryRestrictions.length > 0
            ? preferences.dietaryRestrictions.join(', ')
            : 'None specified'
    };

    return [
        `You are TravelCFO's real-time travel & budgeting advisor. Today's date is ${today}.`,
        `Generate a personalized "Tip of the Day" and 4 to 5 practical, destination-aware "Pro Tips" tailored strictly to the user's saved preferences, active trips, and weather context below.`,
        ``,
        `USER SAVED PREFERENCES:`,
        JSON.stringify(prefsBlock, null, 2),
        ``,
        `USER TRIPS (${trips.length} active/upcoming):`,
        trips.length > 0 ? JSON.stringify(trips, null, 2) : 'No trips created yet — give practical onboarding & preference-aligned tips.',
        ``,
        `WEATHER CONTEXT:`,
        Object.keys(weather).length > 0 ? JSON.stringify(weather, null, 2) : 'No weather data fetched yet.',
        ``,
        `GUIDELINES:`,
        `- Make the Tip of the Day specific to today (${today}), their focused trip (${focusedTrip?.name || 'general planning'}), weather if present, and their saved preferences.`,
        `- Every Pro Tip must be concise, practical, and directly reference their destination, budget/currency (${preferences.defaultCurrency}), group size, pace, start time (${preferences.dayStartTime}), or transport style when available.`,
        `- Keep tip titles crisp (under 10 words) and tip content actionable (2-3 sentences max).`,
        `- Use exact categories from: Money, Planning, Groups, On the Road.`,
        `- Do not invent fake bookings or fake prices; give realistic, grounded advice.`
    ].join('\n');
};

const callGeminiForProTips = async (context) => {
    const customUrl = getCustomApiUrl();
    if (customUrl) {
        const res = await fetch(customUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ context })
        });
        if (!res.ok) {
            const errBody = await res.json().catch(() => ({}));
            throw new Error(errBody?.error || `Pro Tips API error (${res.status})`);
        }
        return res.json();
    }

    const apiKey = getGeminiApiKey();
    if (!apiKey) {
        throw new Error('MISSING_GEMINI_API_KEY');
    }

    const response = await fetch(GEMINI_ENDPOINT, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': apiKey
        },
        body: JSON.stringify({
            contents: [
                {
                    role: 'user',
                    parts: [{ text: buildGeminiPrompt(context) }]
                }
            ],
            generationConfig: {
                temperature: 0.6,
                maxOutputTokens: 2048,
                responseMimeType: 'application/json',
                responseSchema: RESPONSE_SCHEMA
            }
        })
    });

    if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        const msg = errData?.error?.message || `Gemini API failed with status ${response.status}`;
        throw new Error(msg);
    }

    const raw = await response.json();
    const text = raw?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) {
        throw new Error('Empty response from Gemini API');
    }

    const parsed = JSON.parse(text);
    if (!parsed?.tipOfTheDay || !Array.isArray(parsed?.proTips)) {
        throw new Error('Invalid structured Pro Tips response');
    }

    return parsed;
};

/**
 * Fetch personalized Pro Tips & Tip of the Day.
 * Uses daily cache by default so navigating between views doesn't consume freemium credits.
 * Set `forceRefresh: true` to explicitly generate fresh AI tips (consumes 1 daily credit).
 */
export const fetchPersonalizedProTips = async ({
    userId,
    profile,
    updateProfile,
    tripsList = [],
    selectedTripId = 'all',
    tripWeather = null,
    localWeather = null,
    forceRefresh = false
}) => {
    const context = buildUserContext({
        profile,
        tripsList,
        selectedTripId,
        tripWeather,
        localWeather
    });

    // 1. Serve from daily cache if valid and not forcing refresh
    if (!forceRefresh) {
        const cached = getCachedProTips({
            userId,
            selectedTripId,
            contextHash: context.contextHash
        });
        if (cached) {
            return {
                data: cached,
                quota: getQuotaStatus(profile, userId),
                fromCache: true
            };
        }
    }

    // 2. Check freemium quota before calling Gemini
    const quota = getQuotaStatus(profile, userId);
    if (quota.isLimitReached) {
        const staleToday = getLatestTodayCachedProTips(userId, selectedTripId);
        return {
            data: staleToday || buildFallbackProTips(context, 'quota_exceeded'),
            quota,
            fromCache: Boolean(staleToday),
            limitBlocked: true
        };
    }

    // 3. Check API configuration
    if (!isProTipsApiConfigured()) {
        return {
            data: buildFallbackProTips(context, 'missing_api_key'),
            quota,
            fromCache: false,
            needsApiKey: true
        };
    }

    // 4. Call real-time Pro Tips API (Gemini)
    try {
        const aiResult = await callGeminiForProTips(context);

        const normalizedPayload = {
            tipOfTheDay: {
                title: aiResult.tipOfTheDay.title,
                tip: aiResult.tipOfTheDay.tip,
                category: PRO_TIP_CATEGORIES.includes(aiResult.tipOfTheDay.category)
                    ? aiResult.tipOfTheDay.category
                    : 'Planning',
                reason: aiResult.tipOfTheDay.reason || `Tailored for ${context.focusedTrip?.name || 'your profile'}`,
                tripId: context.focusedTrip?.id || null,
                tripName: context.focusedTrip?.name || null,
                action: aiResult.tipOfTheDay.action || (context.focusedTrip ? 'view_itinerary' : 'none'),
                ctaLabel: aiResult.tipOfTheDay.ctaLabel || (context.focusedTrip ? 'Open trip' : '')
            },
            proTips: (aiResult.proTips || []).slice(0, 6).map((item, idx) => ({
                id: `ai_${context.today}_${idx}`,
                category: PRO_TIP_CATEGORIES.includes(item.category) ? item.category : 'Planning',
                tag: item.tag || 'AI Personalized',
                title: item.title,
                content: item.content
            })),
            source: 'gemini',
            model: GEMINI_MODEL,
            generatedAt: Date.now(),
            dateKey: context.today,
            contextHash: context.contextHash,
            contextSummary: {
                tripName: context.focusedTrip?.name || null,
                destination: context.focusedTrip?.destination || null,
                travelPace: context.preferences.travelPace,
                transportPreference: context.preferences.transportPreference,
                dayStartTime: context.preferences.dayStartTime
            }
        };

        saveCachedProTips({
            userId,
            selectedTripId,
            payload: normalizedPayload
        });

        await recordAiGenerationUsage(userId, profile, updateProfile);

        return {
            data: normalizedPayload,
            quota: getQuotaStatus(
                {
                    ...profile,
                    metadata: {
                        ...(profile?.metadata || {}),
                        proTipsUsage: {
                            ...(profile?.metadata?.proTipsUsage || {}),
                            ...getLocalQuota(userId)
                        }
                    }
                },
                userId
            ),
            fromCache: false
        };
    } catch (error) {
        console.error('[proTipsService] Gemini API failed, serving fallback:', error);
        const staleToday = getLatestTodayCachedProTips(userId, selectedTripId);
        return {
            data: staleToday || buildFallbackProTips(context, 'api_error'),
            quota: getQuotaStatus(profile, userId),
            fromCache: Boolean(staleToday),
            error: error?.message || 'Could not reach Gemini Pro Tips API right now.'
        };
    }
};
