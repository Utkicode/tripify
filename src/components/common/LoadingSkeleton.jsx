import React from 'react';

export const CardSkeleton = () => (
    <div className="bg-surface rounded-2xl border border-line p-4 space-y-3 animate-pulse">
        <div className="w-24 h-3 bg-surface-soft rounded" />
        <div className="w-1/2 h-7 bg-surface-soft rounded" />
        <div className="w-3/4 h-3.5 bg-surface-soft rounded" />
    </div>
);

export const DashboardSkeleton = () => (
    <div className="space-y-6 animate-pulse text-left">
        <div className="flex justify-between items-end gap-3">
            <div className="space-y-2">
                <div className="w-24 h-3 bg-surface-soft rounded" />
                <div className="w-40 h-7 bg-surface-soft rounded" />
            </div>
            <div className="w-28 h-11 bg-surface-soft rounded-lg shrink-0" />
        </div>

        <div className="w-full h-44 bg-surface border border-line rounded-2xl p-4 space-y-4">
            <div className="w-36 h-3 bg-surface-soft rounded" />
            <div className="w-32 h-8 bg-surface-soft rounded" />
            <div className="w-full h-2 bg-surface-soft rounded-full" />
        </div>

        <div className="border-y border-line divide-y divide-line">
            {[1, 2, 3].map((i) => (
                <div key={i} className="py-3.5 flex items-center justify-between gap-3">
                    <div className="space-y-2 flex-1">
                        <div className="w-2/3 h-4 bg-surface-soft rounded" />
                        <div className="w-1/3 h-3 bg-surface-soft rounded" />
                    </div>
                    <div className="w-16 h-4 bg-surface-soft rounded shrink-0" />
                </div>
            ))}
        </div>
    </div>
);

export const AppLoadingSkeleton = () => (
    <div className="h-screen w-full flex items-center justify-center bg-app">
        <div className="flex flex-col items-center gap-3 animate-pulse">
            <div className="w-12 h-12 bg-primary rounded-xl flex items-center justify-center text-white font-bold text-lg">
                T
            </div>
            <div className="w-28 h-3 bg-surface-soft rounded" />
        </div>
    </div>
);

export const LoadingSkeleton = ({ count = 1, height = 'h-24', width = 'w-full', className = '' }) => (
    <div className={`space-y-3 animate-pulse ${className}`}>
        {[...Array(count)].map((_, i) => (
            <div key={i} className={`bg-surface-soft border border-line rounded-xl ${height} ${width}`} />
        ))}
    </div>
);
