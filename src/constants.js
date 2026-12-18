export const SITE_URL = 'https://travelcfo.app';

export const CATEGORIES = [
    { name: 'Transport', color: '#0F172A', icon: 'Plane' },
    { name: 'Stay', color: '#0B4F6C', icon: 'Hotel' },
    { name: 'Food', color: '#D97706', icon: 'Utensils' },
    { name: 'Activity', color: '#F59E0B', icon: 'Ticket' },
    { name: 'Misc', color: '#64748B', icon: 'ShoppingBag' }
];

export const createInitialDays = () => [
    {
        id: crypto.randomUUID(),
        date: new Date().toISOString().split('T')[0],
        dayName: 'Day 1',
        items: []
    }
];


export const createInitialTravelers = () => [
    { id: 'self', name: 'Me', email: '', phone: '', age: '', gender: '' }
];

// Shared App ID for Firestore paths
const rawAppId = typeof __app_id !== 'undefined' && typeof __app_id === 'string' ? __app_id : 'tripify-web';
export const appId = rawAppId.replace(/[^a-zA-Z0-9_-]/g, '_');
