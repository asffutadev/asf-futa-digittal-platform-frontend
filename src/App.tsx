/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { UserProfile, Notification, UserRole } from './types';
import { mockNotifications } from './data/mockData';
import { useDevState, devStateStore } from './dev/simulations/devState';
import { isAuthorizedAdminRole } from './types/adminTypes';
import { lazyWithRetry } from './utils/lazyWithRetry';

// Eager Core Screens
import Home from './screens/Home';
import OfflineSyncPage from './screens/OfflineSyncPage';
import AboutPage from './screens/AboutPage';
import BottomNav from './components/BottomNav';
import { ReminderOffset } from './types';

// Public & Authentication Screens (Lazy-loaded for Phase 3.4C.3 route code-splitting)
const PublicHome = lazyWithRetry(() => import('./screens/public/PublicHome'));
const Welcome = lazyWithRetry(() => import('./screens/Welcome'));
const SignIn = lazyWithRetry(() => import('./screens/SignIn'));
const Register = lazyWithRetry(() => import('./screens/Register'));
const CheckEmail = lazyWithRetry(() => import('./screens/CheckEmail'));
const WelcomeBack = lazyWithRetry(() => import('./screens/WelcomeBack'));

// Member Utility Screens (Lazy-loaded for Phase 3.4B.5 route code-splitting)
const Profile = lazyWithRetry(() => import('./screens/Profile'));
const Notifications = lazyWithRetry(() => import('./screens/Notifications'));
const SettingsPage = lazyWithRetry(() => import('./screens/SettingsPage'));
const BookmarksPage = lazyWithRetry(() => import('./screens/BookmarksPage'));
const HelpSupportPage = lazyWithRetry(() => import('./screens/HelpSupportPage'));

// Events and Announcements Screens (Lazy-loaded for Phase 3.4B.4 route code-splitting)
const AnnouncementHome = lazyWithRetry(() => import('./screens/AnnouncementHome'));
const AnnouncementDetail = lazyWithRetry(() => import('./screens/AnnouncementDetail'));
const EventHome = lazyWithRetry(() => import('./screens/EventHome'));
const EventSchedule = lazyWithRetry(() => import('./screens/EventSchedule'));
const EventDetail = lazyWithRetry(() => import('./screens/EventDetail'));

// Holy Bible, Bible Study, and Hymnal Screens (Lazy-loaded for Phase 3.4B.3 route code-splitting)
const BibleHome = lazyWithRetry(() => import('./screens/BibleHome'));
const BibleReaderPage = lazyWithRetry(() => import('./screens/BibleReaderPage'));
const BibleSearchPage = lazyWithRetry(() => import('./screens/BibleSearchPage'));
const BibleStudyHome = lazyWithRetry(() => import('./screens/BibleStudyHome'));
const BibleStudyReader = lazyWithRetry(() => import('./screens/BibleStudyReader'));
const BibleStudyArchive = lazyWithRetry(() => import('./screens/BibleStudyArchive'));
const HymnHome = lazyWithRetry(() => import('./screens/HymnHome'));
const HymnReader = lazyWithRetry(() => import('./screens/HymnReader'));

// Foundational School Screens (Lazy-loaded for Phase 3.4B.2 route code-splitting)
const FSHome = lazyWithRetry(() => import('./screens/FSHome'));
const FSMaterials = lazyWithRetry(() => import('./screens/FSMaterials'));
const FSReader = lazyWithRetry(() => import('./screens/FSReader'));
const FSRestricted = lazyWithRetry(() => import('./screens/FSRestricted'));
const FSOffline = lazyWithRetry(() => import('./screens/FSOffline'));

// Admin Platform Screens (Lazy-loaded for Phase 3.4B.1 route code-splitting)
const AdminLayout = lazyWithRetry(() => import('./screens/admin/AdminLayout').then(m => ({ default: m.AdminLayout })));
const AdminEntry = lazyWithRetry(() => import('./screens/admin/AdminEntry').then(m => ({ default: m.AdminEntry })));
const AdminDashboard = lazyWithRetry(() => import('./screens/admin/AdminDashboard').then(m => ({ default: m.AdminDashboard })));
const AdminContentLibrary = lazyWithRetry(() => import('./screens/admin/AdminContentLibrary').then(m => ({ default: m.AdminContentLibrary })));
const AdminContentEditor = lazyWithRetry(() => import('./screens/admin/AdminContentEditor').then(m => ({ default: m.AdminContentEditor })));
const AdminContentPreview = lazyWithRetry(() => import('./screens/admin/AdminContentPreview').then(m => ({ default: m.AdminContentPreview })));
const AdminMediaLibrary = lazyWithRetry(() => import('./screens/admin/AdminMediaLibrary').then(m => ({ default: m.AdminMediaLibrary })));
const AdminMembers = lazyWithRetry(() => import('./screens/admin/AdminMembers').then(m => ({ default: m.AdminMembers })));
const AdminEvents = lazyWithRetry(() => import('./screens/admin/AdminEvents').then(m => ({ default: m.AdminEvents })));
const AdminSettings = lazyWithRetry(() => import('./screens/admin/AdminSettings').then(m => ({ default: m.AdminSettings })));
const AdminLeadership = lazyWithRetry(() => import('./screens/admin/AdminLeadership').then(m => ({ default: m.AdminLeadership })));
const AdminHandover = lazyWithRetry(() => import('./screens/admin/AdminHandover').then(m => ({ default: m.AdminHandover })));
const AdminGovernance = lazyWithRetry(() => import('./screens/admin/AdminGovernance').then(m => ({ default: m.AdminGovernance })));
const AdminGovernanceDetail = lazyWithRetry(() => import('./screens/admin/AdminGovernanceDetail').then(m => ({ default: m.AdminGovernanceDetail })));
const AdminSystemHealth = lazyWithRetry(() => import('./screens/admin/AdminSystemHealth').then(m => ({ default: m.AdminSystemHealth })));
const AdminTechnicalLogs = lazyWithRetry(() => import('./screens/admin/AdminTechnicalLogs').then(m => ({ default: m.AdminTechnicalLogs })));
const AdminSystemConfiguration = lazyWithRetry(() => import('./screens/admin/AdminSystemConfiguration').then(m => ({ default: m.AdminSystemConfiguration })));
const AdminRoleAssignmentExecution = lazyWithRetry(() => import('./screens/admin/AdminRoleAssignmentExecution').then(m => ({ default: m.AdminRoleAssignmentExecution })));
const AdminWebsiteContentEditor = lazyWithRetry(() => import('./screens/admin/AdminWebsiteContentEditor').then(m => ({ default: m.AdminWebsiteContentEditor })));
const AdminBibleStudyDashboard = lazyWithRetry(() => import('./screens/admin/AdminBibleStudyDashboard').then(m => ({ default: m.AdminBibleStudyDashboard })));
const AdminPresidentAnalytics = lazyWithRetry(() => import('./screens/admin/AdminPresidentAnalytics').then(m => ({ default: m.AdminPresidentAnalytics })));

