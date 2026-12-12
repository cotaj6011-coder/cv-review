import { state, slideKey } from './state.js';
import { renderDiagram } from './diagrams.js';
import { hasInteractive, getInteractiveTitle, mountInteractive } from './interactives.js';
import { escapeHtml, highlightAnswer, getBadgeClass, getChapterShortLabel } from './utils.js';

export function renderUnitsView(container, data, callbacks) {
  const { chapters, units, questionMap } = data;
  const chapterById = Object.fromEntries(chapters.map(c => [c.id, c]));

  const query = (state.unitSearch || '').trim().toLowerCase();
  const filteredUnits = units.filter(u => {
    if (state.unitChapterFilter !== 'all' && u.chapterId !== state.unitChapterFilter) return false;
    if (!query) return true;
    const hay = `${u.title} ${u.subtitle} ${u.whyItMatters} ${u.story} ${(u.keyTakeaways || []).join(' ')}`.toLowerCase();
    return hay.includes(query);
  });

  const filterPills = [
    { id: 'all', label: `全部單元 (${units.length})` },
    ...chapters.map(c => ({
      id: c.id,
      label: `${getChapterShortLabel(c.id)} (${units.filter(u => u.chapterId === c.id).length})`
    }))
  ];

  container.innerHTML = `
    <div class="space-y-5">
      <!-- Intro & Filters -->
      <div class="bg-white dark:bg-slate-900 rounded-2xl p-4 md:p-5 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3.5">
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 class="text-lg md:text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <span>🗺️</span>
              <span>單元全景｜先懂脈絡與直覺，再一頁頁看講義</span>
            </h2>
            <p class="text-sm text-slate-500 dark:text-slate-400 mt-1">
              將 5 份講義（273 頁）整合成 32 個故事化單元，附原創結構圖解、對照表與必考題庫。點任一頁碼直接進入「逐頁伴讀」。
            </p>
          </div>
          <button type="button" data-action="open-pdf-modal"
            class="shrink-0 px-3.5 py-2 rounded-xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50/80 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 text-xs sm:text-sm font-bold hover:bg-indigo-100 dark:hover:bg-indigo-950/70 transition-colors">
            📎 掛載本機講義 PDF
          </button>
        </div>

        <div class="flex flex-wrap items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
          ${filterPills.map(p => {
            const active = state.unitChapterFilter === p.id;
            return `<button type="button" data-ufilter="${p.id}"
              class="shrink-0 px-3.5 py-1.5 rounded-xl text-sm font-bold transition-all ${active
                ? 'bg-brand-600 text-white shadow-xs'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'}">
              ${escapeHtml(p.label)}
            </button>`;
          }).join('')}
        </div>

        <div class="relative">
          <input type="search" id="unitSearchInput" value="${escapeHtml(state.unitSearch)}"
            placeholder="搜尋觀念關鍵字（例如：RoIAlign、棋盤格、重參數化、STE、BiFPN...）"
            class="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500" />
          <span class="absolute left-3 top-2.5 text-slate-400 text-sm">🔍</span>
        </div>
      </div>

      <!-- Unit Cards -->
      <div class="space-y-5" id="unitsList">
        ${filteredUnits.length === 0 ? `
          <div class="bg-white dark:bg-slate-900 rounded-2xl p-8 text-center border border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
            找不到符合「${escapeHtml(state.unitSearch)}」的單元，請換個關鍵字試試。
          </div>
        ` : filteredUnits.map(u => renderUnitCard(u, chapterById[u.chapterId], questionMap)).join('')}
      </div>
    </div>
  `;

  // Bind filter pills
  container.querySelectorAll('[data-ufilter]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.unitChapterFilter = btn.dataset.ufilter;
      renderUnitsView(container, data, callbacks);
    });
  });

  // Bind search
  const searchEl = container.querySelector('#unitSearchInput');
  if (searchEl) {
    searchEl.addEventListener('input', (e) => {
      state.unitSearch = e.target.value;
      const list = container.querySelector('#unitsList');
      const q = state.unitSearch.trim().toLowerCase();
      const matched = units.filter(u => {
        if (state.unitChapterFilter !== 'all' && u.chapterId !== state.unitChapterFilter) return false;
        if (!q) return true;
        const hay = `${u.title} ${u.subtitle} ${u.whyItMatters} ${u.story} ${(u.keyTakeaways || []).join(' ')}`.toLowerCase();
        return hay.includes(q);
      });
      list.innerHTML = matched.length === 0
        ? `<div class="bg-white dark:bg-slate-900 rounded-2xl p-8 text-center border border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">找不到符合「${escapeHtml(state.unitSearch)}」的單元。</div>`
        : matched.map(u => renderUnitCard(u, chapterById[u.chapterId], questionMap)).join('');
      bindUnitCardActions(container, callbacks);
    });
  }

  bindUnitCardActions(container, callbacks);
}

