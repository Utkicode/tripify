import React, { useState } from 'react';
import { X, Check, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { collection, addDoc } from "firebase/firestore";
import { db } from '../firebase';
import { appId } from '../constants';
import { logError } from '../utils/logger.js';

const FeedbackModal = ({ isOpen, onClose, user }) => {
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isSuccess, setIsSuccess] = useState(false);

    if (!isOpen) return null;

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsSubmitting(true);

        try {
            await addDoc(collection(db, 'feedback'), {
                appId: appId,
                title,
                description,
                userEmail: user?.email || 'anonymous',
                userId: user?.uid || 'anonymous',
                timestamp: Date.now(),
                status: 'new',
                userAgent: navigator.userAgent
            });

            setIsSuccess(true);

            setTimeout(() => {
                onClose();
                setIsSuccess(false);
                setTitle('');
                setDescription('');
            }, 3000);

        } catch (error) {
            logError("Error submitting feedback:", error);
            alert("Failed to send feedback. Please try again.");
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-[60] flex items-end justify-center p-0">
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="absolute inset-0 bg-black/40"
                        onClick={onClose}
                    />

                    <motion.div
                        initial={{ y: '100%' }}
                        animate={{ y: 0 }}
                        exit={{ y: '100%' }}
                        transition={{ duration: 0.2, ease: 'easeOut' }}
                        className="relative bg-surface rounded-t-2xl border-t border-x border-line w-full max-w-md overflow-hidden pb-[env(safe-area-inset-bottom)] text-left"
                    >
                        {isSuccess ? (
                            <div className="p-6 text-left">
                                <div className="w-12 h-12 bg-surface-soft border border-line rounded-lg flex items-center justify-center mb-4 text-primary-ink">
                                    <Check size={24} strokeWidth={1.75} />
                                </div>
                                <h3 className="text-lg font-bold text-ink mb-1 tracking-tight">Thanks for helping us</h3>
                                <p className="text-sm text-ink-muted leading-relaxed">
                                    Your feedback has been sent to the team. We are building TravelCFO together.
                                </p>
                            </div>
                        ) : (
                            <>
                                <div className="px-5 pt-5 pb-3 border-b border-line flex items-start justify-between">
                                    <div>
                                        <h3 className="text-lg font-bold text-ink tracking-tight">Feedback & Bugs</h3>
                                        <p className="text-xs text-ink-muted mt-0.5">Help us improve your experience</p>
                                    </div>
                                    <button
                                        onClick={onClose}
                                        className="min-w-11 min-h-11 -mr-2 flex items-center justify-center rounded-lg text-ink-muted hover:text-ink transition-colors"
                                        aria-label="Close modal"
                                    >
                                        <X size={20} strokeWidth={1.75} />
                                    </button>
                                </div>

                                <form onSubmit={handleSubmit} className="p-5 space-y-4">
                                    <div className="space-y-1.5">
                                        <label className="block text-[11px] font-medium text-ink-muted uppercase tracking-wider">Subject</label>
                                        <input
                                            type="text"
                                            required
                                            value={title}
                                            onChange={(e) => setTitle(e.target.value)}
                                            placeholder="Found a bug in..."
                                            className="w-full min-h-11 px-3.5 py-2.5 rounded-lg bg-surface-soft border border-line focus:bg-surface focus:border-primary outline-none transition-colors text-base font-medium text-ink placeholder:text-ink-muted"
                                            maxLength={200}
                                        />
                                    </div>

                                    <div className="space-y-1.5">
                                        <label className="block text-[11px] font-medium text-ink-muted uppercase tracking-wider">Details</label>
                                        <textarea
                                            required
                                            rows={4}
                                            value={description}
                                            onChange={(e) => setDescription(e.target.value)}
                                            placeholder="Tell us what happened..."
                                            className="w-full px-3.5 py-2.5 rounded-lg bg-surface-soft border border-line focus:bg-surface focus:border-primary outline-none transition-colors resize-none text-base font-medium text-ink placeholder:text-ink-muted leading-relaxed"
                                            maxLength={2000}
                                        />
                                    </div>

                                    <button
                                        type="submit"
                                        disabled={isSubmitting}
                                        className="btn-primary w-full min-h-11 py-3 rounded-lg text-sm flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
                                    >
                                        {isSubmitting ? (
                                            <Loader2 className="animate-spin text-white" size={18} strokeWidth={1.75} />
                                        ) : (
                                            <>Send Feedback</>
                                        )}
                                    </button>
                                </form>
                            </>
                        )}
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
};

export default FeedbackModal;
