import { fetchWeatherApi } from 'openmeteo';

const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';
const ARCHIVE_URL = 'https://archive-api.open-meteo.com/v1/archive';

const HOME_LOCATION_KEY = 'tripify_home_location_v1';
const GEO_CACHE_PREFIX = 'tripify_geo_v1_';
const WEATHER_CACHE_PREFIX = 'tripify_weather_v1_';

const CURRENT_TTL_MS = 30 * 60 * 1000; // 30 minutes
const TRIP_WEATHER_TTL_MS = 3 * 60 * 60 * 1000; // 3 hours
const GEO_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

const readCache = (key, maxAgeMs) => {
    try {
        const raw = localStorage.getItem(key);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (!parsed || (maxAgeMs && Date.now() - parsed.cachedAt > maxAgeMs)) {
            localStorage.removeItem(key);
            return null;
        }
        return parsed.data;
    } catch {
        return null;
    }
};

const writeCache = (key, data) => {
    try {
        localStorage.setItem(key, JSON.stringify({ cachedAt: Date.now(), data }));
    } catch {
        // Ignore storage quota errors
    }
};

export const cleanDestinationQuery = (raw) =>
    String(raw || '')
        .replace(/\s*\([^)]*\)\s*$/, '')
        .trim();

export const getSavedHomeLocation = () => {
    try {
        const raw = localStorage.getItem(HOME_LOCATION_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (Number.isFinite(Number(parsed?.lat)) && Number.isFinite(Number(parsed?.lon))) {
            return {
                lat: Number(parsed.lat),
                lon: Number(parsed.lon),
                label: parsed.label || 'Local'
            };
        }
        return null;
    } catch {
        return null;
    }
};

export const saveHomeLocation = ({ lat, lon, label }) => {
    const payload = {
        lat: Number(lat),
        lon: Number(lon),
        label: label || 'Local'
    };
    try {
        localStorage.setItem(HOME_LOCATION_KEY, JSON.stringify(payload));
    } catch {
        // Ignore storage errors
    }
    return payload;
};

export const clearHomeLocation = () => {
    try {
        localStorage.removeItem(HOME_LOCATION_KEY);
    } catch {
        // Ignore storage errors
    }
};

export const requestBrowserLocation = () =>
    new Promise((resolve, reject) => {
        if (typeof navigator === 'undefined' || !navigator.geolocation) {
            reject(new Error('Geolocation is not supported in this browser.'));
            return;
        }
        navigator.geolocation.getCurrentPosition(
            (pos) => {
                resolve({
                    lat: pos.coords.latitude,
                    lon: pos.coords.longitude,
                    label: 'Current Location'
                });
            },
            (err) => {
                reject(new Error(err?.message || 'Location permission denied.'));
            },
            { enableHighAccuracy: false, timeout: 8000, maximumAge: 10 * 60 * 1000 }
        );
    });

/**
 * Geocode a city/destination string via Photon with Nominatim fallback.
 */
export const geocodeLocation = async (queryText) => {
    const cleaned = cleanDestinationQuery(queryText);
    if (!cleaned) return null;

    const cacheKey = `${GEO_CACHE_PREFIX}${cleaned.toLowerCase()}`;
    const cached = readCache(cacheKey, GEO_TTL_MS);
    if (cached) return cached;

    try {
        const res = await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(cleaned)}&limit=1`);
        if (res.ok) {
            const data = await res.json();
            const feature = data?.features?.[0];
            if (feature?.geometry?.coordinates) {
                const [lon, lat] = feature.geometry.coordinates;
                const props = feature.properties || {};
                const label = props.name || props.city || props.town || props.state || cleaned;
                if (Number.isFinite(Number(lat)) && Number.isFinite(Number(lon))) {
                    const result = { lat: Number(lat), lon: Number(lon), label };
                    writeCache(cacheKey, result);
                    return result;
                }
            }
        }
    } catch {
        // Fall through to Nominatim
    }

    try {
        const res = await fetch(
            `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(cleaned)}&limit=1`
        );
        if (res.ok) {
            const results = await res.json();
            const first = Array.isArray(results) ? results[0] : null;
            if (first) {
                const lat = Number(first.lat);
                const lon = Number(first.lon);
                if (Number.isFinite(lat) && Number.isFinite(lon)) {
                    const result = {
                        lat,
                        lon,
                        label: first.name || cleaned.split(',')[0].trim()
                    };
                    writeCache(cacheKey, result);
                    return result;
                }
            }
        }
    } catch {
        // Both geocoders failed
    }

    return null;
};

/**
 * Map WMO weather code into display label and icon kind.
 */
export const getWeatherInfo = (code, isDay = 1) => {
    const c = Number(code);
    if (c === 0) return { label: isDay ? 'Clear' : 'Clear Night', kind: isDay ? 'sun' : 'moon' };
    if (c === 1 || c === 2) return { label: 'Partly Cloudy', kind: 'partly-cloudy' };
    if (c === 3) return { label: 'Overcast', kind: 'cloud' };
    if (c === 45 || c === 48) return { label: 'Foggy', kind: 'fog' };
    if ((c >= 51 && c <= 67) || (c >= 80 && c <= 82)) return { label: 'Rain', kind: 'rain' };
    if ((c >= 71 && c <= 77) || c === 85 || c === 86) return { label: 'Snow', kind: 'snow' };
    if (c >= 95) return { label: 'Storm', kind: 'storm' };
    return { label: 'Mild', kind: isDay ? 'partly-cloudy' : 'moon' };
};

export const getUvRisk = (uv) => {
    if (!Number.isFinite(uv)) return null;
    if (uv >= 8) return { level: 'Very High', isHigh: true };
    if (uv >= 6) return { level: 'High', isHigh: true };
    if (uv >= 3) return { level: 'Moderate', isHigh: false };
    return { level: 'Low', isHigh: false };
};

/**
 * Fetch current weather + UV index for a coordinate pair using openmeteo SDK (with JSON fallback).
 */
export const fetchCurrentWeather = async (lat, lon) => {
    if (!Number.isFinite(Number(lat)) || !Number.isFinite(Number(lon))) return null;

    const rLat = Number(lat).toFixed(2);
    const rLon = Number(lon).toFixed(2);
    const cacheKey = `${WEATHER_CACHE_PREFIX}curr_${rLat}_${rLon}`;
    const cached = readCache(cacheKey, CURRENT_TTL_MS);
    if (cached) return cached;

    const currentVars = [
        'is_day',
        'snowfall',
        'rain',
        'precipitation',
        'temperature_2m',
        'relative_humidity_2m',
        'weather_code'
    ];

    let result = null;

    try {
        const responses = await fetchWeatherApi(FORECAST_URL, {
            latitude: Number(lat),
            longitude: Number(lon),
            current: currentVars,
            hourly: ['uv_index'],
            forecast_days: 1,
            timezone: 'auto'
        });
        const response = responses?.[0];
        const current = response?.current();
        if (current) {
            const isDay = current.variables(0)?.value() ?? 1;
            const snowfall = current.variables(1)?.value() ?? 0;
            const rain = current.variables(2)?.value() ?? 0;
            const precipitation = current.variables(3)?.value() ?? 0;
            const temperature = current.variables(4)?.value();
            const humidity = current.variables(5)?.value();
            const weatherCode = current.variables(6)?.value();

            let uvIndex = null;
            const hourly = response.hourly();
            if (hourly) {
                const hStart = Number(hourly.time());
                const hInterval = hourly.interval() || 3600;
                const uvArr = hourly.variables(0)?.valuesArray() || [];
                const idx = Math.max(
                    0,
                    Math.min(uvArr.length - 1, Math.floor((Number(current.time()) - hStart) / hInterval))
                );
                if (Number.isFinite(uvArr[idx])) {
                    uvIndex = Math.round(uvArr[idx] * 10) / 10;
                }
            }

            if (Number.isFinite(temperature)) {
                const info = getWeatherInfo(weatherCode, isDay);
                result = {
                    temperature: Math.round(temperature),
                    uvIndex,
                    isDay: Boolean(isDay),
                    snowfall: Number(snowfall) || 0,
                    rain: Number(rain) || 0,
                    precipitation: Number(precipitation) || 0,
                    humidity: Number.isFinite(humidity) ? Math.round(humidity) : null,
                    weatherCode: Number.isFinite(weatherCode) ? weatherCode : null,
                    label: info.label,
                    kind: info.kind,
                    fetchedAt: Date.now()
                };
            }
        }
    } catch (err) {
        console.warn('Open-Meteo SDK current weather failed, falling back to JSON:', err);
    }

    if (!result) {
        const qs = new URLSearchParams({
            latitude: String(Number(lat)),
            longitude: String(Number(lon)),
            current: currentVars.join(','),
            hourly: 'uv_index',
            forecast_days: '1',
            timezone: 'auto'
        });
        const res = await fetch(`${FORECAST_URL}?${qs.toString()}`);
        if (!res.ok) throw new Error(`Weather request failed (${res.status})`);
        const json = await res.json();
        const curr = json?.current;
        if (!curr || !Number.isFinite(curr.temperature_2m)) return null;

        let uvIndex = null;
        const hourlyTimes = json?.hourly?.time;
        const hourlyUv = json?.hourly?.uv_index;
        if (Array.isArray(hourlyTimes) && Array.isArray(hourlyUv) && curr.time) {
            const hourPrefix = String(curr.time).slice(0, 13);
            const idx = hourlyTimes.findIndex(t => String(t).startsWith(hourPrefix));
            const rawUv = idx >= 0 ? hourlyUv[idx] : hourlyUv[0];
            if (Number.isFinite(rawUv)) uvIndex = Math.round(rawUv * 10) / 10;
        }

        const isDay = curr.is_day ?? 1;
        const info = getWeatherInfo(curr.weather_code, isDay);
        result = {
            temperature: Math.round(curr.temperature_2m),
            uvIndex,
            isDay: Boolean(isDay),
            snowfall: Number(curr.snowfall) || 0,
            rain: Number(curr.rain) || 0,
            precipitation: Number(curr.precipitation) || 0,
            humidity: Number.isFinite(curr.relative_humidity_2m) ? Math.round(curr.relative_humidity_2m) : null,
            weatherCode: Number.isFinite(curr.weather_code) ? curr.weather_code : null,
            label: info.label,
            kind: info.kind,
            fetchedAt: Date.now()
        };
    }

    writeCache(cacheKey, result);
    return result;
};

const addDaysIso = (iso, deltaDays) => {
    const d = new Date(`${iso}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + deltaDays);
    return d.toISOString().slice(0, 10);
};

