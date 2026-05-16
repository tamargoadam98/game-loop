import { useAuth } from '@clerk/react';
import { Navigate, Outlet } from 'react-router-dom';

export function ProtectedRoute() {
  const { isSignedIn, isLoaded } = useAuth();
  if (!isLoaded) return null;
  return isSignedIn ? <Outlet /> : <Navigate to="/login" replace />;
}
