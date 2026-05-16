import { useEffect } from 'react';
import { useAuth } from '@clerk/react';
import { api } from '../lib/axios';

export function ClerkAxiosSetup() {
  const { getToken } = useAuth();

  useEffect(() => {
    const id = api.interceptors.request.use(async (config) => {
      const token = await getToken();
      if (token) config.headers.Authorization = `Bearer ${token}`;
      return config;
    });
    return () => api.interceptors.request.eject(id);
  }, [getToken]);

  return null;
}
