'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useSession } from 'next-auth/react';
import {
  ArrowLeft,
  Save,
  Loader2,
  BookOpen,
  Globe,
  MapPin,
  Building2,
  Plus,
  Edit3,
  Trash2,
  ExternalLink,
  Image as ImageIcon,
  ChevronDown,
  ChevronUp,
  Search,
  CheckCircle2,
  Layers,
  Eye,
  EyeOff,
  RotateCcw,
} from 'lucide-react';
import AdminLoader from '@/components/admin/AdminLoader';
import JoditEditorWrapper from '@/components/admin/JoditEditorWrapper';
import MediaLibraryModal from '@/components/admin/MediaLibraryModal';
import DeleteConfirmModal from '@/components/admin/DeleteConfirmModal';
import { toast } from '@/context/ToastContext';
import { getAuthToken } from '@/utils/auth';
import { BACKEND_URL } from '@/utils/api';
import { cleanHtmlContent, stripHtmlToPlainText } from '@/utils/cleanHtml';
import { insertMediaIntoTinyMce } from '@/utils/tinymceMedia';

const slugify = (text) => {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
};

const DURATION_PRESETS = ['1 Month', '3 Months', '6 Months', '1 Year', '2 Years', '3 Years', '4 Years'];

const SCOPE_TABS = [
  { id: 'country', label: 'Country (All-India / Global)', shortLabel: 'Country', icon: Globe },
  { id: 'state', label: 'State Pages', shortLabel: 'State', icon: MapPin },
  { id: 'city', label: 'City Pages', shortLabel: 'City', icon: Building2 },
];

const EMPTY_SEO = {
  meta_title: '',
  meta_description: '',
  meta_keywords: '',
  allow_indexing: true,
};

