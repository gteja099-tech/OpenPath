import { useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { AccessibilityProvider } from './context/AccessibilityContext';
import { AuthProvider } from './context/AuthContext';
import { TranslationAssistantProvider } from './context/TranslationAssistantContext';
import AccessibilityPanel from './components/AccessibilityPanel';
import FloatingTranslationAssistant from './components/FloatingTranslationAssistant';
import TextSelectionMenu from './components/TextSelectionMenu';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ProtectedRoute from './components/ProtectedRoute';

import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import LearnerDashboard from './pages/LearnerDashboard';
import ContributorDashboard from './pages/ContributorDashboard';
import ReviewerDashboard from './pages/ReviewerDashboard';
import NotFoundPage from './pages/NotFoundPage';
import ProfilePage from './pages/ProfilePage';

import ExploreResourcesPage from './pages/learner/ExploreResourcesPage';
import ResourceDetailPage from './pages/learner/ResourceDetailPage';
import LearningPathsPage from './pages/learner/LearningPathsPage';
import LearningProgressPage from './pages/learner/LearningProgressPage';
import StudyGoalsPage from './pages/learner/StudyGoalsPage';
import TaskManagerPage from './pages/learner/TaskManagerPage';
import CalendarPage from './pages/learner/CalendarPage';
import CommunityPage from './pages/learner/CommunityPage';
import AiCompanionPage from './pages/learner/AiCompanionPage';
import BookmarksPage from './pages/learner/BookmarksPage';
import NotificationsPage from './pages/learner/NotificationsPage';
import PreferencesPage from './pages/learner/PreferencesPage';

import AddResourcePage from './pages/contributor/AddResourcePage';
import MySubmissionsPage from './pages/contributor/MySubmissionsPage';
import AccessibilityGuidePage from './pages/contributor/AccessibilityGuidePage';
import LearningPathBuilderPage from './pages/contributor/LearningPathBuilderPage';
import ContributorFeedbackPage from './pages/contributor/ContributorFeedbackPage';

import PendingQueuePage from './pages/reviewer/PendingQueuePage';
import ResourceReviewPage from './pages/reviewer/ResourceReviewPage';
import ReviewerDecisionsPage from './pages/reviewer/ReviewerDecisionsPage';
import PublishedResourcesPage from './pages/reviewer/PublishedResourcesPage';
import ReviewerAnalyticsPage from './pages/reviewer/ReviewerAnalyticsPage';
import ModerationQueuePage from './pages/reviewer/ModerationQueuePage';

function ScrollManager() {
  const location = useLocation();

  useEffect(() => {
    if (location.hash) {
      const target = document.querySelector(location.hash);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
      }
    } else {
      window.scrollTo(0, 0);
    }
  }, [location.pathname, location.hash]);

  return null;
}

