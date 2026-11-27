import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#E1E5F2] p-6">
        <div className="card flex flex-col items-center gap-3 px-8 py-7 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#022B3A] text-[#BFDBF7] animate-pulse">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <p className="text-sm font-semibold text-[#022B3A]">Verifying JWT session…</p>
          <p className="text-xs text-[#022B3A]/60">Securing your ClaimsCopilot workspace</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <>{children}</>;
};
