import { useState, useEffect, useRef, Suspense, lazy } from 'react';
import { signOut } from "firebase/auth";
import { collection, query, onSnapshot, addDoc, deleteDoc, doc, where, getDoc } from "firebase/firestore";
import { auth, db } from './firebase.js';
import { appId } from './constants.js';
import { sendNotification } from './services/notificationService';
import { useProfile } from './context/ProfileContext';

// --- Lazy Load Components for Performance ---
const TripDetail = lazy(() => import('./components/TripDetail'));
const Layout = lazy(() => import('./components/Layout'));
const VerifyEmail = lazy(() => import('./components/VerifyEmail'));
const ProfileCompletion = lazy(() => import('./components/ProfileCompletion'));
const NewTripModal = lazy(() => import('./components/NewTripModal'));

import AuthActionHandler from './components/AuthActionHandler';
import { AppLoadingSkeleton } from './components/common/LoadingSkeleton';
import { useConfirm } from './context/ConfirmContext';
import AuthLoadingTransition from './components/AuthLoadingTransition';
import PublicViews from './components/PublicViews';
import TripAccessDenied from './components/TripAccessDenied';
import AppSEO from './components/AppSEO';
import AuthenticatedViews from './components/AuthenticatedViews';

export default function App() {
  // --- Check for Firebase Auth Actions (Email Verify / Password Reset) ---
  const params = new URLSearchParams(window.location.search);
  const authMode = params.get('mode');
  const oobCode = params.get('oobCode');

  if (authMode && oobCode) {
    return <AuthActionHandler />;
  }

  // --- Auth & Profile State (from Context) ---
  const { user, loading, isProfileComplete, refreshProfile } = useProfile();
  const confirm = useConfirm();

  // --- App View State ---
  // --- App View State ---
  // Initialize from URL query params to persist state on refresh
  const [currentView, setCurrentView] = useState(() => {
    const p = new URLSearchParams(window.location.search);
    return p.get('view') ||'dashboard';
  });

  const [currentTripId, setCurrentTripId] = useState(() => {
    const p = new URLSearchParams(window.location.search);
    return p.get('trip') || null;
  });

  // Sync URL with State changes
  useEffect(() => {
    // Avoid interfering with auth action URLs (like verify email)
    if (new URLSearchParams(window.location.search).get('mode')) return;

    const url = new URL(window.location);

    if (currentTripId) {
      url.searchParams.set('trip', currentTripId);
      url.searchParams.delete('view');
    } else {
      url.searchParams.delete('trip');
      if (currentView !=='dashboard') {
        url.searchParams.set('view', currentView);
      } else {
        url.searchParams.delete('view');
      }
    }

    // Only update if changed to avoid unnecessary pushState calls
    if (url.toString() !== window.location.toString()) {
      window.history.pushState({},'', url);
    }
  }, [currentView, currentTripId]);

  const [targetTab, setTargetTab] = useState(null);
  const [tripsList, setTripsList] = useState([]);
  const [tripLoading, setTripLoading] = useState(true);
  const [loadedTripsUid, setLoadedTripsUid] = useState(null);
  const [newTripModalConfig, setNewTripModalConfig] = useState({ isOpen: false, tripId: null });
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [hasStartedTransition, setHasStartedTransition] = useState(false);
  const prevAuthUidRef = useRef(null);

  // Redirect to dashboard when transitioning from unauthenticated -> authenticated
  useEffect(() => {
    const currentUid = user?.uid || null;
    if (!prevAuthUidRef.current && currentUid) {
      const hasTripParam = new URLSearchParams(window.location.search).has('trip');
      if (!hasTripParam) {
        setCurrentTripId(null);
        setCurrentView('dashboard');
      }
    }
    prevAuthUidRef.current = currentUid;
  }, [user?.uid]);

  useEffect(() => {
    if (user && isProfileComplete && (!user.email || user.emailVerified)) {
      if (!hasStartedTransition) {
        setIsTransitioning(true);
        setHasStartedTransition(true);
      }
    } else {
      setIsTransitioning(false);
      setHasStartedTransition(false);
    }
  }, [user, isProfileComplete]);

  // Fetch trips (Active when user & profile are ready)
  useEffect(() => {
    if (!user || !isProfileComplete) {
      setTripsList([]);
      setLoadedTripsUid(null);
      setTripLoading(false);
      return;
    }

    setTripLoading(true);

    // New shared query: Find trips where I am a collaborator
    const q = query(
      collection(db,'artifacts', appId,'trips'),
      where('collaborators','array-contains', user.uid)
    );

    // Real-time listener
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const tripsData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setTripsList(tripsData);
      setLoadedTripsUid(user.uid);
      setTripLoading(false);
    }, (error) => {
      console.error("Error fetching trips:", error);
      setLoadedTripsUid(user.uid);
      setTripLoading(false);
    });

    return () => unsubscribe();
  }, [user, isProfileComplete]);

  const effectiveTripLoading = Boolean(
    user && isProfileComplete && (tripLoading || loadedTripsUid !== user.uid)
  );

  const handleLogout = async () => {
    try {
      await signOut(auth);
      setCurrentTripId(null);
      setTargetTab(null);
      setCurrentView('dashboard');
    } catch (error) {
      console.error("Error logging out:", error);
    }
  };

  const createNewTrip = (tripId = null) => {
    setNewTripModalConfig({
      isOpen: true,
      tripId: typeof tripId === 'string' ? tripId : null
    });
  };

  // --- Delete Trip Logic ---
  const confirmDeleteTrip = async (tripId, tripName) => {
    if (!tripId) return;

    const tripRef = doc(db,'artifacts', appId,'trips', tripId);
    // Verify current user is the trip owner before allowing deletion
    const tripSnap = await getDoc(tripRef);
    if (!tripSnap.exists()) throw new Error('Trip not found.');
    const tripData = tripSnap.data();
    if (tripData.ownerId !== user.uid) {
      throw new Error('Only the trip owner can delete this trip.');
    }
    const collaborators = tripData.collaborators || [];

      // Filter out current user (the deleter)
      const targetUsers = collaborators.filter(uid => uid !== user.uid);

      // Send notification to each collaborator
      await Promise.all(targetUsers.map(uid =>
        sendNotification(uid, {
          type:'trip_delete',
          tripId: null, // Trip is gone, so no ID to link to
          tripName: tripName ||'A trip',
          senderId: user.uid,
          senderName: user.displayName || user.email ||'Someone',
          message: `${user.displayName ||'Someone'} deleted the trip "${tripName ||'Untitled'}"`,
          timestamp: Date.now()
        })
      ));

      // 2. Delete the trip document (Global)
      await deleteDoc(tripRef);

      // 3. Close if currently open
      if (currentTripId === tripId) setCurrentTripId(null);

      // 4. Log Notification (Self)
      await addDoc(collection(db,'artifacts', appId,'users', user.uid,'notifications'), {
        type:'delete',
        message: `Trip'${tripName ||'Untitled'}' was deleted`,
        user: user.displayName ||'User',
        timestamp: Date.now(),
        read: false
      });

  };

  const deleteTrip = (e, tripId, tripName) => {
    e.stopPropagation();
    confirm({
      title: 'Delete Trip?',
      message: `Are you sure you want to delete "${tripName ||'Untitled'}"? This action cannot be undone.`,
      confirmLabel: 'Delete',
      isDestructive: true,
      onConfirm: () => confirmDeleteTrip(tripId, tripName)
    });
  };



  if (loading) {
    return <AppLoadingSkeleton />;
  }

  // Fallback destination check for transition screen
  const transitionDestination = (tripsList.length === 1 && tripsList[0].destination)
    ? tripsList[0].destination
    : null;

  if (isTransitioning) {
    return (
      <AuthLoadingTransition
        isDataReady={!effectiveTripLoading}
        destination={transitionDestination}
        onTransitionComplete={() => setIsTransitioning(false)}
      />
    );
  }

  // --- UNAUTHENTICATED OR PUBLIC VIEW HANDLER ---
  // If no user is logged in OR we are explicitly on a public route that we want to show even if logged in 
  // (though usually we'd redirect logged in users to dash, let's keep it simple: if (!user), show public site).
  if (!user) {
    return <PublicViews currentView={currentView} setCurrentView={setCurrentView} />;
  }

  // 1. Email Verification Check (Skip if no email, e.g. Phone Auth)
  if (user.email && !user.emailVerified) {
    return (
      <Suspense fallback={<AppLoadingSkeleton />}>
        <VerifyEmail user={user} />
      </Suspense>
    );
  }

  // 2. Profile Completion Check
  if (!isProfileComplete) {
    return (
      <Suspense fallback={<AppLoadingSkeleton />}>
        <ProfileCompletion user={user} onComplete={() => refreshProfile(user.uid)} />
      </Suspense>
    ); // Force refresh on completion
  }

  // If a specific trip is open, show the editor (Full screen mode)
  // If a specific trip is open, show the editor (Full screen mode)
  if (currentTripId) {
    // Verify user is a collaborator on this trip before rendering
    if (!effectiveTripLoading) {
      const isCollaborator = tripsList.some(t => t.id === currentTripId);
      if (!isCollaborator) {
        // User is not a collaborator — show access denied
        return (
          <TripAccessDenied
            onGoToTrips={() => {
              window.history.pushState({}, '', '/');
              setCurrentTripId(null);
              setCurrentView('trips');
            }}
          />
        );
      }
    }
    return (
      <Suspense fallback={<AppLoadingSkeleton />}>
        <TripDetail
          user={user}
          tripId={currentTripId}
          setCurrentTripId={setCurrentTripId}
          initialTab={targetTab}
          clearInitialTab={() => setTargetTab(null)}
        />
      </Suspense>
    );
  }

  // Default Layout with Sidebar
  return (
    <Suspense fallback={<AppLoadingSkeleton />}>
      <Layout
        user={user}
        handleLogout={handleLogout}
        currentView={currentView}
        setCurrentView={setCurrentView}
        setCurrentTripId={setCurrentTripId}
        tripsList={tripsList}
      >
        {/* --- Global SEO & View-Specific SEO --- */}
        <AppSEO currentView={currentView} />

        <AuthenticatedViews
          currentView={currentView}
          setCurrentView={setCurrentView}
          user={user}
          tripsList={tripsList}
          tripLoading={effectiveTripLoading}
          setCurrentTripId={setCurrentTripId}
          createNewTrip={createNewTrip}
          deleteTrip={deleteTrip}
          setTargetTab={setTargetTab}
          handleLogout={handleLogout}
        />

      </Layout>
      <NewTripModal
        isOpen={newTripModalConfig.isOpen}
        onClose={() => setNewTripModalConfig({ isOpen: false, tripId: null })}
        tripId={newTripModalConfig.tripId}
        user={user}
        setCurrentTripId={setCurrentTripId}
        setTargetTab={setTargetTab}
      />
    </Suspense>
  );
}
