import { state, loadState, saveState, applyThemeAndScale } from './state.js';
import {
  initPdfStore,
  hasPdf,
  getPdfStatus,
  getLoadedPdfCount,
  savePdf,
  deletePdf,
  clearAllPdfs,
  autoMatchAndSaveFiles,
  renderPdfPage
} from './pdfStore.js';
import { renderDiagram } from './diagrams.js';
import { renderUnitsView } from './unitsView.js';
import { renderReaderView } from './readerView.js';
import { renderQuizView, openFlashcardModal, closeFlashcardModal } from './quizView.js';
import { renderMapView } from './mapView.js';
import { escapeHtml } from './utils.js';

let appData = null;

async function fetchJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`無法載入 ${url} (${res.status})`);
  return res.json();
}

async function loadAllData() {
  const [chapters, units, questions, ch6p1, ch6p2, ch7, ch8, ch9] = await Promise.all([
    fetchJson('./data/chapters.json'),
    fetchJson('./data/units.json'),
    fetchJson('./data/questions.json'),
    fetchJson('./data/slides-ch6-pt1.json'),
    fetchJson('./data/slides-ch6-pt2.json'),
    fetchJson('./data/slides-ch7.json'),
    fetchJson('./data/slides-ch8.json'),
    fetchJson('./data/slides-ch9.json')
  ]);

  const unitMap = Object.fromEntries(units.map(u => [u.id, u]));
  const questionMap = Object.fromEntries(questions.map(q => [q.id, q]));
  const slidesByChapter = {
    ch6_pt1: ch6p1,
    ch6_pt2: ch6p2,
    ch7,
    ch8,
    ch9
  };

  return { chapters, units, unitMap, questions, questionMap, slidesByChapter };
}

function updateGlobalProgress() {
  if (!appData) return;
  const totalQ = appData.questions.length;
  const masteredCount = state.masteredIds.size;
  const pctQ = totalQ ? Math.round((masteredCount / totalQ) * 100) : 0;

  const totalSlides = Object.values(appData.slidesByChapter).reduce((s, arr) => s + arr.length, 0);
  const readCount = state.readSlides.size;

  const headerProgress = document.getElementById('headerProgressText');
  if (headerProgress) {
    headerProgress.textContent = `已讀 ${readCount}/${totalSlides} 頁 · 題庫掌握 ${masteredCount}/${totalQ} (${pctQ}%)`;
  }

  const bar = document.getElementById('masteryBar');
  if (bar) bar.style.width = `${pctQ}%`;

  const pdfBadge = document.getElementById('pdfCountBadge');
  if (pdfBadge) {
    const n = getLoadedPdfCount();
    pdfBadge.textContent = `${n}/5`;
    pdfBadge.className = n === 5
      ? 'px-1.5 py-0.5 rounded-md text-[11px] font-bold bg-emerald-500 text-white'
      : 'px-1.5 py-0.5 rounded-md text-[11px] font-bold bg-indigo-100 dark:bg-indigo-900 text-indigo-700 dark:text-indigo-200';
  }
}

function updateNavUI() {
  const tabs = ['units', 'reader', 'quiz', 'map'];
  tabs.forEach(t => {
    const desk = document.getElementById(`deskTab-${t}`);
    const mob = document.getElementById(`mobTab-${t}`);
    const active = state.activeTab === t;
    if (desk) {
      desk.className = active
        ? 'px-3 py-1.5 rounded-lg text-xs lg:text-sm font-bold transition-all bg-white dark:bg-slate-700 text-brand-600 dark:text-indigo-300 shadow-xs'
        : 'px-3 py-1.5 rounded-lg text-xs lg:text-sm font-bold transition-all text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white';
    }
    if (mob) {
      mob.className = active
        ? 'flex-1 py-2 flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold text-brand-600 dark:text-indigo-300'
        : 'flex-1 py-2 flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-slate-500 dark:text-slate-400';
    }
  });

  document.querySelectorAll('.fscale-btn').forEach(btn => {
    const active = btn.dataset.fscale === state.fontScale;
    btn.className = active
      ? 'fscale-btn px-2 py-1 rounded-lg text-xs font-bold bg-brand-600 text-white transition-colors'
      : 'fscale-btn px-2 py-1 rounded-lg text-xs font-bold text-slate-600 dark:text-slate-300 transition-colors hover:bg-slate-100 dark:hover:bg-slate-700';
  });
}

