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
    confirmLabel = "Delete",
    cancelLabel = "Cancel",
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
                    className="fixed inset-0 z-[9999] flex items-end justify-center p-0"
                >
                    {/* Backdrop */}
                    <div
                        className="absolute inset-0 bg-black/40"
                        onClick={onClose}
                    />

                    {/* Bottom Sheet */}
                    <motion.div
                        initial={{ y: '100%' }}
                        animate={{ y: 0 }}
                        exit={{ y: '100%' }}
                        transition={{ duration: 0.2, ease: 'easeOut' }}
                        className="bg-[#FFFFFF] w-full max-w-md rounded-t-2xl p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] relative z-10 border-t border-x border-[#E2E8F0] text-left"
                    >
                        <div className={`w-10 h-10 rounded-lg border border-[#E2E8F0] flex items-center justify-center mb-3 ${isDestructive ? 'bg-[#F1F5F9] text-[#DC2626]' : 'bg-[#F1F5F9] text-[#0B4F6C]'}`}>
                            {isDestructive ? <AlertTriangle size={20} strokeWidth={1.75} /> : <Info size={20} strokeWidth={1.75} />}
                        </div>

                        <h3 className="text-lg font-bold text-[#0F172A] mb-1.5 tracking-tight">{title}</h3>
                        <p className="text-sm text-[#475569] mb-5 leading-relaxed">
                            {message}
                        </p>
                        {errorMessage && (
                            <div className="mb-4 rounded-lg border border-[#E2E8F0] bg-[#F1F5F9] px-3 py-2 text-sm font-medium text-[#DC2626]">
                                {errorMessage}
                            </div>
                        )}

                        <div className="flex gap-3">
                            <button
                                onClick={onClose}
                                disabled={isLoading}
                                className="flex-1 min-h-11 py-2.5 bg-[#F1F5F9] border border-[#E2E8F0] text-[#0F172A] font-semibold rounded-lg transition-colors disabled:opacity-60 text-sm"
                            >
                                {cancelLabel}
                            </button>
                            <button
                                onClick={onConfirm}
                                disabled={isLoading}
                                className={`flex-1 min-h-11 py-2.5 text-white font-semibold rounded-lg transition-colors flex items-center justify-center gap-2 text-sm ${isDestructive
                                    ? 'bg-[#DC2626] hover:bg-[#991B1B]'
                                    : 'bg-[#0B4F6C] hover:bg-[#083D54]'
                                    } disabled:opacity-70 disabled:cursor-not-allowed`}
                            >
                                {isLoading ? (
                                    <>
                                        <Loader2 size={16} strokeWidth={1.75} className="animate-spin" />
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