function renderUnitCard(u, ch, questionMap) {
  const [pStart, pEnd] = u.slideRange;
  const totalPages = pEnd - pStart + 1;
  let readCount = 0;
  for (let p = pStart; p <= pEnd; p++) {
    if (state.readSlides.has(slideKey(u.chapterId, p))) readCount++;
  }
  const masteredInUnit = (u.questionIds || []).filter(qid => state.masteredIds.has(qid)).length;
  const totalQs = (u.questionIds || []).length;
  const badgeCls = getBadgeClass(ch?.badgeColor);

  const pageButtons = [];
  for (let p = pStart; p <= pEnd; p++) {
    const isRead = state.readSlides.has(slideKey(u.chapterId, p));
    pageButtons.push(`
      <button type="button" data-jump-chapter="${u.chapterId}" data-jump-page="${p}"
        class="px-2.5 py-1 rounded-lg text-xs font-mono font-bold transition-colors ${isRead
          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800'
          : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 hover:bg-brand-100 hover:text-brand-700 dark:hover:bg-brand-900/50'}">
        p.${p}${isRead ? ' ✓' : ''}
      </button>
    `);
  }

  return `
    <article id="unit-${u.id}" class="scroll-mt-24 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
      <!-- Header -->
      <div class="p-4 md:p-6 border-b border-slate-100 dark:border-slate-800/80 flex flex-wrap items-start justify-between gap-3">
        <div class="space-y-1.5 min-w-0 flex-1">
          <div class="flex flex-wrap items-center gap-2">
            <span class="px-2.5 py-0.5 rounded-lg text-xs font-bold ${badgeCls}">
              ${escapeHtml(getChapterShortLabel(u.chapterId))} · p.${pStart}–${pEnd}
            </span>
            <span class="text-xs font-medium text-slate-500 dark:text-slate-400">
              已讀 ${readCount}/${totalPages} 頁
            </span>
            ${totalQs > 0 ? `
              <span class="text-xs font-medium text-slate-500 dark:text-slate-400">
                · 考題已掌握 ${masteredInUnit}/${totalQs}
              </span>
            ` : ''}
          </div>
          <h3 class="text-lg md:text-xl font-bold text-slate-900 dark:text-white leading-snug">
            ${escapeHtml(u.title)}
          </h3>
          <p class="text-sm text-slate-500 dark:text-slate-400">${escapeHtml(u.subtitle)}</p>
        </div>

        <button type="button" data-jump-chapter="${u.chapterId}" data-jump-page="${pStart}"
          class="shrink-0 px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-bold shadow-xs transition-all flex items-center gap-1.5">
          <span>📖</span>
          <span>進入逐頁伴讀</span>
        </button>
      </div>

      <!-- Body -->
      <div class="p-4 md:p-6 space-y-5 dynamic-guide-text">
        <!-- Why it matters -->
        <div class="p-3.5 rounded-xl bg-amber-50/85 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/50 text-sm text-amber-950 dark:text-amber-200">
          <strong>🔗 為什麼學這個？（前後演進脈絡）：</strong>${escapeHtml(u.whyItMatters)}
        </div>

        <!-- Story + Diagram grid -->
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div class="lg:col-span-6 space-y-3">
            <div>
              <div class="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 mb-1">💡 白話一次搞懂</div>
              <p class="text-slate-700 dark:text-slate-300 leading-relaxed">${escapeHtml(u.story)}</p>
            </div>
            <div class="space-y-1.5 pt-1">
              <div class="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">✅ 核心要點</div>
              <ul class="space-y-1.5 text-slate-700 dark:text-slate-300 text-sm list-disc pl-5">
                ${(u.keyTakeaways || []).map(t => `<li>${escapeHtml(t)}</li>`).join('')}
              </ul>
            </div>
          </div>

          <div class="lg:col-span-6 space-y-2">
            <div class="relative group rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden bg-slate-50 dark:bg-slate-950 cursor-zoom-in"
              data-zoom-diagram="${escapeHtml(u.diagramKey)}" data-zoom-title="${escapeHtml(u.title)}">
              ${renderDiagram(u.diagramKey)}
              <div class="absolute bottom-2 right-2 px-2.5 py-1 rounded-lg bg-slate-900/75 text-white text-[11px] font-bold opacity-85 group-hover:opacity-100">
                🔍 點擊放大圖解
              </div>
            </div>
          </div>
        </div>

        ${u.comparisonTable ? `
          <div class="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700">
            <table class="w-full text-left border-collapse text-sm">
              <thead>
                <tr class="bg-slate-100 dark:bg-slate-800/90 text-slate-800 dark:text-slate-200">
                  ${u.comparisonTable.headers.map(h => `<th class="px-3.5 py-2.5 font-bold border-b border-slate-200 dark:border-slate-700">${escapeHtml(h)}</th>`).join('')}
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-200 dark:divide-slate-800">
                ${u.comparisonTable.rows.map(r => `
                  <tr class="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    ${r.map((cell, ci) => `<td class="px-3.5 py-2.5 ${ci === 0 ? 'font-bold text-slate-900 dark:text-white' : 'text-slate-700 dark:text-slate-300'}">${escapeHtml(cell)}</td>`).join('')}
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        ` : ''}

        ${u.interactiveKey && hasInteractive(u.interactiveKey) ? `
          <div class="rounded-xl border border-indigo-200 dark:border-indigo-900/60 bg-indigo-50/40 dark:bg-indigo-950/20 overflow-hidden">
            <button type="button" data-toggle-sim="${u.interactiveKey}" data-unit-id="${u.id}"
              class="w-full px-4 py-3 flex items-center justify-between text-left font-bold text-sm text-indigo-800 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 transition-colors">
              <span>${escapeHtml(getInteractiveTitle(u.interactiveKey))}</span>
              <span class="text-xs px-2 py-0.5 rounded bg-indigo-100 dark:bg-indigo-900/60">展開互動實驗 ▼</span>
            </button>
            <div class="hidden p-4 border-t border-indigo-200/70 dark:border-indigo-900/50 bg-white dark:bg-slate-900" data-sim-host="${u.id}"></div>
          </div>
        ` : ''}

        <!-- Quick Slide Page Jumps -->
        <div class="space-y-1.5">
          <div class="text-xs font-bold text-slate-500 dark:text-slate-400">📄 本單元對應講義頁碼（點擊直接跳轉該頁陪讀）：</div>
          <div class="flex flex-wrap gap-1.5">
            ${pageButtons.join('')}
          </div>
        </div>

        ${totalQs > 0 ? `
          <details class="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40">
            <summary class="px-4 py-3 cursor-pointer font-bold text-sm text-slate-800 dark:text-slate-200 flex items-center justify-between">
              <span>🎯 本單元對應簡答題庫（共 ${totalQs} 題 · 已掌握 ${masteredInUnit} 題）</span>
              <span class="text-xs text-slate-500">點擊展開自測</span>
            </summary>
            <div class="p-3 sm:p-4 space-y-3 border-t border-slate-200 dark:border-slate-700">
              ${u.questionIds.map(qid => {
                const q = questionMap[qid];
                if (!q) return '';
                const isMastered = state.masteredIds.has(qid);
                return `
                  <div class="p-3.5 rounded-xl bg-white dark:bg-slate-900 border ${isMastered ? 'border-emerald-300 dark:border-emerald-800' : 'border-slate-200 dark:border-slate-700'} space-y-2">
                    <div class="flex items-start justify-between gap-2">
                      <div class="text-sm font-bold text-slate-900 dark:text-white">
                        <span class="text-xs font-mono text-indigo-600 dark:text-indigo-400 mr-1.5">${q.id.toUpperCase()}</span>
                        ${escapeHtml(q.q)}
                      </div>
                      <button type="button" data-toggle-master="${q.id}"
                        class="shrink-0 px-2.5 py-1 rounded-lg text-xs font-bold transition-colors ${isMastered
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-emerald-100'}">
                        ${isMastered ? '✓ 已掌握' : '標記掌握'}
                      </button>
                    </div>
                    <div class="flex flex-wrap items-center gap-2">
                      <button type="button" data-reveal-ans="${q.id}"
                        class="px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-xs font-bold">
                        👁 顯示／隱藏答案
                      </button>
                      <button type="button" data-jump-chapter="${q.primarySlide.chapterId}" data-jump-page="${q.primarySlide.page}"
                        class="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs font-bold hover:text-indigo-600">
                        📖 看對應投影片 p.${q.primarySlide.page}
                      </button>
                    </div>
                    <div class="hidden p-3 rounded-lg bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200/70 dark:border-amber-900/50 text-sm text-slate-800 dark:text-slate-200" data-ans-box="${q.id}">
                      ${highlightAnswer(q.a, q.keywords)}
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          </details>
        ` : ''}
      </div>
    </article>
  `;
}

function bindUnitCardActions(container, callbacks) {
  container.querySelectorAll('[data-jump-chapter]').forEach(btn => {
    btn.addEventListener('click', () => {
      callbacks.goToSlide(btn.dataset.jumpChapter, Number(btn.dataset.jumpPage));
    });
  });

  container.querySelectorAll('[data-zoom-diagram]').forEach(el => {
    el.addEventListener('click', () => {
      callbacks.openZoomDiagram(el.dataset.zoomDiagram, el.dataset.zoomTitle);
    });
  });

  container.querySelectorAll('[data-toggle-sim]').forEach(btn => {
    btn.addEventListener('click', () => {
      const uid = btn.dataset.unitId;
      const key = btn.dataset.toggleSim;
      const host = container.querySelector(`[data-sim-host="${uid}"]`);
      if (!host) return;
      const opening = host.classList.contains('hidden');
      host.classList.toggle('hidden');
      if (opening && !host.dataset.mounted) {
        mountInteractive(host, key);
        host.dataset.mounted = '1';
      }
    });
  });

  container.querySelectorAll('[data-reveal-ans]').forEach(btn => {
    btn.addEventListener('click', () => {
      const box = btn.closest('.space-y-2')?.querySelector(`[data-ans-box="${btn.dataset.revealAns}"]`);
      if (box) box.classList.toggle('hidden');
    });
  });

  container.querySelectorAll('[data-toggle-master]').forEach(btn => {
    btn.addEventListener('click', () => {
      const qid = btn.dataset.toggleMaster;
      const nowMastered = callbacks.toggleMastered(qid);
      btn.textContent = nowMastered ? '✓ 已掌握' : '標記掌握';
      btn.className = `shrink-0 px-2.5 py-1 rounded-lg text-xs font-bold transition-colors ${nowMastered
        ? 'bg-emerald-600 text-white'
        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-emerald-100'}`;
    });
  });
}
