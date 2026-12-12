import { state } from './state.js';
import { escapeHtml, highlightAnswer, getWeekLabel, getChapterShortLabel } from './utils.js';

let fcDeck = [];
let fcIndex = 0;

export function renderQuizView(container, data, callbacks) {
  const { questions, unitMap } = data;
  const masteredCount = state.masteredIds.size;
  const unmasteredCount = questions.length - masteredCount;

  const filtered = filterQuestions(questions);

  container.innerHTML = `
    <div class="space-y-5">
      <!-- Filter & Control Panel -->
      <div class="bg-white dark:bg-slate-900 rounded-2xl p-4 md:p-5 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3.5">
        <div class="flex flex-wrap items-center justify-between gap-2.5">
          <div>
            <h2 class="text-lg md:text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <span>📝</span>
              <span>簡答題庫自測 (${questions.length} 題)</span>
            </h2>
            <p class="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              每題都可直接「📖 跳至對應講義頁」或「🗺️ 看觀念單元」，不再死背文字。
            </p>
          </div>
          <button type="button" id="launchFlashcardBtn"
            class="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-bold shadow-xs transition-all flex items-center gap-1.5">
            <span>🎲</span>
            <span>隨機抽題閃卡</span>
          </button>
        </div>

        <!-- Week Filter Pills -->
        <div class="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
          ${[
            { id: 'all', label: `全部 (${questions.length})` },
            { id: 'w9', label: 'W9 偵測 (50)' },
            { id: 'w10', label: 'W10 分割 (29)' },
            { id: 'w11', label: 'W11 生成 (50)' },
            { id: 'w12', label: 'W12 壓縮 (28)' }
          ].map(w => `
            <button type="button" data-qweek="${w.id}"
              class="shrink-0 px-3.5 py-1.5 rounded-xl text-sm font-bold transition-all ${state.quizWeekFilter === w.id
                ? 'bg-brand-600 text-white shadow-xs'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'}">
              ${w.label}
            </button>
          `).join('')}
        </div>

        <!-- Status + Search + Reveal All -->
        <div class="flex flex-wrap items-center gap-2.5">
          <div class="flex items-center bg-slate-100 dark:bg-slate-800 p-1 rounded-xl text-xs font-bold">
            ${[
              { id: 'all', label: '全部' },
              { id: 'unmastered', label: `未掌握 (${unmasteredCount})` },
              { id: 'mastered', label: `已掌握 (${masteredCount})` }
            ].map(s => `
              <button type="button" data-qstatus="${s.id}"
                class="px-3 py-1.5 rounded-lg transition-all ${state.quizStatusFilter === s.id
                  ? 'bg-white dark:bg-slate-700 text-brand-600 dark:text-indigo-300 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'}">
                ${s.label}
              </button>
            `).join('')}
          </div>

          <div class="relative flex-1 min-w-[200px]">
            <input type="search" id="quizSearchInput" value="${escapeHtml(state.quizSearch)}"
              placeholder="搜尋題目或答案關鍵字..."
              class="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500" />
            <span class="absolute left-3 top-2.5 text-slate-400 text-sm">🔍</span>
          </div>

          <button type="button" id="toggleRevealAllBtn"
            class="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700">
            ${state.quizRevealAll ? '🙈 全部隱藏答案' : '👁 全部展開答案'}
          </button>
        </div>

        <div class="text-xs text-slate-500 dark:text-slate-400" id="quizCountHint">
          目前顯示 <strong>${filtered.length}</strong> 題（依目前篩選條件）
        </div>
      </div>

      <!-- Questions List -->
      <div class="space-y-4" id="quizCardsList">
        ${renderQuestionCardsHtml(filtered, unitMap)}
      </div>
    </div>
  `;

  bindQuizEvents(container, data, callbacks);
}

