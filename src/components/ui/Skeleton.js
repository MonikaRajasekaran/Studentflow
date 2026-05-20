import React from 'react';

/**
 * Premium Shimmer Skeleton Component
 */
export const Skeleton = ({ className = "", width, height, circle = false }) => {
    return (
        <div 
            className={`animate-pulse bg-slate-200/60 ${circle ? 'rounded-full' : 'rounded-2xl'} ${className}`}
            style={{ 
                width: width || '100%', 
                height: height || '20px' 
            }}
        />
    );
};

export const TableSkeleton = ({ rows = 5, cols = 4 }) => {
    return (
        <div className="space-y-4 w-full">
            {Array.from({ length: rows }).map((_, i) => (
                <div key={i} className="flex gap-4 p-4 bg-white rounded-3xl border border-slate-100">
                    {Array.from({ length: cols }).map((_, j) => (
                        <Skeleton key={j} height="24px" className={j === 0 ? 'w-12' : 'flex-grow'} />
                    ))}
                </div>
            ))}
        </div>
    );
};

export const CardSkeleton = () => (
    <div className="p-8 bg-white rounded-[3rem] border border-slate-100 space-y-6">
        <Skeleton width="40%" height="12px" />
        <Skeleton width="100%" height="48px" />
        <div className="flex gap-4">
            <Skeleton circle width="40px" height="40px" />
            <Skeleton width="60%" height="40px" />
        </div>
    </div>
);
