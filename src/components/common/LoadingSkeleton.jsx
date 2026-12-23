import React from 'react';
import { Wallet } from 'lucide-react';

export const CardSkeleton = () => (
    <div className="bg-surface rounded-2xl border border-line p-4 space-y-3 animate-pulse">
        <div className="w-24 h-3 bg-surface-muted rounded-full" />
        <div className="w-1/2 h-7 bg-surface-muted rounded-lg" />
        <div className="w-3/4 h-3.5 bg-surface-muted rounded-full" />
    </div>
);

export const DashboardSkeleton = () => (
    <div className="space-y-6 animate-pulse text-left">
        <div className="flex justify-between items-end gap-3">
            <div className="space-y-2">
                <div className="w-32 h-5 bg-surface-muted rounded-full" />
                <div className="w-48 h-8 bg-surface-muted rounded-lg" />
            </div>
            <div className="w-28 h-11 bg-surface-muted rounded-full shrink-0" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 space-y-5">
                <div className="w-full h-48 bg-surface border border-line rounded-2xl p-5 space-y-4">
                    <div className="w-40 h-3 bg-surface-muted rounded-full" />
                    <div className="w-44 h-9 bg-surface-muted rounded-lg" />
                    <div className="w-full h-2.5 bg-surface-muted rounded-full" />
                    <div className="grid grid-cols-3 gap-4 pt-3">
                        <div className="h-10 bg-surface-muted rounded-lg" />
                        <div className="h-10 bg-surface-muted rounded-lg" />
                        <div className="h-10 bg-surface-muted rounded-lg" />
                    </div>
                </div>
            </div>
            <div className="lg:col-span-4 space-y-4">
                <div className="h-32 bg-surface border border-line rounded-2xl p-4" />
                <div className="h-40 bg-surface border border-line rounded-2xl p-4" />
            </div>
        </div>
    </div>
);

export const AppLoadingSkeleton = () => (
    <div className="h-screen w-full flex items-center justify-center bg-app">
        <div className="flex flex-col items-center gap-3 animate-pulse">
            <div className="relative w-12 h-12 bg-primary rounded-2xl flex items-center justify-center text-white">
                <Wallet size={22} strokeWidth={2} />
                <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-accent border-2 border-app" />
            </div>
            <div className="w-28 h-3 bg-surface-muted rounded-full" />
        </div>
    </div>
);

export const LoadingSkeleton = ({ count = 1, height = 'h-24', width = 'w-full', className = '' }) => (
    <div className={`space-y-3 animate-pulse ${className}`}>
        {[...Array(count)].map((_, i) => (
            <div key={i} className={`bg-surface-soft border border-line rounded-2xl ${height} ${width}`} />
        ))}
    </div>
);