// Foundational School Admin Platform Screens (Lazy-loaded)
const AdminFSStudents = lazyWithRetry(() => import('./screens/admin/AdminFSStudents').then(m => ({ default: m.AdminFSStudents })));
const AdminFSAdmissions = lazyWithRetry(() => import('./screens/admin/AdminFSAdmissions').then(m => ({ default: m.AdminFSAdmissions })));
const AdminFSTeachers = lazyWithRetry(() => import('./screens/admin/AdminFSTeachers').then(m => ({ default: m.AdminFSTeachers })));
const AdminFSClasses = lazyWithRetry(() => import('./screens/admin/AdminFSClasses').then(m => ({ default: m.AdminFSClasses })));
const AdminFSMaterials = lazyWithRetry(() => import('./screens/admin/AdminFSMaterials').then(m => ({ default: m.AdminFSMaterials })));
const AdminFSActivity = lazyWithRetry(() => import('./screens/admin/AdminFSActivity').then(m => ({ default: m.AdminFSActivity })));

import { AdminRouteGuard } from './components/admin/AdminRouteGuard';
import { AdminLoadingFallback } from './components/admin/AdminLoadingFallback';
import { AdminRouteErrorBoundary } from './components/admin/AdminRouteErrorBoundary';
import { FSLoadingFallback } from './components/fs/FSLoadingFallback';
import { FSRouteErrorBoundary } from './components/fs/FSRouteErrorBoundary';
import { MemberRouteLoadingFallback } from './components/common/MemberRouteLoadingFallback';
import { MemberRouteErrorBoundary } from './components/common/MemberRouteErrorBoundary';

interface AdminLazyWrapperProps {
  children: React.ReactNode;
  message?: string;
  fallbackTitle?: string;
}

const AdminLazyWrapper: React.FC<AdminLazyWrapperProps> = ({
  children,
  message,
  fallbackTitle
}) => (
  <AdminRouteErrorBoundary fallbackTitle={fallbackTitle}>
    <Suspense fallback={<AdminLoadingFallback message={message} />}>
      {children}
    </Suspense>
  </AdminRouteErrorBoundary>
);

interface FSLazyWrapperProps {
  children: React.ReactNode;
  message?: string;
  fallbackTitle?: string;
}

const FSLazyWrapper: React.FC<FSLazyWrapperProps> = ({
  children,
  message,
  fallbackTitle
}) => (
  <FSRouteErrorBoundary fallbackTitle={fallbackTitle}>
    <Suspense fallback={<FSLoadingFallback message={message} />}>
      {children}
    </Suspense>
  </FSRouteErrorBoundary>
);

interface MemberLazyWrapperProps {
  children: React.ReactNode;
  message?: string;
  fallbackTitle?: string;
}

const MemberLazyWrapper: React.FC<MemberLazyWrapperProps> = ({
  children,
  message,
  fallbackTitle
}) => (
  <MemberRouteErrorBoundary fallbackTitle={fallbackTitle}>
    <Suspense fallback={<MemberRouteLoadingFallback message={message} />}>
      {children}
    </Suspense>
  </MemberRouteErrorBoundary>
);

interface PublicAuthLazyWrapperProps {
  children: React.ReactNode;
  message?: string;
  fallbackTitle?: string;
}

const PublicAuthLazyWrapper: React.FC<PublicAuthLazyWrapperProps> = ({
  children,
  message,
  fallbackTitle
}) => (
  <MemberRouteErrorBoundary fallbackTitle={fallbackTitle}>
    <Suspense fallback={<MemberRouteLoadingFallback message={message} />}>
      {children}
    </Suspense>
  </MemberRouteErrorBoundary>
);

// Components
import { DevToolsDrawer } from './dev/DevToolsDrawer';
import Header from './components/Header';
import NavigationDrawer from './components/NavigationDrawer';
import PushOptInToast from './components/notifications/PushOptInToast';
import { authService } from './services/auth/auth.service';
import { APP_CONFIG } from './config/app.config';
import { resolveSafePostAuthPath } from './utils/security';

