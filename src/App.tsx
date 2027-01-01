import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDownUp,
  Bookmark,
  BookOpen,
  Building2,
  Calculator,
  CalendarClock,
  CalendarRange,
  Check,
  CheckCheck,
  CheckCircle2,
  ChevronDown,
  Compass,
  Download,
  FileCheck2,
  FileDown,
  FileText,
  Flame,
  FolderKanban,
  Gavel,
  Info,
  LayoutGrid,
  List,
  Moon,
  Printer,
  Rss,
  Save,
  Scale,
  Search,
  ShieldAlert,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import type { BagTermin, CourtLevel, PipelineMeta, RelevanceLevel, Ruling, WeeklyBriefing } from './types';
import { CompactRulingRow } from './components/CompactRulingRow';
import { FilterSelect } from './components/FilterSelect';
import { LegalModal, type LegalTab } from './components/LegalModal';
import { RulingCard } from './components/RulingCard';
import { RulingDrawer } from './components/RulingDrawer';
import { WeeklyBriefingCard } from './components/WeeklyBriefingCard';
import { BagTerminePage } from './pages/BagTerminePage';
import { BvRadarPage } from './pages/BvRadarPage';
import { MitbestimmungPage } from './pages/MitbestimmungPage';
import { RechnerPage } from './pages/RechnerPage';
import {
  exportSessionAsMarkdown,
  exportSessionAsPdf,
  exportSessionAsWord,
} from './utils/exportSession';
import { normalizeBetrVGSection } from './utils/format';
import { buildProtocolSnippet, buildShareUrl } from './utils/templates';
import ALL_INDUSTRIES from '../shared/industries.json';

const SAVED_STORAGE_KEY = 'br-radar-saved-ids-v1';
const NOTES_STORAGE_KEY = 'br-radar-notes-v1';
const THEME_STORAGE_KEY = 'br-radar-theme-v1';
const LAST_VISIT_STORAGE_KEY = 'br-radar-last-visit-v1';
const VIEW_MODE_STORAGE_KEY = 'br-radar-view-mode-v1';
const PROFILE_STORAGE_KEY = 'br-radar-profile-v1';
const FILTERS_OPEN_STORAGE_KEY = 'br-radar-filters-open-v1';

const PAGE_SIZE = 15;

type PageTab = 'urteile' | 'termine' | 'kompass' | 'rechner' | 'bv-radar';

const PAGE_HASH_MAP: Record<string, PageTab> = {
  termine: 'termine',
  kompass: 'kompass',
  rechner: 'rechner',
  'bv-radar': 'bv-radar',
};

type CourtFilterValue = CourtLevel | 'LAG_ARBG' | 'ALL';
type TimeRangeValue = 'ALL' | '7d' | '30d' | '90d';
type SortByValue = 'date' | 'relevance' | 'court';
type ViewModeValue = 'cards' | 'compact';
type DossierId = 'ALL' | 'ki-it' | 'br-wahl' | 'kuendigung' | 'arbeitszeit' | 'verguetung';

interface BetriebsProfile {
  courtFilter: CourtFilterValue;
  industryFilter: string;
  includeCrossIndustry: boolean;
  betrvgFilter: string;
  topicFilter: string;
  relevanceFilter: RelevanceLevel | 'ALL';
  dossierFilter: DossierId;
}

const DOSSIERS: { id: DossierId; label: string; match: (r: Ruling) => boolean }[] = [
  { id: 'ALL', label: 'Alle Dossiers', match: () => true },
  {
    id: 'ki-it',
    label: 'KI, IT & Überwachung (§ 87 Nr. 6)',
    match: (r) =>
      r.topics.includes('KI, IT & Datenschutz') ||
      r.betrvgRefs.some((b) => /87.*Nr\.\s*6/i.test(b.paragraph)) ||
      /zeiterfassung|online-zugriff|datenschutz|überwachung|software|künstliche intelligenz|it-system/i.test(
        `${r.headline} ${r.summary} ${r.brImpact}`
      ),
  },
  {
    id: 'br-wahl',
    label: 'BR-Wahl, Schulung & Gremium',
    match: (r) =>
      r.topics.includes('Betriebsrat & Freistellung') ||
      r.betrvgRefs.some((b) => /§\s*(19|20|37|40|76)\b/i.test(b.paragraph)) ||
      /betriebsratswahl|wählerliste|schulung|einigungsstelle|wahlbewerber|betriebsratsmitglied/i.test(
        `${r.headline} ${r.summary}`
      ),
  },
  {
    id: 'kuendigung',
    label: 'Kündigungsschutz (§ 102)',
    match: (r) =>
      r.topics.includes('Kündigung') ||
      r.betrvgRefs.some((b) => /§\s*(102|103)\b/i.test(b.paragraph)) ||
      /kündigung|abmahnung|beweiswert|au-bescheinigung/i.test(`${r.headline} ${r.summary}`),
  },
  {
    id: 'arbeitszeit',
    label: 'Arbeitszeit, Urlaub & Mobil',
    match: (r) =>
      r.topics.includes('Arbeitszeit & Urlaub') ||
      /arbeitszeit|mobiles arbeiten|homeoffice|urlaub|schicht|fahrzeit|personaleinsatz/i.test(
        `${r.headline} ${r.summary}`
      ),
  },
  {
    id: 'verguetung',
    label: 'Vergütung, Tarif & Sozialplan',
    match: (r) =>
      r.topics.includes('Vergütung & Tarif') ||
      r.betrvgRefs.some((b) => /§\s*(111|112)\b/i.test(b.paragraph)) ||
      /sozialplan|zulage|tarif|entgelt|gehalt|lohn|leiharbeit/i.test(`${r.headline} ${r.summary}`),
  },
];

const COURT_RANK: Record<CourtLevel, number> = {
  EuGH: 4,
  BAG: 3,
  LAG: 2,
  ArbG: 1,
};

const COURT_LABELS: Record<CourtFilterValue, string> = {
  ALL: 'Alle Gerichte',
  BAG: 'BAG',
  LAG_ARBG: 'LAG & ArbG',
  LAG: 'Nur LAG',
  ArbG: 'Nur ArbG',
  EuGH: 'EuGH',
};

const TIME_LABELS: Record<TimeRangeValue, string> = {
  ALL: 'Alle Zeiträume',
  '7d': 'Letzte 7 Tage',
  '30d': 'Letzte 30 Tage',
  '90d': 'Letzte 90 Tage',
};

const RELEVANCE_LABELS: Record<RelevanceLevel, string> = {
  hoch: 'Hohe BR-Relevanz',
  mittel: 'Mittlere Relevanz',
  gering: 'Zur Kenntnis',
};

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
  }
}