const shiftYearIso = (iso, yearDelta) => {
    const [y, m, d] = iso.split('-').map(Number);
    // Guard Feb 29 on non-leap years
    const candidate = new Date(Date.UTC(y + yearDelta, m - 1, d));
    if (candidate.getUTCMonth() !== m - 1) {
        return new Date(Date.UTC(y + yearDelta, m - 1, 28)).toISOString().slice(0, 10);
    }
    return candidate.toISOString().slice(0, 10);
};

const parseDailyFromResponse = (response, { isArchive = false, targetDates = null } = {}) => {
    const daily = response?.daily();
    if (!daily) return {};

    const utcOffsetSeconds = response.utcOffsetSeconds();
    const startSec = Number(daily.time());
    const endSec = Number(daily.timeEnd());
    const interval = daily.interval();
    const count = Math.max(0, Math.round((endSec - startSec) / interval));

    const codes = daily.variables(0)?.valuesArray() || [];
    const maxTemps = daily.variables(1)?.valuesArray() || [];
    const minTemps = daily.variables(2)?.valuesArray() || [];
    const precipProbOrSum = daily.variables(3)?.valuesArray() || [];
    const uvOrSnow = daily.variables(4)?.valuesArray() || [];
    const precipSums = isArchive ? precipProbOrSum : (daily.variables(5)?.valuesArray() || []);
    const snowSums = isArchive ? uvOrSnow : (daily.variables(6)?.valuesArray() || []);

    const byDate = {};
    for (let i = 0; i < count; i++) {
        const localEpochMs = (startSec + i * interval + utcOffsetSeconds) * 1000;
        const apiDate = new Date(localEpochMs).toISOString().slice(0, 10);
        const mappedDate = targetDates && targetDates[i] ? targetDates[i] : apiDate;

        const maxT = maxTemps[i];
        const minT = minTemps[i];
        if (!Number.isFinite(maxT) || !Number.isFinite(minT)) continue;

        const code = codes[i];
        const info = getWeatherInfo(code, 1);
        const precipProb = !isArchive && Number.isFinite(precipProbOrSum[i])
            ? Math.round(precipProbOrSum[i])
            : null;
        const uvMax = !isArchive && Number.isFinite(uvOrSnow[i])
            ? Math.round(uvOrSnow[i] * 10) / 10
            : null;
        const precipMm = Number.isFinite(precipSums[i]) ? Math.round(precipSums[i] * 10) / 10 : 0;
        const snowCm = Number.isFinite(snowSums[i]) ? Math.round(snowSums[i] * 10) / 10 : 0;

        byDate[mappedDate] = {
            date: mappedDate,
            tempMax: Math.round(maxT),
            tempMin: Math.round(minT),
            precipProb,
            precipMm,
            snowCm,
            uvMax,
            weatherCode: Number.isFinite(code) ? Number(code) : null,
            label: info.label,
            kind: info.kind,
            source: isArchive ? 'typical' : 'forecast'
        };
    }

    return byDate;
};

