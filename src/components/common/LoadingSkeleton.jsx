import React from 'react';

export const CardSkeleton = () => (
    <div className="bg-white rounded-2xl border border-[#E2E8F0] p-4 space-y-3 animate-pulse">
        <div className="w-24 h-3 bg-[#F1F5F9] rounded" />
        <div className="w-1/2 h-7 bg-[#F1F5F9] rounded" />
        <div className="w-3/4 h-3.5 bg-[#F1F5F9] rounded" />
    </div>
);

export const DashboardSkeleton = () => (
    <div className="space-y-6 animate-pulse text-left">
        <div className="flex justify-between items-end gap-3">
            <div className="space-y-2">
                <div className="w-24 h-3 bg-[#F1F5F9] rounded" />
                <div className="w-40 h-7 bg-[#F1F5F9] rounded" />
            </div>
            <div className="w-28 h-11 bg-[#F1F5F9] rounded-lg shrink-0" />
        </div>

        <div className="w-full h-44 bg-white border border-[#E2E8F0] rounded-2xl p-4 space-y-4">
            <div className="w-36 h-3 bg-[#F1F5F9] rounded" />
            <div className="w-32 h-8 bg-[#F1F5F9] rounded" />
            <div className="w-full h-2 bg-[#F1F5F9] rounded-full" />
        </div>

        <div className="border-y border-[#E2E8F0] divide-y divide-[#E2E8F0]">
            {[1, 2, 3].map((i) => (
                <div key={i} className="py-3.5 flex items-center justify-between gap-3">
                    <div className="space-y-2 flex-1">
                        <div className="w-2/3 h-4 bg-[#F1F5F9] rounded" />
                        <div className="w-1/3 h-3 bg-[#F1F5F9] rounded" />
                    </div>
                    <div className="w-16 h-4 bg-[#F1F5F9] rounded shrink-0" />
                </div>
            ))}
        </div>
    </div>
);

export const AppLoadingSkeleton = () => (
    <div className="h-screen w-full flex items-center justify-center bg-[#F8F9FA]">
        <div className="flex flex-col items-center gap-3 animate-pulse">
            <div className="w-12 h-12 bg-[#0B4F6C] rounded-xl flex items-center justify-center text-white font-bold text-lg">
                T
            </div>
            <div className="w-28 h-3 bg-[#F1F5F9] rounded" />
        </div>
    </div>
);

export const LoadingSkeleton = ({ count = 1, height = 'h-24', width = 'w-full', className = '' }) => (
    <div className={`space-y-3 animate-pulse ${className}`}>
        {[...Array(count)].map((_, i) => (
            <div key={i} className={`bg-[#F1F5F9] border border-[#E2E8F0] rounded-xl ${height} ${width}`} />
        ))}
    </div>
);
