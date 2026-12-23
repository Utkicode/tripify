import React, { useState, useEffect, useRef } from 'react';
import { logError } from '../utils/logger.js';
import { motion, AnimatePresence } from 'motion/react';
import { X, Mail, UserPlus, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import { collection, query, where, getDocs, updateDoc, doc, arrayUnion, getDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { appId } from '../constants';
import { sendNotification } from '../services/notificationService';

const InviteModal = ({ isOpen, onClose, tripId, tripName, currentUser, currentCollaborators = [] }) => {
    const [email, setEmail] = useState('');
    const [status, setStatus] = useState('idle');
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');
    const timerRef = useRef(null);

    useEffect(() => {
        return () => {
            if (timerRef.current) clearTimeout(timerRef.current);
        };
    }, []);

    const handleInvite = async (e) => {
        e.preventDefault();
        if (!email.trim()) return;

        setStatus('searching');
        setMessage('');
        setError('');

        try {
            const usersRef = collection(db, 'artifacts', appId, 'users');
            const q = query(usersRef, where('email', '==', email));
            const querySnapshot = await getDocs(q);

            if (querySnapshot.empty) {
                setStatus('error');
                setMessage('User not found. Ask them to sign up first!');
                return;
            }

            const targetUserDoc = querySnapshot.docs[0];
            const targetUserData = targetUserDoc.data();
            const targetUid = targetUserDoc.id;

            if (currentCollaborators.includes(targetUid)) {
                setStatus('error');
                setMessage('User is already a collaborator.');
                return;
            }

            setStatus('inviting');
            const tripRef = doc(db, 'artifacts', appId, 'trips', tripId);

            const tripSnap = await getDoc(tripRef);
            if (!tripSnap.exists()) {
                setStatus('error');
                setError('Trip not found.');
                return;
            }
            const tripData = tripSnap.data();
            if (tripData.ownerId !== currentUser.uid) {
                setStatus('error');
                setError('Only the trip owner can invite collaborators.');
                return;
            }

            await updateDoc(tripRef, {
                collaborators: arrayUnion(targetUid),
                travelers: arrayUnion({
                    id: targetUid,
                    name: targetUserData.displayName || targetUserData.name || 'Traveler',
                    email: targetUserData.email
                })
            });

            await sendNotification(targetUid, {
                type: 'trip_invite',
                tripId,
                tripName: tripName || 'Unknown Trip',
                senderId: currentUser.uid,
                senderName: currentUser.displayName || currentUser.email || 'Someone',
                message: `${currentUser.displayName || 'Someone'} invited you to join "${tripName || 'a trip'}"`,
                link: `/?trip=${tripId}`
            });

            setStatus('success');
            timerRef.current = setTimeout(() => {
                onClose();
                setEmail('');
                setStatus('idle');
            }, 2000);
        } catch (err) {
            logError('Invite error:', err);
            setStatus('error');
            setMessage('Failed to invite. Please try again.');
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
                        onClick={onClose}
                        className="absolute inset-0 bg-black/50 backdrop-blur-[2px]"
                    />
                    <motion.div
                        initial={{ y: '100%' }}
                        animate={{ y: 0 }}
                        exit={{ y: '100%' }}
                        transition={{ duration: 0.2, ease: 'easeOut' }}
                        className="bg-surface rounded-t-2xl sm:rounded-2xl border border-line w-full max-w-md overflow-hidden relative z-10 pb-[env(safe-area-inset-bottom)] sm:pb-0 text-left"
                    >
                        <div className="p-5 sm:p-6">
                            <div className="flex justify-between items-center mb-5 pb-3 border-b border-line">
                                <div>
                                    <h2 className="text-lg font-bold text-ink flex items-center gap-2 tracking-tight">
                                        <UserPlus size={18} strokeWidth={1.85} className="text-primary-ink" />
                                        Invite Friends
                                    </h2>
                                    <p className="text-xs text-ink-muted mt-0.5">Trip planning is better together.</p>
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

                            <form onSubmit={handleInvite} className="space-y-4">
                                <div>
                                    <label className="block text-[11px] font-semibold text-ink-muted uppercase tracking-wider mb-1.5">Email Address</label>
                                    <div className="relative">
                                        <Mail size={17} strokeWidth={1.75} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted" />
                                        <input
                                            type="email"
                                            value={email}
                                            onChange={(e) => setEmail(e.target.value)}
                                            className="input-field pl-10 pr-4"
                                            placeholder="friend@example.com"
                                            required
                                        />
                                    </div>
                                    <p className="text-xs text-ink-muted mt-1.5">Make sure they have a TravelCFO account.</p>
                                </div>

                                <AnimatePresence mode="wait">
                                    {status === 'error' && (
                                        <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} className="flex items-center gap-2.5 text-danger-ink text-xs font-medium p-3 rounded-xl bg-danger-soft/70 border border-danger/25">
                                            <AlertCircle size={16} strokeWidth={1.85} className="shrink-0" />
                                            <span>{error || message}</span>
                                        </motion.div>
                                    )}

                                    {status === 'success' && (
                                        <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} className="flex items-center gap-2.5 text-secondary-ink text-xs font-medium p-3 rounded-xl bg-secondary-soft/70 border border-secondary/25">
                                            <CheckCircle size={16} strokeWidth={1.85} className="shrink-0" />
                                            <span>Invitation sent successfully!</span>
                                        </motion.div>
                                    )}
                                </AnimatePresence>

                                <button
                                    type="submit"
                                    disabled={status === 'searching' || status === 'inviting' || status === 'success'}
                                    className="btn-primary w-full min-h-12 text-sm"
                                >
                                    {(status === 'searching' || status === 'inviting') ? (
                                        <>
                                            <Loader2 size={16} className="animate-spin" />
                                            <span>Sending...</span>
                                        </>
                                    ) : (
                                        <>
                                            <span>Send Invite</span>
                                            <UserPlus size={16} strokeWidth={1.85} />
                                        </>
                                    )}
                                </button>
                            </form>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
};

export default InviteModal;
