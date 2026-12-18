import React, { useState, useRef, useEffect } from 'react';
import { logError } from '../utils/logger.js';
import { motion, AnimatePresence } from 'motion/react';
import { X, Mail, UserPlus, CheckCircle, AlertCircle } from 'lucide-react';
import { collection, query, where, getDocs, updateDoc, doc, arrayUnion, getDoc } from "firebase/firestore";
import { db } from '../firebase';
import { appId } from '../constants';
import { sendNotification } from '../services/notificationService';

const InviteModal = ({ isOpen, onClose, tripId, tripName, currentUser, currentCollaborators = [] }) => {
    const [email, setEmail] = useState('');
    const [status, setStatus] = useState('idle'); // idle, searching, inviting, success, error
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
            // 1. Find user by email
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

            // 2. Check if already added
            if (currentCollaborators.includes(targetUid)) {
                setStatus('error');
                setMessage('User is already a collaborator.');
                return;
            }

            // 3. Add to trip collaborators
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

            // 4. Send Notification
            await sendNotification(targetUid, {
                type: 'trip_invite',
                tripId,
                tripName: tripName || 'Unknown Trip',
                senderId: currentUser.uid,
                senderName: currentUser.displayName || currentUser.email || 'Someone',
                message: `${currentUser.displayName || 'Someone'} invited you to join"${tripName || 'a trip'}"`,
                link: `/?trip=${tripId}`
            });

            setStatus('success');
            timerRef.current = setTimeout(() => {
                onClose();
                setEmail('');
                setStatus('idle');
            }, 2000);

        } catch (error) {
            logError("Invite error:", error);
            setStatus('error');
            setMessage('Failed to invite. Please try again.');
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
                        onClick={onClose}
                        className="absolute inset-0 bg-black/40"
                    />
                    <motion.div
                        initial={{ y: '100%' }}
                        animate={{ y: 0 }}
                        exit={{ y: '100%' }}
                        transition={{ duration: 0.2, ease: 'easeOut' }}
                        className="bg-[#FFFFFF] rounded-t-2xl border-t border-x border-[#E2E8F0] w-full max-w-md overflow-hidden relative z-10 pb-[env(safe-area-inset-bottom)] text-left"
                    >
                        <div className="p-5">
                            <div className="flex justify-between items-center mb-5 pb-3 border-b border-[#E2E8F0]">
                                <div>
                                    <h2 className="text-lg font-bold text-[#0F172A] flex items-center gap-2 tracking-tight">
                                        <UserPlus size={18} strokeWidth={1.75} className="text-[#0B4F6C]" />
                                        Invite Friends
                                    </h2>
                                    <p className="text-xs text-[#475569] mt-0.5">Trip planning is better together.</p>
                                </div>
                                <button onClick={onClose} className="min-w-11 min-h-11 -mr-2 flex items-center justify-center rounded-lg text-[#475569] hover:text-[#0F172A] transition-colors" aria-label="Close modal">
                                    <X size={20} strokeWidth={1.75} />
                                </button>
                            </div>

                            <form onSubmit={handleInvite} className="space-y-4">
                                <div>
                                    <label className="block text-[11px] font-medium text-[#475569] uppercase tracking-wider mb-1.5">Email Address</label>
                                    <div className="relative">
                                        <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#475569]">
                                            <Mail size={18} strokeWidth={1.75} />
                                        </div>
                                        <input
                                            type="email"
                                            value={email}
                                            onChange={(e) => setEmail(e.target.value)}
                                            className="w-full min-h-11 pl-10 pr-4 py-2.5 bg-[#F1F5F9] border border-[#E2E8F0] focus:bg-[#FFFFFF] focus:border-[#0B4F6C] rounded-lg text-base text-[#0F172A] font-medium transition-colors outline-none placeholder:text-[#475569]"
                                            placeholder="friend@example.com"
                                            required
                                        />
                                    </div>
                                    <p className="text-xs text-[#475569] mt-1.5">Make sure they have a TravelCFO account.</p>
                                </div>

                                <AnimatePresence mode="wait">
                                    {status === 'error' && (
                                        <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} className="flex items-center gap-2.5 text-[#DC2626] text-sm font-medium p-3 rounded-lg bg-[#F1F5F9] border border-[#E2E8F0]">
                                            <AlertCircle size={18} strokeWidth={1.75} className="shrink-0" />
                                            {error || message}
                                        </motion.div>
                                    )}

                                    {status === 'success' && (
                                        <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} className="flex items-center gap-2.5 text-[#0B4F6C] text-sm font-medium p-3 rounded-lg bg-[#F1F5F9] border border-[#E2E8F0]">
                                            <CheckCircle size={18} strokeWidth={1.75} className="shrink-0" />
                                            Invitation sent successfully!
                                        </motion.div>
                                    )}
                                </AnimatePresence>

                                <button
                                    type="submit"
                                    disabled={status === 'searching' || status === 'inviting' || status === 'success'}
                                    className="btn-primary w-full min-h-11 py-3 rounded-lg flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                                >
                                    {(status === 'searching' || status === 'inviting') ? (
                                        <>
                                            <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                            Sending...
                                        </>
                                    ) : (
                                        <>Send Invite <UserPlus size={17} strokeWidth={1.75} /></>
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
