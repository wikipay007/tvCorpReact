import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import TvPage from './tv/TvPage';

// O admin (e o Firebase) só são baixados quando a rota /admin é aberta — a TV fica leve.
const AdminPage = lazy(() => import('./admin/AdminPage'));

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<TvPage />} />
      <Route path="/admin" element={<Suspense fallback={null}><AdminPage /></Suspense>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
