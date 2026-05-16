import { useAuth } from '@clerk/react';
import { Navigate, Outlet } from 'react-router-dom';
import { useEffect, useRef } from 'react';
import { api } from '../lib/axios';

export function ProtectedRoute() {
  const { isSignedIn, isLoaded } = useAuth();
  const synced = useRef(false);

  useEffect(() => {
    if (isSignedIn && !synced.current) {
      synced.current = true;
      api.post('/api/users/sync').catch(() => {});
    }
  }, [isSignedIn]);

  if (!isLoaded) return null;
  return isSignedIn ? <Outlet /> : <Navigate to="/login" replace />;
}
