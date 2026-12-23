import React, { useState } from 'react';
import { X, Check, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { collection, addDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { appId } from '../constants';
import { logError } from '../utils/logger.js';
import { suggestBugSeverity } from '../utils/bugSeverity.js';

const CATEGORIES = [
    { id: 'bug', label: 'Bug' },
    { id: 'feature', label: 'Feature' },
    { id: 'ux', label: 'UX' },
    { id: 'other', label: 'Other' },
];

const FeedbackModal = ({ isOpen, onClose, user }) => {
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [category, setCategory] = useState('bug');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isSuccess, setIsSuccess] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');

    if (!isOpen) return null;

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsSubmitting(true);
        setErrorMsg('');

        try {
            const trimmedTitle = title.trim();
            const trimmedDescription = description.trim();
            const { severity } = suggestBugSeverity(trimmedTitle, trimmedDescription, category);

            const payload = {
                appId,
                title: trimmedTitle,
                description: trimmedDescription,
                category,
                severity,
                severitySource: 'auto',
                userEmail: user?.email || 'anonymous',
                userId: user?.uid || 'anonymous',
                timestamp: Date.now(),
                status: 'new',
                userAgent: navigator.userAgent.slice(0, 500)
            };

            await addDoc(collection(db, 'feedback'), payload);
            setIsSuccess(true);

            setTimeout(() => {
                onClose();
                setIsSuccess(false);
                setTitle('');
                setDescription('');
                setCategory('bug');
            }, 2500);
        } catch (error) {
            logError('Error submitting feedback:', error);
            setErrorMsg('Failed to send feedback. Please try again.');
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center p-0 sm:p-4">
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="absolute inset-0 bg-black/50 backdrop-blur-[2px]"
                        onClick={onClose}
                    />

                    <motion.div
                        initial={{ y: '100%' }}
                        animate={{ y: 0 }}
                        exit={{ y: '100%' }}
                        transition={{ duration: 0.2, ease: 'easeOut' }}
                        className="relative bg-surface rounded-t-2xl sm:rounded-2xl border border-line w-full max-w-md overflow-hidden pb-[env(safe-area-inset-bottom)] sm:pb-0 text-left"
                    >
                        {isSuccess ? (
                            <div className="p-6 text-center">
                                <div className="w-12 h-12 bg-secondary-soft text-secondary-ink rounded-2xl flex items-center justify-center mx-auto mb-4">
                                    <Check size={24} strokeWidth={2} />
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
                                        <h3 className="text-lg font-bold text-ink tracking-tight">Feedback &amp; Bugs</h3>
                                        <p className="text-xs text-ink-muted mt-0.5">Help us improve your experience</p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={onClose}
                                        className="min-w-10 min-h-10 -mr-1.5 flex items-center justify-center rounded-full text-ink-muted hover:text-ink hover:bg-surface-soft transition-colors"
                                        aria-label="Close modal"
                                    >
                                        <X size={18} strokeWidth={1.85} />
                                    </button>
                                </div>

                                <form onSubmit={handleSubmit} className="p-5 space-y-4">
                                    <div className="space-y-1.5">
                                        <label className="block text-[11px] font-semibold text-ink-muted uppercase tracking-wider">Type</label>
                                        <div className="grid grid-cols-4 gap-1.5">
                                            {CATEGORIES.map((item) => (
                                                <button
                                                    key={item.id}
                                                    type="button"
                                                    onClick={() => setCategory(item.id)}
                                                    className={`min-h-10 rounded-full border text-xs font-semibold transition-colors ${
                                                        category === item.id
                                                            ? 'bg-primary text-white border-primary'
                                                            : 'bg-surface-soft text-ink-muted border-line hover:text-ink'
                                                    }`}
                                                >
                                                    {item.label}
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="space-y-1.5">
                                        <label className="block text-[11px] font-semibold text-ink-muted uppercase tracking-wider">Subject</label>
                                        <input
                                            type="text"
                                            required
                                            value={title}
                                            onChange={(e) => setTitle(e.target.value)}
                                            placeholder={category === 'bug' ? 'Found a bug in...' : 'Share your idea...'}
                                            className="input-field"
                                            maxLength={200}
                                        />
                                    </div>

                                    <div className="space-y-1.5">
                                        <label className="block text-[11px] font-semibold text-ink-muted uppercase tracking-wider">Details</label>
                                        <textarea
                                            required
                                            rows={4}
                                            value={description}
                                            onChange={(e) => setDescription(e.target.value)}
                                            placeholder={category === 'bug' ? 'Steps to reproduce and what happened...' : 'Tell us more...'}
                                            className="input-field resize-none leading-relaxed"
                                            maxLength={2000}
                                        />
                                    </div>

                                    {errorMsg && (
                                        <div className="rounded-xl border border-danger/25 bg-danger-soft/70 px-3 py-2 text-xs font-medium text-danger-ink">
                                            {errorMsg}
                                        </div>
                                    )}

                                    <button type="submit" disabled={isSubmitting} className="btn-primary w-full min-h-12 text-sm">
                                        {isSubmitting ? <Loader2 className="animate-spin" size={18} /> : 'Send Feedback'}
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