const callbacks = {
  toggleMastered(qid) {
    if (state.masteredIds.has(qid)) state.masteredIds.delete(qid);
    else state.masteredIds.add(qid);
    saveState();
    updateGlobalProgress();
    return state.masteredIds.has(qid);
  },
  updateGlobalProgress,
  goToSlide(chapterId, page) {
    state.currentChapter = chapterId;
    state.currentPage = page;
    state.activeTab = 'reader';
    saveState();
    renderCurrentView();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  },
  goToUnit(unitId) {
    const unit = appData?.unitMap[unitId];
    if (unit) {
      state.unitChapterFilter = unit.chapterId;
      state.unitSearch = '';
      state.lastUnitId = unitId;
    }
    state.activeTab = 'units';
    saveState();
    renderCurrentView();
    setTimeout(() => {
      document.getElementById(`unit-${unitId}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  },
  goToQuizWeek(week, searchHint = '') {
    state.quizWeekFilter = week || 'all';
    state.quizStatusFilter = 'all';
    state.quizSearch = searchHint || '';
    state.activeTab = 'quiz';
    saveState();
    renderCurrentView();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  },
  openZoomDiagram(diagramKey, title) {
    openZoomModal({ type: 'diagram', diagramKey, title });
  },
  openZoomPdf(chapterId, page, title) {
    openZoomModal({ type: 'pdf', chapterId, page, title });
  }
};

function renderCurrentView() {
  if (!appData) return;
  updateNavUI();
  updateGlobalProgress();
  const host = document.getElementById('appContent');
  if (!host) return;

  if (state.activeTab === 'units') renderUnitsView(host, appData, callbacks);
  else if (state.activeTab === 'reader') renderReaderView(host, appData, callbacks);
  else if (state.activeTab === 'quiz') renderQuizView(host, appData, callbacks);
  else if (state.activeTab === 'map') renderMapView(host, appData, callbacks);

  host.querySelectorAll('[data-action="open-pdf-modal"]').forEach(btn => {
    btn.addEventListener('click', openPdfModal);
  });
}

// -------------------------------------------------------------------
// Zoom Lightbox Modal
// -------------------------------------------------------------------
function openZoomModal(opts) {
  const modal = document.getElementById('zoomModal');
  const titleEl = document.getElementById('zoomModalTitle');
  const bodyEl = document.getElementById('zoomModalBody');
  if (!modal || !bodyEl) return;

  titleEl.textContent = opts.title || '放大檢視';
  modal.classList.remove('hidden');

  if (opts.type === 'diagram') {
    bodyEl.innerHTML = `<div class="w-full max-w-5xl mx-auto">${renderDiagram(opts.diagramKey)}</div>`;
  } else if (opts.type === 'pdf') {
    bodyEl.innerHTML = `<canvas id="zoomPdfCanvas" class="w-full max-w-5xl mx-auto rounded-xl bg-white shadow-lg"></canvas>`;
    const canvas = bodyEl.querySelector('#zoomPdfCanvas');
    renderPdfPage(opts.chapterId, opts.page, canvas, 1440).catch(() => {});
  }
}

function closeZoomModal() {
  document.getElementById('zoomModal')?.classList.add('hidden');
}

// -------------------------------------------------------------------
// PDF Manager Modal (Client-Side IndexedDB)
// -------------------------------------------------------------------
function openPdfModal() {
  const modal = document.getElementById('pdfModal');
  if (!modal) return;
  modal.classList.remove('hidden');
  renderPdfModalBody();
}

function closePdfModal() {
  document.getElementById('pdfModal')?.classList.add('hidden');
}

function renderPdfModalBody(feedbackHtml = '') {
  const body = document.getElementById('pdfModalBody');
  if (!body || !appData) return;

  body.innerHTML = `
    <div class="space-y-4 text-sm">
      <div class="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 text-emerald-950 dark:text-emerald-200 text-xs sm:text-sm space-y-1">
        <div class="font-bold">🔒 版權與隱私保護機制（100% 本機執行）</div>
        <p>你選取的老師講義 PDF 只會存在<strong>這台裝置瀏覽器的 IndexedDB</strong> 裡，由瀏覽器本機渲染畫面，<strong>永遠不會上傳到任何伺服器或 GitHub</strong>。手機匯入一次後即可隨時離線對照！</p>
      </div>

      <!-- Batch Drop / Multi-select Zone -->
      <label class="block p-5 rounded-2xl border-2 border-dashed border-indigo-300 dark:border-indigo-700 bg-indigo-50/50 dark:bg-indigo-950/25 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 cursor-pointer text-center space-y-2 transition-colors" id="pdfDropZone">
        <input type="file" id="batchPdfInput" accept="application/pdf,.pdf" multiple class="hidden" />
        <div class="text-2xl">📂</div>
        <div class="font-bold text-indigo-800 dark:text-indigo-200">
          一次選取全部 5 份老師講義 PDF（自動比對章節）
        </div>
        <div class="text-xs text-slate-500 dark:text-slate-400">
          支援電腦拖曳或手機檔案多選（請選 <code class="font-mono">c8_autoencoders_and_GAN_full.pdf</code>，可略過 pt1）
        </div>
      </label>

      ${feedbackHtml ? `<div class="space-y-1.5">${feedbackHtml}</div>` : ''}

      <!-- Individual 5 Chapter Slots -->
      <div class="space-y-2.5">
        <div class="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">各章節掛載狀態 (${getLoadedPdfCount()}/5)</div>
        ${appData.chapters.map(ch => {
          const st = getPdfStatus(ch.id);
          return `
            <div class="p-3 rounded-xl border ${st ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/40 dark:bg-emerald-950/20' : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50'} flex flex-wrap items-center justify-between gap-2">
              <div class="min-w-0 flex-1">
                <div class="font-bold text-slate-900 dark:text-white text-xs sm:text-sm">
                  ${escapeHtml(ch.shortTitle)} <span class="font-mono text-xs text-slate-400">(${ch.pageCount}頁)</span>
                </div>
                <div class="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  ${st
                    ? `✅ 已載入：${escapeHtml(st.fileName)} (${(st.size / 1024 / 1024).toFixed(1)} MB)`
                    : `尚未載入 · 建議檔名：${escapeHtml(ch.expectedFileName)}`}
                </div>
              </div>
              <div class="flex items-center gap-1.5 shrink-0">
                <label class="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer hover:border-indigo-500">
                  <span>${st ? '更換' : '選擇 PDF'}</span>
                  <input type="file" accept="application/pdf,.pdf" data-single-pdf="${ch.id}" class="hidden" />
                </label>
                ${st ? `
                  <button type="button" data-del-pdf="${ch.id}"
                    class="px-2.5 py-1.5 rounded-lg bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 text-xs font-bold">
                    移除
                  </button>
                ` : ''}
              </div>
            </div>
          `;
        }).join('')}
      </div>

      ${getLoadedPdfCount() > 0 ? `
        <div class="flex justify-end pt-2 border-t border-slate-200 dark:border-slate-800">
          <button type="button" id="clearAllPdfsBtn"
            class="px-3 py-1.5 rounded-lg text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40">
            🗑️ 清空本機所有已快取 PDF
          </button>
        </div>
      ` : ''}
    </div>
  `;

  const batchInput = body.querySelector('#batchPdfInput');
  const dropZone = body.querySelector('#pdfDropZone');

  async function handleBatchFiles(files) {
    const fileArr = Array.from(files || []);
    if (fileArr.length === 0) return;
    dropZone.classList.add('opacity-60');
    const results = await autoMatchAndSaveFiles(fileArr, appData.chapters);
    const msgHtml = results.map(r => {
      if (r.status === 'saved') {
        return `<div class="px-3 py-2 rounded-lg text-xs bg-emerald-100 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-200">
          ✅ <strong>${escapeHtml(r.fileName)}</strong> → 掛載至「${escapeHtml(r.chapterTitle)}」(${r.numPages} 頁${r.pageMismatch ? '，⚠ 頁數與預期略異' : ''})
        </div>`;
      }
      if (r.status === 'error') {
        return `<div class="px-3 py-2 rounded-lg text-xs bg-rose-100 dark:bg-rose-950/60 text-rose-900 dark:text-rose-200">
          ❌ <strong>${escapeHtml(r.fileName)}</strong>：${escapeHtml(r.reason)}
        </div>`;
      }
      return `<div class="px-3 py-2 rounded-lg text-xs bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-200">
        ℹ️ <strong>${escapeHtml(r.fileName)}</strong>：${escapeHtml(r.reason)}
      </div>`;
    }).join('');
    renderPdfModalBody(msgHtml);
    renderCurrentView();
  }

  batchInput?.addEventListener('change', (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    handleBatchFiles(files);
  });
  dropZone?.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropZone.classList.add('ring-2', 'ring-indigo-500');
  });
  dropZone?.addEventListener('dragleave', () => {
    dropZone.classList.remove('ring-2', 'ring-indigo-500');
  });
  dropZone?.addEventListener('drop', (e) => {
    e.preventDefault();
    dropZone.classList.remove('ring-2', 'ring-indigo-500');
    handleBatchFiles(e.dataTransfer.files);
  });

  body.querySelectorAll('[data-single-pdf]').forEach(inp => {
    inp.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (!file) return;
      const chId = inp.dataset.singlePdf;
      const ch = appData.chapters.find(c => c.id === chId);
      try {
        const res = await savePdf(chId, file, ch?.pageCount);
        const note = `<div class="px-3 py-2 rounded-lg text-xs bg-emerald-100 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-200">
          ✅ 已掛載 ${escapeHtml(res.fileName)} (${res.numPages} 頁)
        </div>`;
        renderPdfModalBody(note);
        renderCurrentView();
      } catch (err) {
        renderPdfModalBody(`<div class="px-3 py-2 rounded-lg text-xs bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-200">❌ ${escapeHtml(err.message)}</div>`);
      }
    });
  });

  body.querySelectorAll('[data-del-pdf]').forEach(btn => {
    btn.addEventListener('click', async () => {
      await deletePdf(btn.dataset.delPdf);
      renderPdfModalBody();
      renderCurrentView();
    });
  });

  body.querySelector('#clearAllPdfsBtn')?.addEventListener('click', async () => {
    await clearAllPdfs();
    renderPdfModalBody();
    renderCurrentView();
  });
}

// -------------------------------------------------------------------
// App Initialization
// -------------------------------------------------------------------
async function boot() {
  loadState();
  applyThemeAndScale();

  // Global Header & Nav listeners
  document.querySelectorAll('[data-tab]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.activeTab = btn.dataset.tab;
      saveState();
      renderCurrentView();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });

  document.querySelectorAll('[data-fscale]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.fontScale = btn.dataset.fscale;
      applyThemeAndScale();
      saveState();
      updateNavUI();
    });
  });

  document.getElementById('toggleDarkBtn')?.addEventListener('click', () => {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    applyThemeAndScale();
    saveState();
  });

  document.getElementById('openPdfModalBtn')?.addEventListener('click', openPdfModal);
  document.getElementById('closePdfModalBtn')?.addEventListener('click', closePdfModal);
  document.getElementById('pdfModalBackdrop')?.addEventListener('click', closePdfModal);

  document.getElementById('closeZoomModalBtn')?.addEventListener('click', closeZoomModal);
  document.getElementById('zoomModalBackdrop')?.addEventListener('click', closeZoomModal);

  document.getElementById('openFlashcardHeaderBtn')?.addEventListener('click', () => {
    if (appData) openFlashcardModal(appData, callbacks);
  });
  document.getElementById('closeFlashcardBtn')?.addEventListener('click', closeFlashcardModal);
  document.getElementById('flashcardBackdrop')?.addEventListener('click', closeFlashcardModal);

  // Keyboard navigation in Reader mode + Esc for modals
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeZoomModal();
      closePdfModal();
      closeFlashcardModal();
      return;
    }
    if (!appData || state.activeTab !== 'reader') return;
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
    const slides = appData.slidesByChapter[state.currentChapter] || [];
    if (e.key === 'ArrowLeft' && state.currentPage > 1) {
      state.currentPage--;
      saveState();
      renderCurrentView();
    } else if (e.key === 'ArrowRight' && state.currentPage < slides.length) {
      state.currentPage++;
      saveState();
      renderCurrentView();
    }
  });

  try {
    await initPdfStore();
    appData = await loadAllData();
    renderCurrentView();
  } catch (err) {
    console.error(err);
    const host = document.getElementById('appContent');
    if (host) {
      host.innerHTML = `
        <div class="p-6 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-900 dark:text-rose-200 space-y-2">
          <div class="font-bold">⚠️ 載入教材資料時發生錯誤</div>
          <p class="text-sm">${escapeHtml(err.message)}。若是直接雙擊 <code class="font-mono">file://</code> 開啟，請透過本機 HTTP 伺服器或 GitHub Pages 開啟。</p>
        </div>
      `;
    }
  }
}

document.addEventListener('DOMContentLoaded', boot);
