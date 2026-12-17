'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { getApiBaseUrl } from '@/utils/api';

const InstitutesDirectoryContext = createContext(null);

export const DEFAULT_INSTITUTE_FACILITIES = [
  { name: 'Lab', slug: 'lab' },
  { name: 'Parking', slug: 'parking' },
  { name: 'Washrooms', slug: 'washrooms' },
  { name: 'AC Classrooms', slug: 'ac-classrooms' },
  { name: 'Wi-Fi', slug: 'wifi' },
  { name: 'Library', slug: 'library' },
  { name: 'Computer Lab', slug: 'computer-lab' },
  { name: 'Hostel', slug: 'hostel' },
  { name: 'Cafeteria', slug: 'cafeteria' },
  { name: 'Study Material', slug: 'study-material' },
];

export function InstitutesDirectoryProvider({ children }) {
  // Cached directory filter options across /institutes/* navigations
  const [coursesList, setCoursesList] = useState([]);
  const [statesList, setStatesList] = useState([]);
  const [citiesList, setCitiesList] = useState([]);
  const [stateCounts, setStateCounts] = useState({});
  const [cityCountsList, setCityCountsList] = useState([]);
  const [facilitiesList, setFacilitiesList] = useState([]);
  const [metaLoaded, setMetaLoaded] = useState(false);

  // Persistent client filters preserved across /institutes/{state|city|course} route transitions
  const [viewMode, setViewMode] = useState('grid');
  const [limit, setLimit] = useState(20);
  const [sortBy, setSortBy] = useState('latest');
  const [searchTerm, setSearchTerm] = useState('');
  const [activeSearch, setActiveSearch] = useState('');
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [selectedRating, setSelectedRating] = useState('');
  const [selectedFacilities, setSelectedFacilities] = useState([]);
  const [selectedPaymentModes, setSelectedPaymentModes] = useState([]);

  useEffect(() => {
    if (metaLoaded) return undefined;
    let active = true;

    async function loadFilterMeta() {
      const apiBase = getApiBaseUrl();

      await Promise.allSettled([
        fetch(`${apiBase}/states?all=true`)
          .then((r) => (r.ok ? r.json() : null))
          .then((sData) => {
            if (!active || !sData) return;
            const items = Array.isArray(sData) ? sData : sData.data || sData.states || [];
            setStatesList(items.sort((a, b) => (a.name || '').localeCompare(b.name || '')));
          }),
        fetch(`${apiBase}/cities?all=true`)
          .then((r) => (r.ok ? r.json() : null))
          .then((ctData) => {
            if (!active || !ctData) return;
            const items = Array.isArray(ctData) ? ctData : ctData.data || [];
            setCitiesList(items);
          }),
        fetch(`${apiBase}/institutes/filter-counts`)
          .then((r) => (r.ok ? r.json() : null))
          .then((fcData) => {
            if (!active || !fcData) return;
            if (fcData.stateCounts) setStateCounts(fcData.stateCounts);
            if (Array.isArray(fcData.cities)) setCityCountsList(fcData.cities);
          }),
        fetch(`${apiBase}/courses?limit=500&institute_filter=true`)
          .then((r) => (r.ok ? r.json() : null))
          .then((cData) => {
            if (!active || !cData) return;
            const items = Array.isArray(cData) ? cData : cData.data || cData.courses || [];
            const visibleItems = cData.instituteFilterApplied
              ? items.filter((c) => c.in_institute_filter === true)
              : items;
            setCoursesList(visibleItems.sort((a, b) => (a.name || '').localeCompare(b.name || '')));
          }),
        fetch(`${apiBase}/facilities/all`)
          .then((r) => (r.ok ? r.json() : null))
          .then((fData) => {
            if (!active) return;
            const items = fData ? (Array.isArray(fData) ? fData : fData.data || []) : [];
            setFacilitiesList(items.length > 0 ? items : DEFAULT_INSTITUTE_FACILITIES);
          }),
      ]);

      if (active) setMetaLoaded(true);
    }

    loadFilterMeta();
    return () => {
      active = false;
    };
  }, [metaLoaded]);

  const clearSecondaryFilters = useCallback(() => {
    setSearchTerm('');
    setActiveSearch('');
    setVerifiedOnly(false);
    setSelectedRating('');
    setSelectedFacilities([]);
    setSelectedPaymentModes([]);
  }, []);

  return (
    <InstitutesDirectoryContext.Provider
      value={{
        coursesList,
        statesList,
        citiesList,
        stateCounts,
        cityCountsList,
        facilitiesList: facilitiesList.length > 0 ? facilitiesList : DEFAULT_INSTITUTE_FACILITIES,
        viewMode,
        setViewMode,
        limit,
        setLimit,
        sortBy,
        setSortBy,
        searchTerm,
        setSearchTerm,
        activeSearch,
        setActiveSearch,
        verifiedOnly,
        setVerifiedOnly,
        selectedRating,
        setSelectedRating,
        selectedFacilities,
        setSelectedFacilities,
        selectedPaymentModes,
        setSelectedPaymentModes,
        clearSecondaryFilters,
      }}
    >
      {children}
    </InstitutesDirectoryContext.Provider>
  );
}

export function useInstitutesDirectory() {
  return useContext(InstitutesDirectoryContext);
}

