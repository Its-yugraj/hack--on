import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { PublicLayout } from './pages/public/PublicLayout';
import { HomePage } from './pages/public/HomePage';
import { TracksPage } from './pages/public/TracksPage';
import { ProblemsPage } from './pages/public/ProblemsPage';
import { TimelinePage } from './pages/public/TimelinePage';
import { RegisterPage } from './pages/public/RegisterPage';
import { FaqsPage } from './pages/public/FaqsPage';
import { ParticipantDashboardPage } from './pages/ParticipantDashboardPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<PublicLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/tracks" element={<TracksPage />} />
          <Route path="/problems" element={<ProblemsPage />} />
          <Route path="/timeline" element={<TimelinePage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/faqs" element={<FaqsPage />} />
        </Route>
        <Route path="/dashboard" element={<ParticipantDashboardPage />} />
        <Route path="/admin/*" element={<AdminDashboardPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
