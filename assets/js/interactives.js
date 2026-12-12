// 4 High-yield Interactive Simulators for Computer Vision concepts:
// 1. iou_nms       (IoU calculation + NMS suppression & Confidence threshold)
// 2. checkerboard  (Transposed Conv kernel/stride overlap heatmap)
// 3. kd_temp       (Knowledge Distillation Softmax Temperature T & T^2 scaling)
// 4. quantization  (Symmetric vs Asymmetric INT8 Quantization & Error calculator)

export const INTERACTIVE_KEYS = ['iou_nms', 'checkerboard', 'kd_temp', 'quantization'];

export function hasInteractive(key) {
  return INTERACTIVE_KEYS.includes(key);
}

export function getInteractiveTitle(key) {
  const titles = {
    iou_nms: '🧪 互動模擬：IoU 重疊計算與 NMS 門檻效應',
    checkerboard: '🧪 互動模擬：轉置卷積棋盤格重疊熱力圖',
    kd_temp: '🧪 互動模擬：知識蒸餾溫度係數 T 平滑分布',
    quantization: '🧪 互動模擬：對稱 vs 非對稱 INT8 量化計算器'
  };
  return titles[key] || '🧪 互動模擬器';
}

export function mountInteractive(container, key) {
  if (!container) return;
  container.innerHTML = '';
  if (key === 'iou_nms') return mountIouNms(container);
  if (key === 'checkerboard') return mountCheckerboard(container);
  if (key === 'kd_temp') return mountKdTemp(container);
  if (key === 'quantization') return mountQuantization(container);
}

// -------------------------------------------------------------------
// 1. IoU & NMS Simulator
// -------------------------------------------------------------------
function mountIouNms(container) {
  container.innerHTML = `
    <div class="space-y-3 text-sm">
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2">
          <div class="font-bold text-slate-800 dark:text-slate-100">IoU 拖曳實驗（綠框 GT vs 紅框預測）</div>
          <svg viewBox="0 0 260 120" class="w-full h-auto rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700" data-el="svg">
            <rect x="40" y="25" width="90" height="70" fill="rgba(16,185,129,0.22)" stroke="#10b981" stroke-width="2.5" rx="4" />
            <text x="46" y="40" font-size="10" font-weight="700" fill="#10b981">GT 真實框</text>
            <rect data-el="predRect" x="85" y="25" width="90" height="70" fill="rgba(244,63,94,0.22)" stroke="#f43f5e" stroke-width="2.5" rx="4" />
            <rect data-el="interRect" x="85" y="25" width="45" height="70" fill="rgba(245,158,11,0.45)" />
          </svg>
          <label class="block text-xs text-slate-600 dark:text-slate-300">
            預測框水平位移 X：<strong data-el="shiftVal">85</strong>
            <input type="range" min="15" max="155" value="85" data-el="shiftSlider" class="w-full accent-indigo-600 mt-1" />
          </label>
          <div class="flex items-center justify-between text-xs bg-white dark:bg-slate-900 px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700">
            <span>即時 IoU = <strong data-el="iouVal" class="text-indigo-600 dark:text-indigo-400 font-mono">0.333</strong></span>
            <span data-el="tpBadge" class="px-2 py-0.5 rounded font-bold bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300">IoU &lt; 0.5 → FP</span>
          </div>
        </div>

        <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2">
          <div class="font-bold text-slate-800 dark:text-slate-100">NMS 門檻篩選（保留最高分 A = 0.92）</div>
          <label class="block text-xs text-slate-600 dark:text-slate-300">
            NMS IoU 門檻：<strong data-el="nmsThrVal">0.50</strong>
            <input type="range" min="0.20" max="0.90" step="0.05" value="0.50" data-el="nmsSlider" class="w-full accent-indigo-600 mt-1" />
          </label>
          <div class="space-y-1.5 text-xs" data-el="nmsList"></div>
          <p class="text-[11px] text-slate-500 dark:text-slate-400">
            門檻調高 → 框必須更重疊才會被移除，留下的框變多。
          </p>
        </div>
      </div>
    </div>
  `;

  const shiftSlider = container.querySelector('[data-el="shiftSlider"]');
  const shiftVal = container.querySelector('[data-el="shiftVal"]');
  const predRect = container.querySelector('[data-el="predRect"]');
  const interRect = container.querySelector('[data-el="interRect"]');
  const iouVal = container.querySelector('[data-el="iouVal"]');
  const tpBadge = container.querySelector('[data-el="tpBadge"]');

  const nmsSlider = container.querySelector('[data-el="nmsSlider"]');
  const nmsThrVal = container.querySelector('[data-el="nmsThrVal"]');
  const nmsList = container.querySelector('[data-el="nmsList"]');

  const candidates = [
    { name: '框 A（最高分）', score: 0.92, iouWithA: 1.0, role: '最高分基準框' },
    { name: '框 B（重疊同物件）', score: 0.78, iouWithA: 0.72, role: '重度重疊框' },
    { name: '框 C（微偏重疊）', score: 0.65, iouWithA: 0.42, role: '中度重疊框' },
    { name: '框 D（另一隻狗）', score: 0.81, iouWithA: 0.08, role: '低重疊（不同物件）' }
  ];

  function updateIoU() {
    const x1 = 40, w = 90;
    const x2 = Number(shiftSlider.value);
    shiftVal.textContent = String(x2);
    predRect.setAttribute('x', String(x2));

    const ix1 = Math.max(x1, x2);
    const ix2 = Math.min(x1 + w, x2 + w);
    const iw = Math.max(0, ix2 - ix1);
    interRect.setAttribute('x', String(ix1));
    interRect.setAttribute('width', String(iw));

    const area = w * 70;
    const interArea = iw * 70;
    const unionArea = 2 * area - interArea;
    const iou = interArea / unionArea;
    iouVal.textContent = iou.toFixed(3);
    if (iou >= 0.5) {
      tpBadge.textContent = 'IoU ≥ 0.5 → 達標 (TP)';
      tpBadge.className = 'px-2 py-0.5 rounded font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300';
    } else {
      tpBadge.textContent = 'IoU < 0.5 → 未達標 (FP)';
      tpBadge.className = 'px-2 py-0.5 rounded font-bold bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300';
    }
  }

  function updateNms() {
    const thr = Number(nmsSlider.value);
    nmsThrVal.textContent = thr.toFixed(2);
    nmsList.innerHTML = candidates.map((c, idx) => {
      if (idx === 0) {
        return `<div class="flex justify-between items-center px-2.5 py-1.5 rounded-lg bg-emerald-100/80 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200 font-bold">
          <span>${c.name} (${c.score})</span><span>✓ 直接保留</span>
        </div>`;
      }
      const suppressed = c.iouWithA > thr;
      return `<div class="flex justify-between items-center px-2.5 py-1.5 rounded-lg ${suppressed ? 'bg-rose-100/70 dark:bg-rose-950/40 text-rose-800 dark:text-rose-300 line-through' : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700'}">
        <span>${c.name}｜與 A IoU=${c.iouWithA.toFixed(2)}</span>
        <span class="font-bold">${suppressed ? '✕ 移除' : '→ 留待下輪'}</span>
      </div>`;
    }).join('');
  }

  shiftSlider.addEventListener('input', updateIoU);
  nmsSlider.addEventListener('input', updateNms);
  updateIoU();
  updateNms();
}