/**
 * Generate a concise, actionable pro tip for a single day's forecast/climate.
 */
export const getDayWeatherTip = (dayWeather) => {
    if (!dayWeather) return null;
    if (dayWeather.source === 'current' && dayWeather.currentTemp !== undefined) {
        return `Current conditions around ${dayWeather.currentTemp}°C (${dayWeather.label}). Add a date to this day for a specific forecast.`;
    }
    const isTypical = dayWeather.source === 'typical';
    const prefix = isTypical ? 'Historically ' : '';

    if (dayWeather.snowCm > 0.5 || dayWeather.kind === 'snow') {
        return `${prefix}snow is expected (${dayWeather.tempMin}°–${dayWeather.tempMax}°C) — pack waterproof footwear, thermal layers, and buffer transit times.`;
    }
    if ((dayWeather.precipProb !== null && dayWeather.precipProb >= 50) || dayWeather.precipMm >= 5) {
        const pct = dayWeather.precipProb !== null ? ` (${dayWeather.precipProb}% chance)` : '';
        return `${prefix}rain is likely${pct} — pack a compact rain shell and keep an indoor museum or café backup ready.`;
    }
    if (dayWeather.uvMax !== null && dayWeather.uvMax >= 7) {
        return `High UV index (UV ${dayWeather.uvMax}) — schedule outdoor sightseeing before 11 AM or after 4 PM and carry sunscreen + water.`;
    }
    if (dayWeather.tempMax >= 34) {
        return `${prefix}hot afternoon (${dayWeather.tempMax}°C) — plan open-air stops early in the day and schedule shaded breaks midday.`;
    }
    if (dayWeather.tempMin <= 6) {
        return `${prefix}chilly lows around ${dayWeather.tempMin}°C — bring a warm outer layer for early starts and evening walks.`;
    }
    if (dayWeather.precipProb !== null && dayWeather.precipProb >= 25) {
        return `Light shower chance (${dayWeather.precipProb}%) — toss a foldable umbrella in your daypack just in case.`;
    }
    return `${prefix}comfortable conditions (${dayWeather.tempMin}°–${dayWeather.tempMax}°C) — ideal window for walking routes and outdoor stops.`;
};

