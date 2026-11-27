import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AssistantPage } from './pages/AssistantPage';
import { ClaimDetailPage } from './pages/ClaimDetailPage';
import { ClaimDocumentsPage } from './pages/ClaimDocumentsPage';
import { ClaimJourneyPage } from './pages/ClaimJourneyPage';
import { ClaimsListPage } from './pages/ClaimsListPage';
import { CreateClaimPage } from './pages/CreateClaimPage';
import { DashboardPage } from './pages/DashboardPage';
import { GuidelinesPage } from './pages/GuidelinesPage';
import { IngestionUploadPage } from './pages/IngestionUploadPage';
import { KnowledgeBaseUploadPage } from './pages/KnowledgeBaseUploadPage';
import { LoginPage } from './pages/LoginPage';
import { PatientUpdatePage } from './pages/PatientUpdatePage';
import { PoliciesPage } from './pages/PoliciesPage';
import { RegisterPage } from './pages/RegisterPage';
import { ReviewerAdjudicationPage } from './pages/ReviewerAdjudicationPage';
import { ReviewerQueuePage } from './pages/ReviewerQueuePage';
import { SemanticSearchPage } from './pages/SemanticSearchPage';
import { StructuredIngestionPage } from './pages/StructuredIngestionPage';
import { SystemHealthPage } from './pages/SystemHealthPage';
import { TariffsPage } from './pages/TariffsPage';

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public Auth Routes */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        {/* Protected Application Routes */}
        <Route
          element={
            <ProtectedRoute>
              <Layout />
            </ProtectedRoute>
          }
        >
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<DashboardPage />} />

          {/* Claims & Lifecycle Routes */}
          <Route path="/claims" element={<ClaimsListPage />} />
          <Route path="/claims/new" element={<CreateClaimPage />} />
          <Route path="/claims/:claimNumber" element={<ClaimDetailPage />} />
          <Route path="/claims/:claimNumber/documents" element={<ClaimDocumentsPage />} />
          <Route path="/claims/:claimNumber/journey" element={<ClaimJourneyPage />} />
          <Route path="/claims/:claimNumber/patient-update" element={<PatientUpdatePage />} />

          {/* Human Reviewer HITL Routes */}
          <Route path="/reviewer/queue" element={<ReviewerQueuePage />} />
          <Route path="/reviewer/claims/:claimNumber" element={<ReviewerAdjudicationPage />} />

          {/* Real-Time Ingestion & Semantic Search Routes */}
          <Route path="/ingestion" element={<IngestionUploadPage />} />
          <Route path="/ingestion/structured" element={<StructuredIngestionPage />} />
          <Route path="/ingestion/knowledge-base" element={<KnowledgeBaseUploadPage />} />
          <Route path="/search" element={<SemanticSearchPage />} />

          {/* Multilingual Assistant Route */}
          <Route path="/assistant" element={<AssistantPage />} />

          {/* Reference Rules, Guidelines & Tariffs Routes */}
          <Route path="/reference/policies" element={<PoliciesPage />} />
          <Route path="/reference/guidelines" element={<GuidelinesPage />} />
          <Route path="/reference/tariffs" element={<TariffsPage />} />

          {/* Platform Health Route */}
          <Route path="/system-health" element={<SystemHealthPage />} />
        </Route>

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  );
};

export default App;