// -------------------------------------------------------------------
// 2. Transposed Conv Checkerboard Simulator
// -------------------------------------------------------------------
function mountCheckerboard(container) {
  container.innerHTML = `
    <div class="space-y-3 text-sm">
      <div class="flex flex-wrap gap-2">
        <button type="button" data-mode="k3s2" class="cb-btn px-3 py-1.5 rounded-lg text-xs font-bold bg-rose-600 text-white">Kernel = 3, Stride = 2（產生棋盤格）</button>
        <button type="button" data-mode="k4s2" class="cb-btn px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200">Kernel = 4, Stride = 2（可整除）</button>
        <button type="button" data-mode="resize" class="cb-btn px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200">先 Resize 再 Conv（完全均勻）</button>
      </div>
      <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2">
        <div class="text-xs font-bold text-slate-700 dark:text-slate-200" data-el="desc"></div>
        <div class="text-[11px] text-slate-500 dark:text-slate-400">每個輸出格被幾個輸入像素的 Kernel 疊加到（顏色越深＝疊加次數越多）：</div>
        <div class="grid grid-cols-9 gap-1.5" data-el="grid"></div>
      </div>
    </div>
  `;

  const btns = container.querySelectorAll('.cb-btn');
  const desc = container.querySelector('[data-el="desc"]');
  const grid = container.querySelector('[data-el="grid"]');

  function renderMode(mode) {
    btns.forEach(b => {
      const active = b.dataset.mode === mode;
      b.className = active
        ? 'cb-btn px-3 py-1.5 rounded-lg text-xs font-bold bg-indigo-600 text-white shadow-xs'
        : 'cb-btn px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200';
    });

    let counts = [];
    if (mode === 'k3s2') {
      // 4 input pixels with k=3, s=2 -> output length 9: overlaps [1, 1, 2, 1, 2, 1, 2, 1, 1]
      counts = [1, 1, 2, 1, 2, 1, 2, 1, 1];
      desc.textContent = '3 不能被 2 整除：中間位置交替被蓋到 1 次、2 次、1 次、2 次 → 2D 即形成明暗棋盤格！';
    } else if (mode === 'k4s2') {
      counts = [2, 2, 2, 2, 2, 2, 2, 2, 2];
      desc.textContent = '4 能被 2 整除：每個輸出位置均勻被疊加 2 次 → 消除棋盤格不均！';
    } else {
      counts = [3, 3, 3, 3, 3, 3, 3, 3, 3];
      desc.textContent = '先用 Nearest/Bilinear 固定放大，再接一般 3×3 卷積：每格計算來源數完全一致！';
    }

    grid.innerHTML = counts.map((c, idx) => {
      const isUneven = mode === 'k3s2' && c === 2;
      const cls = isUneven
        ? 'bg-rose-500 text-white ring-2 ring-rose-300'
        : (mode === 'k3s2'
          ? 'bg-rose-200 dark:bg-rose-900/50 text-rose-950 dark:text-rose-100'
          : 'bg-emerald-500 text-white');
      return `<div class="rounded-lg py-2 text-center font-mono text-xs font-bold ${cls}">
        <div>×${c}</div>
        <div class="text-[10px] opacity-80">#${idx + 1}</div>
      </div>`;
    }).join('');
  }

  btns.forEach(b => b.addEventListener('click', () => renderMode(b.dataset.mode)));
  renderMode('k3s2');
}