export default function CourseEditorForm({ courseId = null, isEdit = false }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: session } = useSession();

  const initialPageIdParam = searchParams.get('pageId') || '';
  const initialScopeParam = searchParams.get('scope') || '';

  // Core Course State
  const [loading, setLoading] = useState(isEdit);
  const [savingCourse, setSavingCourse] = useState(false);
  const [courseName, setCourseName] = useState('');
  const [courseSlug, setCourseSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(isEdit);
  const [courseCategory, setCourseCategory] = useState('');
  const [courseDuration, setCourseDuration] = useState('');
  const [courseFees, setCourseFees] = useState('');
  const [courseInfo, setCourseInfo] = useState('');
  const [inInstituteFilter, setInInstituteFilter] = useState(false);
  const [legacyDescription, setLegacyDescription] = useState('');

  // Reference Catalogs
  const [categories, setCategories] = useState([]);
  const [countries, setCountries] = useState([]);
  const [states, setStates] = useState([]);
  const [cities, setCities] = useState([]);
  const [loadingCities, setLoadingCities] = useState(false);

  // Scoped Dynamic Pages State
  const [scopedPages, setScopedPages] = useState([]);
  const [loadingPages, setLoadingPages] = useState(false);
  const [activeScope, setActiveScope] = useState(
    ['country', 'state', 'city'].includes(initialScopeParam) ? initialScopeParam : 'country'
  );
  const [selectedCountryId, setSelectedCountryId] = useState('');
  const [selectedStateId, setSelectedStateId] = useState('');
  const [cityFilterStateId, setCityFilterStateId] = useState('');
  const [selectedCityId, setSelectedCityId] = useState('');

  // Active Scoped Editor State
  const [editingPageId, setEditingPageId] = useState(null);
  const [pageTitle, setPageTitle] = useState('');
  const [pageDescription, setPageDescription] = useState('');
  const [pageSeo, setPageSeo] = useState(EMPTY_SEO);
  const [pageActive, setPageActive] = useState(true);
  const [pageDirty, setPageDirty] = useState(false);
  const [usingLegacyPrefill, setUsingLegacyPrefill] = useState(false);
  const [showSeoPanel, setShowSeoPanel] = useState(false);
  const [savingPage, setSavingPage] = useState(false);
  const [mediaModalOpen, setMediaModalOpen] = useState(false);
  const [editorResetKey, setEditorResetKey] = useState(0);

  // Scoped Pages Table Filter & Delete
  const [tableScopeFilter, setTableScopeFilter] = useState('all');
  const [tableSearch, setTableSearch] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deletingPage, setDeletingPage] = useState(false);
  const [initialDeepLinkApplied, setInitialDeepLinkApplied] = useState(false);

  const authHeaders = useCallback(() => {
    const token = getAuthToken(session);
    return token ? { Authorization: `Bearer ${token}` } : {};
  }, [session]);

  // Load Categories, Countries, States
  useEffect(() => {
    let active = true;
    const loadRefs = async () => {
      try {
        const [catRes, countryRes, stateRes] = await Promise.all([
          fetch(`${BACKEND_URL}/apis/v1/course-categories?all=true`),
          fetch(`${BACKEND_URL}/apis/v1/countries?all=true`),
          fetch(`${BACKEND_URL}/apis/v1/states?all=true`),
        ]);
        const [catData, countryData, stateData] = await Promise.all([
          catRes.json().catch(() => ({})),
          countryRes.json().catch(() => ({})),
          stateRes.json().catch(() => ({})),
        ]);
        if (!active) return;

        if (catData.success) setCategories(catData.data || []);

        const countryList = countryData.data || [];
        setCountries(countryList);
        const india = countryList.find((c) => c.slug === 'india') || countryList[0];
        if (india?._id) {
          setSelectedCountryId((prev) => prev || india._id);
        }

        if (stateData.success || Array.isArray(stateData.data)) {
          setStates(stateData.data || []);
        }
      } catch (err) {
        console.error('Error fetching reference lists:', err);
      }
    };
    loadRefs();
    return () => {
      active = false;
    };
  }, []);

  // Load Cities (filtered by cityFilterStateId or all)
  useEffect(() => {
    let active = true;
    const loadCities = async () => {
      try {
        setLoadingCities(true);
        const url = cityFilterStateId
          ? `${BACKEND_URL}/apis/v1/states/${cityFilterStateId}/cities`
          : `${BACKEND_URL}/apis/v1/cities?all=true`;
        const res = await fetch(url);
        const data = await res.json();
        if (!active) return;
        const list = data.data || [];
        setCities(list);
      } catch (err) {
        console.error('Error fetching cities:', err);
      } finally {
        if (active) setLoadingCities(false);
      }
    };
    loadCities();
    return () => {
      active = false;
    };
  }, [cityFilterStateId]);

  const fetchCoursePages = useCallback(async (targetId) => {
    if (!targetId) return [];
    try {
      setLoadingPages(true);
      const res = await fetch(`${BACKEND_URL}/apis/v1/courses/${targetId}/pages`, {
        cache: 'no-store',
        headers: {
          'Cache-Control': 'no-cache',
          'x-bypass-cache': '1',
          ...authHeaders(),
        },
      });
      const data = await res.json();
      if (data.success) {
        const list = data.data || [];
        setScopedPages(list);
        return list;
      }
      return [];
    } catch (err) {
      console.error('Error fetching course directory pages:', err);
      return [];
    } finally {
      setLoadingPages(false);
    }
  }, [authHeaders]);

  // Load existing Course details when editing
  useEffect(() => {
    if (!isEdit || !courseId) return;
    let active = true;
    const loadCourse = async () => {
      try {
        setLoading(true);
        const [courseRes] = await Promise.all([
          fetch(`${BACKEND_URL}/apis/v1/courses/${courseId}`, {
            cache: 'no-store',
            headers: {
              'Cache-Control': 'no-cache',
              'x-bypass-cache': '1',
              ...authHeaders(),
            },
          }),
        ]);
        const courseData = await courseRes.json();
        if (!active) return;

        if (!courseRes.ok || !courseData.success || !courseData.data) {
          toast.error(courseData.message || 'Course not found');
          router.push('/edu-admin/institutes/courses');
          return;
        }

        const c = courseData.data;
        setCourseName(c.name || '');
        setCourseSlug(c.slug || '');
        setSlugTouched(true);
        setCourseCategory(c.category?._id || c.category || '');
        setCourseDuration(c.duration || c.course_duration || '');
        setCourseFees(c.fees || c.course_fees || '');
        setCourseInfo(c.info || '');
        setInInstituteFilter(Boolean(c.in_institute_filter));
        setLegacyDescription(cleanHtmlContent(c.description || ''));

        await fetchCoursePages(courseId);
      } catch (err) {
        console.error('Error loading course:', err);
        toast.error('Failed to load course details');
      } finally {
        if (active) setLoading(false);
      }
    };
    loadCourse();
    return () => {
      active = false;
    };
  }, [isEdit, courseId, authHeaders, router, fetchCoursePages]);

  const indiaCountry = useMemo(
    () => countries.find((c) => c.slug === 'india') || countries[0] || null,
    [countries]
  );

  // Lookup existing scoped page for currently chosen scope & location
  const findMatchingPage = useCallback(
    (scope, countryId, stateId, cityId) => {
      if (scope === 'country') {
        const targetCountry = countries.find((c) => c._id === countryId) || indiaCountry;
        return (
          scopedPages.find(
            (p) =>
              p.scope_type === 'country' &&
              ((targetCountry?._id && String(p.country?._id || p.country) === String(targetCountry._id)) ||
                (targetCountry?.slug && p.country_slug === targetCountry.slug))
          ) || null
        );
      }
      if (scope === 'state') {
        if (!stateId) return null;
        return (
          scopedPages.find(
            (p) => p.scope_type === 'state' && String(p.state?._id || p.state) === String(stateId)
          ) || null
        );
      }
      if (scope === 'city') {
        if (!cityId) return null;
        return (
          scopedPages.find(
            (p) => p.scope_type === 'city' && String(p.city?._id || p.city) === String(cityId)
          ) || null
        );
      }
      return null;
    },
    [scopedPages, countries, indiaCountry]
  );

  const loadPageIntoEditor = useCallback(
    (matchedPage, scopeOverride = null, countryIdOverride = null) => {
      const targetScope = scopeOverride || activeScope;
      const targetCountryId = countryIdOverride !== null ? countryIdOverride : selectedCountryId;
      const selectedCountryObj =
        countries.find((c) => c._id === targetCountryId) || indiaCountry;

      if (matchedPage) {
        setEditingPageId(matchedPage._id);
        setPageTitle(matchedPage.title || '');
        setPageDescription(cleanHtmlContent(matchedPage.description || ''));
        setPageSeo({
          meta_title: matchedPage.seo?.meta_title || '',
          meta_description: matchedPage.seo?.meta_description || '',
          meta_keywords: matchedPage.seo?.meta_keywords || '',
          allow_indexing:
            matchedPage.seo?.allow_indexing !== undefined
              ? Boolean(matchedPage.seo.allow_indexing)
              : true,
        });
        setPageActive(matchedPage.is_active !== false);
        setUsingLegacyPrefill(false);
        setPageDirty(false);
        setEditorResetKey((k) => k + 1);
        return;
      }

      // No saved page yet for this location
      setEditingPageId(null);
      const isIndiaCountry =
        targetScope === 'country' && (!selectedCountryObj || selectedCountryObj.slug === 'india');

      if (isIndiaCountry && legacyDescription) {
        setPageTitle('');
        setPageDescription(legacyDescription);
        setPageSeo(EMPTY_SEO);
        setPageActive(true);
        setUsingLegacyPrefill(true);
        setPageDirty(false);
        setEditorResetKey((k) => k + 1);
      } else {
        setPageTitle('');
        setPageDescription('');
        setPageSeo(EMPTY_SEO);
        setPageActive(true);
        setUsingLegacyPrefill(false);
        setPageDirty(false);
        setEditorResetKey((k) => k + 1);
      }
    },
    [activeScope, selectedCountryId, countries, indiaCountry, legacyDescription]
  );

  // Apply deep link (?pageId=...) once scopedPages arrive, otherwise sync initial scope
  useEffect(() => {
    if (initialDeepLinkApplied) return;
    if (isEdit && loading) return;

    if (initialPageIdParam && scopedPages.length > 0) {
      const target = scopedPages.find((p) => p._id === initialPageIdParam);
      if (target) {
        setActiveScope(target.scope_type);
        if (target.scope_type === 'country' && (target.country?._id || target.country)) {
          setSelectedCountryId(target.country?._id || target.country);
        } else if (target.scope_type === 'state' && (target.state?._id || target.state)) {
          setSelectedStateId(target.state?._id || target.state);
        } else if (target.scope_type === 'city') {
          if (target.state?._id || target.state) {
            setCityFilterStateId(target.state?._id || target.state);
          }
          if (target.city?._id || target.city) {
            setSelectedCityId(target.city?._id || target.city);
          }
        }
        loadPageIntoEditor(target, target.scope_type, target.country?._id || target.country || '');
        setInitialDeepLinkApplied(true);
        return;
      }
    }

    const matched = findMatchingPage(
      activeScope,
      selectedCountryId,
      selectedStateId,
      selectedCityId
    );
    loadPageIntoEditor(matched, activeScope, selectedCountryId);
    setInitialDeepLinkApplied(true);
  }, [
    isEdit,
    loading,
    initialPageIdParam,
    scopedPages,
    initialDeepLinkApplied,
    activeScope,
    selectedCountryId,
    selectedStateId,
    selectedCityId,
    findMatchingPage,
    loadPageIntoEditor,
  ]);

  const handleScopeTabChange = (nextScope) => {
    setActiveScope(nextScope);
    const matched = findMatchingPage(nextScope, selectedCountryId, selectedStateId, selectedCityId);
    loadPageIntoEditor(matched, nextScope, selectedCountryId);
  };

  const handleCountrySelect = (countryId) => {
    setSelectedCountryId(countryId);
    const matched = findMatchingPage('country', countryId, selectedStateId, selectedCityId);
    loadPageIntoEditor(matched, 'country', countryId);
  };

  const handleStateSelect = (stateId) => {
    setSelectedStateId(stateId);
    const matched = findMatchingPage('state', selectedCountryId, stateId, selectedCityId);
    loadPageIntoEditor(matched, 'state', selectedCountryId);
  };

  const handleCitySelect = (cityId) => {
    setSelectedCityId(cityId);
    const matched = findMatchingPage('city', selectedCountryId, selectedStateId, cityId);
    loadPageIntoEditor(matched, 'city', selectedCountryId);
  };

  const handleNameChange = (e) => {
    const val = e.target.value;
    setCourseName(val);
    if (!slugTouched && !isEdit) {
      setCourseSlug(slugify(val));
    }
  };

  const handleMediaInsert = (mediaItem) => {
    if (
      insertMediaIntoTinyMce(mediaItem, pageDescription, (nextHtml) => {
        setPageDescription(nextHtml);
        setPageDirty(true);
      })
    ) {
      setMediaModalOpen(false);
    }
  };

  // Validate active scoped location selection
  const getScopedLocationPayload = () => {
    if (activeScope === 'country') {
      const countryObj = countries.find((c) => c._id === selectedCountryId) || indiaCountry;
      return {
        scope_type: 'country',
        country: countryObj?._id || 'india',
      };
    }
    if (activeScope === 'state') {
      if (!selectedStateId) return { error: 'Please select a State first.' };
      return {
        scope_type: 'state',
        state: selectedStateId,
      };
    }
    if (!selectedCityId) return { error: 'Please select a City first.' };
    return {
      scope_type: 'city',
      state: cityFilterStateId || undefined,
      city: selectedCityId,
    };
  };

  const saveScopedContentForCourse = async (targetCourseId, { silent = false } = {}) => {
    const loc = getScopedLocationPayload();
    if (loc.error) {
      if (!silent) toast.error(loc.error);
      return null;
    }

    const cleanedHtml = cleanHtmlContent(pageDescription || '');
    const res = await fetch(`${BACKEND_URL}/apis/v1/courses/pages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...authHeaders(),
      },
      body: JSON.stringify({
        course: targetCourseId,
        ...loc,
        title: pageTitle.trim(),
        description: cleanedHtml,
        seo: pageSeo,
        is_active: pageActive,
      }),
    });

    const data = await res.json();
    if (!res.ok || !data.success) {
      if (!silent) toast.error(data.message || 'Failed to save location content');
      return null;
    }

    const saved = data.data;
    if (saved?.scope_type === 'country' && saved?.country_slug === 'india') {
      setLegacyDescription('');
      setUsingLegacyPrefill(false);
    }

    await fetchCoursePages(targetCourseId);
    setEditingPageId(saved?._id || null);
    setPageDirty(false);
    if (!silent) {
      toast.success(data.message || 'Location content saved!');
    }
    return saved;
  };

  const handleSaveLocationOnly = async () => {
    if (!isEdit || !courseId) {
      toast.info('Save the course first or click "Create Course & Save Content" at the top.');
      return;
    }
    try {
      setSavingPage(true);
      await saveScopedContentForCourse(courseId);
    } catch (err) {
      console.error('Error saving course location content:', err);
      toast.error('Error saving location content');
    } finally {
      setSavingPage(false);
    }
  };

  const handleSaveCourse = async (e) => {
    if (e?.preventDefault) e.preventDefault();

    if (!courseName.trim()) {
      toast.error('Course name is required');
      return;
    }

    try {
      setSavingCourse(true);
      const payload = {
        name: courseName.trim(),
        slug: courseSlug.trim() || slugify(courseName),
        info: courseInfo.trim(),
        duration: courseDuration.trim(),
        course_duration: courseDuration.trim(),
        fees: courseFees.trim(),
        course_fees: courseFees.trim(),
        category: courseCategory || null,
        in_institute_filter: Boolean(inInstituteFilter),
      };

      const url = isEdit
        ? `${BACKEND_URL}/apis/v1/courses/${courseId}`
        : `${BACKEND_URL}/apis/v1/courses`;

      const res = await fetch(url, {
        method: isEdit ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders(),
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        toast.error(data.message || 'Failed to save course');
        return;
      }

      const savedCourse = data.data;

      // If the active dynamic page editor has unsaved changes (or new content on Create), save it too!
      const hasLocationSelection =
        activeScope === 'country' ||
        (activeScope === 'state' && selectedStateId) ||
        (activeScope === 'city' && selectedCityId);

      const hasContentToSave =
        Boolean(stripHtmlToPlainText(pageDescription)) || Boolean(pageTitle.trim());

      if (savedCourse?._id && hasLocationSelection && (pageDirty || (!isEdit && hasContentToSave))) {
        await saveScopedContentForCourse(savedCourse._id, { silent: true });
      }

      toast.success(
        isEdit
          ? 'Course updated successfully!'
          : 'Course created! Redirecting to edit & add more location pages...'
      );

      if (!isEdit && savedCourse?._id) {
        router.push(`/edu-admin/institutes/courses/edit/${savedCourse._id}`);
      }
    } catch (err) {
      console.error('Error saving course:', err);
      toast.error('Error saving course');
    } finally {
      setSavingCourse(false);
    }
  };

  const handleEditRowClick = (pageRow) => {
    setActiveScope(pageRow.scope_type);
    if (pageRow.scope_type === 'country') {
      const cid = pageRow.country?._id || pageRow.country || '';
      setSelectedCountryId(cid);
      loadPageIntoEditor(pageRow, 'country', cid);
    } else if (pageRow.scope_type === 'state') {
      const sid = pageRow.state?._id || pageRow.state || '';
      setSelectedStateId(sid);
      loadPageIntoEditor(pageRow, 'state', selectedCountryId);
    } else if (pageRow.scope_type === 'city') {
      const sid = pageRow.state?._id || pageRow.state || '';
      const ctid = pageRow.city?._id || pageRow.city || '';
      setCityFilterStateId(sid);
      setSelectedCityId(ctid);
      loadPageIntoEditor(pageRow, 'city', selectedCountryId);
    }
    document.getElementById('course-dynamic-editor-section')?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
  };

  const handleToggleRowActive = async (pageRow) => {
    try {
      const nextActive = !pageRow.is_active;
      const res = await fetch(`${BACKEND_URL}/apis/v1/courses/pages/${pageRow._id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders(),
        },
        body: JSON.stringify({ is_active: nextActive }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setScopedPages((prev) =>
          prev.map((p) => (p._id === pageRow._id ? { ...p, is_active: nextActive } : p))
        );
        if (editingPageId === pageRow._id) {
          setPageActive(nextActive);
        }
        toast.success(nextActive ? 'Page activated' : 'Page hidden from live directory');
      } else {
        toast.error(data.message || 'Failed to update status');
      }
    } catch (err) {
      console.error('Error toggling page status:', err);
      toast.error('Failed to update status');
    }
  };

  const handleConfirmDeletePage = async () => {
    if (!deleteTarget?._id) return;
    try {
      setDeletingPage(true);
      const res = await fetch(`${BACKEND_URL}/apis/v1/courses/pages/${deleteTarget._id}`, {
        method: 'DELETE',
        headers: authHeaders(),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        toast.success('Dynamic location content deleted');
        if (deleteTarget.scope_type === 'country' && deleteTarget.country_slug === 'india') {
          setLegacyDescription('');
        }
        if (editingPageId === deleteTarget._id) {
          setEditingPageId(null);
          setPageTitle('');
          setPageDescription('');
          setPageSeo(EMPTY_SEO);
          setPageDirty(false);
          setUsingLegacyPrefill(false);
          setEditorResetKey((k) => k + 1);
        }
        setDeleteTarget(null);
        if (courseId) await fetchCoursePages(courseId);
      } else {
        toast.error(data.message || 'Failed to delete location page');
      }
    } catch (err) {
      console.error('Error deleting location page:', err);
      toast.error('Error deleting location page');
    } finally {
      setDeletingPage(false);
    }
  };

  // Scope Counts & Lookup Sets
  const scopeCounts = useMemo(() => {
    const counts = { country: 0, state: 0, city: 0 };
    scopedPages.forEach((p) => {
      if (counts[p.scope_type] !== undefined) counts[p.scope_type] += 1;
    });
    return counts;
  }, [scopedPages]);

  const configuredStateIds = useMemo(
    () => new Set(scopedPages.filter((p) => p.scope_type === 'state').map((p) => String(p.state?._id || p.state))),
    [scopedPages]
  );

  const configuredCityIds = useMemo(
    () => new Set(scopedPages.filter((p) => p.scope_type === 'city').map((p) => String(p.city?._id || p.city))),
    [scopedPages]
  );

  const filteredScopedPages = useMemo(() => {
    const q = tableSearch.trim().toLowerCase();
    return scopedPages.filter((p) => {
      if (tableScopeFilter !== 'all' && p.scope_type !== tableScopeFilter) return false;
      if (!q) return true;
      return (
        (p.title || '').toLowerCase().includes(q) ||
        (p.country_name || '').toLowerCase().includes(q) ||
        (p.state_name || '').toLowerCase().includes(q) ||
        (p.city_name || '').toLowerCase().includes(q)
      );
    });
  }, [scopedPages, tableScopeFilter, tableSearch]);

  const getLiveUrlForScope = useCallback(
    (scope, locSlug = '') => {
      const cSlug = courseSlug || slugify(courseName);
      if (!cSlug) return '';
      if (scope === 'country') return `/institutes/${cSlug}`;
      if (locSlug) return `/institutes/${locSlug}/${cSlug}`;
      return '';
    },
    [courseSlug, courseName]
  );

  const activeLocationObj = useMemo(() => {
    if (activeScope === 'country') {
      const c = countries.find((item) => item._id === selectedCountryId) || indiaCountry;
      return {
        label: c?.name || 'India',
        liveUrl: getLiveUrlForScope('country'),
        ready: true,
      };
    }
    if (activeScope === 'state') {
      const s = states.find((item) => item._id === selectedStateId);
      return {
        label: s?.name || 'Select State',
        liveUrl: s?.slug ? getLiveUrlForScope('state', s.slug) : '',
        ready: Boolean(s),
      };
    }
    const ct = cities.find((item) => item._id === selectedCityId);
    return {
      label: ct ? `${ct.name}${ct.state?.name ? `, ${ct.state.name}` : ''}` : 'Select City',
      liveUrl: ct?.slug ? getLiveUrlForScope('city', ct.slug) : '',
      ready: Boolean(ct),
    };
  }, [
    activeScope,
    selectedCountryId,
    selectedStateId,
    selectedCityId,
    countries,
    indiaCountry,
    states,
    cities,
    getLiveUrlForScope,
  ]);

  if (loading) {
    return (
      <AdminLoader
        text="Loading Course..."
        subtext="Fetching course details and location pages"
        minHeight="min-h-[360px]"
      />
    );
  }

  return (
    <div className="w-full min-h-screen bg-slate-50 pb-12">
      {/* Compact Sticky Top Bar */}
      <div className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200 px-4 sm:px-6 py-2.5 shadow-2xs">
        <div className="w-full flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href="/edu-admin/institutes/courses"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Courses
            </Link>
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                <BookOpen className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h1 className="text-base sm:text-lg font-extrabold text-slate-900 truncate leading-tight">
                  {isEdit ? `Edit Course: ${courseName || 'Course'}` : 'Add New Course'}
                </h1>
                <p className="text-[11px] text-slate-500 truncate">
                  Configure course metadata & dynamic Country / State / City directory content
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isEdit && courseId && (
              <Link
                href={`/edu-admin/institutes/courses/pages?course=${courseId}`}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors"
              >
                <Layers className="w-3.5 h-3.5 text-indigo-600" />
                Pages Manager ({scopedPages.length})
              </Link>
            )}
            {courseSlug && (
              <Link
                href={`/institutes/${courseSlug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-blue-50 text-xs font-semibold text-blue-600 transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                /institutes/{courseSlug}
              </Link>
            )}
            <button
              type="button"
              onClick={handleSaveCourse}
              disabled={savingCourse}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs transition-colors disabled:opacity-60 cursor-pointer"
            >
              {savingCourse ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Save className="w-3.5 h-3.5" />
              )}
              {savingCourse
                ? 'Saving...'
                : isEdit
                ? 'Update Course'
                : 'Create Course'}
            </button>
          </div>
        </div>
      </div>

      {/* Main Full-Width Content Container */}
      <div className="w-full px-4 sm:px-6 pt-4 space-y-4">
        {/* Section 1: Compact Multi-Column Course Core Details */}
        <form
          onSubmit={handleSaveCourse}
          className="bg-white rounded-xl border border-slate-200 shadow-2xs p-4 space-y-3"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">
              Course Information
            </h2>
            {inInstituteFilter && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-semibold">
                <CheckCircle2 className="w-3 h-3" /> Visible in Institute Filter
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Course Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={courseName}
                onChange={handleNameChange}
                placeholder="e.g., NDA, UPSC Civil Services"
                className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-sm text-slate-900 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                URL Slug
              </label>
              <input
                type="text"
                value={courseSlug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setCourseSlug(slugify(e.target.value));
                }}
                placeholder="e.g., nda"
                className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-sm font-mono text-slate-700 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Institute Category
              </label>
              <select
                value={courseCategory}
                onChange={(e) => setCourseCategory(e.target.value)}
                className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-sm text-slate-800 bg-white focus:ring-2 focus:ring-blue-500 outline-none"
              >
                <option value="">None (Uncategorized)</option>
                {categories.map((cat) => (
                  <option key={cat._id} value={cat._id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-end">
              <label className="w-full flex items-center justify-between px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50/70 hover:bg-slate-100/70 cursor-pointer transition-colors">
                <div className="min-w-0 pr-2">
                  <div className="text-xs font-bold text-slate-800 leading-tight">
                    Show in Institute Filter
                  </div>
                  <div className="text-[10px] text-slate-500 truncate">
                    Include in /institutes course filter
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={inInstituteFilter}
                  onChange={(e) => setInInstituteFilter(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 shrink-0"
                />
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 items-start">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-[11px] font-bold text-slate-700">Duration</label>
                <div className="flex flex-wrap gap-1">
                  {DURATION_PRESETS.slice(2, 6).map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setCourseDuration(preset)}
                      className={`px-1.5 py-0.5 rounded text-[10px] font-semibold border cursor-pointer transition-colors ${
                        courseDuration === preset
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>
              <input
                type="text"
                value={courseDuration}
                onChange={(e) => setCourseDuration(e.target.value)}
                placeholder="e.g., 6 Months, 1 Year, 2 Years"
                className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-sm text-slate-800 focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Approx. Fees
              </label>
              <input
                type="text"
                value={courseFees}
                onChange={(e) => setCourseFees(e.target.value)}
                placeholder="e.g., ₹25,000 - ₹60,000"
                className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-sm text-slate-800 focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Short Summary / Tagline (Optional)
              </label>
              <input
                type="text"
                value={courseInfo}
                onChange={(e) => setCourseInfo(e.target.value)}
                placeholder="Concise one-line course summary (not duplicated across cities/states)"
                className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-sm text-slate-800 focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>
          </div>
        </form>

        {/* Section 2: Scoped Dynamic Directory Pages (Country / State / City) */}
        <section
          id="course-dynamic-editor-section"
          className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden"
        >
          {/* Header + Scope Switch Tabs */}
          <div className="px-4 py-2.5 bg-slate-50/80 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                <Globe className="w-4 h-4 text-blue-600" />
                Dynamic Directory Page Content (Country / State / City)
              </h2>
              <p className="text-[11px] text-slate-500">
                Strict scoping: State &amp; City pages ONLY display content explicitly added for that location. Country content renders when only this course is selected (e.g. /institutes/{courseSlug || 'course'}).
              </p>
            </div>

            <div className="inline-flex rounded-lg bg-slate-200/70 p-0.5 gap-0.5">
              {SCOPE_TABS.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeScope === tab.id;
                const cnt = scopeCounts[tab.id] || 0;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => handleScopeTabChange(tab.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold transition-all cursor-pointer ${
                      isActive
                        ? 'bg-white text-blue-700 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{tab.shortLabel}</span>
                    <span
                      className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                        isActive ? 'bg-blue-100 text-blue-700' : 'bg-slate-300/70 text-slate-700'
                      }`}
                    >
                      {cnt}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Location Selector + Heading + Actions */}
          <div className="p-4 space-y-3 border-b border-slate-200">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
              {activeScope === 'country' && (
                <div className="md:col-span-3">
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Country (Default: India)
                  </label>
                  <select
                    value={selectedCountryId}
                    onChange={(e) => handleCountrySelect(e.target.value)}
                    className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-sm bg-white text-slate-800 focus:ring-2 focus:ring-blue-500 outline-none"
                  >
                    {countries.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {activeScope === 'state' && (
                <div className="md:col-span-3">
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Select State <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={selectedStateId}
                    onChange={(e) => handleStateSelect(e.target.value)}
                    className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-sm bg-white text-slate-800 focus:ring-2 focus:ring-blue-500 outline-none"
                  >
                    <option value="">-- Choose State --</option>
                    {states.map((st) => (
                      <option key={st._id} value={st._id}>
                        {st.name} {configuredStateIds.has(String(st._id)) ? '✓' : ''}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {activeScope === 'city' && (
                <>
                  <div className="md:col-span-2">
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Filter by State
                    </label>
                    <select
                      value={cityFilterStateId}
                      onChange={(e) => {
                        setCityFilterStateId(e.target.value);
                        setSelectedCityId('');
                      }}
                      className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-sm bg-white text-slate-800 focus:ring-2 focus:ring-blue-500 outline-none"
                    >
                      <option value="">All States</option>
                      {states.map((st) => (
                        <option key={st._id} value={st._id}>
                          {st.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="md:col-span-3">
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Select City <span className="text-rose-500">*</span>
                    </label>
                    <select
                      value={selectedCityId}
                      onChange={(e) => handleCitySelect(e.target.value)}
                      disabled={loadingCities}
                      className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-sm bg-white text-slate-800 focus:ring-2 focus:ring-blue-500 outline-none disabled:opacity-60"
                    >
                      <option value="">
                        {loadingCities ? 'Loading cities...' : '-- Choose City --'}
                      </option>
                      {cities.map((ct) => (
                        <option key={ct._id} value={ct._id}>
                          {ct.name}
                          {!cityFilterStateId && ct.state?.name ? ` (${ct.state.name})` : ''}{' '}
                          {configuredCityIds.has(String(ct._id)) ? '✓' : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                </>
              )}

              <div className={activeScope === 'city' ? 'md:col-span-4' : 'md:col-span-5'}>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Section Heading Title (Optional)
                </label>
                <input
                  type="text"
                  value={pageTitle}
                  onChange={(e) => {
                    setPageTitle(e.target.value);
                    setPageDirty(true);
                  }}
                  placeholder={
                    activeScope === 'country'
                      ? `e.g., ${courseName || 'NDA'} Colleges in India`
                      : `e.g., Best ${courseName || 'NDA'} Coaching in ${activeLocationObj.label}`
                  }
                  className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-sm text-slate-900 focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>

              <div className={activeScope === 'city' ? 'md:col-span-3' : 'md:col-span-4'}>
                <div className="flex items-center justify-end gap-2">
                  <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={pageActive}
                      onChange={(e) => {
                        setPageActive(e.target.checked);
                        setPageDirty(true);
                      }}
                      className="w-3.5 h-3.5 rounded border-slate-300 text-blue-600"
                    />
                    Active
                  </label>

                  <button
                    type="button"
                    onClick={() => setShowSeoPanel((v) => !v)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                      showSeoPanel
                        ? 'bg-indigo-50 border-indigo-200 text-indigo-700'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    SEO Meta
                    {showSeoPanel ? (
                      <ChevronUp className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" />
                    )}
                  </button>

                  {isEdit && (
                    <button
                      type="button"
                      onClick={handleSaveLocationOnly}
                      disabled={savingPage || !activeLocationObj.ready}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-2xs transition-colors disabled:opacity-50 cursor-pointer"
                    >
                      {savingPage ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Save className="w-3.5 h-3.5" />
                      )}
                      {editingPageId ? 'Update Page' : 'Save Page'}
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Optional Compact SEO Meta Fields */}
            {showSeoPanel && (
              <div className="grid grid-cols-1 md:grid-cols-12 gap-3 p-3 rounded-lg bg-indigo-50/40 border border-indigo-100">
                <div className="md:col-span-4">
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Custom Meta Title
                  </label>
                  <input
                    type="text"
                    value={pageSeo.meta_title}
                    onChange={(e) => {
                      setPageSeo((prev) => ({ ...prev, meta_title: e.target.value }));
                      setPageDirty(true);
                    }}
                    placeholder="Override <title> for this location page"
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>
                <div className="md:col-span-6">
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Custom Meta Description
                  </label>
                  <input
                    type="text"
                    value={pageSeo.meta_description}
                    onChange={(e) => {
                      setPageSeo((prev) => ({ ...prev, meta_description: e.target.value }));
                      setPageDirty(true);
                    }}
                    placeholder="Override meta description for this location page"
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>
                <div className="md:col-span-2 flex items-end">
                  <label className="w-full inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={pageSeo.allow_indexing}
                      onChange={(e) => {
                        setPageSeo((prev) => ({ ...prev, allow_indexing: e.target.checked }));
                        setPageDirty(true);
                      }}
                      className="w-3.5 h-3.5 rounded border-slate-300 text-indigo-600"
                    />
                    Index Page
                  </label>
                </div>
              </div>
            )}

            {/* Editor Status Strip */}
            <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span
                  className={`px-2 py-0.5 rounded font-bold uppercase text-[10px] ${
                    activeScope === 'country'
                      ? 'bg-emerald-100 text-emerald-800'
                      : activeScope === 'state'
                      ? 'bg-blue-100 text-blue-800'
                      : 'bg-purple-100 text-purple-800'
                  }`}
                >
                  {activeScope}
                </span>
                <span className="font-bold text-slate-800">{activeLocationObj.label}</span>
                {editingPageId ? (
                  <span className="text-[11px] font-semibold text-emerald-700">
                    Editing existing content
                  </span>
                ) : usingLegacyPrefill ? (
                  <span className="text-[11px] font-semibold text-amber-700">
                    Legacy course content loaded — click Save Page to store under Country scope
                  </span>
                ) : (
                  <span className="text-[11px] text-slate-500">
                    No saved content yet for this location
                  </span>
                )}
                {activeLocationObj.liveUrl && (
                  <Link
                    href={activeLocationObj.liveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 hover:underline"
                  >
                    {activeLocationObj.liveUrl}
                    <ExternalLink className="w-3 h-3" />
                  </Link>
                )}
              </div>

              <div className="flex items-center gap-2">
                {editingPageId && (
                  <button
                    type="button"
                    onClick={() => {
                      setPageTitle('');
                      setPageDescription('');
                      setPageSeo(EMPTY_SEO);
                      setPageDirty(true);
                      setEditorResetKey((k) => k + 1);
                    }}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-200 bg-white hover:bg-slate-100 text-[11px] font-semibold text-slate-600 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" /> Clear Content
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setMediaModalOpen(true)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-300 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  <ImageIcon className="w-3.5 h-3.5 text-blue-600" />
                  Add Media
                </button>
              </div>
            </div>

            {/* Full-Width Compact Height Editor */}
            {!activeLocationObj.ready ? (
              <div className="py-10 text-center rounded-lg border border-dashed border-slate-300 bg-slate-50/50 text-xs text-slate-500">
                Select a {activeScope === 'state' ? 'State' : 'City'} above to add or edit dynamic content for{' '}
                <strong>{courseName || 'this course'}</strong>.
              </div>
            ) : (
              <div key={`${activeScope}-${editingPageId || 'new'}-${editorResetKey}`}>
                <JoditEditorWrapper
                  value={pageDescription}
                  onChange={(html) => {
                    setPageDescription(html);
                    setPageDirty(true);
                  }}
                  height={320}
                  placeholder={`Write ${courseName || 'course'} guide specific to ${activeLocationObj.label}...`}
                />
              </div>
            )}
          </div>

          {/* Configured Dynamic Location Pages List (CRUD Table) */}
          {isEdit && (
            <div className="p-4 bg-slate-50/40">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                    Configured Location Pages ({scopedPages.length})
                  </h3>
                  <div className="inline-flex rounded-md border border-slate-200 bg-white p-0.5 text-[11px] font-semibold">
                    {['all', 'country', 'state', 'city'].map((scopeOpt) => (
                      <button
                        key={scopeOpt}
                        type="button"
                        onClick={() => setTableScopeFilter(scopeOpt)}
                        className={`px-2 py-0.5 rounded capitalize cursor-pointer ${
                          tableScopeFilter === scopeOpt
                            ? 'bg-blue-600 text-white'
                            : 'text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {scopeOpt}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="relative w-full sm:w-64">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={tableSearch}
                    onChange={(e) => setTableSearch(e.target.value)}
                    placeholder="Filter locations or titles..."
                    className="w-full pl-8 pr-3 py-1 border border-slate-200 rounded-lg text-xs bg-white focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>
              </div>

              <div className="bg-white rounded-lg border border-slate-200 overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                      <th className="py-2 px-3">Scope</th>
                      <th className="py-2 px-3">Location</th>
                      <th className="py-2 px-3">Heading / Content Preview</th>
                      <th className="py-2 px-3">Live URL</th>
                      <th className="py-2 px-3">Status</th>
                      <th className="py-2 px-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {loadingPages ? (
                      <tr>
                        <td colSpan="6" className="py-6 text-center text-slate-400">
                          Loading location pages...
                        </td>
                      </tr>
                    ) : filteredScopedPages.length === 0 ? (
                      <tr>
                        <td colSpan="6" className="py-6 text-center text-slate-400">
                          No dynamic location pages match this filter.
                        </td>
                      </tr>
                    ) : (
                      filteredScopedPages.map((row) => {
                        const locSlug =
                          row.scope_type === 'country'
                            ? ''
                            : row.scope_type === 'state'
                            ? row.state_slug
                            : row.city_slug;
                        const liveHref = getLiveUrlForScope(row.scope_type, locSlug);
                        const previewText = stripHtmlToPlainText(row.description || '');
                        const isCurrentlyEditing = editingPageId === row._id;

                        return (
                          <tr
                            key={row._id}
                            className={`transition-colors ${
                              isCurrentlyEditing ? 'bg-blue-50/50' : 'hover:bg-slate-50/80'
                            }`}
                          >
                            <td className="py-2 px-3">
                              <span
                                className={`inline-block px-2 py-0.5 rounded font-bold uppercase text-[10px] ${
                                  row.scope_type === 'country'
                                    ? 'bg-emerald-100 text-emerald-700'
                                    : row.scope_type === 'state'
                                    ? 'bg-blue-100 text-blue-700'
                                    : 'bg-purple-100 text-purple-700'
                                }`}
                              >
                                {row.scope_type}
                              </span>
                            </td>
                            <td className="py-2 px-3 font-bold text-slate-800 whitespace-nowrap">
                              {row.scope_type === 'country'
                                ? row.country_name || 'India'
                                : row.scope_type === 'state'
                                ? row.state_name
                                : `${row.city_name}${row.state_name ? `, ${row.state_name}` : ''}`}
                            </td>
                            <td className="py-2 px-3 max-w-md">
                              {row.title && (
                                <div className="font-semibold text-slate-800 truncate">{row.title}</div>
                              )}
                              <div className="text-[11px] text-slate-500 truncate">
                                {previewText || 'Empty HTML content'}
                              </div>
                            </td>
                            <td className="py-2 px-3 whitespace-nowrap">
                              {liveHref ? (
                                <Link
                                  href={liveHref}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-blue-600 hover:underline font-mono text-[11px]"
                                >
                                  {liveHref}
                                  <ExternalLink className="w-3 h-3" />
                                </Link>
                              ) : (
                                '—'
                              )}
                            </td>
                            <td className="py-2 px-3">
                              <button
                                type="button"
                                onClick={() => handleToggleRowActive(row)}
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold border cursor-pointer ${
                                  row.is_active
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                    : 'bg-slate-100 text-slate-500 border-slate-200'
                                }`}
                              >
                                {row.is_active ? (
                                  <>
                                    <Eye className="w-3 h-3" /> Active
                                  </>
                                ) : (
                                  <>
                                    <EyeOff className="w-3 h-3" /> Hidden
                                  </>
                                )}
                              </button>
                            </td>
                            <td className="py-2 px-3 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleEditRowClick(row)}
                                  className="inline-flex items-center gap-1 px-2 py-1 rounded bg-blue-50 hover:bg-blue-100 text-blue-700 font-semibold cursor-pointer"
                                >
                                  <Edit3 className="w-3 h-3" /> Edit
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setDeleteTarget(row)}
                                  className="inline-flex items-center gap-1 px-2 py-1 rounded bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold cursor-pointer"
                                >
                                  <Trash2 className="w-3 h-3" /> Delete
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Media Library Modal */}
      {mediaModalOpen && (
        <MediaLibraryModal
          isOpen={mediaModalOpen}
          onClose={() => setMediaModalOpen(false)}
          onSelect={handleMediaInsert}
          targetType="featured"
        />
      )}

      {/* Delete Confirmation Modal */}
      <DeleteConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDeletePage}
        isLoading={deletingPage}
        type="danger"
        itemName={
          deleteTarget?.city_name ||
          deleteTarget?.state_name ||
          deleteTarget?.country_name ||
          'this location'
        }
        title="Delete Location Content?"
        description={`Are you sure you want to delete the ${deleteTarget?.scope_type || ''} content for "${
          deleteTarget?.city_name || deleteTarget?.state_name || deleteTarget?.country_name || 'this location'
        }"? Pages without custom content will stop showing course descriptions automatically.`}
        confirmText="Delete Content"
      />
    </div>
  );
}
