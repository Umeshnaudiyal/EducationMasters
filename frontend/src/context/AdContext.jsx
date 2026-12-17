'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { BACKEND_URL } from '@/utils/api';

const AdContext = createContext({
  ads: {},
  loading: true,
  getAd: () => null,
  refreshAds: () => { },
  trackClick: () => { },
  trackImpression: () => { },
});

export function AdProvider({ children }) {
  const [ads, setAds] = useState({});
  const [loading, setLoading] = useState(true);

  const fetchPublicAds = useCallback(async () => {
    try {
      const res = await fetch(`${BACKEND_URL}/apis/v1/adverts/public`, {
        cache: 'no-store',
      });
      if (res.ok) {
        const json = await res.json();
        if (json.success && json.data) {
          setAds(json.data);
        }
      }
    } catch (err) {
      console.warn('AdContext: Could not fetch active ads:', err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPublicAds();
  }, [fetchPublicAds]);

  const getAd = useCallback(
    (slotKey) => {
      if (!slotKey || !ads) return null;
      const ad = ads[slotKey];
      if (ad && ad.active) {
        return ad;
      }
      return null;
    },
    [ads]
  );

  const trackClick = useCallback((slotKey) => {
    if (!slotKey) return;
    try {
      fetch(`${BACKEND_URL}/apis/v1/adverts/click/${encodeURIComponent(slotKey)}`, {
        method: 'POST',
      }).catch(() => { });
    } catch {
      // Fire-and-forget
    }
  }, []);

  const trackImpression = useCallback((slotKey) => {
    if (!slotKey) return;
    try {
      fetch(`${BACKEND_URL}/apis/v1/adverts/impression/${encodeURIComponent(slotKey)}`, {
        method: 'POST',
      }).catch(() => { });
    } catch {
      // Fire-and-forget
    }
  }, []);

  return (
    <AdContext.Provider
      value={{
        ads,
        loading,
        getAd,
        refreshAds: fetchPublicAds,
        trackClick,
        trackImpression,
      }}
    >
      {children}
    </AdContext.Provider>
  );
}

export function useAds() {
  return useContext(AdContext);
}

export default AdContext;
