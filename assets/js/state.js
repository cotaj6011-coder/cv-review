// Persistent application state with backward compatibility for cv_final_review_state_v4

const STORAGE_KEY_V5 = 'cv_review_v5';
const STORAGE_KEY_V4 = 'cv_final_review_state_v4';

export const FONT_SCALES = {
  sm: { base: '14.5px', q: '16px', a: '14.5px' },
  md: { base: '16px', q: '17.5px', a: '16px' },
  lg: { base: '17.5px', q: '19.5px', a: '17.5px' },
  xl: { base: '19.5px', q: '21.5px', a: '19.5px' }
};

export const state = {
  activeTab: 'units', // 'units' | 'reader' | 'quiz' | 'map'
  theme: 'light',
  fontScale: 'md',
  masteredIds: new Set(),
  readSlides: new Set(), // "ch6_pt1:1"
  currentChapter: 'ch6_pt1',
  currentPage: 1,
  visualMode: 'auto', // 'auto' (pdf if loaded else diagram) | 'pdf' | 'diagram'
  lastUnitId: 'u6_1_tasks',

  // UI filters
  unitChapterFilter: 'all',
  unitSearch: '',
  quizWeekFilter: 'all',
  quizStatusFilter: 'all',
  quizSearch: '',
  quizRevealAll: false,
  clozeActive: false
};

export function slideKey(chapterId, page) {
  return `${chapterId}:${page}`;
}

export function loadState() {
  try {
    const rawV5 = localStorage.getItem(STORAGE_KEY_V5);
    const rawV4 = localStorage.getItem(STORAGE_KEY_V4);

    if (rawV4) {
      const p4 = JSON.parse(rawV4);
      if (Array.isArray(p4.mastered)) {
        p4.mastered.forEach(id => state.masteredIds.add(id));
      }
      if (p4.theme === 'dark' || p4.theme === 'light') state.theme = p4.theme;
      if (p4.fontScale && FONT_SCALES[p4.fontScale]) state.fontScale = p4.fontScale;
    }

    if (rawV5) {
      const p5 = JSON.parse(rawV5);
      if (Array.isArray(p5.masteredIds)) {
        state.masteredIds = new Set(p5.masteredIds);
      }
      if (Array.isArray(p5.readSlides)) {
        state.readSlides = new Set(p5.readSlides);
      }
      if (p5.theme === 'dark' || p5.theme === 'light') state.theme = p5.theme;
      if (p5.fontScale && FONT_SCALES[p5.fontScale]) state.fontScale = p5.fontScale;
      if (['units', 'reader', 'quiz', 'map'].includes(p5.activeTab)) state.activeTab = p5.activeTab;
      if (p5.currentChapter) state.currentChapter = p5.currentChapter;
      if (Number(p5.currentPage) >= 1) state.currentPage = Number(p5.currentPage);
      if (['auto', 'pdf', 'diagram'].includes(p5.visualMode)) state.visualMode = p5.visualMode;
      if (p5.lastUnitId) state.lastUnitId = p5.lastUnitId;
    }
  } catch (err) {
    console.warn('State load fallback:', err);
  }
}

export function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY_V5, JSON.stringify({
      masteredIds: Array.from(state.masteredIds),
      readSlides: Array.from(state.readSlides),
      theme: state.theme,
      fontScale: state.fontScale,
      activeTab: state.activeTab,
      currentChapter: state.currentChapter,
      currentPage: state.currentPage,
      visualMode: state.visualMode,
      lastUnitId: state.lastUnitId
    }));
    // Mirror mastered IDs back to v4 key for compatibility
    localStorage.setItem(STORAGE_KEY_V4, JSON.stringify({
      mastered: Array.from(state.masteredIds),
      theme: state.theme,
      fontScale: state.fontScale
    }));
  } catch (err) {
    console.warn('State save skipped:', err);
  }
}

export function applyThemeAndScale() {
  const html = document.documentElement;
  if (state.theme === 'dark') {
    html.classList.add('dark');
    html.classList.remove('light');
  } else {
    html.classList.add('light');
    html.classList.remove('dark');
  }
  const s = FONT_SCALES[state.fontScale] || FONT_SCALES.md;
  html.style.setProperty('--base-font-size', s.base);
  html.style.setProperty('--q-font-size', s.q);
  html.style.setProperty('--a-font-size', s.a);
}
