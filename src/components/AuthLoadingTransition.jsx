import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Wallet } from 'lucide-react';

const AuthLoadingTransition = ({ isDataReady, destination, onTransitionComplete }) => {
    const [statusIndex, setStatusIndex] = useState(0);
    const [isExiting, setIsExiting] = useState(false);
    const hasTriggeredExit = useRef(false);

    const phrases = destination
        ? ['Authentication confirmed', `Fetching itinerary to ${destination}`, 'Ready!']
        : ['Authentication confirmed', 'Preparing your trips', 'Ready!'];

    useEffect(() => {
        const timer = setTimeout(() => {
            setStatusIndex((prev) => (prev < 1 ? 1 : prev));
        }, 900);
        return () => clearTimeout(timer);
    }, []);

    useEffect(() => {
        if (isDataReady && !hasTriggeredExit.current) {
            hasTriggeredExit.current = true;
            setStatusIndex(2);
            const timer = setTimeout(() => {
                setIsExiting(true);
            }, 500);
            return () => clearTimeout(timer);
        }
    }, [isDataReady]);

    return (
        <AnimatePresence onExitComplete={() => onTransitionComplete?.()}>
            {!isExiting && (
                <motion.div
                    key="auth-loader"
                    initial={{ opacity: 1 }}
                    exit={{ opacity: 0, scale: 1.03, filter: 'blur(4px)' }}
                    transition={{ duration: 0.5, ease: 'easeInOut' }}
                    className="fixed inset-0 z-[99999] bg-app flex flex-col items-center justify-center overflow-hidden"
                    style={{ isolation: 'isolate' }}
                >
                    <motion.div
                        animate={{ scale: [1, 1.06, 1] }}
                        transition={{ repeat: Infinity, duration: 1.6, ease: 'easeInOut' }}
                        className="relative w-16 h-16 bg-primary rounded-2xl flex items-center justify-center text-white mb-8 select-none"
                    >
                        <Wallet size={28} strokeWidth={2} />
                        <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-accent border-2 border-app" />
                    </motion.div>

                    <div className="w-64 h-28 mb-6">
                        <svg
                            viewBox="0 0 256 112"
                            className="w-full h-full overflow-visible"
                            aria-hidden="true"
                        >
                            <circle cx="24" cy="90" r="5" fill="#00355F" />
                            <circle
                                cx="24" cy="90" r="9"
                                fill="none" stroke="#00355F" strokeWidth="1.5"
                                style={{ animation: 'ping 1.2s cubic-bezier(0,0,0.2,1) infinite' }}
                                opacity="0.55"
                            />

                            <motion.path
                                d="M 24 90 Q 128 -10 232 90"
                                fill="none"
                                stroke="#0D9488"
                                strokeWidth="2.5"
                                strokeDasharray="7 5"
                                strokeLinecap="round"
                                initial={{ pathLength: 0, opacity: 0 }}
                                animate={{ pathLength: 1, opacity: 1 }}
                                transition={{ duration: 1.6, ease: 'easeInOut', delay: 0.1 }}
                            />

                            <motion.circle
                                cx="0" cy="0" r="5"
                                fill="#00355F"
                                initial={{ offsetDistance: '0%' }}
                                animate={{ offsetDistance: '100%' }}
                                transition={{ duration: 1.6, ease: 'easeInOut', delay: 0.1 }}
                                style={{
                                    offsetPath: "path('M 24 90 Q 128 -10 232 90')",
                                    offsetRotate: 'auto',
                                }}
                            />

                            <motion.circle
                                cx="232" cy="90" r="5"
                                fill="#0D9488"
                                initial={{ opacity: 0, scale: 0 }}
                                animate={{ opacity: 1, scale: 1 }}
                                transition={{ delay: 1.6, duration: 0.3 }}
                            />
                            {isDataReady && (
                                <circle
                                    cx="232" cy="90" r="9"
                                    fill="none" stroke="#0D9488" strokeWidth="1.5"
                                    style={{ animation: 'ping 1.2s cubic-bezier(0,0,0.2,1) infinite' }}
                                    opacity="0.6"
                                />
                            )}
                        </svg>
                    </div>

                    <div className="h-7 flex items-center justify-center px-4 text-center">
                        <AnimatePresence mode="wait">
                            <motion.p
                                key={statusIndex}
                                initial={{ opacity: 0, y: 8 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -8 }}
                                transition={{ duration: 0.25 }}
                                className="text-ink-muted font-mono font-semibold text-xs uppercase tracking-[0.1em]"
                            >
                                {phrases[statusIndex]}
                            </motion.p>
                        </AnimatePresence>
                    </div>

                    <div className="flex items-center gap-1.5 mt-5">
                        {[0, 1, 2].map((i) => (
                            <motion.div
                                key={i}
                                className="w-1.5 h-1.5 rounded-full bg-accent"
                                animate={{ opacity: [0.25, 1, 0.25] }}
                                transition={{
                                    repeat: Infinity,
                                    duration: 1.2,
                                    delay: i * 0.2,
                                    ease: 'easeInOut',
                                }}
                            />
                        ))}
                    </div>
                </motion.div>
            )}
        </AnimatePresence>
    );
};

export default AuthLoadingTransition;