function AppContent() {
  const location = useLocation();
  const navigate = useNavigate();
  const devState = useDevState();

  const [currentUser, setCurrentUser] = useState<UserProfile | null>(() => {
    try {
      return authService.getCurrentUser();
    } catch {
      return null;
    }
  });

  const [isAuthLoading, setIsAuthLoading] = useState<boolean>(() => {
    // When using the live backend and no initial cached user is present, mark loading
    return !APP_CONFIG.features.useMockServices && !authService.getCurrentUser();
  });

  // Verify backend session on mount in production mode
  useEffect(() => {
    if (!APP_CONFIG.features.useMockServices) {
      let isSubscribed = true;
      authService.fetchCurrentUser()
        .then(user => {
          if (isSubscribed) {
            setCurrentUser(user);
          }
        })
        .catch((err) => {
          if (isSubscribed) {
            if (err?.code === 'INVALID_USER_CONTRACT') {
              console.error('[App] Auth contract violation on /api/auth/me:', err);
            }
            // Preserve cached session for network issues or 403
            const cached = authService.getCurrentUser();
            if (cached) {
              setCurrentUser(cached);
            } else {
              setCurrentUser(null);
            }
          }
        })
        .finally(() => {
          if (isSubscribed) {
            setIsAuthLoading(false);
          }
        });

      return () => {
        isSubscribed = false;
      };
    }
  }, []);

  const [notifications, setNotifications] = useState<Notification[]>(() => {
    try {
      const saved = localStorage.getItem('asf_notifications');
      return saved ? JSON.parse(saved) : mockNotifications;
    } catch {
      return mockNotifications;
    }
  });

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isOfflineSimulated, setIsOfflineSimulated] = useState(false);
  const [isRestrictedSimulated, setIsRestrictedSimulated] = useState(false);
  const [activeVersionId, setActiveVersionId] = useState('kjv');


  const [bookmarkedStudyIds, setBookmarkedStudyIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('asf_bookmarked_studies');
      return saved ? JSON.parse(saved) : ['study-01'];
    } catch {
      return ['study-01'];
    }
  });

  useEffect(() => {
    localStorage.setItem('asf_bookmarked_studies', JSON.stringify(bookmarkedStudyIds));
  }, [bookmarkedStudyIds]);

  const handleToggleBookmarkStudy = (id: string) => {
    setBookmarkedStudyIds(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const [bookmarkedHymnIds, setBookmarkedHymnIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('asf_bookmarked_hymns');
      return saved ? JSON.parse(saved) : ['sop-12'];
    } catch {
      return ['sop-12'];
    }
  });

  useEffect(() => {
    localStorage.setItem('asf_bookmarked_hymns', JSON.stringify(bookmarkedHymnIds));
  }, [bookmarkedHymnIds]);

  const handleToggleBookmarkHymn = (id: string) => {
    setBookmarkedHymnIds(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const [readAnnouncementIds, setReadAnnouncementIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('asf_read_announcements');
      return saved ? JSON.parse(saved) : ['ann-03', 'ann-04', 'ann-05'];
    } catch {
      return ['ann-03', 'ann-04', 'ann-05'];
    }
  });

  useEffect(() => {
    localStorage.setItem('asf_read_announcements', JSON.stringify(readAnnouncementIds));
  }, [readAnnouncementIds]);

  const handleMarkAnnouncementAsRead = (id: string) => {
    setReadAnnouncementIds(prev => 
      prev.includes(id) ? prev : [...prev, id]
    );
  };

  const [remindedEventIds, setRemindedEventIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('asf_event_reminders');
      return saved ? JSON.parse(saved) : ['evt-01', 'evt-04'];
    } catch {
      return ['evt-01', 'evt-04'];
    }
  });

  useEffect(() => {
    localStorage.setItem('asf_event_reminders', JSON.stringify(remindedEventIds));
  }, [remindedEventIds]);

  const handleToggleEventReminder = (id: string, offset?: ReminderOffset): boolean => {
    let newState = false;
    if (remindedEventIds.includes(id) && !offset) {
      setRemindedEventIds(prev => prev.filter(i => i !== id));
      newState = false;
    } else {
      setRemindedEventIds(prev => prev.includes(id) ? prev : [...prev, id]);
      newState = true;
    }
    return newState;
  };

  // Sync state modifications to local storage for persistence
  useEffect(() => {
    if (currentUser) {
      localStorage.setItem('asf_user_session', JSON.stringify(currentUser));
    } else if (!isAuthLoading) {
      localStorage.removeItem('asf_user_session');
    }
  }, [currentUser, isAuthLoading]);

  useEffect(() => {
    localStorage.setItem('asf_notifications', JSON.stringify(notifications));
  }, [notifications]);

  // Auth Action handlers
  const handleLoginSuccess = useCallback((userOrFields: UserProfile | {
    name: string;
    email: string;
    department: string;
    level: string;
    subgroup?: string;
    role?: UserRole;
  }) => {
    let profile: UserProfile;

    if ('id' in userOrFields && userOrFields.id) {
      // It is already a full UserProfile object
      profile = userOrFields as UserProfile;
    } else {
      let role: UserRole = userOrFields.role || 'Member';
      const lowerEmail = userOrFields.email.toLowerCase();
      if (lowerEmail === 'admin@asf-futa.org') {
        role = 'Publicity Coordinator';
      } else if (lowerEmail === 'president@asf-futa.org') {
        role = 'President / Executive';
      }

      const levelStr = userOrFields.level || '400 Level';
      profile = {
        id: `user_${Date.now()}`,
        name: userOrFields.name,
        email: userOrFields.email,
        department: userOrFields.department,
        academicLevel: levelStr,
        level: levelStr,
        subgroup: userOrFields.subgroup,
        roles: [role],
        role: role,
        accountStatus: 'Active',
        membershipStatus: levelStr === 'Alumni' ? 'Alumni' : 'Active Student',
        isAlumni: levelStr === 'Alumni'
      };
    }

    setCurrentUser(profile);
    try {
      localStorage.setItem('asf_user_session', JSON.stringify(profile));
    } catch {
      // storage quota or disabled
    }
  }, []);

  const handleUpdateProfile = (updatedProfile: UserProfile) => {
    setCurrentUser(updatedProfile);
  };

  const handleRoleChange = (newRole: UserRole) => {
    if (!APP_CONFIG.features.enableDevSimulations) {
      return;
    }
    let updatedUser: UserProfile;
    if (currentUser) {
      const currentLevel = currentUser.academicLevel || currentUser.level || '400 Level';
      const newLevel = newRole === 'Alumni' ? 'Alumni' : (currentLevel === 'Alumni' ? '400 Level' : currentLevel);
      updatedUser = {
        ...currentUser,
        roles: [newRole],
        role: newRole,
        academicLevel: newLevel,
        level: newLevel,
        membershipStatus: newLevel === 'Alumni' ? 'Alumni' : 'Active Student',
        isAlumni: newRole === 'Alumni' || newLevel === 'Alumni',
      };
    } else {
      // Auto-provision an active mock session for testing screen flows seamlessly
      const targetLevel = newRole === 'Alumni' ? 'Alumni' : '400 Level';
      updatedUser = {
        id: 'user_active_session',
        name: newRole === 'President / Executive' 
          ? 'Temiloluwa Afolabi (President)' 
          : newRole === 'Publicity Coordinator' 
          ? 'Deborah Adeleke (Publicity)' 
          : newRole === 'VP / FS Coordinator' 
          ? 'Emmanuel Olufemi (VP / FS)' 
          : newRole === 'General Secretary'
          ? 'Grace Adebayo (Gen. Secretary)'
          : newRole === 'Bible Study Coordinator'
          ? 'Samuel Ajayi (Bible Study)'
          : newRole === 'FS Teacher' 
          ? 'David Adeleke (FS Teacher)' 
          : newRole === 'FS Student' 
          ? 'Grace Joshua (FS Student)' 
          : newRole === 'Alumni' 
          ? 'Bro. Segun Fafiolu (Alumni)' 
          : 'Temiloluwa Afolabi',
        email: newRole === 'President / Executive' 
          ? 'president@asf-futa.org' 
          : newRole === 'Publicity Coordinator' 
          ? 'publicity@asf-futa.org' 
          : 'member@asf-futa.org',
        department: 'Computer Science',
        academicLevel: targetLevel,
        level: targetLevel,
        subgroup: newRole === 'President / Executive' 
          ? 'Executive Council' 
          : newRole === 'Publicity Coordinator' 
          ? 'Publicity & Editorial' 
          : newRole === 'FS Teacher' 
          ? 'Foundational School Facilitator' 
          : 'Technical Team',
        roles: [newRole],
        role: newRole,
        accountStatus: 'Active',
        membershipStatus: targetLevel === 'Alumni' ? 'Alumni' : 'Active Student',
        isAlumni: newRole === 'Alumni'
      };
    }

    setCurrentUser(updatedUser);
    try {
      localStorage.setItem('asf_user_session', JSON.stringify(updatedUser));
    } catch {
      // ignore
    }

    // Auto navigate flow if appropriate
    if (location.pathname === '/' || location.pathname === '/sign-in' || location.pathname === '/portal') {
      navigate('/home');
    } else if (location.pathname.startsWith('/admin') && !isAuthorizedAdminRole(newRole)) {
      navigate('/home');
    }
  };

  // Sync devState role changes if triggered externally
  useEffect(() => {
    if (devState.simulatedRoleOverride && currentUser && currentUser.role !== devState.simulatedRoleOverride) {
      handleRoleChange(devState.simulatedRoleOverride);
    }
  }, [devState.simulatedRoleOverride]);

  const handleToggleRole = (newRole: UserRole) => {
    handleRoleChange(newRole);
  };

  const handleLogout = async (): Promise<void> => {
    await authService.logout();
    setCurrentUser(null);
    localStorage.removeItem(APP_CONFIG.storageKeys.userSession);
    localStorage.removeItem(APP_CONFIG.storageKeys.authToken);
  };


  // Notification handlers
  const handleMarkAllAsRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  };

  const handleClearAll = () => {
    setNotifications([]);
  };

  const handleToggleRead = (id: string) => {
    setNotifications(prev => prev.map(n => {
      if (n.id === id) {
        return { ...n, read: !n.read };
      }
      return n;
    }));
  };

  const unreadCount = notifications.filter(n => !n.read).length;

  // Render Layout Helper: wraps screens with Header and Drawer when authenticated
  const renderLayout = (component: React.ReactNode, options: { hideHeader?: boolean } = {}) => {
    if (isAuthLoading) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[var(--color-bg-primary)]">
          <div className="w-8 h-8 border-2 border-[var(--color-primary)] border-t-transparent rounded-full animate-spin" />
        </div>
      );
    }

    if (!currentUser) {
      // Unauthenticated guard redirect
      return <Navigate to="/" replace />;
    }

    return (
      <div className="app-container">
        {/* Sticky App Header */}
        {!options.hideHeader && (
          <Header 
            onMenuClick={() => setIsDrawerOpen(true)} 
            unreadCount={unreadCount} 
          />
        )}
        
        {/* Sliding drawer */}
        <NavigationDrawer
          isOpen={isDrawerOpen}
          onClose={() => setIsDrawerOpen(false)}
          currentUser={currentUser}
          onLogout={handleLogout}
        />

        {/* Content canvas pane */}
        <main className="flex-1 flex flex-col overflow-y-auto pb-16 md:pb-0">
          {component}
        </main>

        {/* Mobile sticky bottom nav */}
        <BottomNav />
      </div>
    );
  };

  return (
    <>
    <Routes>
      {/* Public Website */}
      <Route 
        path="/" 
        element={
          <PublicAuthLazyWrapper message="Loading website..." fallbackTitle="Unable to load website">
            <PublicHome />
          </PublicAuthLazyWrapper>
        } 
      />
      {/* Unauthenticated / Landing Screens for Portal */}
      <Route 
        path="/portal" 
        element={isAuthLoading ? null : (currentUser ? <Navigate to="/home" replace /> : (
          <PublicAuthLazyWrapper message="Loading Portal..." fallbackTitle="Unable to load Portal">
            <Welcome />
          </PublicAuthLazyWrapper>
        ))} 
      />
      <Route 
        path="/sign-in" 
        element={isAuthLoading ? null : (currentUser ? <Navigate to={resolveSafePostAuthPath(location.state)} replace /> : (
          <PublicAuthLazyWrapper message="Loading Sign In..." fallbackTitle="Unable to load Sign In">
            <SignIn onLoginSuccess={handleLoginSuccess} />
          </PublicAuthLazyWrapper>
        ))} 
      />
      <Route 
        path="/register" 
        element={isAuthLoading ? null : (currentUser ? <Navigate to="/home" replace /> : (
          <PublicAuthLazyWrapper message="Loading Registration..." fallbackTitle="Unable to load Registration">
            <Register onLoginSuccess={handleLoginSuccess} />
          </PublicAuthLazyWrapper>
        ))} 
      />
      <Route 
        path="/check-email" 
        element={isAuthLoading ? null : (currentUser ? <Navigate to="/home" replace /> : (
          <PublicAuthLazyWrapper message="Loading..." fallbackTitle="Unable to load verification screen">
            <CheckEmail />
          </PublicAuthLazyWrapper>
        ))} 
      />
      <Route 
        path="/welcome-back" 
        element={
          <PublicAuthLazyWrapper message="Verifying session..." fallbackTitle="Unable to verify authentication">
            <WelcomeBack onLoginSuccess={handleLoginSuccess} />
          </PublicAuthLazyWrapper>
        } 
      />
      <Route 
        path="/auth/verify" 
        element={
          <PublicAuthLazyWrapper message="Verifying session..." fallbackTitle="Unable to verify authentication">
            <WelcomeBack onLoginSuccess={handleLoginSuccess} />
          </PublicAuthLazyWrapper>
        } 
      />

      {/* Authenticated Member Core Screens */}
      <Route 
        path="/home" 
        element={renderLayout(<Home currentUser={currentUser} />)} 
      />
      <Route 
        path="/profile" 
        element={renderLayout(
          <MemberLazyWrapper fallbackTitle="Unable to load Profile" message="Loading Profile...">
            <Profile 
              currentUser={currentUser} 
              onUpdateProfile={handleUpdateProfile}
              onToggleRole={handleToggleRole}
            />
          </MemberLazyWrapper>
        )} 
      />
      <Route 
        path="/notifications" 
        element={renderLayout(
          <MemberLazyWrapper fallbackTitle="Unable to load Notifications" message="Loading Notifications...">
            <Notifications 
              notifications={notifications}
              onMarkAllAsRead={handleMarkAllAsRead}
              onClearAll={handleClearAll}
              onToggleRead={handleToggleRead}
              currentUser={currentUser}
            />
          </MemberLazyWrapper>
        )} 
      />

      {/* Support & Utility Routes */}
      <Route 
        path="/help" 
        element={renderLayout(
          <MemberLazyWrapper fallbackTitle="Unable to load Help & Support" message="Loading Help & Support...">
            <HelpSupportPage />
          </MemberLazyWrapper>
        )} 
      />
      <Route 
        path="/help-support" 
        element={<Navigate to="/help" replace />} 
      />
      <Route 
        path="/offline-sync" 
        element={renderLayout(
          <OfflineSyncPage 
            isOfflineSimulated={isOfflineSimulated}
            onToggleOffline={() => setIsOfflineSimulated(!isOfflineSimulated)}
          />
        )} 
      />
      <Route 
        path="/settings" 
        element={renderLayout(
          <MemberLazyWrapper fallbackTitle="Unable to load Settings" message="Loading Settings...">
            <SettingsPage 
              onLogout={handleLogout}
            />
          </MemberLazyWrapper>
        )} 
      />
      <Route 
        path="/about" 
        element={renderLayout(<AboutPage />)} 
      />
      <Route 
        path="/bookmarks" 
        element={renderLayout(
          <MemberLazyWrapper fallbackTitle="Unable to load Bookmarks" message="Loading Bookmarks...">
            <BookmarksPage />
          </MemberLazyWrapper>
        )} 
      />

      {/* Holy Bible Experience routes */}
      <Route 
        path="/bible" 
        element={renderLayout(
          <MemberLazyWrapper fallbackTitle="Unable to load Holy Bible" message="Loading Holy Bible...">
            <BibleHome 
              isOfflineSimulated={isOfflineSimulated}
              onToggleOffline={() => setIsOfflineSimulated(!isOfflineSimulated)}
              activeVersionId={activeVersionId}
              onVersionChange={setActiveVersionId}
            />
          </MemberLazyWrapper>
        )} 
      />
      <Route 
        path="/bible/read/:bookId/:chapterId" 
        element={renderLayout(
          <MemberLazyWrapper fallbackTitle="Unable to load Bible Reader" message="Loading Scripture...">
            <BibleReaderPage 
              isOfflineSimulated={isOfflineSimulated}
              activeVersionId={activeVersionId}
              onVersionChange={setActiveVersionId}
            />
          </MemberLazyWrapper>,
          { hideHeader: true }
        )} 
      />
      <Route 
        path="/bible/read/:bookId/:chapterId/:verseId" 
        element={renderLayout(
          <MemberLazyWrapper fallbackTitle="Unable to load Bible Reader" message="Loading Scripture...">
            <BibleReaderPage 
              isOfflineSimulated={isOfflineSimulated}
              activeVersionId={activeVersionId}
              onVersionChange={setActiveVersionId}
            />
          </MemberLazyWrapper>,
          { hideHeader: true }
        )} 
      />
      <Route 
        path="/bible/:bookId/:chapterId" 
        element={renderLayout(
          <MemberLazyWrapper fallbackTitle="Unable to load Bible Reader" message="Loading Scripture...">
            <BibleReaderPage 
              isOfflineSimulated={isOfflineSimulated}
              activeVersionId={activeVersionId}
              onVersionChange={setActiveVersionId}
            />
          </MemberLazyWrapper>,
          { hideHeader: true }
        )} 
      />
      <Route 
        path="/bible/:bookId/:chapterId/:verseId" 
        element={renderLayout(
          <MemberLazyWrapper fallbackTitle="Unable to load Bible Reader" message="Loading Scripture...">
            <BibleReaderPage 
              isOfflineSimulated={isOfflineSimulated}
              activeVersionId={activeVersionId}
              onVersionChange={setActiveVersionId}
            />
          </MemberLazyWrapper>,
          { hideHeader: true }
        )} 
      />
      <Route 
        path="/bible/search" 
        element={renderLayout(
          <MemberLazyWrapper fallbackTitle="Unable to load Bible Search" message="Loading Bible Search...">
            <BibleSearchPage 
              activeVersionId={activeVersionId}
            />
          </MemberLazyWrapper>
        )} 
      />

      {/* Bible Study Experience routes (Batch 03) */}
      <Route 
        path="/bible-study" 
        element={renderLayout(
          <MemberLazyWrapper fallbackTitle="Unable to load Bible Study" message="Loading Bible Study...">
            <BibleStudyHome 
              isOfflineSimulated={isOfflineSimulated}
              onToggleOffline={() => setIsOfflineSimulated(!isOfflineSimulated)}
              bookmarkedStudyIds={bookmarkedStudyIds}
            />
          </MemberLazyWrapper>
        )} 
      />
      <Route 
        path="/bible-study/read/:studyId" 
        element={renderLayout(
          <MemberLazyWrapper fallbackTitle="Unable to load Bible Study Outline" message="Loading Study Outline...">
            <BibleStudyReader 
              bookmarkedStudyIds={bookmarkedStudyIds}
              onToggleBookmark={handleToggleBookmarkStudy}
              activeVersionId={activeVersionId}
            />
          </MemberLazyWrapper>,
          { hideHeader: true }
        )} 
      />
      <Route 
        path="/bible-study/:studyId" 
        element={renderLayout(
          <MemberLazyWrapper fallbackTitle="Unable to load Bible Study Outline" message="Loading Study Outline...">
            <BibleStudyReader 
              bookmarkedStudyIds={bookmarkedStudyIds}
              onToggleBookmark={handleToggleBookmarkStudy}
              activeVersionId={activeVersionId}
            />
          </MemberLazyWrapper>,
          { hideHeader: true }
        )} 
      />
      <Route 
        path="/bible-study/archive" 
        element={renderLayout(
          <MemberLazyWrapper fallbackTitle="Unable to load Bible Study Archive" message="Loading Study Archive...">
            <BibleStudyArchive 
              bookmarkedStudyIds={bookmarkedStudyIds}
            />
          </MemberLazyWrapper>
        )} 
      />

      {/* Hymn Book Experience routes (Batch 04) */}
      <Route 
        path="/hymns" 
        element={renderLayout(
          <MemberLazyWrapper fallbackTitle="Unable to load Hymn Book" message="Loading Hymn Book...">
            <HymnHome 
              isOfflineSimulated={isOfflineSimulated}
              onToggleOffline={() => setIsOfflineSimulated(!isOfflineSimulated)}
              bookmarkedHymnIds={bookmarkedHymnIds}
            />
          </MemberLazyWrapper>
        )} 
      />
      <Route 
        path="/hymns/bookmarks" 
        element={renderLayout(
          <MemberLazyWrapper fallbackTitle="Unable to load Bookmarked Hymns" message="Loading Bookmarked Hymns...">
            <HymnHome 
              isOfflineSimulated={isOfflineSimulated}
              onToggleOffline={() => setIsOfflineSimulated(!isOfflineSimulated)}
              bookmarkedHymnIds={bookmarkedHymnIds}
            />
          </MemberLazyWrapper>
        )} 
      />
      <Route 
        path="/hymns/search" 
        element={renderLayout(
          <MemberLazyWrapper fallbackTitle="Unable to load Hymn Search" message="Loading Hymn Search...">
            <HymnHome 
              isOfflineSimulated={isOfflineSimulated}
              onToggleOffline={() => setIsOfflineSimulated(!isOfflineSimulated)}
              bookmarkedHymnIds={bookmarkedHymnIds}
            />
          </MemberLazyWrapper>
        )} 
      />
      <Route 
        path="/hymns/read/:hymnId" 
        element={renderLayout(
          <MemberLazyWrapper fallbackTitle="Unable to load Hymn" message="Loading Hymn...">
            <HymnReader 
              isOfflineSimulated={isOfflineSimulated}
              bookmarkedHymnIds={bookmarkedHymnIds}
              onToggleBookmark={handleToggleBookmarkHymn}
            />
          </MemberLazyWrapper>,
          { hideHeader: true }
        )} 
      />
      <Route 
        path="/hymns/:hymnId" 
        element={renderLayout(
          <MemberLazyWrapper fallbackTitle="Unable to load Hymn" message="Loading Hymn...">
            <HymnReader 
              isOfflineSimulated={isOfflineSimulated}
              bookmarkedHymnIds={bookmarkedHymnIds}
              onToggleBookmark={handleToggleBookmarkHymn}
            />
          </MemberLazyWrapper>,
          { hideHeader: true }
        )} 
      />

      {/* Announcement Experience routes (Batch 05A) */}
      <Route 
        path="/announcements" 
        element={renderLayout(
          <MemberLazyWrapper fallbackTitle="Unable to load Announcements" message="Loading Announcements...">
            <AnnouncementHome 
              isOfflineSimulated={isOfflineSimulated}
              onToggleOffline={() => setIsOfflineSimulated(!isOfflineSimulated)}
              readAnnouncementIds={readAnnouncementIds}
              onMarkAsRead={handleMarkAnnouncementAsRead}
            />
          </MemberLazyWrapper>
        )} 
      />
      <Route 
        path="/announcements/:announcementId" 
        element={renderLayout(
          <MemberLazyWrapper fallbackTitle="Unable to load Announcement" message="Loading Announcement...">
            <AnnouncementDetail 
              isOfflineSimulated={isOfflineSimulated}
              onMarkAsRead={handleMarkAnnouncementAsRead}
            />
          </MemberLazyWrapper>
        )} 
      />

      {/* Events Experience routes (Batch 05B) */}
      <Route 
        path="/events" 
        element={renderLayout(
          <MemberLazyWrapper fallbackTitle="Unable to load Events" message="Loading Events...">
            <EventHome 
              isOfflineSimulated={isOfflineSimulated}
              onToggleOffline={() => setIsOfflineSimulated(!isOfflineSimulated)}
              remindedEventIds={remindedEventIds}
            />
          </MemberLazyWrapper>
        )} 
      />
      <Route 
        path="/events/schedule" 
        element={renderLayout(
          <MemberLazyWrapper fallbackTitle="Unable to load Event Schedule" message="Loading Event Schedule...">
            <EventSchedule 
              isOfflineSimulated={isOfflineSimulated}
            />
          </MemberLazyWrapper>
        )} 
      />
      <Route 
        path="/events/:eventId" 
        element={renderLayout(
          <MemberLazyWrapper fallbackTitle="Unable to load Event Details" message="Loading Event Details...">
            <EventDetail 
              isOfflineSimulated={isOfflineSimulated}
              remindedEventIds={remindedEventIds}
              onToggleReminder={handleToggleEventReminder}
            />
          </MemberLazyWrapper>
        )} 
      />

      {/* Foundational School Experience routes (Batch 06) */}
      <Route 
        path="/fs" 
        element={renderLayout(
          <FSLazyWrapper message="Loading Foundational School...">
            <FSHome 
              isOfflineSimulated={isOfflineSimulated}
              onToggleOffline={() => setIsOfflineSimulated(!isOfflineSimulated)}
              isRestrictedSimulated={isRestrictedSimulated}
              onToggleRestricted={() => setIsRestrictedSimulated(!isRestrictedSimulated)}
            />
          </FSLazyWrapper>
        )} 
      />
      <Route 
        path="/foundational-school" 
        element={<Navigate to="/fs" replace />} 
      />
      <Route 
        path="/fs/materials" 
        element={renderLayout(
          <FSLazyWrapper message="Loading course materials...">
            <FSMaterials 
              isOfflineSimulated={isOfflineSimulated}
              onToggleOffline={() => setIsOfflineSimulated(!isOfflineSimulated)}
              isRestrictedSimulated={isRestrictedSimulated}
              onToggleRestricted={() => setIsRestrictedSimulated(!isRestrictedSimulated)}
            />
          </FSLazyWrapper>
        )} 
      />
      <Route 
        path="/foundational-school/materials" 
        element={<Navigate to="/fs/materials" replace />} 
      />
      <Route 
        path="/fs/materials/:materialId" 
        element={renderLayout(
          <FSLazyWrapper message="Opening study reader...">
            <FSReader />
          </FSLazyWrapper>,
          { hideHeader: true }
        )} 
      />
      <Route 
        path="/foundational-school/materials/:materialId" 
        element={<Navigate to="/fs/materials" replace />} 
      />
      <Route 
        path="/fs/restricted" 
        element={renderLayout(
          <FSLazyWrapper message="Checking enrollment status...">
            <FSRestricted />
          </FSLazyWrapper>
        )} 
      />
      <Route 
        path="/foundational-school/restricted" 
        element={<Navigate to="/fs/restricted" replace />} 
      />
      <Route 
        path="/fs/offline" 
        element={renderLayout(
          <FSLazyWrapper message="Checking offline availability...">
            <FSOffline />
          </FSLazyWrapper>
        )} 
      />
      <Route 
        path="/foundational-school/offline" 
        element={<Navigate to="/fs/offline" replace />} 
      />

      {/* Authenticated ASF Admin Platform Routes */}
      <Route 
        path="/admin" 
        element={
          <AdminRouteErrorBoundary fallbackTitle="Unable to Load Administrative Portal">
            <Suspense fallback={<AdminLoadingFallback message="Initializing administrative portal..." fullPage />}>
              <AdminLayout />
            </Suspense>
          </AdminRouteErrorBoundary>
        }
      >
        <Route index element={<Navigate to="/admin/dashboard" replace />} />
        <Route 
          path="entry" 
          element={
            <AdminLazyWrapper message="Loading entry portal...">
              <AdminEntry />
            </AdminLazyWrapper>
          } 
        />
        <Route 
          path="dashboard" 
          element={
            <AdminLazyWrapper message="Loading administrative dashboard...">
              <AdminDashboard />
            </AdminLazyWrapper>
          } 
        />

        {/* Foundational School Executive Domain Routes */}
        <Route 
          path="fs/students" 
          element={
            <AdminRouteGuard requiredPermission="fs.students.view" moduleName="FS Students Management" requiredScope="FS Coordinator / Discipleship Oversight">
              <AdminLazyWrapper message="Loading students roster...">
                <AdminFSStudents />
              </AdminLazyWrapper>
            </AdminRouteGuard>
          } 
        />
        <Route 
          path="fs/admissions" 
          element={
            <AdminRouteGuard requiredPermission="fs.admissions.review" moduleName="FS Admissions & Applications" requiredScope="FS Coordinator / Discipleship Oversight">
              <AdminLazyWrapper message="Loading admissions portal...">
                <AdminFSAdmissions />
              </AdminLazyWrapper>
            </AdminRouteGuard>
          } 
        />
        <Route 
          path="fs/materials" 
          element={
            <AdminRouteGuard requiredPermission="fs.materials.manage" moduleName="FS Study Materials & Syllabus" requiredScope="FS Coordinator / Discipleship Oversight">
              <AdminLazyWrapper message="Loading study materials...">
                <AdminFSMaterials />
              </AdminLazyWrapper>
            </AdminRouteGuard>
          } 
        />
        <Route 
          path="fs/classes" 
          element={
            <AdminRouteGuard requiredPermission="fs.classes.manage" moduleName="FS Classes Management" requiredScope="FS Coordinator / Discipleship Oversight">
              <AdminLazyWrapper message="Loading class management...">
                <AdminFSClasses />
              </AdminLazyWrapper>
            </AdminRouteGuard>
          } 
        />
        <Route 
          path="fs/teachers" 
          element={
            <AdminRouteGuard requiredPermission="fs.teachers.assign" moduleName="FS Teachers & Assignments" requiredScope="FS Coordinator / Discipleship Oversight">
              <AdminLazyWrapper message="Loading teachers & instructors...">
                <AdminFSTeachers />
              </AdminLazyWrapper>
            </AdminRouteGuard>
          } 
        />
        <Route path="fs/activity" element={<Navigate to="/admin/dashboard" replace />} />

        {/* Global Executive Governance & Operations Routes */}
        <Route 
          path="leadership" 
          element={
            <AdminRouteGuard requiredPermission="leadership.view" moduleName="Executive Leadership & Appointments" requiredScope="President & Secretariat">
              <AdminLazyWrapper message="Loading leadership registry...">
                <AdminLeadership />
              </AdminLazyWrapper>
            </AdminRouteGuard>
          } 
        />
        <Route 
          path="handover" 
          element={
            <AdminRouteGuard requiredPermission="handover.view" moduleName="Executive Handover & Continuity" requiredScope="President & Executive Council">
              <AdminLazyWrapper message="Loading handover workspace...">
                <AdminHandover />
              </AdminLazyWrapper>
            </AdminRouteGuard>
          } 
        />
        <Route 
          path="governance" 
          element={
            <AdminRouteGuard requiredPermission="governance.view" moduleName="Fellowship Governance & Approvals" requiredScope="President & Executive Council">
              <AdminLazyWrapper message="Loading governance approvals...">
                <AdminGovernance />
              </AdminLazyWrapper>
            </AdminRouteGuard>
          } 
        />
        <Route 
          path="governance/:requestId" 
          element={
            <AdminRouteGuard requiredPermission="governance.view" moduleName="Fellowship Governance & Approvals" requiredScope="President & Executive Council">
              <AdminLazyWrapper message="Loading governance request...">
                <AdminGovernanceDetail />
              </AdminLazyWrapper>
            </AdminRouteGuard>
          } 
        />
        
        {/* Ministry Operations Routes */}
        <Route 
          path="website-content" 
          element={
            <AdminRouteGuard requiredPermission="website.editCopy" moduleName="Website Copy Editing" requiredScope="Publicity Coordinator">
              <AdminLazyWrapper message="Loading website copy editor...">
                <AdminWebsiteContentEditor />
              </AdminLazyWrapper>
            </AdminRouteGuard>
          } 
        />
        <Route 
          path="content" 
          element={
            <AdminRouteGuard requiredPermission="announcements.view" moduleName="Announcements Library" requiredScope="Publicity & Editorial Desk">
              <AdminLazyWrapper message="Loading announcements library...">
                <AdminContentLibrary />
              </AdminLazyWrapper>
            </AdminRouteGuard>
          } 
        />
        <Route 
          path="content/new" 
          element={
            <AdminRouteGuard requiredPermission="announcements.create" moduleName="Create Announcement" requiredScope="Publicity & Editorial Desk">
              <AdminLazyWrapper message="Initializing announcement composer...">
                <AdminContentEditor />
              </AdminLazyWrapper>
            </AdminRouteGuard>
          } 
        />
        <Route 
          path="content/edit/:id" 
          element={
            <AdminRouteGuard requiredPermission="announcements.edit" moduleName="Edit Announcement" requiredScope="Publicity & Editorial Desk">
              <AdminLazyWrapper message="Loading announcement editor...">
                <AdminContentEditor />
              </AdminLazyWrapper>
            </AdminRouteGuard>
          } 
        />
        <Route 
          path="content/preview/:id" 
          element={
            <AdminRouteGuard requiredPermission="announcements.view" moduleName="Preview Announcement" requiredScope="Publicity & Editorial Desk">
              <AdminLazyWrapper message="Loading announcement preview...">
                <AdminContentPreview />
              </AdminLazyWrapper>
            </AdminRouteGuard>
          } 
        />
        <Route 
          path="bible-study" 
          element={
            <AdminRouteGuard requiredPermission="bibleStudy.view" moduleName="Bible Study Outlines & Curriculum" requiredScope="Publicity Coordinator">
              <AdminLazyWrapper message="Loading Bible study workspace...">
                <AdminBibleStudyDashboard />
              </AdminLazyWrapper>
            </AdminRouteGuard>
          } 
        />
        <Route 
          path="media" 
          element={
            <AdminRouteGuard requiredPermission="media.view" moduleName="Media Library" requiredScope="Publicity & Media Desk">
              <AdminLazyWrapper message="Loading media assets...">
                <AdminMediaLibrary />
              </AdminLazyWrapper>
            </AdminRouteGuard>
          } 
        />
        <Route 
          path="members" 
          element={
            <AdminRouteGuard requiredPermission="members.view" moduleName="Members Directory" requiredScope="Secretariat & Membership Desk">
              <AdminLazyWrapper message="Loading fellowship directory...">
                <AdminMembers />
              </AdminLazyWrapper>
            </AdminRouteGuard>
          } 
        />
        <Route 
          path="events" 
          element={
            <AdminRouteGuard requiredPermission="events.view" moduleName="Events Management" requiredScope="Secretariat & Events Desk">
              <AdminLazyWrapper message="Loading events schedule...">
                <AdminEvents />
              </AdminLazyWrapper>
            </AdminRouteGuard>
          } 
        />
        <Route 
          path="programs" 
          element={
            <AdminRouteGuard requiredPermission="events.view" moduleName="Fellowship Programs Oversight" requiredScope="President & Secretariat">
              <AdminLazyWrapper message="Loading presidential programs...">
                <AdminEvents />
              </AdminLazyWrapper>
            </AdminRouteGuard>
          } 
        />
        <Route 
          path="analytics" 
          element={
            <AdminRouteGuard requiredPermission="analytics.view" moduleName="Fellowship Analytics & Overview" requiredScope="President / Executive">
              <AdminLazyWrapper message="Loading presidential analytics...">
                <AdminPresidentAnalytics />
              </AdminLazyWrapper>
            </AdminRouteGuard>
          } 
        />
        <Route 
          path="fellowship-overview" 
          element={
            <Navigate to="/admin/analytics" replace />
          } 
        />

        {/* System Administration Routes */}
        <Route 
          path="system-health" 
          element={
            <AdminRouteGuard requiredPermission="system.health.view" moduleName="System Health & Diagnostics" requiredScope="Technical Oversight">
              <AdminLazyWrapper message="Loading health diagnostics...">
                <AdminSystemHealth />
              </AdminLazyWrapper>
            </AdminRouteGuard>
          } 
        />
        <Route 
          path="logs" 
          element={
            <AdminRouteGuard requiredPermission="system.logs.view" moduleName="Technical Audit & Server Logs" requiredScope="Technical Oversight">
              <AdminLazyWrapper message="Loading audit & system logs...">
                <AdminTechnicalLogs />
              </AdminLazyWrapper>
            </AdminRouteGuard>
          } 
        />
        <Route 
          path="system-configuration" 
          element={
            <AdminRouteGuard requiredPermission="system.configuration.view" moduleName="Global System Configuration" requiredScope="President & Technical Oversight">
              <AdminLazyWrapper message="Loading system settings...">
                <AdminSystemConfiguration />
              </AdminLazyWrapper>
            </AdminRouteGuard>
          } 
        />
        <Route 
          path="role-assignment" 
          element={
            <AdminRouteGuard requiredPermission="leadership.assign" moduleName="Role Elevation & Secretarial Assignment" requiredScope="President & Secretariat">
              <AdminLazyWrapper message="Loading role elevation workspace...">
                <AdminRoleAssignmentExecution />
              </AdminLazyWrapper>
            </AdminRouteGuard>
          } 
        />
        <Route 
          path="role-assignment/:id" 
          element={
            <AdminRouteGuard requiredPermission="leadership.assign" moduleName="Role Elevation & Secretarial Assignment" requiredScope="President & Secretariat">
              <AdminLazyWrapper message="Loading assignment details...">
                <AdminRoleAssignmentExecution />
              </AdminLazyWrapper>
            </AdminRouteGuard>
          } 
        />
        <Route 
          path="settings" 
          element={
            <AdminRouteGuard
              disallowedRoles={['President / Executive']}
              moduleName="Platform Settings & Configuration"
              requiredScope="Technical Administration & Operations"
            >
              <AdminLazyWrapper message="Loading admin preferences...">
                <AdminSettings />
              </AdminLazyWrapper>
            </AdminRouteGuard>
          } 
        />
      </Route>


      {/* Fallback route redirection */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    <PushOptInToast
      currentUser={currentUser}
      isAuthLoading={isAuthLoading}
    />
    {APP_CONFIG.features.enableDevSimulations && (
      <DevToolsDrawer 
        currentRole={currentUser?.role || devState.simulatedRoleOverride || 'Member'} 
        onRoleChange={handleRoleChange} 
      />
    )}
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
}