/**
 * Build a dashboard Smart Tip from an upcoming trip's weather or local weather.
 */
export const buildWeatherProTip = ({ trip, tripWeather, localWeather }) => {
    if (trip && tripWeather?.summary) {
        const dest = cleanDestinationQuery(trip.destination || trip.tripName || 'your trip');
        const daysList = Object.values(tripWeather.dailyByDate || {});
        const rainyDay = daysList.find(d => (d.precipProb ?? 0) >= 50 || d.precipMm >= 5);
        const highUvDay = daysList.find(d => (d.uvMax ?? 0) >= 7);
        const coldDay = daysList.find(d => d.tempMin <= 6);
        const hotDay = daysList.find(d => d.tempMax >= 34);

        if (rainyDay) {
            return {
                id: `weather_rain_${trip.id}`,
                category: 'Weather Tip',
                kind: 'rain',
                text: `Rain is in the outlook for ${dest} (${rainyDay.precipProb ? `${rainyDay.precipProb}% chance` : `${rainyDay.precipMm}mm`}). Pack rain gear and keep indoor backups in your itinerary.`,
                action: 'view_itinerary',
                ctaLabel: 'Review itinerary'
            };
        }
        if (highUvDay) {
            return {
                id: `weather_uv_${trip.id}`,
                category: 'Weather Tip',
                kind: 'sun',
                text: `Peak UV ${highUvDay.uvMax} expected in ${dest}. Schedule outdoor sights in the morning and pack high-SPF sunscreen.`,
                action: 'view_itinerary',
                ctaLabel: 'Adjust schedule'
            };
        }
        if (coldDay) {
            return {
                id: `weather_cold_${trip.id}`,
                category: 'Packing Tip',
                kind: 'snow',
                text: `Temperatures in ${dest} dip to ${coldDay.tempMin}°C. Layer up with a packable jacket and warm footwear.`,
                action: 'view_itinerary',
                ctaLabel: 'Check itinerary'
            };
        }
        if (hotDay) {
            return {
                id: `weather_hot_${trip.id}`,
                category: 'Weather Tip',
                kind: 'sun',
                text: `Afternoon highs near ${hotDay.tempMax}°C in ${dest}. Front-load outdoor walks early and budget extra hydration stops.`,
                action: 'view_itinerary',
                ctaLabel: 'Adjust schedule'
            };
        }
        if (tripWeather.summary.tempMin !== null && tripWeather.summary.tempMax !== null) {
            const modeWord = tripWeather.source === 'typical' ? 'typically ranges' : 'is forecast around';
            return {
                id: `weather_mild_${trip.id}`,
                category: 'Weather Tip',
                kind: tripWeather.summary.kind || 'partly-cloudy',
                text: `${dest} ${modeWord} ${tripWeather.summary.tempMin}°–${tripWeather.summary.tempMax}°C (${tripWeather.summary.label}). Great conditions for outdoor walking routes.`,
                action: 'view_itinerary',
                ctaLabel: 'Open itinerary'
            };
        }
    }

    if (localWeather) {
        const uv = getUvRisk(localWeather.uvIndex);
        if (localWeather.rain > 0 || localWeather.precipitation > 0) {
            return {
                id: 'weather_local_rain',
                category: 'Local Weather',
                kind: 'rain',
                text: `Wet weather outside (${localWeather.temperature}°C). Great time to finalize your upcoming itinerary and pin indoor stops on the map.`,
                action: 'view_itinerary',
                ctaLabel: 'Plan trips'
            };
        }
        if (uv?.isHigh && localWeather.isDay) {
            return {
                id: 'weather_local_uv',
                category: 'UV Alert',
                kind: 'sun',
                text: `UV index is ${localWeather.uvIndex} (${uv.level}) locally right now (${localWeather.temperature}°C). Stay shaded during peak midday hours.`,
                action: 'none',
                ctaLabel: null
            };
        }
    }

    return null;
};

