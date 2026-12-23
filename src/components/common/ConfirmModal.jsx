import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { AlertTriangle, Info, Loader2 } from 'lucide-react';
import { createPortal } from 'react-dom';

const ConfirmModal = ({
    isOpen,
    onClose,
    onConfirm,
    title,
    message,
    confirmLabel = 'Delete',
    cancelLabel = 'Cancel',
    isDestructive = true,
    isLoading = false,
    errorMessage = ''
}) => {
    if (typeof document === 'undefined') return null;

    return createPortal(
        <AnimatePresence>
            {isOpen && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 z-[9999] flex items-end sm:items-center justify-center p-0 sm:p-4"
                >
                    <div
                        className="absolute inset-0 bg-black/50 backdrop-blur-[2px]"
                        onClick={isLoading ? undefined : onClose}
                    />

                    <motion.div
                        initial={{ y: '100%' }}
                        animate={{ y: 0 }}
                        exit={{ y: '100%' }}
                        transition={{ duration: 0.2, ease: 'easeOut' }}
                        className="bg-surface w-full max-w-md rounded-t-2xl sm:rounded-2xl p-5 sm:p-6 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:pb-6 relative z-10 border border-line text-left"
                    >
                        <div className={`w-11 h-11 rounded-xl flex items-center justify-center mb-3.5 ${isDestructive ? 'bg-danger-soft text-danger-ink' : 'bg-primary-soft text-primary-ink'}`}>
                            {isDestructive ? <AlertTriangle size={20} strokeWidth={1.85} /> : <Info size={20} strokeWidth={1.85} />}
                        </div>

                        <h3 className="text-lg font-bold text-ink mb-1.5 tracking-tight">{title}</h3>
                        <p className="text-sm text-ink-muted mb-5 leading-relaxed">
                            {message}
                        </p>
                        {errorMessage && (
                            <div className="mb-4 rounded-xl border border-danger/25 bg-danger-soft/70 px-3.5 py-2.5 text-xs font-medium text-danger-ink">
                                {errorMessage}
                            </div>
                        )}

                        <div className="flex gap-3">
                            <button
                                type="button"
                                onClick={onClose}
                                disabled={isLoading}
                                className="btn-secondary flex-1 min-h-11 text-sm"
                            >
                                {cancelLabel}
                            </button>
                            <button
                                type="button"
                                onClick={onConfirm}
                                disabled={isLoading}
                                className={`flex-1 min-h-11 px-4 py-2.5 text-white font-semibold rounded-full transition-colors flex items-center justify-center gap-2 text-sm ${
                                    isDestructive
                                        ? 'bg-danger hover:bg-danger-hover'
                                        : 'bg-primary hover:bg-primary-hover'
                                } disabled:opacity-65 disabled:cursor-not-allowed`}
                            >
                                {isLoading ? (
                                    <>
                                        <Loader2 size={16} strokeWidth={1.85} className="animate-spin" />
                                        Working...
                                    </>
                                ) : (
                                    confirmLabel
                                )}
                            </button>
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>,
        document.body
    );
};

export default ConfirmModal;