// -------------------------------------------------------------------
// 3. Knowledge Distillation Temperature Simulator
// -------------------------------------------------------------------
function mountKdTemp(container) {
  container.innerHTML = `
    <div class="space-y-3 text-sm">
      <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2.5">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span class="font-bold text-slate-800 dark:text-slate-100">老師 Logits = [貓: 5.0, 狗: 2.0, 狐狸: 0.0, 卡車: -2.0]</span>
          <span class="text-xs font-mono px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300" data-el="t2Note">T² 補償係數 = 1.0</span>
        </div>
        <label class="block text-xs text-slate-600 dark:text-slate-300">
          溫度係數 Temperature T = <strong data-el="tVal" class="text-indigo-600 dark:text-indigo-400">1.0</strong>
          <input type="range" min="1" max="10" step="0.5" value="1" data-el="tSlider" class="w-full accent-indigo-600 mt-1" />
        </label>
        <div class="space-y-2" data-el="bars"></div>
        <p class="text-[11px] text-slate-500 dark:text-slate-400" data-el="hint"></p>
      </div>
    </div>
  `;

  const classes = [
    { label: '🐱 貓', logit: 5.0, color: 'bg-indigo-600' },
    { label: '🐶 狗', logit: 2.0, color: 'bg-teal-500' },
    { label: '🦊 狐狸', logit: 0.0, color: 'bg-amber-500' },
    { label: '🚚 卡車', logit: -2.0, color: 'bg-slate-400' }
  ];

  const tSlider = container.querySelector('[data-el="tSlider"]');
  const tVal = container.querySelector('[data-el="tVal"]');
  const t2Note = container.querySelector('[data-el="t2Note"]');
  const bars = container.querySelector('[data-el="bars"]');
  const hint = container.querySelector('[data-el="hint"]');

  function update() {
    const T = Number(tSlider.value);
    tVal.textContent = T.toFixed(1);
    t2Note.textContent = `T² 補償倍率 = ${(T * T).toFixed(1)}×`;

    const exps = classes.map(c => Math.exp(c.logit / T));
    const sum = exps.reduce((a, b) => a + b, 0);

    bars.innerHTML = classes.map((c, i) => {
      const p = exps[i] / sum;
      const pct = (p * 100).toFixed(1);
      return `
        <div class="space-y-0.5">
          <div class="flex justify-between text-xs font-medium text-slate-700 dark:text-slate-200">
            <span>${c.label}</span>
            <span class="font-mono">${p.toFixed(3)} (${pct}%)</span>
          </div>
          <div class="w-full h-2.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
            <div class="h-full ${c.color} transition-all duration-150" style="width: ${pct}%"></div>
          </div>
        </div>
      `;
    }).join('');

    hint.textContent = T <= 1.5
      ? 'T 接近 1 時，貓幾乎獨佔機率（>90%），學生幾乎學不到「狗比卡車更像貓」的細微差異。'
      : '提高 T 後分布變平滑！狗與狐狸的相對機率浮現，但梯度會縮小 1/T²，所以 Loss 需乘回 T² 補償。推論時改回 T = 1。';
  }

  tSlider.addEventListener('input', update);
  update();
}