const extractPinPlaceLabel = (loc, fallbackLabel) => {
    const rawAddress = String(loc?.address || '').trim();
    const rawName = String(loc?.name || '').trim();
    if (rawAddress) {
        const parts = rawAddress.split(',').map(s => s.trim()).filter(Boolean);
        // Photon formats as [Name, City/Town, State, Country] (4 parts) or [Name, State, Country] (3 parts)
        if (parts.length === 4) return parts[1];
        if (parts.length > 4) return parts[1] || rawName || parts[0];
        if (parts.length >= 1) return parts[0];
    }
    return rawName || fallbackLabel || 'Destination';
};

const fetchWeatherForCoords = async (coords, effectiveStart, effectiveEnd) => {
    if (!coords) return null;

    const cacheKey = `${WEATHER_CACHE_PREFIX}trip_${coords.lat.toFixed(2)}_${coords.lon.toFixed(2)}_${effectiveStart || 'none'}_${effectiveEnd || 'none'}`;
    const cached = readCache(cacheKey, TRIP_WEATHER_TTL_MS);
    if (cached) return cached;

    const todayIso = new Date().toISOString().slice(0, 10);
    const maxForecastIso = addDaysIso(todayIso, 15);

    let dailyByDate = {};
    let source = 'current';
    let current = null;

    try {
        current = await fetchCurrentWeather(coords.lat, coords.lon);
    } catch (err) {
        console.warn('Current destination weather fetch failed:', err);
    }

    const fetchDailyWithFallback = async (baseUrl, queryParams, { isArchive = false, targetDates = null } = {}) => {
        try {
            const responses = await fetchWeatherApi(baseUrl, queryParams);
            if (responses?.[0]) {
                const parsed = parseDailyFromResponse(responses[0], { isArchive, targetDates });
                if (Object.keys(parsed).length > 0) return parsed;
            }
        } catch (err) {
            console.warn('Open-Meteo SDK daily fetch failed, falling back to JSON:', err);
        }

        const qs = new URLSearchParams({
            latitude: String(queryParams.latitude),
            longitude: String(queryParams.longitude),
            daily: queryParams.daily.join(','),
            start_date: queryParams.start_date,
            end_date: queryParams.end_date,
            timezone: 'auto'
        });
        const res = await fetch(`${baseUrl}?${qs.toString()}`);
        if (!res.ok) return {};
        const json = await res.json();
        const dailyJson = json?.daily;
        if (!dailyJson || !Array.isArray(dailyJson.time)) return {};

        const byDate = {};
        dailyJson.time.forEach((apiDate, i) => {
            const mappedDate = targetDates && targetDates[i] ? targetDates[i] : apiDate;
            const maxT = dailyJson.temperature_2m_max?.[i];
            const minT = dailyJson.temperature_2m_min?.[i];
            if (!Number.isFinite(maxT) || !Number.isFinite(minT)) return;
            const code = dailyJson.weather_code?.[i];
            const info = getWeatherInfo(code, 1);
            const precipProb = !isArchive && Number.isFinite(dailyJson.precipitation_probability_max?.[i])
                ? Math.round(dailyJson.precipitation_probability_max[i])
                : null;
            const uvMax = !isArchive && Number.isFinite(dailyJson.uv_index_max?.[i])
                ? Math.round(dailyJson.uv_index_max[i] * 10) / 10
                : null;
            const precipMm = Number.isFinite(dailyJson.precipitation_sum?.[i])
                ? Math.round(dailyJson.precipitation_sum[i] * 10) / 10
                : 0;
            const snowCm = Number.isFinite(dailyJson.snowfall_sum?.[i])
                ? Math.round(dailyJson.snowfall_sum[i] * 10) / 10
                : 0;

            byDate[mappedDate] = {
                date: mappedDate,
                tempMax: Math.round(maxT),
                tempMin: Math.round(minT),
                precipProb,
                precipMm,
                snowCm,
                uvMax,
                weatherCode: Number.isFinite(code) ? Number(code) : null,
                label: info.label,
                kind: info.kind,
                source: isArchive ? 'typical' : 'forecast'
            };
        });
        return byDate;
    };

    if (effectiveStart && effectiveEnd) {
        const cappedEnd = effectiveEnd > addDaysIso(effectiveStart, 15)
            ? addDaysIso(effectiveStart, 15)
            : effectiveEnd;

        if (cappedEnd >= todayIso && effectiveStart <= maxForecastIso) {
            const forecastStart = effectiveStart < todayIso ? todayIso : effectiveStart;
            const forecastEnd = cappedEnd > maxForecastIso ? maxForecastIso : cappedEnd;
            dailyByDate = await fetchDailyWithFallback(
                FORECAST_URL,
                {
                    latitude: coords.lat,
                    longitude: coords.lon,
                    daily: [
                        'weather_code',
                        'temperature_2m_max',
                        'temperature_2m_min',
                        'precipitation_probability_max',
                        'uv_index_max',
                        'precipitation_sum',
                        'snowfall_sum'
                    ],
                    start_date: forecastStart,
                    end_date: forecastEnd,
                    timezone: 'auto'
                },
                { isArchive: false }
            );
            if (Object.keys(dailyByDate).length > 0) source = 'forecast';
        } else if (effectiveStart > maxForecastIso) {
            const targetDates = [];
            let cursor = effectiveStart;
            while (cursor <= cappedEnd && targetDates.length < 16) {
                targetDates.push(cursor);
                cursor = addDaysIso(cursor, 1);
            }
            const archiveStart = shiftYearIso(effectiveStart, -1);
            const archiveEnd = shiftYearIso(targetDates[targetDates.length - 1], -1);

            dailyByDate = await fetchDailyWithFallback(
                ARCHIVE_URL,
                {
                    latitude: coords.lat,
                    longitude: coords.lon,
                    daily: [
                        'weather_code',
                        'temperature_2m_max',
                        'temperature_2m_min',
                        'precipitation_sum',
                        'snowfall_sum'
                    ],
                    start_date: archiveStart,
                    end_date: archiveEnd,
                    timezone: 'auto'
                },
                { isArchive: true, targetDates }
            );
            if (Object.keys(dailyByDate).length > 0) source = 'typical';
        } else if (effectiveEnd >= addDaysIso(todayIso, -60) && effectiveEnd < todayIso) {
            dailyByDate = await fetchDailyWithFallback(
                ARCHIVE_URL,
                {
                    latitude: coords.lat,
                    longitude: coords.lon,
                    daily: [
                        'weather_code',
                        'temperature_2m_max',
                        'temperature_2m_min',
                        'precipitation_sum',
                        'snowfall_sum'
                    ],
                    start_date: effectiveStart,
                    end_date: cappedEnd,
                    timezone: 'auto'
                },
                { isArchive: true }
            );
            if (Object.keys(dailyByDate).length > 0) source = 'typical';
        }
    }

    const dailyValues = Object.values(dailyByDate);
    let summary = null;

    if (dailyValues.length > 0) {
        const tempMin = Math.min(...dailyValues.map(d => d.tempMin));
        const tempMax = Math.max(...dailyValues.map(d => d.tempMax));
        const maxUv = Math.max(...dailyValues.map(d => d.uvMax ?? -1));
        const maxRainProb = Math.max(...dailyValues.map(d => d.precipProb ?? -1));
        const rep = dailyValues[0];

        summary = {
            tempMin,
            tempMax,
            currentTemp: current?.temperature ?? null,
            uvMax: maxUv >= 0 ? maxUv : null,
            precipProbMax: maxRainProb >= 0 ? maxRainProb : null,
            label: rep.label,
            kind: rep.kind,
            source
        };
    } else if (current) {
        summary = {
            tempMin: null,
            tempMax: null,
            currentTemp: current.temperature,
            uvMax: current.uvIndex,
            precipProbMax: null,
            label: current.label,
            kind: current.kind,
            source: 'current'
        };
    }

    if (!summary) return null;

    const result = {
        locationLabel: coords.label,
        source,
        summary,
        dailyByDate,
        current
    };

    writeCache(cacheKey, result);
    return result;
};

