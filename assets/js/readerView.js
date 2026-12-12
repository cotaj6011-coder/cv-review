import { state, saveState, slideKey } from './state.js';
import { hasPdf, renderPdfPage } from './pdfStore.js';
import { renderDiagram } from './diagrams.js';
import { hasInteractive, getInteractiveTitle, mountInteractive } from './interactives.js';
import { escapeHtml, highlightAnswer, getBadgeClass, getChapterShortLabel } from './utils.js';

export function renderReaderView(container, data, callbacks) {
  const { chapters, units, slidesByChapter, questionMap } = data;
  const ch = chapters.find(c => c.id === state.currentChapter) || chapters[0];
  state.currentChapter = ch.id;

  const slides = slidesByChapter[ch.id] || [];
  if (state.currentPage < 1) state.currentPage = 1;
  if (state.currentPage > slides.length) state.currentPage = slides.length;

  const slide = slides[state.currentPage - 1] || slides[0];
  const unit = units.find(u => u.id === slide.unitId) || units[0];
  const chUnits = units.filter(u => u.chapterId === ch.id);

  const pdfLoaded = hasPdf(ch.id);
  const showingPdf = pdfLoaded && state.visualMode !== 'diagram';
  const diagramKey = slide.diagramKey || unit.diagramKey;
  const isRead = state.readSlides.has(slideKey(ch.id, slide.page));

  // Count chapter read progress
  let chReadCount = 0;
  for (const s of slides) {
    if (state.readSlides.has(slideKey(ch.id, s.page))) chReadCount++;
  }

  // Merge questions on this specific slide + highlight unit count
  const slideQIds = slide.questionIds || [];
  const badgeCls = getBadgeClass(ch.badgeColor);

  container.innerHTML = `
    <div class="space-y-4">
      <!-- Top Reader Toolbar -->
      <div class="bg-white dark:bg-slate-900 rounded-2xl p-3.5 md:p-4 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
        <div class="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5">
          <!-- Chapter & Unit Jumpers -->
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 flex-1 min-w-0">
            <select id="readerChapterSelect" aria-label="選擇講義章節"
              class="w-full min-w-0 truncate px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500">
              ${chapters.map(c => `
                <option value="${c.id}" ${c.id === ch.id ? 'selected' : ''}>
                  ${escapeHtml(c.shortTitle)} (${c.pageCount}頁)${hasPdf(c.id) ? ' ✓PDF' : ''}
                </option>
              `).join('')}
            </select>

            <select id="readerUnitSelect" aria-label="跳轉觀念單元"
              class="w-full min-w-0 truncate px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-medium text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500">
              ${chUnits.map(u => `
                <option value="${u.slideRange[0]}" ${u.id === unit.id ? 'selected' : ''}>
                  [p.${u.slideRange[0]}–${u.slideRange[1]}] ${escapeHtml(u.title)}
                </option>
              `).join('')}
            </select>
          </div>

          <!-- Right Controls: Mode Toggle + Read Toggle -->
          <div class="flex flex-wrap items-center justify-between lg:justify-end gap-2 shrink-0">
            <div class="flex items-center bg-slate-100 dark:bg-slate-800 p-0.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold">
              <button type="button" data-vmode="auto"
                class="px-2.5 py-1.5 rounded-lg transition-all ${state.visualMode !== 'diagram'
                  ? 'bg-white dark:bg-slate-700 text-brand-600 dark:text-indigo-300 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'}">
                ${pdfLoaded ? '📄 老師講義 PDF' : '📊 講義畫面'}
              </button>
              <button type="button" data-vmode="diagram"
                class="px-2.5 py-1.5 rounded-lg transition-all ${state.visualMode === 'diagram'
                  ? 'bg-white dark:bg-slate-700 text-brand-600 dark:text-indigo-300 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'}">
                🧩 原創圖解
              </button>
            </div>

            <button type="button" id="toggleReadSlideBtn"
              class="px-3 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all ${isRead
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-emerald-100 dark:hover:bg-emerald-950/50'}">
              ${isRead ? '✓ 這頁讀懂了' : '○ 標記已讀懂'}
            </button>
          </div>
        </div>

        <!-- Scrubber & Page Strip Toggle -->
        <div class="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
          <span class="font-mono font-bold text-slate-800 dark:text-slate-200 shrink-0">
            第 ${slide.page} / ${slides.length} 頁
          </span>
          <input type="range" id="slideScrubber" min="1" max="${slides.length}" value="${slide.page}"
            class="flex-1 accent-indigo-600 cursor-pointer" aria-label="快速滑動頁碼" />
          <span class="shrink-0 hidden sm:inline">本章進度 ${chReadCount}/${slides.length}</span>
          <button type="button" id="toggleStripBtn"
            class="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold hover:bg-slate-200 dark:hover:bg-slate-700">
            頁碼目錄
          </button>
        </div>

        <!-- Collapsible Page Grid Strip -->
        <div id="slidePageStrip" class="hidden pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap gap-1.5 max-h-40 overflow-y-auto">
          ${slides.map(s => {
            const active = s.page === slide.page;
            const sRead = state.readSlides.has(slideKey(ch.id, s.page));
            return `<button type="button" data-strip-page="${s.page}" title="p.${s.page} ${escapeHtml(s.title)}"
              class="w-9 h-8 rounded-lg font-mono text-xs font-bold transition-all ${active
                ? 'bg-brand-600 text-white ring-2 ring-brand-300'
                : (sRead
                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                  : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 hover:bg-slate-200')}">
              ${s.page}
            </button>`;
          }).join('')}
        </div>
      </div>

      <!-- Main Split Companion Workspace: Desktop 7:5, Mobile Stacked -->
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <!-- LEFT / TOP: Slide Visual Canvas or Original Visual Card -->
        <div class="lg:col-span-7 space-y-3 lg:sticky lg:top-20">
          <div id="slideSwipeArea" class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
            ${showingPdf ? `
              <div class="relative bg-slate-950 flex items-center justify-center slide-frame-16x9 overflow-hidden">
                <canvas id="pdfSlideCanvas" class="w-full h-full object-contain"></canvas>
                <div id="pdfRenderStatus" class="hidden absolute inset-0 flex items-center justify-center bg-slate-900/80 text-white text-sm font-bold">
                  正在渲染講義第 ${slide.page} 頁...
                </div>
                <button type="button" id="zoomSlideBtn"
                  class="absolute bottom-3 right-3 px-3 py-1.5 rounded-xl bg-slate-900/80 hover:bg-slate-900 text-white text-xs font-bold backdrop-blur-xs shadow-sm">
                  🔍 全螢幕放大
                </button>
              </div>
              <div class="px-4 py-2.5 bg-emerald-50/80 dark:bg-emerald-950/30 border-t border-emerald-200/70 dark:border-emerald-900/50 flex items-center justify-between text-xs text-emerald-900 dark:text-emerald-200">
                <span>✅ 正在顯示你本機掛載的老師講義原圖（僅存於此裝置）</span>
                <button type="button" data-vmode="diagram" class="font-bold underline">切換看原創圖解</button>
              </div>
            ` : `
              ${renderOriginalSlideCard(slide, unit, diagramKey, pdfLoaded)}
            `}
          </div>

          <!-- Prev / Next Navigation Bar -->
          <div class="flex items-center justify-between gap-3">
            <button type="button" id="prevSlideBtn" ${slide.page <= 1 ? 'disabled' : ''}
              class="flex-1 sm:flex-none px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-bold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:pointer-events-none shadow-xs">
              ← 上一頁
            </button>
            <div class="text-xs text-slate-500 dark:text-slate-400 text-center hidden sm:block">
              支援鍵盤 <kbd class="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-800 font-mono">←</kbd> <kbd class="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-800 font-mono">→</kbd> 翻頁 · 手機可左右滑動
            </div>
            <button type="button" id="nextSlideBtn" ${slide.page >= slides.length ? 'disabled' : ''}
              class="flex-1 sm:flex-none px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-bold disabled:opacity-40 disabled:pointer-events-none shadow-xs">
              下一頁 →
            </button>
          </div>
        </div>

        <!-- RIGHT / BOTTOM: Structured Plain-Language Companion Panel -->
        <div class="lg:col-span-5 space-y-3.5 dynamic-guide-text">
          <!-- Slide Title & Unit Context -->
          <div class="bg-white dark:bg-slate-900 rounded-2xl p-4 md:p-5 border border-slate-200 dark:border-slate-800 shadow-sm space-y-2.5">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <span class="px-2.5 py-0.5 rounded-lg text-xs font-bold ${badgeCls}">
                ${escapeHtml(getChapterShortLabel(ch.id))} · p.${slide.page}
              </span>
              <button type="button" id="backToUnitBtn"
                class="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline">
                🗺️ 看單元全景：${escapeHtml(unit.title)} →
              </button>
            </div>
            <h2 class="text-lg md:text-xl font-bold text-slate-900 dark:text-white leading-snug">
              ${escapeHtml(slide.title)}
            </h2>
          </div>

          <!-- Block 1: One-liner plain intuition -->
          <div class="bg-indigo-50/85 dark:bg-indigo-950/35 rounded-2xl p-4 md:p-5 border border-indigo-200/80 dark:border-indigo-800/60 space-y-1.5">
            <div class="text-xs font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">🗣️ 一句白話看懂這頁</div>
            <p class="font-medium text-slate-900 dark:text-slate-100 leading-relaxed">
              ${escapeHtml(slide.oneLiner)}
            </p>
          </div>

          <!-- Block 2: Visual Guide -->
          <div class="bg-white dark:bg-slate-900 rounded-2xl p-4 md:p-5 border border-slate-200 dark:border-slate-800 shadow-sm space-y-2.5">
            <div class="text-xs font-bold uppercase tracking-wider text-teal-700 dark:text-teal-400">🔍 看圖與公式重點（對照左方投影片）</div>
            <ul class="space-y-2 text-sm text-slate-700 dark:text-slate-300 list-disc pl-5">
              ${(slide.visualGuide || []).map(item => `<li>${escapeHtml(item)}</li>`).join('')}
            </ul>
          </div>

          <!-- Block 3: Memory Hook -->
          <div class="bg-amber-50/90 dark:bg-amber-950/30 rounded-2xl p-4 md:p-5 border border-amber-200/80 dark:border-amber-800/50 space-y-1.5">
            <div class="text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">🧠 記憶鉤子 / 考場提醒</div>
            <p class="text-sm text-amber-950 dark:text-amber-100 leading-relaxed">
              ${escapeHtml(slide.memoryHook)}
            </p>
          </div>

          <!-- Block 4 (Optional): Interactive Simulator -->
          ${slide.interactiveKey && hasInteractive(slide.interactiveKey) ? `
            <div class="bg-white dark:bg-slate-900 rounded-2xl border border-indigo-200 dark:border-indigo-900/60 shadow-sm overflow-hidden">
              <div class="px-4 py-3 bg-indigo-50/70 dark:bg-indigo-950/40 border-b border-indigo-100 dark:border-indigo-900/50 font-bold text-sm text-indigo-800 dark:text-indigo-300">
                ${escapeHtml(getInteractiveTitle(slide.interactiveKey))}
              </div>
              <div class="p-4" id="readerSimHost"></div>
            </div>
          ` : ''}

          <!-- Block 5: Linked Exam Questions -->
          <div class="bg-white dark:bg-slate-900 rounded-2xl p-4 md:p-5 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
            <div class="flex items-center justify-between">
              <div class="text-xs font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400">
                🎯 本頁對應簡答考題 (${slideQIds.length})
              </div>
              ${unit.questionIds?.length ? `
                <button type="button" id="viewUnitQuestionsBtn" class="text-xs font-bold text-slate-500 hover:text-indigo-600 dark:text-slate-400">
                  看本單元全部 ${unit.questionIds.length} 題 →
                </button>
              ` : ''}
            </div>

            ${slideQIds.length === 0 ? `
              <p class="text-xs text-slate-500 dark:text-slate-400">
                這一頁主要是脈絡鋪陳或視覺輔助，可搭配本單元其他頁面的考題一起複習。
              </p>
            ` : `
              <div class="space-y-2.5">
                ${slideQIds.map(qid => {
                  const q = questionMap[qid];
                  if (!q) return '';
                  const isMastered = state.masteredIds.has(qid);
                  return `
                    <div class="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border ${isMastered ? 'border-emerald-300 dark:border-emerald-800' : 'border-slate-200 dark:border-slate-700'} space-y-2">
                      <div class="flex items-start justify-between gap-2">
                        <div class="text-sm font-bold text-slate-900 dark:text-white">
                          <span class="text-xs font-mono text-indigo-600 dark:text-indigo-400 mr-1">${q.id.toUpperCase()}</span>
                          ${escapeHtml(q.q)}
                        </div>
                        <button type="button" data-r-master="${q.id}"
                          class="shrink-0 px-2.5 py-1 rounded-lg text-xs font-bold transition-colors ${isMastered
                            ? 'bg-emerald-600 text-white'
                            : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'}">
                          ${isMastered ? '✓ 已掌握' : '標記掌握'}
                        </button>
                      </div>
                      <button type="button" data-r-reveal="${q.id}"
                        class="px-2.5 py-1 rounded-lg bg-indigo-100/80 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-xs font-bold">
                        👁 點擊看參考答案（自測）
                      </button>
                      <div class="hidden p-3 rounded-lg bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-900/50 text-sm text-slate-800 dark:text-slate-200" data-r-ans="${q.id}">
                        ${highlightAnswer(q.a, q.keywords)}
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
            `}
          </div>
        </div>
      </div>
    </div>
  `;

  // Render PDF page if active
  if (showingPdf) {
    const canvas = container.querySelector('#pdfSlideCanvas');
    const statusOverlay = container.querySelector('#pdfRenderStatus');
    if (canvas) {
      statusOverlay?.classList.remove('hidden');
      renderPdfPage(ch.id, slide.page, canvas, 980)
        .then(() => statusOverlay?.classList.add('hidden'))
        .catch(() => statusOverlay?.classList.add('hidden'));
    }
    const zoomBtn = container.querySelector('#zoomSlideBtn');
    zoomBtn?.addEventListener('click', () => {
      callbacks.openZoomPdf(ch.id, slide.page, `${ch.shortTitle} p.${slide.page} — ${slide.title}`);
    });
  } else {
    const zoomDiag = container.querySelector('[data-reader-zoom-diagram]');
    zoomDiag?.addEventListener('click', () => {
      callbacks.openZoomDiagram(diagramKey, `${unit.title}（${slide.title}）`);
    });
  }

  // Mount interactive simulator if present
  if (slide.interactiveKey && hasInteractive(slide.interactiveKey)) {
    const simHost = container.querySelector('#readerSimHost');
    mountInteractive(simHost, slide.interactiveKey);
  }

  // Bind controls
  container.querySelector('#readerChapterSelect')?.addEventListener('change', (e) => {
    state.currentChapter = e.target.value;
    state.currentPage = 1;
    saveState();
    renderReaderView(container, data, callbacks);
  });

  container.querySelector('#readerUnitSelect')?.addEventListener('change', (e) => {
    state.currentPage = Number(e.target.value);
    saveState();
    renderReaderView(container, data, callbacks);
  });

  container.querySelectorAll('[data-vmode]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.visualMode = btn.dataset.vmode;
      saveState();
      renderReaderView(container, data, callbacks);
    });
  });

  container.querySelector('#toggleReadSlideBtn')?.addEventListener('click', () => {
    const k = slideKey(ch.id, slide.page);
    if (state.readSlides.has(k)) state.readSlides.delete(k);
    else state.readSlides.add(k);
    saveState();
    callbacks.updateGlobalProgress();
    renderReaderView(container, data, callbacks);
  });

  container.querySelector('#slideScrubber')?.addEventListener('change', (e) => {
    state.currentPage = Number(e.target.value);
    saveState();
    renderReaderView(container, data, callbacks);
  });

  container.querySelector('#toggleStripBtn')?.addEventListener('click', () => {
    container.querySelector('#slidePageStrip')?.classList.toggle('hidden');
  });

  container.querySelectorAll('[data-strip-page]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.currentPage = Number(btn.dataset.stripPage);
      saveState();
      renderReaderView(container, data, callbacks);
    });
  });

  container.querySelector('#prevSlideBtn')?.addEventListener('click', () => {
    if (state.currentPage > 1) {
      state.currentPage--;
      saveState();
      renderReaderView(container, data, callbacks);
    }
  });

  container.querySelector('#nextSlideBtn')?.addEventListener('click', () => {
    if (state.currentPage < slides.length) {
      state.currentPage++;
      saveState();
      renderReaderView(container, data, callbacks);
    }
  });

  container.querySelector('#backToUnitBtn')?.addEventListener('click', () => {
    callbacks.goToUnit(unit.id);
  });

  container.querySelector('#viewUnitQuestionsBtn')?.addEventListener('click', () => {
    callbacks.goToQuizWeek(unit.week, unit.title.split('：')[0].split('（')[0]);
  });

  container.querySelectorAll('[data-r-reveal]').forEach(btn => {
    btn.addEventListener('click', () => {
      const ans = container.querySelector(`[data-r-ans="${btn.dataset.rReveal}"]`);
      if (ans) ans.classList.toggle('hidden');
    });
  });

  container.querySelectorAll('[data-r-master]').forEach(btn => {
    btn.addEventListener('click', () => {
      const qid = btn.dataset.rMaster;
      const nowMastered = callbacks.toggleMastered(qid);
      btn.textContent = nowMastered ? '✓ 已掌握' : '標記掌握';
      btn.className = `shrink-0 px-2.5 py-1 rounded-lg text-xs font-bold transition-colors ${nowMastered
        ? 'bg-emerald-600 text-white'
        : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'}`;
    });
  });

  // Touch swipe navigation on left visual area
  const swipeArea = container.querySelector('#slideSwipeArea');
  if (swipeArea) {
    let startX = 0, startY = 0;
    swipeArea.addEventListener('touchstart', (e) => {
      if (e.touches.length === 1) {
        startX = e.touches[0].clientX;
        startY = e.touches[0].clientY;
      }
    }, { passive: true });
    swipeArea.addEventListener('touchend', (e) => {
      if (e.changedTouches.length !== 1) return;
      const dx = e.changedTouches[0].clientX - startX;
      const dy = e.changedTouches[0].clientY - startY;
      if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        if (dx < 0 && state.currentPage < slides.length) {
          state.currentPage++;
          saveState();
          renderReaderView(container, data, callbacks);
        } else if (dx > 0 && state.currentPage > 1) {
          state.currentPage--;
          saveState();
          renderReaderView(container, data, callbacks);
        }
      }
    }, { passive: true });
  }
}

