import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import { Box, CircularProgress } from '@mui/material';
import { AuthProvider, useAuth } from './context/AuthContext';
import { THEMES } from './theme';

import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import RecommendationPage from './pages/RecommendationPage';
import PolicyExplorerPage from './pages/PolicyExplorerPage';
import ChatPage from './pages/ChatPage';
import ProfilePage from './pages/ProfilePage';
import FeedbackPage from './pages/FeedbackPage';
import CartPage from './pages/CartPage';
import PaymentPage from './pages/PaymentPage';
import CompanyAdminPage from './pages/CompanyAdminPage';
import SuperAdminPage from './pages/SuperAdminPage';
import InsuranceGuidePage from './pages/InsuranceGuidePage';
import ComparisonPage from './pages/ComparisonPage';
import RiskAssessmentPage from './pages/RiskAssessmentPage';
import PolicyDetailPage from './pages/PolicyDetailPage';
import InsuranceJourneyPage from './pages/InsuranceJourneyPage';
import InsuranceHealthPage from './pages/InsuranceHealthPage';
import InsuranceDnaPage from './pages/InsuranceDnaPage';
import FraudProtectionPage from './pages/FraudProtectionPage';
import LifeEventsPage from './pages/LifeEventsPage';
import CopilotPage from './pages/CopilotPage';
import PolicyAnalyzerPage from './pages/PolicyAnalyzerPage';
import DigitalTwinPage from './pages/DigitalTwinPage';
import RoadmapPage from './pages/RoadmapPage';

const PrivateRoute: React.FC<{ element: React.ReactElement }> = ({ element }) => {
  const { token, loading } = useAuth();
  if (token && loading) {
    return <Box display="flex" justifyContent="center" alignItems="center" minHeight="100vh"><CircularProgress /></Box>;
  }
  return token ? element : <Navigate to="/login" replace />;
};

const RoleRoute: React.FC<{ element: React.ReactElement; roles: string[] }> = ({ element, roles }) => {
  const { token, user, loading } = useAuth();
  if (!token) return <Navigate to="/login" replace />;
  if (loading || !user) {
    return <Box display="flex" justifyContent="center" alignItems="center" minHeight="100vh"><CircularProgress /></Box>;
  }
  return roles.includes(user.role) ? element : <Navigate to="/" replace />;
};

const AppRoutes: React.FC = () => (
  <Routes>
    <Route path="/login" element={<LoginPage />} />
    <Route path="/register" element={<RegisterPage />} />
    <Route path="/" element={<PrivateRoute element={<DashboardPage />} />} />
    <Route path="/recommendations" element={<PrivateRoute element={<RecommendationPage />} />} />
    <Route path="/risk-assessment" element={<PrivateRoute element={<RiskAssessmentPage />} />} />
    <Route path="/compare" element={<PrivateRoute element={<ComparisonPage />} />} />
    <Route path="/policies" element={<PrivateRoute element={<PolicyExplorerPage />} />} />
    <Route path="/policies/:id" element={<PrivateRoute element={<PolicyDetailPage />} />} />
    <Route path="/chat" element={<PrivateRoute element={<ChatPage />} />} />
    <Route path="/profile" element={<PrivateRoute element={<ProfilePage />} />} />
    <Route path="/insurance" element={<Navigate to="/" replace />} />
    <Route path="/insurance/:category" element={<PrivateRoute element={<InsuranceJourneyPage />} />} />
    <Route path="/feedback" element={<PrivateRoute element={<FeedbackPage />} />} />
    <Route path="/cart" element={<PrivateRoute element={<CartPage />} />} />
    <Route path="/payment" element={<PrivateRoute element={<PaymentPage />} />} />
    <Route path="/company-admin" element={<RoleRoute roles={['company_admin', 'admin', 'superadmin']} element={<CompanyAdminPage />} />} />
    <Route path="/superadmin" element={<RoleRoute roles={['superadmin']} element={<SuperAdminPage />} />} />
    <Route path="/guide/:type?" element={<PrivateRoute element={<InsuranceGuidePage />} />} />
    <Route path="/education" element={<PrivateRoute element={<InsuranceGuidePage />} />} />
    <Route path="/insurance-health" element={<PrivateRoute element={<InsuranceHealthPage />} />} />
    <Route path="/insurance-dna" element={<PrivateRoute element={<InsuranceDnaPage />} />} />
    <Route path="/dna-report" element={<PrivateRoute element={<InsuranceDnaPage />} />} />
    <Route path="/family-impact" element={<Navigate to="/roadmap" replace />} />
    <Route path="/impact-simulator" element={<Navigate to="/roadmap" replace />} />
    <Route path="/life-events" element={<PrivateRoute element={<LifeEventsPage />} />} />
    <Route path="/copilot" element={<PrivateRoute element={<CopilotPage />} />} />
    <Route path="/policy-analyzer" element={<PrivateRoute element={<PolicyAnalyzerPage />} />} />
    <Route path="/digital-twin" element={<PrivateRoute element={<DigitalTwinPage />} />} />
    <Route path="/roadmap" element={<PrivateRoute element={<RoadmapPage />} />} />
    <Route path="/fraud-checker" element={<PrivateRoute element={<FraudProtectionPage />} />} />
    <Route path="/verify-policy" element={<PrivateRoute element={<FraudProtectionPage />} />} />
    <Route path="/policy-verification" element={<PrivateRoute element={<FraudProtectionPage />} />} />
    <Route path="/insurance-safety" element={<PrivateRoute element={<FraudProtectionPage />} />} />
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>
);

// Separate component so it can read themeMode from context
const ThemedApp: React.FC = () => {
  const { themeMode } = useAuth();
  const activeTheme = THEMES[themeMode]?.theme || THEMES.light.theme;

  return (
    <ThemeProvider theme={activeTheme}>
      <CssBaseline />
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </ThemeProvider>
  );
};

const App: React.FC = () => (
  <AuthProvider>
    <ThemedApp />
  </AuthProvider>
);

export default App;