/**
 * Fetch destination weather for a trip (used for trip-level Dashboard Pro Tips).
 */
export const fetchTripWeather = async ({ destination, days = [], startDate = null, endDate = null }) => {
    let coords = null;
    for (const day of days) {
        for (const item of day?.items || []) {
            const lat = Number(item?.location?.lat);
            const lon = Number(item?.location?.lon ?? item?.location?.lng);
            if (Number.isFinite(lat) && Number.isFinite(lon) && (lat !== 0 || lon !== 0)) {
                coords = { lat, lon, label: extractPinPlaceLabel(item.location, cleanDestinationQuery(destination)) };
                break;
            }
        }
        if (coords) break;
    }

    if (!coords && destination) {
        coords = await geocodeLocation(destination);
    }
    if (!coords) return null;

    const datedDays = days.map(d => d?.date).filter(Boolean).sort();
    const effectiveStart = startDate || datedDays[0] || null;
    const effectiveEnd = endDate || datedDays[datedDays.length - 1] || effectiveStart;

    return fetchWeatherForCoords(coords, effectiveStart, effectiveEnd);
};

/**
 * Resolve weather per trip day independently so multi-city itineraries
 * (e.g. Day 1 Shimla, Day 2 Manali) show each day's own destination weather.
 */
export const fetchTripDaysWeather = async ({ destination, days = [], startDate = null, endDate = null }) => {
    const destClean = cleanDestinationQuery(destination);
    const destCoords = destClean ? await geocodeLocation(destClean) : null;

    const groups = new Map();

    for (const day of days) {
        if (!day?.id) continue;

        let dayCoords = null;
        for (const item of day.items || []) {
            const lat = Number(item?.location?.lat);
            const lon = Number(item?.location?.lon ?? item?.location?.lng);
            if (Number.isFinite(lat) && Number.isFinite(lon) && (lat !== 0 || lon !== 0)) {
                dayCoords = {
                    lat,
                    lon,
                    label: extractPinPlaceLabel(item.location, destClean)
                };
                break;
            }
        }

        if (!dayCoords && day.dayName && !/^day\s*\d*$/i.test(day.dayName.trim())) {
            const customGeo = await geocodeLocation(day.dayName);
            if (customGeo) dayCoords = customGeo;
        }

        if (!dayCoords) dayCoords = destCoords;
        if (!dayCoords) continue;

        const key = `${dayCoords.lat.toFixed(2)}_${dayCoords.lon.toFixed(2)}`;
        if (!groups.has(key)) {
            groups.set(key, { coords: dayCoords, days: [] });
        }
        groups.get(key).days.push(day);
    }

    const byDayId = {};

    await Promise.all(
        Array.from(groups.values()).map(async ({ coords, days: groupDays }) => {
            const groupDates = groupDays.map(d => d.date).filter(Boolean).sort();
            const gStart = groupDates[0] || startDate || null;
            const gEnd = groupDates[groupDates.length - 1] || endDate || gStart;

            const weather = await fetchWeatherForCoords(coords, gStart, gEnd);
            if (!weather) return;

            for (const day of groupDays) {
                const dailyEntry = day.date ? weather.dailyByDate?.[day.date] : null;
                if (dailyEntry) {
                    byDayId[day.id] = {
                        ...dailyEntry,
                        locationLabel: coords.label
                    };
                } else if (weather.current) {
                    byDayId[day.id] = {
                        date: day.date || null,
                        tempMax: null,
                        tempMin: null,
                        currentTemp: weather.current.temperature,
                        precipProb: null,
                        uvMax: weather.current.uvIndex,
                        label: weather.current.label,
                        kind: weather.current.kind,
                        source: 'current',
                        locationLabel: coords.label
                    };
                }
            }
        })
    );

    return { byDayId };
};