function renderOriginalSlideCard(slide, unit, diagramKey, pdfLoaded) {
  const vc = slide.visualCard || {};
  return `
    <div class="p-4 md:p-5 space-y-3.5">
      <!-- Structured Page Visual Card -->
      <div class="p-4 rounded-xl bg-gradient-to-br from-slate-50 to-indigo-50/60 dark:from-slate-800/80 dark:to-indigo-950/30 border border-slate-200 dark:border-slate-700 space-y-2.5">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span class="px-2.5 py-0.5 rounded-md text-xs font-bold bg-indigo-600 text-white">
            p.${slide.page} · ${escapeHtml(vc.badge || '本頁重點')}
          </span>
          <span class="text-xs text-slate-500 dark:text-slate-400">${escapeHtml(unit.title)}</span>
        </div>
        <div class="text-base md:text-lg font-bold text-slate-900 dark:text-white">
          ${escapeHtml(vc.headline || slide.title)}
        </div>
        ${Array.isArray(vc.bullets) && vc.bullets.length > 0 ? `
          <ul class="space-y-1 text-sm text-slate-700 dark:text-slate-200 list-disc pl-5">
            ${vc.bullets.map(b => `<li>${escapeHtml(b)}</li>`).join('')}
          </ul>
        ` : ''}
        ${vc.formula ? `
          <div class="mt-2 px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-800 font-mono text-xs sm:text-sm font-bold text-indigo-700 dark:text-indigo-300 overflow-x-auto">
            ${escapeHtml(vc.formula)}
          </div>
        ` : ''}
      </div>

      <!-- Unit Original SVG Diagram -->
      <div class="relative group rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden bg-slate-50 dark:bg-slate-950 cursor-zoom-in"
        data-reader-zoom-diagram="1">
        ${renderDiagram(diagramKey)}
        <div class="absolute bottom-2 right-2 px-2.5 py-1 rounded-lg bg-slate-900/75 text-white text-[11px] font-bold">
          🔍 點擊放大單元架構圖
        </div>
      </div>

      ${!pdfLoaded ? `
        <div class="px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300">
          <span>📎 想直接對照老師原版投影片？從自己裝置載入 PDF 即可（僅存於本機，不上傳）。</span>
          <button type="button" data-action="open-pdf-modal" class="px-2.5 py-1 rounded-lg bg-brand-600 text-white font-bold">
            載入講義 PDF
          </button>
        </div>
      ` : ''}
    </div>
  `;
}