export default function App() {
  const [activePage, setActivePage] = useState<PageTab>(() => {
    const h = typeof window !== 'undefined' ? window.location.hash.replace(/^#/, '') : '';
    return PAGE_HASH_MAP[h] || 'urteile';
  });
  const [rulings, setRulings] = useState<Ruling[]>([]);
  const [termine, setTermine] = useState<BagTermin[]>([]);
  const [meta, setMeta] = useState<PipelineMeta | null>(null);
  const [weekly, setWeekly] = useState<WeeklyBriefing | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const searchInputRef = useRef<HTMLInputElement>(null);

  // Dark Mode state (persisted + system preference fallback)
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'dark') return true;
      if (saved === 'light') return false;
      return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
    } catch {
      return false;
    }
  });

  // View mode (cards vs compact list)
  const [viewMode, setViewMode] = useState<ViewModeValue>(() => {
    try {
      return localStorage.getItem(VIEW_MODE_STORAGE_KEY) === 'compact' ? 'compact' : 'cards';
    } catch {
      return 'cards';
    }
  });

  // Collapsible disclaimer & collapsible filter panel (collapsed by default for fast above-the-fold view)
  const [disclaimerExpanded, setDisclaimerExpanded] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState<boolean>(() => {
    try {
      return localStorage.getItem(FILTERS_OPEN_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });

  // "Neu seit letztem Besuch" baseline timestamp (persisted once on first visit so it stays stable)
  const [seenCutoff, setSeenCutoff] = useState<string>(() => {
    try {
      const prev = localStorage.getItem(LAST_VISIT_STORAGE_KEY);
      if (prev) return prev;
      const initialCutoff = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
      localStorage.setItem(LAST_VISIT_STORAGE_KEY, initialCutoff);
      return initialCutoff;
    } catch {
      return new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
    }
  });

  // Personal Betriebs-Profil preset
  const [savedProfile, setSavedProfile] = useState<BetriebsProfile | null>(() => {
    try {
      const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [profileJustSaved, setProfileJustSaved] = useState(false);

  // Filters, sorting, pagination
  const [search, setSearch] = useState('');
  const [courtFilter, setCourtFilter] = useState<CourtFilterValue>('ALL');
  const [relevanceFilter, setRelevanceFilter] = useState<RelevanceLevel | 'ALL'>('ALL');
  const [topicFilter, setTopicFilter] = useState<string>('ALL');
  const [industryFilter, setIndustryFilter] = useState<string>('ALL');
  const [includeCrossIndustry, setIncludeCrossIndustry] = useState<boolean>(false);
  const [betrvgFilter, setBetrvgFilter] = useState<string>('ALL');
  const [dossierFilter, setDossierFilter] = useState<DossierId>('ALL');
  const [timeRange, setTimeRange] = useState<TimeRangeValue>('ALL');
  const [sortBy, setSortBy] = useState<SortByValue>('date');
  const [onlyNew, setOnlyNew] = useState(false);
  const [onlySaved, setOnlySaved] = useState(false);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  // Interactive UI state
  const [selectedRuling, setSelectedRuling] = useState<Ruling | null>(null);
  const [legalTab, setLegalTab] = useState<LegalTab | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedLinkId, setCopiedLinkId] = useState<string | null>(null);

  const [savedIds, setSavedIds] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(SAVED_STORAGE_KEY) || '[]');
    } catch {
      return [];
    }
  });

  const [notes, setNotes] = useState<Record<string, string>>(() => {
    try {
      return JSON.parse(localStorage.getItem(NOTES_STORAGE_KEY) || '{}');
    } catch {
      return {};
    }
  });

  // Sync Dark Mode
  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, darkMode ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [darkMode]);

  // Sync View Mode & Filters Open State
  useEffect(() => {
    try {
      localStorage.setItem(VIEW_MODE_STORAGE_KEY, viewMode);
    } catch {
      // ignore
    }
  }, [viewMode]);

  useEffect(() => {
    try {
      localStorage.setItem(FILTERS_OPEN_STORAGE_KEY, String(filtersOpen));
    } catch {
      // ignore
    }
  }, [filtersOpen]);

  // Sync savedIds & notes
  useEffect(() => {
    try {
      localStorage.setItem(SAVED_STORAGE_KEY, JSON.stringify(savedIds));
    } catch {
      // ignore
    }
  }, [savedIds]);

  useEffect(() => {
    try {
      localStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(notes));
    } catch {
      // ignore
    }
  }, [notes]);

  // Keyboard shortcuts: "/" focuses search, "Escape" blurs search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (e.key === '/' && !isInput && !selectedRuling && !legalTab && activePage === 'urteile') {
        e.preventDefault();
        e.stopPropagation();
        requestAnimationFrame(() => searchInputRef.current?.focus());
      } else if (e.key === 'Escape' && document.activeElement === searchInputRef.current) {
        searchInputRef.current?.blur();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedRuling, legalTab, activePage]);

  // Load data (rulings, meta, weekly briefing, BAG termine)
  useEffect(() => {
    const base = import.meta.env.BASE_URL || '/';
    Promise.all([
      fetch(`${base}data/rulings.json`).then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      }),
      fetch(`${base}data/meta.json`)
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null),
      fetch(`${base}data/weekly.json`)
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null),
      fetch(`${base}data/termine.json`)
        .then((r) => (r.ok ? r.json() : []))
        .catch(() => []),
    ])
      .then(([rulingsData, metaData, weeklyData, termineData]) => {
        const list: Ruling[] = Array.isArray(rulingsData) ? rulingsData : [];
        setRulings(list);
        setMeta(metaData);
        setWeekly(weeklyData);
        setTermine(Array.isArray(termineData) ? termineData : []);

        const hashId = window.location.hash.replace(/^#/, '');
        if (hashId === 'hinweise' || hashId === 'datenschutz' || hashId === 'barrierefreiheit') {
          setLegalTab(hashId);
        } else if (PAGE_HASH_MAP[hashId]) {
          setActivePage(PAGE_HASH_MAP[hashId]);
        } else if (hashId) {
          const found = list.find((r) => r.id === hashId);
          if (found) setSelectedRuling(found);
        }
      })
      .catch((err) => {
        setError(`Daten konnten nicht geladen werden: ${err.message}`);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      const hashId = window.location.hash.replace(/^#/, '');
      if (!hashId) {
        setSelectedRuling(null);
        setLegalTab(null);
        setActivePage('urteile');
      } else if (hashId === 'hinweise' || hashId === 'datenschutz' || hashId === 'barrierefreiheit') {
        setSelectedRuling(null);
        setLegalTab(hashId);
      } else if (PAGE_HASH_MAP[hashId]) {
        setSelectedRuling(null);
        setLegalTab(null);
        setActivePage(PAGE_HASH_MAP[hashId]);
      } else {
        setLegalTab(null);
        const found = rulings.find((r) => r.id === hashId);
        if (found) setSelectedRuling(found);
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [rulings]);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [
    search,
    courtFilter,
    relevanceFilter,
    topicFilter,
    industryFilter,
    includeCrossIndustry,
    betrvgFilter,
    dossierFilter,
    timeRange,
    sortBy,
    onlyNew,
    onlySaved,
  ]);

  const navigateToPage = (page: PageTab) => {
    setActivePage(page);
    setSelectedRuling(null);
    setLegalTab(null);
    try {
      const targetUrl =
        page === 'urteile'
          ? window.location.pathname + window.location.search
          : `#${page}`;
      window.history.replaceState(null, '', targetUrl);
    } catch {
      // ignore
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const restorePageHash = () => {
    try {
      const targetUrl =
        activePage === 'urteile'
          ? window.location.pathname + window.location.search
          : `#${activePage}`;
      window.history.replaceState(null, '', targetUrl);
    } catch {
      // ignore
    }
  };

  const openRuling = (ruling: Ruling) => {
    setLegalTab(null);
    setSelectedRuling(ruling);
    try {
      window.history.replaceState(null, '', `#${ruling.id}`);
    } catch {
      // ignore
    }
  };

  const closeRuling = () => {
    setSelectedRuling(null);
    restorePageHash();
  };

  const openLegal = (tab: LegalTab) => {
    setSelectedRuling(null);
    setLegalTab(tab);
    try {
      window.history.replaceState(null, '', `#${tab}`);
    } catch {
      // ignore
    }
  };

  const closeLegal = () => {
    setLegalTab(null);
    restorePageHash();
  };

  const clearAllLocalData = () => {
    try {
      [
        SAVED_STORAGE_KEY,
        NOTES_STORAGE_KEY,
        THEME_STORAGE_KEY,
        LAST_VISIT_STORAGE_KEY,
        VIEW_MODE_STORAGE_KEY,
        PROFILE_STORAGE_KEY,
        FILTERS_OPEN_STORAGE_KEY,
      ].forEach((k) => localStorage.removeItem(k));
    } catch {
      // ignore
    }
    setSavedIds([]);
    setNotes({});
    setSavedProfile(null);
    setOnlySaved(false);
    setOnlyNew(false);
    setViewMode('cards');
    setFiltersOpen(false);
  };

  const isRulingNew = (r: Ruling) => {
    const ts = r.firstSeenAt || r.publishedAt || `${r.date}T00:00:00.000Z`;
    return ts > seenCutoff;
  };

  const markAllAsRead = () => {
    const now = new Date().toISOString();
    setSeenCutoff(now);
    setOnlyNew(false);
    try {
      localStorage.setItem(LAST_VISIT_STORAGE_KEY, now);
    } catch {
      // ignore
    }
  };

  const toggleSave = (id: string) => {
    setSavedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const clearSaved = () => {
    setSavedIds([]);
    setOnlySaved(false);
  };

  const handleNoteChange = (id: string, value: string) => {
    setNotes((prev) => {
      if (!value.trim()) {
        const next = { ...prev };
        delete next[id];
        return next;
      }
      return { ...prev, [id]: value };
    });
  };

  const handleCopyProtocol = async (ruling: Ruling) => {
    await copyText(buildProtocolSnippet(ruling, notes[ruling.id]));
    setCopiedId(ruling.id);
    setTimeout(() => setCopiedId((cur) => (cur === ruling.id ? null : cur)), 2000);
  };

  const handleCopyLink = async (ruling: Ruling) => {
    await copyText(buildShareUrl(ruling.id));
    setCopiedLinkId(ruling.id);
    setTimeout(() => setCopiedLinkId((cur) => (cur === ruling.id ? null : cur)), 2000);
  };

  // Betriebs-Profil save / apply / delete
  const saveCurrentAsProfile = () => {
    const profile: BetriebsProfile = {
      courtFilter,
      industryFilter,
      includeCrossIndustry,
      betrvgFilter,
      topicFilter,
      relevanceFilter,
      dossierFilter,
    };
    setSavedProfile(profile);
    try {
      localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
    } catch {
      // ignore
    }
    setProfileJustSaved(true);
    setTimeout(() => setProfileJustSaved(false), 2000);
  };

  const applySavedProfile = () => {
    if (!savedProfile) return;
    setCourtFilter(savedProfile.courtFilter);
    setIndustryFilter(savedProfile.industryFilter);
    setIncludeCrossIndustry(savedProfile.includeCrossIndustry);
    setBetrvgFilter(savedProfile.betrvgFilter);
    setTopicFilter(savedProfile.topicFilter);
    setRelevanceFilter(savedProfile.relevanceFilter);
    setDossierFilter(savedProfile.dossierFilter);
    setOnlySaved(false);
    setOnlyNew(false);
  };

  const deleteSavedProfile = () => {
    setSavedProfile(null);
    try {
      localStorage.removeItem(PROFILE_STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  const profileLabel = useMemo(() => {
    if (!savedProfile) return '';
    const parts: string[] = [];
    if (savedProfile.industryFilter !== 'ALL') parts.push(savedProfile.industryFilter);
    if (savedProfile.betrvgFilter !== 'ALL') parts.push(savedProfile.betrvgFilter);
    if (savedProfile.courtFilter !== 'ALL') parts.push(COURT_LABELS[savedProfile.courtFilter]);
    if (savedProfile.dossierFilter !== 'ALL') {
      const d = DOSSIERS.find((x) => x.id === savedProfile.dossierFilter);
      if (d) parts.push(d.label.split(' ')[0]);
    }
    if (savedProfile.relevanceFilter !== 'ALL') parts.push(RELEVANCE_LABELS[savedProfile.relevanceFilter]);
    if (savedProfile.topicFilter !== 'ALL') parts.push(savedProfile.topicFilter);
    return parts.slice(0, 2).join(' · ') || 'Standard-Profil';
  }, [savedProfile]);

  const rulingsById = useMemo(() => new Map(rulings.map((r) => [r.id, r])), [rulings]);

  const allTopics = useMemo(() => {
    const counts = new Map<string, number>();
    for (const r of rulings) {
      for (const t of r.topics) {
        counts.set(t, (counts.get(t) || 0) + 1);
      }
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1]);
  }, [rulings]);

  const industryCounts = useMemo(() => {
    const counts = new Map<string, number>();
    ALL_INDUSTRIES.forEach((ind) => counts.set(ind, 0));
    for (const r of rulings) {
      const inds = r.industries && r.industries.length > 0 ? r.industries : ['Branchenübergreifend'];
      for (const ind of inds) {
        counts.set(ind, (counts.get(ind) || 0) + 1);
      }
    }
    return [...counts.entries()].sort((a, b) => {
      if (b[1] !== a[1]) return b[1] - a[1];
      return a[0].localeCompare(b[0], 'de');
    });
  }, [rulings]);

  const betrvgSections = useMemo(() => {
    const counts = new Map<string, number>();
    for (const r of rulings) {
      const uniqueInRuling = new Set<string>();
      for (const ref of r.betrvgRefs) {
        const sec = normalizeBetrVGSection(ref.paragraph);
        if (sec) uniqueInRuling.add(sec);
      }
      uniqueInRuling.forEach((sec) => counts.set(sec, (counts.get(sec) || 0) + 1));
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1]);
  }, [rulings]);

  const dossierCounts = useMemo(() => {
    const map = new Map<DossierId, number>();
    for (const d of DOSSIERS) {
      map.set(d.id, rulings.filter(d.match).length);
    }
    return map;
  }, [rulings]);

  const newCount = useMemo(() => rulings.filter((r) => isRulingNew(r)).length, [rulings, seenCutoff]);

  const savedRulings = useMemo(
    () => rulings.filter((r) => savedIds.includes(r.id)),
    [rulings, savedIds]
  );

  const stats = useMemo(() => {
    return {
      total: rulings.length,
      high: rulings.filter((r) => r.relevance === 'hoch').length,
      bag: rulings.filter((r) => r.courtLevel === 'BAG').length,
      lag: rulings.filter((r) => r.courtLevel === 'LAG').length,
      arbg: rulings.filter((r) => r.courtLevel === 'ArbG').length,
      eugh: rulings.filter((r) => r.courtLevel === 'EuGH').length,
    };
  }, [rulings]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const activeDossier = DOSSIERS.find((d) => d.id === dossierFilter);

    const nowMs = Date.now();
    const timeCutoffMs =
      timeRange === '7d'
        ? nowMs - 7 * 86400000
        : timeRange === '30d'
          ? nowMs - 30 * 86400000
          : timeRange === '90d'
            ? nowMs - 90 * 86400000
            : 0;

    const result = rulings.filter((r) => {
      if (onlySaved && !savedIds.includes(r.id)) return false;
      if (onlyNew && !isRulingNew(r)) return false;
      if (activeDossier && activeDossier.id !== 'ALL' && !activeDossier.match(r)) return false;

      if (timeCutoffMs > 0) {
        const rMs = new Date(r.date).getTime();
        if (!Number.isNaN(rMs) && rMs < timeCutoffMs) return false;
      }

      if (courtFilter === 'LAG_ARBG') {
        if (r.courtLevel !== 'LAG' && r.courtLevel !== 'ArbG') return false;
      } else if (courtFilter !== 'ALL' && r.courtLevel !== courtFilter) {
        return false;
      }
      if (relevanceFilter !== 'ALL' && r.relevance !== relevanceFilter) return false;
      if (topicFilter !== 'ALL' && !r.topics.includes(topicFilter)) return false;
      if (industryFilter !== 'ALL') {
        const inds = r.industries && r.industries.length > 0 ? r.industries : ['Branchenübergreifend'];
        const directMatch = inds.includes(industryFilter);
        const crossMatch =
          includeCrossIndustry && industryFilter !== 'Branchenübergreifend' && inds.includes('Branchenübergreifend');
        if (!directMatch && !crossMatch) return false;
      }
      if (betrvgFilter !== 'ALL') {
        const matchesSec = r.betrvgRefs.some((ref) => normalizeBetrVGSection(ref.paragraph) === betrvgFilter);
        if (!matchesSec) return false;
      }
      if (q) {
        const hay = [
          r.headline,
          r.originalTitle,
          r.aktenzeichen,
          r.court,
          r.summary,
          r.brImpact,
          notes[r.id] || '',
          ...r.topics,
          ...(r.industries || []),
          ...r.betrvgRefs.map((b) => `${b.paragraph} ${b.title}`),
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...result].sort((a, b) => {
      if (sortBy === 'relevance') {
        const relDiff = (b.relevanceScore || 0) - (a.relevanceScore || 0);
        if (relDiff !== 0) return relDiff;
        return (b.date || '').localeCompare(a.date || '');
      }
      if (sortBy === 'court') {
        const cDiff = (COURT_RANK[b.courtLevel] || 0) - (COURT_RANK[a.courtLevel] || 0);
        if (cDiff !== 0) return cDiff;
        return (b.date || '').localeCompare(a.date || '');
      }
      const dateDiff = (b.date || '').localeCompare(a.date || '');
      if (dateDiff !== 0) return dateDiff;
      return (b.relevanceScore || 0) - (a.relevanceScore || 0);
    });
  }, [
    rulings,
    search,
    courtFilter,
    relevanceFilter,
    topicFilter,
    industryFilter,
    includeCrossIndustry,
    betrvgFilter,
    dossierFilter,
    timeRange,
    sortBy,
    onlyNew,
    onlySaved,
    savedIds,
    seenCutoff,
    notes,
  ]);

  const visibleRulings = useMemo(() => filtered.slice(0, visibleCount), [filtered, visibleCount]);
  const remainingCount = Math.max(0, filtered.length - visibleRulings.length);

  // Active removable filter chips (shown even when filter drawer is collapsed!)
  const activeFilterChips = useMemo(() => {
    const chips: { key: string; label: string; onRemove: () => void }[] = [];
    if (courtFilter !== 'ALL') {
      chips.push({
        key: 'court',
        label: `Gericht: ${COURT_LABELS[courtFilter]}`,
        onRemove: () => setCourtFilter('ALL'),
      });
    }
    if (industryFilter !== 'ALL') {
      chips.push({
        key: 'industry',
        label: `Branche: ${industryFilter}`,
        onRemove: () => {
          setIndustryFilter('ALL');
          setIncludeCrossIndustry(false);
        },
      });
    }
    if (betrvgFilter !== 'ALL') {
      chips.push({
        key: 'betrvg',
        label: betrvgFilter,
        onRemove: () => setBetrvgFilter('ALL'),
      });
    }
    if (relevanceFilter !== 'ALL') {
      chips.push({
        key: 'relevance',
        label: RELEVANCE_LABELS[relevanceFilter],
        onRemove: () => setRelevanceFilter('ALL'),
      });
    }
    if (topicFilter !== 'ALL') {
      chips.push({
        key: 'topic',
        label: `Thema: ${topicFilter}`,
        onRemove: () => setTopicFilter('ALL'),
      });
    }
    if (dossierFilter !== 'ALL') {
      const d = DOSSIERS.find((x) => x.id === dossierFilter);
      if (d) {
        chips.push({
          key: 'dossier',
          label: `Dossier: ${d.label}`,
          onRemove: () => setDossierFilter('ALL'),
        });
      }
    }
    if (timeRange !== 'ALL') {
      chips.push({
        key: 'time',
        label: TIME_LABELS[timeRange],
        onRemove: () => setTimeRange('ALL'),
      });
    }
    if (onlyNew) {
      chips.push({
        key: 'new',
        label: 'Nur neue Urteile',
        onRemove: () => setOnlyNew(false),
      });
    }
    if (onlySaved) {
      chips.push({
        key: 'saved',
        label: 'Sitzungs-Merkliste',
        onRemove: () => setOnlySaved(false),
      });
    }
    return chips;
  }, [
    courtFilter,
    industryFilter,
    betrvgFilter,
    relevanceFilter,
    topicFilter,
    dossierFilter,
    timeRange,
    onlyNew,
    onlySaved,
  ]);

  // Count of filters specifically inside the collapsible filter panel (for the "Filter (N)" badge)
  const panelActiveFilterCount =
    (courtFilter !== 'ALL' ? 1 : 0) +
    (industryFilter !== 'ALL' ? 1 : 0) +
    (betrvgFilter !== 'ALL' ? 1 : 0) +
    (relevanceFilter !== 'ALL' ? 1 : 0) +
    (topicFilter !== 'ALL' ? 1 : 0) +
    (dossierFilter !== 'ALL' ? 1 : 0) +
    (timeRange !== 'ALL' ? 1 : 0);

  const hasProfileWorthyFilters =
    courtFilter !== 'ALL' ||
    relevanceFilter !== 'ALL' ||
    topicFilter !== 'ALL' ||
    industryFilter !== 'ALL' ||
    betrvgFilter !== 'ALL' ||
    dossierFilter !== 'ALL';

  const hasActiveFilters = search !== '' || activeFilterChips.length > 0;

  const resetFilters = () => {
    setSearch('');
    setCourtFilter('ALL');
    setRelevanceFilter('ALL');
    setTopicFilter('ALL');
    setIndustryFilter('ALL');
    setIncludeCrossIndustry(false);
    setBetrvgFilter('ALL');
    setDossierFilter('ALL');
    setTimeRange('ALL');
    setOnlyNew(false);
    setOnlySaved(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 transition-colors duration-200 dark:bg-slate-950 dark:text-slate-100">
      {/* Barrierefreiheit: Sprunglink zum Hauptinhalt (WCAG 2.1 AA) */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-indigo-600 focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-white focus:shadow-lg"
      >
        Zum Hauptinhalt springen
      </a>

      {/* Header */}
      <header className="border-b border-slate-200 bg-slate-950 text-white dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto max-w-6xl px-4 py-5 sm:px-6">
          <div className="flex flex-col gap-3.5 md:flex-row md:items-center md:justify-between">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full bg-indigo-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-200 ring-1 ring-indigo-400/30">
                <Scale className="h-3 w-3" />
                Tägliches Rechtsprechungs-Briefing
              </div>
              <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight sm:text-3xl">
                BR-Rechtsprechungs-Radar
              </h1>
              <p className="mt-1 max-w-2xl text-xs text-slate-300 sm:text-sm">
                Aktuelle Urteile von <strong>BAG</strong>, allen <strong>18 LAGs & ArbG</strong> und{' '}
                <strong>EuGH</strong> – täglich aufbereitet für Betriebsräte.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setDarkMode((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-200 transition-colors hover:bg-slate-700"
                aria-label={darkMode ? 'In den Hellmodus wechseln' : 'In den Dark Mode wechseln'}
              >
                {darkMode ? (
                  <>
                    <Sun className="h-3.5 w-3.5 text-amber-400" />
                    Hellmodus
                  </>
                ) : (
                  <>
                    <Moon className="h-3.5 w-3.5 text-indigo-300" />
                    Dark Mode
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  if (activePage !== 'urteile') navigateToPage('urteile');
                  setOnlySaved((v) => !v);
                }}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-colors ${
                  onlySaved && activePage === 'urteile'
                    ? 'bg-indigo-500 text-white'
                    : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                }`}
              >
                <Bookmark className="h-3.5 w-3.5" />
                Sitzungs-Merkliste
                <span className="ml-0.5 rounded-full bg-white/15 px-1.5 py-0.5 text-[11px]">
                  {savedRulings.length}
                </span>
              </button>

              <a
                href={`${import.meta.env.BASE_URL || '/'}rss.xml`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-200 transition-colors hover:bg-slate-700"
              >
                <Rss className="h-3.5 w-3.5 text-amber-400" />
                RSS-Feed
              </a>
            </div>
          </div>

          {/* Pipeline Status Strip */}
          {meta && (
            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1.5 border-t border-slate-800 pt-3 text-xs text-slate-400">
              <span>
                Letzter Abruf:{' '}
                <strong className="text-slate-200">
                  {new Date(meta.lastUpdated).toLocaleString('de-DE', {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  })}
                </strong>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-indigo-400" />
                Analyse:{' '}
                <strong className="text-slate-200">
                  {meta.analysisMode === 'llm'
                    ? 'KI-Tiefenanalyse aktiv'
                    : meta.analysisMode === 'mixed'
                      ? 'KI-Analyse aktiv (teilweise Basis)'
                      : 'Basis-Modus (BetrVG-Regelwerk)'}
                </strong>
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {meta.sources.map((s) => (
                  <span
                    key={s.name}
                    className="inline-flex items-center gap-1 rounded-md bg-slate-900 px-2 py-0.5 text-[11px] text-slate-300 ring-1 ring-slate-800 dark:bg-slate-950"
                  >
                    <CheckCircle2
                      className={`h-3 w-3 ${
                        s.status === 'ok'
                          ? 'text-emerald-400'
                          : s.status === 'partial'
                            ? 'text-amber-400'
                            : 'text-rose-400'
                      }`}
                    />
                    {s.name.replace(/\s*\(.*\)$/, '')} ({s.fetchedCount})
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Hauptnavigation (Unterseiten) */}
          <nav
            aria-label="Hauptnavigation"
            className="mt-4 flex flex-wrap items-center gap-1.5 border-t border-slate-800 pt-3"
          >
            {(
              [
                { id: 'urteile', label: 'Urteile', icon: Gavel, count: rulings.length },
                { id: 'termine', label: 'BAG-Termine', icon: CalendarClock, count: termine.length },
                { id: 'kompass', label: 'Mitbestimmungs-Kompass', icon: Compass },
                { id: 'rechner', label: 'Fristen & Rechner', icon: Calculator },
                { id: 'bv-radar', label: 'BV-Radar', icon: FileCheck2 },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const active = activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateToPage(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-all ${
                    active
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'bg-slate-900/70 text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{item.label}</span>
                  {'count' in item && item.count > 0 && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                        active ? 'bg-white/20 text-white' : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      <main id="main-content" className="mx-auto max-w-6xl px-4 py-4 sm:px-6">
        {/* 1-zeiliger kompakter KI-Disclaimer (aufklappbar für Langtext) */}
        <div
          role="note"
          className="mb-3 rounded-xl border border-amber-200/90 bg-amber-50/75 text-xs text-amber-950 dark:border-amber-900/70 dark:bg-amber-950/35 dark:text-amber-100"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2">
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <span>
                <strong>Mit KI erstellt</strong> · Automatisierte BR-Aufbereitung amtlicher Urteile (§ 5 UrhG) ·{' '}
                <strong>Keine Rechtsberatung</strong> nach RDG
              </span>
            </div>
            <button
              type="button"
              onClick={() => setDisclaimerExpanded((v) => !v)}
              aria-expanded={disclaimerExpanded}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-semibold text-amber-800 transition-colors hover:bg-amber-200/50 dark:text-amber-300 dark:hover:bg-amber-900/50"
            >
              {disclaimerExpanded ? 'Weniger' : 'Details'}
              <ChevronDown
                className={`h-3 w-3 transition-transform duration-150 ${disclaimerExpanded ? 'rotate-180' : ''}`}
              />
            </button>
          </div>
          {disclaimerExpanded && (
            <div className="border-t border-amber-200/80 px-3.5 py-2.5 leading-relaxed text-amber-900/90 dark:border-amber-900/60 dark:text-amber-200/90">
              Die Zusammenfassungen, Betriebsrats-Bewertungen, Branchen-Einordnungen und Mustervorlagen
              auf dieser Seite werden automatisiert mit künstlicher Intelligenz (KI) auf Basis
              amtlicher, gemeinfreier Gerichtsentscheidungen erstellt. Sie dienen ausschließlich als
              Informations- und Arbeitshilfe und ersetzen keine Rechtsberatung nach RDG. Bitte im
              Einzelfall stets die verlinkte Originalentscheidung prüfen sowie Fachanwalt,
              Gewerkschaft oder Sachverständigen (§ 80 Abs. 3 BetrVG) hinzuziehen.
            </div>
          )}
        </div>

        {/* Subpage Routing */}
        {activePage === 'termine' && <BagTerminePage termine={termine} loading={loading} />}
        {activePage === 'kompass' && (
          <MitbestimmungPage rulings={rulings} onSelectRuling={openRuling} />
        )}
        {activePage === 'rechner' && (
          <RechnerPage rulings={rulings} onSelectRuling={openRuling} />
        )}
        {activePage === 'bv-radar' && (
          <BvRadarPage rulings={rulings} onSelectRuling={openRuling} />
        )}

        {activePage === 'urteile' && (
          <>
        {/* Heuristic info banner when running without LLM API key */}
        {meta?.analysisMode === 'heuristic' && (
          <div className="mb-3 flex items-start gap-2.5 rounded-xl border border-indigo-200 bg-indigo-50/70 px-3.5 py-2.5 text-xs text-indigo-950 dark:border-indigo-900/80 dark:bg-indigo-950/40 dark:text-indigo-200">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" />
            <div>
              <strong>Basis-Modus:</strong> Regelbasierte Auswertung aktiv – mit{' '}
              <code className="rounded bg-white px-1 py-0.5 font-mono dark:bg-slate-900">GEMINI_API_KEY</code>{' '}
              werden vollwertige KI-Klartext-Analysen erzeugt.
            </div>
          </div>
        )}

        {/* Kompakte 1-zeilige KPI-Schnellfilter-Leiste */}
        <section className="mb-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <button
            type="button"
            onClick={() => {
              setCourtFilter('ALL');
              setRelevanceFilter(relevanceFilter === 'hoch' ? 'ALL' : 'hoch');
            }}
            className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left transition-all ${
              relevanceFilter === 'hoch'
                ? 'border-rose-400 bg-rose-50 ring-2 ring-rose-200 dark:border-rose-500 dark:bg-rose-950/50 dark:ring-rose-900/60'
                : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700'
            }`}
          >
            <div className="min-w-0">
              <div className="truncate text-[11px] font-bold uppercase tracking-wide text-rose-700 dark:text-rose-400">
                Hohe Relevanz
              </div>
              <div className="truncate text-[11px] text-slate-500 dark:text-slate-400">Sofort prüfen</div>
            </div>
            <span className="text-xl font-extrabold tabular-nums text-slate-900 dark:text-white">
              {stats.high}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setCourtFilter(courtFilter === 'BAG' ? 'ALL' : 'BAG')}
            className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left transition-all ${
              courtFilter === 'BAG'
                ? 'border-indigo-400 bg-indigo-50 ring-2 ring-indigo-200 dark:border-indigo-500 dark:bg-indigo-950/50 dark:ring-indigo-900/60'
                : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700'
            }`}
          >
            <div className="min-w-0">
              <div className="truncate text-[11px] font-bold uppercase tracking-wide text-indigo-700 dark:text-indigo-400">
                BAG
              </div>
              <div className="truncate text-[11px] text-slate-500 dark:text-slate-400">Bundesarbeitsgericht</div>
            </div>
            <span className="text-xl font-extrabold tabular-nums text-slate-900 dark:text-white">
              {stats.bag}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setCourtFilter(courtFilter === 'LAG_ARBG' ? 'ALL' : 'LAG_ARBG')}
            className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left transition-all ${
              courtFilter === 'LAG_ARBG' || courtFilter === 'LAG' || courtFilter === 'ArbG'
                ? 'border-slate-500 bg-slate-100 ring-2 ring-slate-200 dark:border-slate-500 dark:bg-slate-800 dark:ring-slate-700'
                : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700'
            }`}
          >
            <div className="min-w-0">
              <div className="truncate text-[11px] font-bold uppercase tracking-wide text-slate-700 dark:text-slate-300">
                18 LAGs & ArbG
              </div>
              <div className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                {stats.lag} LAG · {stats.arbg} ArbG
              </div>
            </div>
            <span className="text-xl font-extrabold tabular-nums text-slate-900 dark:text-white">
              {stats.lag + stats.arbg}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setCourtFilter(courtFilter === 'EuGH' ? 'ALL' : 'EuGH')}
            className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left transition-all ${
              courtFilter === 'EuGH'
                ? 'border-blue-400 bg-blue-50 ring-2 ring-blue-200 dark:border-blue-500 dark:bg-blue-950/50 dark:ring-blue-900/60'
                : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700'
            }`}
          >
            <div className="min-w-0">
              <div className="truncate text-[11px] font-bold uppercase tracking-wide text-blue-700 dark:text-blue-400">
                EuGH
              </div>
              <div className="truncate text-[11px] text-slate-500 dark:text-slate-400">EU-Arbeitsrecht</div>
            </div>
            <span className="text-xl font-extrabold tabular-nums text-slate-900 dark:text-white">
              {stats.eugh}
            </span>
          </button>
        </section>

        {/* BR-Wochenrückblick (Top 5) */}
        {weekly && (
          <WeeklyBriefingCard
            weekly={weekly}
            rulingsById={rulingsById}
            onSelectRuling={openRuling}
          />
        )}

        {/* "Neu seit letztem Besuch" Banner (compact) */}
        {newCount > 0 && (
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/80 px-3.5 py-2 text-xs text-emerald-950 dark:border-emerald-900/80 dark:bg-emerald-950/40 dark:text-emerald-200">
            <div className="flex items-center gap-2">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <span>
                <strong>{newCount} neue Entscheidungen</strong> seit deinem letzten Besuch.
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setOnlyNew((v) => !v)}
                className={`rounded-lg px-2.5 py-1 font-semibold transition-colors ${
                  onlyNew
                    ? 'bg-emerald-700 text-white dark:bg-emerald-500 dark:text-slate-950'
                    : 'bg-white text-emerald-800 ring-1 ring-emerald-300 hover:bg-emerald-100 dark:bg-slate-900 dark:text-emerald-300 dark:ring-emerald-800 dark:hover:bg-emerald-950'
                }`}
              >
                {onlyNew ? 'Alle anzeigen' : `Nur neue (${newCount})`}
              </button>
              <button
                type="button"
                onClick={markAllAsRead}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 font-medium text-emerald-800 hover:bg-emerald-100 dark:text-emerald-300 dark:hover:bg-emerald-900/50"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                Als gelesen markieren
              </button>
            </div>
          </div>
        )}

        {/* Sammel-Export Bar für Sitzungs-Merkliste */}
        {(savedRulings.length > 0 || onlySaved) && (
          <section className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-indigo-200 bg-indigo-50/80 px-4 py-3 dark:border-indigo-800/80 dark:bg-indigo-950/50">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-600 text-white">
                <Bookmark className="h-4 w-4" />
              </div>
              <div>
                <div className="text-sm font-bold text-indigo-950 dark:text-indigo-100">
                  BR-Sitzungs-Merkliste ({savedRulings.length}{' '}
                  {savedRulings.length === 1 ? 'Urteil' : 'Urteile'})
                </div>
                <div className="text-xs text-indigo-800/80 dark:text-indigo-300/80">
                  {savedRulings.length > 0
                    ? 'Sitzungsvorlage inkl. eigener BR-Notizen, Checklisten & BetrVG-Normen exportieren'
                    : 'Klicke bei relevanten Urteilen auf „Merken“, um sie für die nächste BR-Sitzung zu sammeln'}
                </div>
              </div>
            </div>

            {savedRulings.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    exportSessionAsPdf(savedRulings, 'BR-Sitzungsvorlage: Aktuelle Rechtsprechung', notes)
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-700 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-indigo-800 dark:bg-indigo-500 dark:hover:bg-indigo-400"
                >
                  <Printer className="h-3.5 w-3.5" />
                  PDF drucken / speichern
                </button>
                <button
                  type="button"
                  onClick={() =>
                    exportSessionAsWord(savedRulings, 'BR-Sitzungsvorlage: Aktuelle Rechtsprechung', notes)
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-300 bg-white px-3 py-1.5 text-xs font-semibold text-indigo-900 transition-colors hover:bg-indigo-100 dark:border-indigo-700 dark:bg-slate-900 dark:text-indigo-200 dark:hover:bg-indigo-950"
                >
                  <FileDown className="h-3.5 w-3.5" />
                  Word (.doc)
                </button>
                <button
                  type="button"
                  onClick={() =>
                    exportSessionAsMarkdown(savedRulings, 'BR-Sitzungsvorlage: Aktuelle Rechtsprechung', notes)
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-300 bg-white px-3 py-1.5 text-xs font-semibold text-indigo-900 transition-colors hover:bg-indigo-100 dark:border-indigo-700 dark:bg-slate-900 dark:text-indigo-200 dark:hover:bg-indigo-950"
                >
                  <FileText className="h-3.5 w-3.5" />
                  Markdown
                </button>
                <button
                  type="button"
                  onClick={clearSaved}
                  className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100/70 dark:text-rose-300 dark:hover:bg-rose-950/60"
                  title="Merkliste leeren"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Leeren
                </button>
              </div>
            )}
          </section>
        )}

        {/* STICKY Search + Collapsible Filter Bar */}
        <section className="sticky top-0 z-30 -mx-4 mb-4 border-y border-slate-200/90 bg-slate-50/92 px-4 py-3 backdrop-blur-md sm:-mx-6 sm:px-6 dark:border-slate-800/90 dark:bg-slate-950/92">
          <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            {/* Row 1: Compact Single-Row Control Bar (always visible) */}
            <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
              {/* Search Input */}
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
                <input
                  ref={searchInputRef}
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Suche nach Thema, Branche, Aktenzeichen, § 87 BetrVG, eigener Notiz ..."
                  className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50/90 pl-9 pr-9 text-xs text-slate-900 placeholder:text-slate-400 transition-colors hover:border-slate-300 focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/25 sm:text-sm dark:border-slate-700/90 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:hover:border-slate-600 dark:focus:border-indigo-500 dark:focus:bg-slate-950 dark:focus:ring-indigo-500/30"
                />
                {!search && (
                  <kbd
                    title="Tastatur-Shortcut: / drücken zum Suchen"
                    className="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[10px] text-slate-400 sm:inline-block dark:border-slate-700 dark:bg-slate-900 dark:text-slate-500"
                  >
                    /
                  </kbd>
                )}
              </div>

              {/* Right Controls: Filter Toggle + Mein Profil + Sortierung + View Toggle */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setFiltersOpen((v) => !v)}
                  aria-expanded={filtersOpen}
                  className={`inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-all ${
                    filtersOpen || panelActiveFilterCount > 0
                      ? 'border-indigo-500 bg-indigo-600 text-white shadow-2xs hover:bg-indigo-700 dark:border-indigo-400 dark:bg-indigo-600 dark:text-white dark:hover:bg-indigo-500'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 hover:bg-white dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:border-slate-600 dark:hover:bg-slate-800'
                  }`}
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  <span>Filter</span>
                  {panelActiveFilterCount > 0 && (
                    <span className="rounded-full bg-white/20 px-1.5 py-0.5 text-[10px] font-bold leading-none text-white">
                      {panelActiveFilterCount}
                    </span>
                  )}
                  <ChevronDown
                    className={`h-3.5 w-3.5 transition-transform duration-150 ${filtersOpen ? 'rotate-180' : ''}`}
                  />
                </button>

                {savedProfile && (
                  <div className="inline-flex h-9 items-center overflow-hidden rounded-xl border border-indigo-200 bg-indigo-50/80 dark:border-indigo-800 dark:bg-indigo-950/60">
                    <button
                      type="button"
                      onClick={applySavedProfile}
                      title={`Mein Betriebs-Profil anwenden: ${profileLabel}`}
                      className="inline-flex h-full items-center gap-1.5 px-2.5 text-xs font-semibold text-indigo-900 transition-colors hover:bg-indigo-100 dark:text-indigo-200 dark:hover:bg-indigo-900/70"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>Mein Profil</span>
                    </button>
                    <button
                      type="button"
                      onClick={deleteSavedProfile}
                      title="Betriebs-Profil löschen"
                      className="flex h-full items-center border-l border-indigo-200 px-1.5 text-indigo-500 hover:bg-rose-50 hover:text-rose-600 dark:border-indigo-800 dark:text-indigo-400 dark:hover:bg-rose-950/60 dark:hover:text-rose-300"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}

                <div className="w-[170px]">
                  <FilterSelect
                    label="Sortierung wählen"
                    icon={ArrowDownUp}
                    align="right"
                    value={sortBy}
                    isActive={sortBy !== 'date'}
                    onChange={(v) => setSortBy(v as SortByValue)}
                    options={[
                      { value: 'date', label: 'Neueste zuerst' },
                      { value: 'relevance', label: 'Höchste BR-Relevanz' },
                      { value: 'court', label: 'Gerichtsebene (EuGH→ArbG)' },
                    ]}
                  />
                </div>

                <div
                  className="inline-flex h-9 items-center rounded-xl border border-slate-200 bg-slate-50/90 p-0.5 dark:border-slate-700/90 dark:bg-slate-950"
                  role="group"
                  aria-label="Ansicht wechseln"
                >
                  <button
                    type="button"
                    onClick={() => setViewMode('cards')}
                    title="Karten-Ansicht"
                    className={`inline-flex h-7 items-center gap-1 rounded-lg px-2 text-xs font-medium transition-colors ${
                      viewMode === 'cards'
                        ? 'bg-indigo-600 text-white shadow-2xs dark:bg-indigo-500'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                    }`}
                  >
                    <LayoutGrid className="h-3.5 w-3.5" />
                    <span className="hidden xl:inline">Karten</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('compact')}
                    title="Kompakt-Liste"
                    className={`inline-flex h-7 items-center gap-1 rounded-lg px-2 text-xs font-medium transition-colors ${
                      viewMode === 'compact'
                        ? 'bg-indigo-600 text-white shadow-2xs dark:bg-indigo-500'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                    }`}
                  >
                    <List className="h-3.5 w-3.5" />
                    <span className="hidden xl:inline">Kompakt</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Active Filter Chips (ALWAYS visible even when filter panel is collapsed!) */}
            {activeFilterChips.length > 0 && (
              <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-2.5 dark:border-slate-800">
                <span className="text-[11px] font-semibold text-slate-400 dark:text-slate-500">
                  Aktiv:
                </span>
                {activeFilterChips.map((chip) => (
                  <span
                    key={chip.key}
                    className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50/80 px-2 py-0.5 text-xs font-medium text-indigo-900 dark:border-indigo-800/80 dark:bg-indigo-950/60 dark:text-indigo-200"
                  >
                    <span>{chip.label}</span>
                    <button
                      type="button"
                      onClick={chip.onRemove}
                      aria-label={`${chip.label} entfernen`}
                      className="rounded p-0.5 text-indigo-500 hover:bg-indigo-200/60 hover:text-indigo-900 dark:text-indigo-400 dark:hover:bg-indigo-900 dark:hover:text-white"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
                <button
                  type="button"
                  onClick={resetFilters}
                  className="ml-auto text-xs font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                >
                  Alle zurücksetzen
                </button>
              </div>
            )}

            {/* Cross-industry helper toggle when a specific industry is active */}
            {industryFilter !== 'ALL' && industryFilter !== 'Branchenübergreifend' && (
              <label className="mt-2.5 flex cursor-pointer items-center gap-2 rounded-xl border border-indigo-200/70 bg-indigo-50/50 px-3 py-1.5 text-xs text-slate-700 dark:border-indigo-900/70 dark:bg-indigo-950/35 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={includeCrossIndustry}
                  onChange={(e) => setIncludeCrossIndustry(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-slate-300 accent-indigo-600 focus:ring-indigo-500"
                />
                <Building2 className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                <span>
                  Auch <strong>branchenübergreifende Grundsatzurteile</strong> für {industryFilter} mit anzeigen
                </span>
              </label>
            )}

            {/* Collapsible Filter Panel */}
            {filtersOpen && (
              <div className="mt-3 space-y-3.5 border-t border-slate-200/90 pt-3.5 dark:border-slate-800">
                {/* 6 Uniform Dropdowns in clean 3x2 grid */}
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  <FilterSelect
                    label="Gerichtsebene filtern"
                    icon={Scale}
                    value={courtFilter}
                    isActive={courtFilter !== 'ALL'}
                    onChange={(v) => setCourtFilter(v as CourtFilterValue)}
                    options={[
                      { value: 'ALL', label: 'Alle Gerichte', count: stats.total },
                      { value: 'BAG', label: 'BAG', count: stats.bag },
                      { value: 'LAG_ARBG', label: 'LAG & ArbG', count: stats.lag + stats.arbg },
                      { value: 'LAG', label: 'Nur LAG', count: stats.lag },
                      { value: 'ArbG', label: 'Nur ArbG', count: stats.arbg },
                      { value: 'EuGH', label: 'EuGH', count: stats.eugh },
                    ]}
                  />

                  <FilterSelect
                    label="Branche filtern"
                    icon={Building2}
                    value={industryFilter}
                    isActive={industryFilter !== 'ALL'}
                    onChange={setIndustryFilter}
                    options={[
                      { value: 'ALL', label: 'Alle Branchen' },
                      ...industryCounts.map(([ind, count]) => ({
                        value: ind,
                        label: ind,
                        count,
                      })),
                    ]}
                  />

                  <FilterSelect
                    label="BetrVG-Paragraph filtern"
                    icon={BookOpen}
                    align="right"
                    value={betrvgFilter}
                    isActive={betrvgFilter !== 'ALL'}
                    onChange={setBetrvgFilter}
                    options={[
                      { value: 'ALL', label: 'Alle BetrVG-§' },
                      ...betrvgSections.map(([sec, count]) => ({
                        value: sec,
                        label: sec,
                        count,
                      })),
                    ]}
                  />

                  <FilterSelect
                    label="Relevanz filtern"
                    icon={Flame}
                    value={relevanceFilter}
                    isActive={relevanceFilter !== 'ALL'}
                    onChange={(v) => setRelevanceFilter(v as RelevanceLevel | 'ALL')}
                    options={[
                      { value: 'ALL', label: 'Alle Relevanzen', count: stats.total },
                      { value: 'hoch', label: 'Hohe BR-Relevanz', count: stats.high },
                      {
                        value: 'mittel',
                        label: 'Mittlere Relevanz',
                        count: rulings.filter((r) => r.relevance === 'mittel').length,
                      },
                      {
                        value: 'gering',
                        label: 'Zur Kenntnis',
                        count: rulings.filter((r) => r.relevance === 'gering').length,
                      },
                    ]}
                  />

                  <FilterSelect
                    label="Thema filtern"
                    icon={Tag}
                    value={topicFilter}
                    isActive={topicFilter !== 'ALL'}
                    onChange={setTopicFilter}
                    options={[
                      { value: 'ALL', label: 'Alle Themen' },
                      ...allTopics.map(([topic, count]) => ({
                        value: topic,
                        label: topic,
                        count,
                      })),
                    ]}
                  />

                  <FilterSelect
                    label="Zeitraum filtern"
                    icon={CalendarRange}
                    align="right"
                    value={timeRange}
                    isActive={timeRange !== 'ALL'}
                    onChange={(v) => setTimeRange(v as TimeRangeValue)}
                    options={[
                      { value: 'ALL', label: 'Alle Zeiträume' },
                      { value: '7d', label: 'Letzte 7 Tage' },
                      { value: '30d', label: 'Letzte 30 Tage' },
                      { value: '90d', label: 'Letzte 90 Tage' },
                    ]}
                  />
                </div>

                {/* Themen-Dossiers inside panel */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="mr-1 inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                    <FolderKanban className="h-3.5 w-3.5 text-indigo-500" />
                    Dossiers:
                  </span>
                  {DOSSIERS.map((d) => {
                    const active = dossierFilter === d.id;
                    const count = dossierCounts.get(d.id) || 0;
                    return (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => setDossierFilter(active && d.id !== 'ALL' ? 'ALL' : d.id)}
                        className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium transition-all ${
                          active
                            ? 'border-indigo-500 bg-indigo-600 text-white shadow-2xs dark:border-indigo-400 dark:bg-indigo-500'
                            : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-indigo-300 hover:bg-indigo-50/70 dark:border-slate-700/80 dark:bg-slate-950 dark:text-slate-300 dark:hover:border-indigo-500/60 dark:hover:bg-indigo-950/50'
                        }`}
                      >
                        <span>{d.label}</span>
                        <span className="opacity-70">({count})</span>
                      </button>
                    );
                  })}
                </div>

                {/* BetrVG-Schnellfilter inside panel */}
                {betrvgSections.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="mr-1 text-[11px] font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                      BetrVG-§:
                    </span>
                    {betrvgSections.slice(0, 7).map(([sec, count]) => {
                      const active = betrvgFilter === sec;
                      return (
                        <button
                          key={sec}
                          type="button"
                          onClick={() => setBetrvgFilter(active ? 'ALL' : sec)}
                          className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-all ${
                            active
                              ? 'border-indigo-500 bg-indigo-600 text-white shadow-2xs dark:border-indigo-400 dark:bg-indigo-500'
                              : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-indigo-300 hover:bg-indigo-50/70 dark:border-slate-700/80 dark:bg-slate-950 dark:text-slate-300 dark:hover:border-indigo-500/60 dark:hover:bg-indigo-950/50'
                          }`}
                        >
                          {sec} <span className="opacity-70">({count})</span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Panel Footer Actions */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 dark:border-slate-800">
                  <div className="flex flex-wrap items-center gap-2">
                    {hasProfileWorthyFilters && (
                      <button
                        type="button"
                        onClick={saveCurrentAsProfile}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-indigo-300 hover:bg-indigo-50/60 hover:text-indigo-800 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:border-indigo-500/60"
                      >
                        {profileJustSaved ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-emerald-500" />
                            Als Profil gespeichert
                          </>
                        ) : (
                          <>
                            <Save className="h-3.5 w-3.5" />
                            Als Mein Betriebs-Profil speichern
                          </>
                        )}
                      </button>
                    )}

                    {hasActiveFilters && (
                      <button
                        type="button"
                        onClick={resetFilters}
                        className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                      >
                        <X className="h-3.5 w-3.5" />
                        Alle zurücksetzen
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setFiltersOpen(false)}
                    className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 dark:bg-indigo-600 dark:hover:bg-indigo-500"
                  >
                    Filter schließen ({filtered.length} Treffer)
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Results Count + Quick Export Row */}
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span aria-live="polite">
            Zeige{' '}
            <strong className="text-slate-800 dark:text-slate-200">{visibleRulings.length}</strong>
            {visibleRulings.length < filtered.length ? (
              <>
                {' '}
                von <strong className="text-slate-800 dark:text-slate-200">{filtered.length}</strong>{' '}
                Treffern ({rulings.length} gesamt)
              </>
            ) : (
              <>
                {' '}
                von <strong className="text-slate-800 dark:text-slate-200">{rulings.length}</strong>{' '}
                Entscheidungen
              </>
            )}
          </span>

          {filtered.length > 0 && savedRulings.length === 0 && (
            <div className="flex items-center gap-1.5">
              <span className="hidden text-slate-400 sm:inline dark:text-slate-500">
                Ansicht exportieren:
              </span>
              <button
                type="button"
                onClick={() =>
                  exportSessionAsPdf(filtered, 'BR-Rechtsprechungs-Übersicht (Gefiltert)', notes)
                }
                title="Aktuelle Ansicht als PDF drucken/speichern"
                className="inline-flex h-7 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <Printer className="h-3 w-3" />
                PDF
              </button>
              <button
                type="button"
                onClick={() =>
                  exportSessionAsWord(filtered, 'BR-Rechtsprechungs-Übersicht (Gefiltert)', notes)
                }
                title="Aktuelle Ansicht als Word-Dokument herunterladen"
                className="inline-flex h-7 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <Download className="h-3 w-3" />
                Word
              </button>
            </div>
          )}
        </div>

        {/* Feed */}
        {loading ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
            Lade aktuelle Entscheidungen …
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200">
            {error}
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center dark:border-slate-800 dark:bg-slate-900">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
              Keine Entscheidungen für die gewählten Filter gefunden.
            </p>
            {industryFilter !== 'ALL' && industryFilter !== 'Branchenübergreifend' && !includeCrossIndustry && (
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                Tipp: Aktiviere oben „branchenübergreifende Grundsatzurteile mit anzeigen“, um allgemeine
                BetrVG-Urteile für {industryFilter} einzublenden.
              </p>
            )}
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="mt-3 rounded-xl bg-indigo-700 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-800 dark:bg-indigo-600 dark:hover:bg-indigo-500"
              >
                Filter zurücksetzen
              </button>
            )}
          </div>
        ) : (
          <>
            <div className={viewMode === 'compact' ? 'grid gap-2' : 'grid gap-4'}>
              {visibleRulings.map((ruling) =>
                viewMode === 'compact' ? (
                  <CompactRulingRow
                    key={ruling.id}
                    ruling={ruling}
                    isSaved={savedIds.includes(ruling.id)}
                    isNew={isRulingNew(ruling)}
                    note={notes[ruling.id]}
                    copiedLinkId={copiedLinkId}
                    onToggleSave={toggleSave}
                    onCopyLink={handleCopyLink}
                    onSelect={openRuling}
                  />
                ) : (
                  <RulingCard
                    key={ruling.id}
                    ruling={ruling}
                    isSaved={savedIds.includes(ruling.id)}
                    isNew={isRulingNew(ruling)}
                    note={notes[ruling.id]}
                    copiedId={copiedId}
                    copiedLinkId={copiedLinkId}
                    onToggleSave={toggleSave}
                    onCopyProtocol={handleCopyProtocol}
                    onCopyLink={handleCopyLink}
                    onSelect={openRuling}
                    onSelectIndustry={(ind) => setIndustryFilter(industryFilter === ind ? 'ALL' : ind)}
                  />
                )
              )}
            </div>

            {/* Pagination Controls */}
            {remainingCount > 0 && (
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                  className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-xs font-semibold text-slate-800 shadow-xs transition-all hover:border-indigo-300 hover:bg-indigo-50/50 hover:text-indigo-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-indigo-500/60 dark:hover:bg-indigo-950/50"
                >
                  Weitere {Math.min(PAGE_SIZE, remainingCount)} Entscheidungen laden (noch {remainingCount})
                </button>
                <button
                  type="button"
                  onClick={() => setVisibleCount(filtered.length)}
                  className="rounded-xl px-4 py-2.5 text-xs font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                >
                  Alle {filtered.length} anzeigen
                </button>
              </div>
            )}
          </>
        )}
          </>
        )}
      </main>

      {/* Footer mit Hinweisen für private/interne Nutzung */}
      <footer className="mt-12 border-t border-slate-200 bg-white py-6 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 sm:flex-row sm:px-6">
          <p className="text-center sm:text-left">
            <strong className="text-slate-700 dark:text-slate-200">BR-Rechtsprechungs-Radar</strong> · Privates /
            internes Informationsprojekt · Quellen: BAG, Open Legal Data (18 LAGs & ArbG), EUR-Lex (© Europäische Union)
          </p>
          <nav aria-label="Hinweise" className="flex flex-wrap items-center justify-center gap-4">
            <a
              href="#hinweise"
              onClick={(e) => {
                e.preventDefault();
                openLegal('hinweise');
              }}
              className="font-semibold text-slate-700 underline-offset-4 hover:text-indigo-700 hover:underline dark:text-slate-200 dark:hover:text-indigo-400"
            >
              Hinweise
            </a>
            <a
              href="#datenschutz"
              onClick={(e) => {
                e.preventDefault();
                openLegal('datenschutz');
              }}
              className="font-semibold text-slate-700 underline-offset-4 hover:text-indigo-700 hover:underline dark:text-slate-200 dark:hover:text-indigo-400"
            >
              Datenschutz
            </a>
            <a
              href="#barrierefreiheit"
              onClick={(e) => {
                e.preventDefault();
                openLegal('barrierefreiheit');
              }}
              className="font-semibold text-slate-700 underline-offset-4 hover:text-indigo-700 hover:underline dark:text-slate-200 dark:hover:text-indigo-400"
            >
              KI-Transparenz & Quellen
            </a>
          </nav>
        </div>
      </footer>

      {/* Detail Slide-Over Drawer */}
      <RulingDrawer
        ruling={selectedRuling}
        isSaved={selectedRuling ? savedIds.includes(selectedRuling.id) : false}
        note={selectedRuling ? notes[selectedRuling.id] || '' : ''}
        copiedId={copiedId}
        copiedLinkId={copiedLinkId}
        onClose={closeRuling}
        onToggleSave={toggleSave}
        onChangeNote={handleNoteChange}
        onCopyProtocol={handleCopyProtocol}
        onCopyLink={handleCopyLink}
      />

      {/* Impressum, Datenschutz & Barrierefreiheit Modal */}
      <LegalModal
        activeTab={legalTab}
        onChangeTab={openLegal}
        onClose={closeLegal}
        onClearAllLocalData={clearAllLocalData}
      />
    </div>
  );
}
