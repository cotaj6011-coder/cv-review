// Shared formatting & UI helpers across views

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function highlightAnswer(answer, keywords = []) {
  let html = escapeHtml(answer);
  if (!Array.isArray(keywords) || keywords.length === 0) return html;
  // Sort longest first to avoid nested partial replacements
  const sorted = [...keywords].filter(Boolean).sort((a, b) => b.length - a.length);
  for (const kw of sorted) {
    const escapedKw = escapeHtml(kw).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    // Match outside HTML tags
    html = html.replace(new RegExp(`(?![^<]*>)(${escapedKw})`, 'g'), '<mark class="kw">$1</mark>');
  }
  return html;
}

const BADGE_CLASSES = {
  blue: 'bg-blue-100 text-blue-800 dark:bg-blue-950/70 dark:text-blue-300',
  indigo: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950/70 dark:text-indigo-300',
  teal: 'bg-teal-100 text-teal-800 dark:bg-teal-950/70 dark:text-teal-300',
  purple: 'bg-purple-100 text-purple-800 dark:bg-purple-950/70 dark:text-purple-300',
  amber: 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300',
  rose: 'bg-rose-100 text-rose-800 dark:bg-rose-950/70 dark:text-rose-300',
  emerald: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300'
};

export function getBadgeClass(color) {
  return BADGE_CLASSES[color] || BADGE_CLASSES.blue;
}

export function getWeekLabel(week) {
  const map = {
    w9: 'W9 物件偵測',
    w10: 'W10 影像分割',
    w11: 'W11 生成模型',
    w12: 'W12 模型壓縮'
  };
  return map[week] || week;
}

export function getChapterShortLabel(chapterId) {
  const map = {
    ch6_pt1: 'Ch6 上',
    ch6_pt2: 'Ch6 下',
    ch7: 'Ch7',
    ch8: 'Ch8',
    ch9: 'Ch9'
  };
  return map[chapterId] || chapterId;
}