// -------------------------------------------------------------------
// 4. Symmetric vs Asymmetric INT8 Quantization Calculator
// -------------------------------------------------------------------
function mountQuantization(container) {
  container.innerHTML = `
    <div class="space-y-3 text-sm">
      <div class="flex flex-wrap gap-2">
        <button type="button" data-qmode="sym" class="q-btn px-3 py-1.5 rounded-lg text-xs font-bold bg-indigo-600 text-white">對稱量化（權重，Z = 0）</button>
        <button type="button" data-qmode="asym" class="q-btn px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200">非對稱量化（ReLU 激活值，Z ≠ 0）</button>
      </div>
      <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2.5">
        <div class="grid grid-cols-3 gap-2 text-xs">
          <label class="block">
            <span class="text-slate-500 dark:text-slate-400">x_min</span>
            <input type="number" step="0.1" value="-12.7" data-el="xmin" class="mt-0.5 w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 font-mono" />
          </label>
          <label class="block">
            <span class="text-slate-500 dark:text-slate-400">x_max</span>
            <input type="number" step="0.1" value="12.7" data-el="xmax" class="mt-0.5 w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 font-mono" />
          </label>
          <label class="block">
            <span class="text-slate-500 dark:text-slate-400">輸入浮點 x</span>
            <input type="number" step="0.01" value="2.34" data-el="xval" class="mt-0.5 w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 font-mono" />
          </label>
        </div>
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono" data-el="results"></div>
        <div class="text-[11px] text-slate-500 dark:text-slate-400" data-el="formulaNote"></div>
      </div>
    </div>
  `;

  let mode = 'sym';
  const btns = container.querySelectorAll('.q-btn');
  const xminEl = container.querySelector('[data-el="xmin"]');
  const xmaxEl = container.querySelector('[data-el="xmax"]');
  const xvalEl = container.querySelector('[data-el="xval"]');
  const resultsEl = container.querySelector('[data-el="results"]');
  const noteEl = container.querySelector('[data-el="formulaNote"]');

  function calc() {
    const xmin = Number(xminEl.value);
    const xmax = Number(xmaxEl.value);
    const x = Number(xvalEl.value);

    let S, Z, Q, xhat;
    if (mode === 'sym') {
      const maxAbs = Math.max(Math.abs(xmin), Math.abs(xmax), 1e-6);
      S = maxAbs / 127;
      Z = 0;
      Q = Math.max(-127, Math.min(127, Math.round(x / S)));
      xhat = S * Q;
      noteEl.textContent = '公式：S = max(|x_min|, |x_max|) / 127 ｜ Q = round(x / S) ｜ x̂ = S × Q（與第 12 週第 26 題完全對應）';
    } else {
      const span = Math.max(xmax - xmin, 1e-6);
      S = span / 255;
      Z = Math.round(0 - xmin / S); // uint8 [0, 255] -> Q_min = 0
      Q = Math.max(0, Math.min(255, Math.round(x / S + Z)));
      xhat = S * (Q - Z);
      noteEl.textContent = '公式（uint8 [0,255]）：S = (x_max − x_min) / 255 ｜ Z = round(0 − x_min / S) ｜ Q = round(x/S + Z) ｜ x̂ = S × (Q − Z)';
    }

    const err = Math.abs(x - xhat);
    resultsEl.innerHTML = `
      <div class="p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
        <div class="text-[10px] text-slate-400">Scale (S)</div>
        <div class="font-bold text-indigo-600 dark:text-indigo-400">${S.toFixed(4)}</div>
      </div>
      <div class="p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
        <div class="text-[10px] text-slate-400">Zero Point (Z)</div>
        <div class="font-bold text-teal-600 dark:text-teal-400">${Z}</div>
      </div>
      <div class="p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
        <div class="text-[10px] text-slate-400">量化整數 Q</div>
        <div class="font-bold text-amber-600 dark:text-amber-400">${Q}</div>
      </div>
      <div class="p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
        <div class="text-[10px] text-slate-400">反量化 x̂ / 誤差</div>
        <div class="font-bold text-rose-600 dark:text-rose-400">${xhat.toFixed(3)} (Δ${err.toFixed(3)})</div>
      </div>
    `;
  }

  btns.forEach(b => {
    b.addEventListener('click', () => {
      mode = b.dataset.qmode;
      btns.forEach(btn => {
        btn.className = btn.dataset.qmode === mode
          ? 'q-btn px-3 py-1.5 rounded-lg text-xs font-bold bg-indigo-600 text-white'
          : 'q-btn px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200';
      });
      if (mode === 'sym') {
        xminEl.value = '-12.7';
        xmaxEl.value = '12.7';
        xvalEl.value = '2.34';
      } else {
        xminEl.value = '1.0';
        xmaxEl.value = '6.1';
        xvalEl.value = '2.34';
      }
      calc();
    });
  });

  [xminEl, xmaxEl, xvalEl].forEach(el => el.addEventListener('input', calc));
  calc();
}