function AppShell() {
  const location = useLocation();
  const isWorkspaceRoute = /^\/(dashboard|learner|contributor|reviewer|profile|preferences)(\/|$)/.test(location.pathname);

  const appRoutes = (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      {/* Shared Authenticated Account Routes */}
      <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
      <Route path="/preferences" element={<ProtectedRoute><PreferencesPage /></ProtectedRoute>} />

      {/* Learner Routes */}
      <Route path="/dashboard/learner" element={<ProtectedRoute allowedRole="LEARNER"><LearnerDashboard /></ProtectedRoute>} />
      <Route path="/learner/explore" element={<ProtectedRoute allowedRole="LEARNER"><ExploreResourcesPage /></ProtectedRoute>} />
      <Route path="/learner/resources/:id" element={<ProtectedRoute allowedRole="LEARNER"><ResourceDetailPage /></ProtectedRoute>} />
      <Route path="/learner/paths" element={<ProtectedRoute allowedRole="LEARNER"><LearningPathsPage /></ProtectedRoute>} />
      <Route path="/learner/progress" element={<ProtectedRoute allowedRole="LEARNER"><LearningProgressPage /></ProtectedRoute>} />
      <Route path="/learner/goals" element={<ProtectedRoute allowedRole="LEARNER"><StudyGoalsPage /></ProtectedRoute>} />
      <Route path="/learner/tasks" element={<ProtectedRoute allowedRole="LEARNER"><TaskManagerPage /></ProtectedRoute>} />
      <Route path="/learner/calendar" element={<ProtectedRoute allowedRole="LEARNER"><CalendarPage /></ProtectedRoute>} />
      <Route path="/learner/community" element={<ProtectedRoute allowedRole="LEARNER"><CommunityPage /></ProtectedRoute>} />
      <Route path="/learner/ai-companion" element={<ProtectedRoute allowedRole="LEARNER"><AiCompanionPage /></ProtectedRoute>} />
      <Route path="/learner/bookmarks" element={<ProtectedRoute allowedRole="LEARNER"><BookmarksPage /></ProtectedRoute>} />
      <Route path="/learner/notifications" element={<ProtectedRoute allowedRole="LEARNER"><NotificationsPage /></ProtectedRoute>} />
      <Route path="/learner/preferences" element={<ProtectedRoute allowedRole="LEARNER"><PreferencesPage /></ProtectedRoute>} />

      {/* Contributor Routes */}
      <Route path="/dashboard/contributor" element={<ProtectedRoute allowedRole="CONTRIBUTOR"><ContributorDashboard /></ProtectedRoute>} />
      <Route path="/contributor/add-resource" element={<ProtectedRoute allowedRole="CONTRIBUTOR"><AddResourcePage /></ProtectedRoute>} />
      <Route path="/contributor/edit-resource/:id" element={<ProtectedRoute allowedRole="CONTRIBUTOR"><AddResourcePage /></ProtectedRoute>} />
      <Route path="/contributor/submissions" element={<ProtectedRoute allowedRole="CONTRIBUTOR"><MySubmissionsPage /></ProtectedRoute>} />
      <Route path="/contributor/accessibility-guide" element={<ProtectedRoute allowedRole="CONTRIBUTOR"><AccessibilityGuidePage /></ProtectedRoute>} />
      <Route path="/contributor/paths" element={<ProtectedRoute allowedRole="CONTRIBUTOR"><LearningPathBuilderPage /></ProtectedRoute>} />
      <Route path="/contributor/feedback" element={<ProtectedRoute allowedRole="CONTRIBUTOR"><ContributorFeedbackPage /></ProtectedRoute>} />

      {/* Reviewer Routes */}
      <Route path="/dashboard/reviewer" element={<ProtectedRoute allowedRole="REVIEWER"><ReviewerDashboard /></ProtectedRoute>} />
      <Route path="/reviewer/queue" element={<ProtectedRoute allowedRole="REVIEWER"><PendingQueuePage /></ProtectedRoute>} />
      <Route path="/reviewer/review/:id" element={<ProtectedRoute allowedRole="REVIEWER"><ResourceReviewPage /></ProtectedRoute>} />
      <Route path="/reviewer/decisions" element={<ProtectedRoute allowedRole="REVIEWER"><ReviewerDecisionsPage /></ProtectedRoute>} />
      <Route path="/reviewer/published" element={<ProtectedRoute allowedRole="REVIEWER"><PublishedResourcesPage /></ProtectedRoute>} />
      <Route path="/reviewer/analytics" element={<ProtectedRoute allowedRole="REVIEWER"><ReviewerAnalyticsPage /></ProtectedRoute>} />
      <Route path="/reviewer/moderation" element={<ProtectedRoute allowedRole="REVIEWER"><ModerationQueuePage /></ProtectedRoute>} />

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );

  if (isWorkspaceRoute) {
    return (
      <div className="op-app">
        {appRoutes}
      </div>
    );
  }

  return (
    <div className="op-app">
      <Navbar />
      <main id="main-content" tabIndex={-1}>
        {appRoutes}
      </main>
      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AccessibilityProvider>
          <TranslationAssistantProvider>
            <ScrollManager />
            <a className="op-skip-link" href="#main-content">Skip to main content</a>
            <AppShell />
            <AccessibilityPanel />
            <TextSelectionMenu />
            <FloatingTranslationAssistant />
          </TranslationAssistantProvider>
        </AccessibilityProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