function filterQuestions(questions) {
  const q = (state.quizSearch || '').trim().toLowerCase();
  return questions.filter(item => {
    if (state.quizWeekFilter !== 'all' && item.week !== state.quizWeekFilter) return false;
    const isMastered = state.masteredIds.has(item.id);
    if (state.quizStatusFilter === 'unmastered' && isMastered) return false;
    if (state.quizStatusFilter === 'mastered' && !isMastered) return false;
    if (q) {
      const hay = `${item.id} ${item.q} ${item.a} ${(item.keywords || []).join(' ')}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

function renderQuestionCardsHtml(list, unitMap) {
  if (list.length === 0) {
    return `
      <div class="bg-white dark:bg-slate-900 rounded-2xl p-8 text-center border border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
        目前篩選條件下沒有題目（恭喜已全數掌握，或請清空搜尋關鍵字！）。
      </div>
    `;
  }

  return list.map(item => {
    const isMastered = state.masteredIds.has(item.id);
    const unit = unitMap[item.unitId];
    const chLabel = getChapterShortLabel(item.primarySlide.chapterId);
    return `
      <article class="bg-white dark:bg-slate-900 rounded-2xl p-4 md:p-5 border ${isMastered ? 'border-emerald-300 dark:border-emerald-800/80' : 'border-slate-200 dark:border-slate-800'} shadow-sm space-y-3">
        <div class="flex items-start justify-between gap-3">
          <div class="space-y-1.5 flex-1 min-w-0">
            <div class="flex flex-wrap items-center gap-2 text-xs">
              <span class="px-2 py-0.5 rounded-md font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                ${escapeHtml(getWeekLabel(item.week))} #${item.num}
              </span>
              ${isMastered ? '<span class="font-bold text-emerald-600 dark:text-emerald-400">✓ 已掌握</span>' : ''}
            </div>
            <h3 class="dynamic-q-text font-bold text-slate-900 dark:text-white leading-snug">
              ${escapeHtml(item.q)}
            </h3>
          </div>

          <button type="button" data-qmaster="${item.id}"
            class="shrink-0 px-3 py-1.5 rounded-xl text-xs sm:text-sm font-bold transition-colors ${isMastered
              ? 'bg-emerald-600 text-white'
              : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-emerald-100 dark:hover:bg-emerald-950/50'}">
            ${isMastered ? '✓ 已掌握' : '標記掌握'}
          </button>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <button type="button" data-qreveal="${item.id}"
            class="px-3 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-xs sm:text-sm font-bold hover:bg-indigo-100 dark:hover:bg-indigo-900/60 transition-colors">
            👁 顯示／隱藏答案
          </button>
          <button type="button" data-qjump-ch="${item.primarySlide.chapterId}" data-qjump-pg="${item.primarySlide.page}"
            class="px-3 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200/70 dark:border-amber-800/50 text-xs sm:text-sm font-bold hover:bg-amber-100 transition-colors">
            📖 跳至講義（${chLabel} p.${item.primarySlide.page}）
          </button>
          ${unit ? `
            <button type="button" data-qjump-unit="${unit.id}"
              class="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs sm:text-sm font-bold hover:text-indigo-600 transition-colors">
              🗺️ ${escapeHtml(unit.title.split('：')[0])}
            </button>
          ` : ''}
        </div>

        <div class="${state.quizRevealAll ? '' : 'hidden '}p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 dynamic-a-text text-slate-800 dark:text-slate-200" data-qans="${item.id}">
          ${highlightAnswer(item.a, item.keywords)}
        </div>
      </article>
    `;
  }).join('');
}

function bindQuizEvents(container, data, callbacks) {
  container.querySelectorAll('[data-qweek]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.quizWeekFilter = btn.dataset.qweek;
      renderQuizView(container, data, callbacks);
    });
  });

  container.querySelectorAll('[data-qstatus]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.quizStatusFilter = btn.dataset.qstatus;
      renderQuizView(container, data, callbacks);
    });
  });

  container.querySelector('#toggleRevealAllBtn')?.addEventListener('click', () => {
    state.quizRevealAll = !state.quizRevealAll;
    renderQuizView(container, data, callbacks);
  });

  container.querySelector('#launchFlashcardBtn')?.addEventListener('click', () => {
    openFlashcardModal(data, callbacks);
  });

  const searchInput = container.querySelector('#quizSearchInput');
  searchInput?.addEventListener('input', (e) => {
    state.quizSearch = e.target.value;
    const filtered = filterQuestions(data.questions);
    container.querySelector('#quizCountHint').innerHTML = `目前顯示 <strong>${filtered.length}</strong> 題（依目前篩選條件）`;
    container.querySelector('#quizCardsList').innerHTML = renderQuestionCardsHtml(filtered, data.unitMap);
    bindCardActions(container, data, callbacks);
  });

  bindCardActions(container, data, callbacks);
}

function bindCardActions(container, data, callbacks) {
  container.querySelectorAll('[data-qreveal]').forEach(btn => {
    btn.addEventListener('click', () => {
      const box = container.querySelector(`[data-qans="${btn.dataset.qreveal}"]`);
      if (box) box.classList.toggle('hidden');
    });
  });

  container.querySelectorAll('[data-qmaster]').forEach(btn => {
    btn.addEventListener('click', () => {
      callbacks.toggleMastered(btn.dataset.qmaster);
      renderQuizView(container, data, callbacks);
    });
  });

  container.querySelectorAll('[data-qjump-ch]').forEach(btn => {
    btn.addEventListener('click', () => {
      callbacks.goToSlide(btn.dataset.qjumpCh, Number(btn.dataset.qjumpPg));
    });
  });

  container.querySelectorAll('[data-qjump-unit]').forEach(btn => {
    btn.addEventListener('click', () => {
      callbacks.goToUnit(btn.dataset.qjumpUnit);
    });
  });
}

// -------------------------------------------------------------------
// Flashcard Modal Logic
// -------------------------------------------------------------------
export function openFlashcardModal(data, callbacks) {
  const modal = document.getElementById('flashcardModal');
  if (!modal) return;

  // Prefer unmastered in current filter, fallback to filtered or all
  let pool = filterQuestions(data.questions).filter(q => !state.masteredIds.has(q.id));
  if (pool.length === 0) pool = filterQuestions(data.questions);
  if (pool.length === 0) pool = [...data.questions];

  fcDeck = [...pool];
  for (let i = fcDeck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [fcDeck[i], fcDeck[j]] = [fcDeck[j], fcDeck[i]];
  }
  fcIndex = 0;

  modal.classList.remove('hidden');
  renderFlashcard(data, callbacks);
}

export function closeFlashcardModal() {
  document.getElementById('flashcardModal')?.classList.add('hidden');
}

function renderFlashcard(data, callbacks) {
  const body = document.getElementById('flashcardBody');
  const counter = document.getElementById('flashcardCounter');
  if (!body || fcDeck.length === 0) return;

  const item = fcDeck[fcIndex];
  const isMastered = state.masteredIds.has(item.id);
  const chLabel = getChapterShortLabel(item.primarySlide.chapterId);
  const unit = data.unitMap[item.unitId];

  if (counter) counter.textContent = `第 ${fcIndex + 1} / ${fcDeck.length} 張`;

  body.innerHTML = `
    <div class="space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <span class="px-2.5 py-0.5 rounded-lg text-xs font-bold bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300">
          ${escapeHtml(getWeekLabel(item.week))} #${item.num}
        </span>
        <span class="text-xs font-bold ${isMastered ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'}">
          ${isMastered ? '✓ 已掌握' : '尚未掌握'}
        </span>
      </div>

      <div class="dynamic-q-text font-bold text-slate-900 dark:text-white leading-snug">
        ${escapeHtml(item.q)}
      </div>

      <div id="fcAnswerWrap" class="hidden p-4 rounded-xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 space-y-3">
        <div class="dynamic-a-text text-slate-800 dark:text-slate-100">
          ${highlightAnswer(item.a, item.keywords)}
        </div>
        <div class="flex flex-wrap gap-2 pt-1">
          <button type="button" id="fcJumpSlideBtn"
            class="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 text-xs font-bold text-amber-800 dark:text-amber-300">
            📖 跳至講義（${chLabel} p.${item.primarySlide.page}）
          </button>
          ${unit ? `
            <button type="button" id="fcJumpUnitBtn"
              class="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300">
              🗺️ 看單元：${escapeHtml(unit.title.split('：')[0])}
            </button>
          ` : ''}
        </div>
      </div>

      <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
        <button type="button" id="fcRevealBtn"
          class="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold">
          👁 翻面看答案
        </button>

        <div class="flex items-center gap-2">
          <button type="button" id="fcToggleMasterBtn"
            class="px-3.5 py-2 rounded-xl text-sm font-bold ${isMastered
              ? 'bg-emerald-600 text-white'
              : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-emerald-100'}">
            ${isMastered ? '✓ 已掌握' : '✓ 標記掌握並下一題'}
          </button>
          <button type="button" id="fcNextBtn"
            class="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-bold text-slate-700 dark:text-slate-200">
            下一題 →
          </button>
        </div>
      </div>
    </div>
  `;

  body.querySelector('#fcRevealBtn')?.addEventListener('click', () => {
    body.querySelector('#fcAnswerWrap')?.classList.toggle('hidden');
  });

  body.querySelector('#fcNextBtn')?.addEventListener('click', () => {
    fcIndex = (fcIndex + 1) % fcDeck.length;
    renderFlashcard(data, callbacks);
  });

  body.querySelector('#fcToggleMasterBtn')?.addEventListener('click', () => {
    const nowMastered = callbacks.toggleMastered(item.id);
    if (nowMastered && fcDeck.length > 1) {
      fcIndex = (fcIndex + 1) % fcDeck.length;
    }
    renderFlashcard(data, callbacks);
  });

  body.querySelector('#fcJumpSlideBtn')?.addEventListener('click', () => {
    closeFlashcardModal();
    callbacks.goToSlide(item.primarySlide.chapterId, item.primarySlide.page);
  });

  body.querySelector('#fcJumpUnitBtn')?.addEventListener('click', () => {
    closeFlashcardModal();
    callbacks.goToUnit(item.unitId);
  });
}
