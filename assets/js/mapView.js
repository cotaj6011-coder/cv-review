import { state } from './state.js';
import { escapeHtml } from './utils.js';

const ROADMAPS = [
  {
    title: 'W9 物件偵測演進鏈（解決「速度」與「小物件」兩大痛點）',
    color: 'blue',
    nodes: [
      { label: 'R-CNN', sub: '2k 次 CNN 太慢', unitId: 'u6_4_rcnn' },
      { label: 'Fast R-CNN', sub: '整圖過 1 次 CNN + RoI Pool', unitId: 'u6_5_fast_rcnn' },
      { label: 'Faster R-CNN', sub: 'RPN 取代 SS (~10ms)', unitId: 'u6_6_faster_rcnn' },
      { label: 'YOLO v1', sub: 'One-Stage 45FPS・同格弱', unitId: 'u6_7_yolo_v1_arch' },
      { label: 'SSD', sub: '6 尺度預測・淺層缺語意', unitId: 'u6_9_ssd' },
      { label: 'YOLOv3', sub: 'FPN 融合 + 9 Anchor', unitId: 'u6_10_yolov3' },
      { label: 'EfficientDet', sub: 'BiFPN 雙向加權', unitId: 'u6_11_efficientdet' },
      { label: 'ViT / DETR', sub: '集合預測・免 NMS', unitId: 'u6_13_detr' }
    ]
  },
  {
    title: 'W10 影像分割演進鏈（如何把降採樣流失的細節救回來）',
    color: 'teal',
    nodes: [
      { label: 'Encoder-Decoder', sub: '先降維取語意再放大', unitId: 'u7_1_seg_base' },
      { label: 'FCN', sub: 'FC 改 Conv・相加 Skip', unitId: 'u7_2_fcn' },
      { label: 'U-Net', sub: '每層串接・細節精細', unitId: 'u7_3_unet' },
      { label: 'SegNet', sub: '傳 Pooling 索引省記憶體', unitId: 'u7_4_segnet' },
      { label: 'Mask R-CNN', sub: '實例分割 + RoIAlign', unitId: 'u7_5_mask_rcnn' },
      { label: 'IoU / Dice', sub: '忽略 TN・Dice > IoU', unitId: 'u7_6_seg_metrics' }
    ]
  },
  {
    title: 'W11 深度生成模型演進鏈（空間連續性 vs 畫質銳利 vs 訓練穩定）',
    color: 'purple',
    nodes: [
      { label: 'Autoencoder', sub: '瓶頸壓縮・空間不連續', unitId: 'u8_1_ae' },
      { label: 'VAE', sub: '機率雲 + 重參數化・偏糊', unitId: 'u8_2_vae' },
      { label: 'GAN', sub: 'G/D 對抗超銳利・易崩潰', unitId: 'u8_3_gan_intro' },
      { label: 'Diffusion & LDM', sub: 'U-Net 逐步去噪・VAE 潛空間', unitId: 'u8_5_diffusion' }
    ]
  },
  {
    title: 'W12 模型壓縮與加速工具箱（邊緣裝置實務連招）',
    color: 'amber',
    nodes: [
      { label: 'Overparam & DD', sub: '先訓大找平滑路徑', unitId: 'u9_1_comp_base' },
      { label: 'Weight Pruning', sub: '非結構化難直接加速', unitId: 'u9_2_weight_pruning' },
      { label: 'Neuron Pruning', sub: '結構化 APoZ + 中獎彩券', unitId: 'u9_3_neuron_pruning' },
      { label: 'Knowledge Distill', sub: '溫度 T 軟標籤 + T²', unitId: 'u9_4_kd' },
      { label: 'Quantization', sub: 'FP32→INT8 省 75%・STE', unitId: 'u9_5_quant_base' },
      { label: 'Clustering', sub: 'Codebook・同群梯度相加', unitId: 'u9_7_clustering' },
      { label: 'Dynamic Comp.', sub: '早退 / 跳層 / 動態寬度', unitId: 'u9_8_dynamic' }
    ]
  }
];

export function renderMapView(container, data, callbacks) {
  container.innerHTML = `
    <div class="space-y-6">
      <!-- Evolution Roadmaps -->
      <section class="bg-white dark:bg-slate-900 rounded-2xl p-4 md:p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-5">
        <div>
          <h2 class="text-lg md:text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <span>🧭</span>
            <span>演進地圖｜一眼看穿「為什麼會有下一個模型」</span>
          </h2>
          <p class="text-sm text-slate-500 dark:text-slate-400 mt-1">
            點擊地圖上的任何節點，直接跳到該單元的完整故事與架構圖解！
          </p>
        </div>

        <div class="space-y-4">
          ${ROADMAPS.map(rm => `
            <div class="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/80 space-y-3">
              <div class="font-bold text-sm sm:text-base text-slate-800 dark:text-slate-100">${escapeHtml(rm.title)}</div>
              <div class="flex flex-wrap items-center gap-2">
                ${rm.nodes.map((n, idx) => `
                  <button type="button" data-map-unit="${n.unitId}"
                    class="group text-left px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-brand-500 hover:ring-2 hover:ring-brand-500/20 transition-all shadow-2xs">
                    <div class="text-xs sm:text-sm font-bold text-brand-700 dark:text-indigo-300 group-hover:underline">${escapeHtml(n.label)}</div>
                    <div class="text-[11px] text-slate-500 dark:text-slate-400">${escapeHtml(n.sub)}</div>
                  </button>
                  ${idx < rm.nodes.length - 1 ? '<span class="text-slate-400 font-bold">→</span>' : ''}
                `).join('')}
              </div>
            </div>
          `).join('')}
        </div>
      </section>

      <!-- Formula & Key Concepts Cheat Sheet with Cloze Mode -->
      <section class="bg-white dark:bg-slate-900 rounded-2xl p-4 md:p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 class="text-lg md:text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <span>⚡</span>
              <span>必考公式與考前填空速記（Cloze Mode）</span>
            </h2>
            <p class="text-sm text-slate-500 dark:text-slate-400 mt-1">
              開啟「填空遮蔽模式」後，所有核心關鍵字會被遮起來，點擊灰塊即可偷看驗證記憶！
            </p>
          </div>
          <button type="button" id="toggleClozeBtn"
            class="px-4 py-2 rounded-xl text-sm font-bold transition-all ${state.clozeActive
              ? 'bg-amber-500 text-white shadow-xs'
              : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-amber-100 dark:hover:bg-amber-950/50'}">
            ${state.clozeActive ? '🔓 關閉填空遮蔽' : '🔒 開啟填空遮蔽（考前默寫）'}
          </button>
        </div>

        <div id="formulaSheetBody" class="space-y-4 dynamic-guide-text ${state.clozeActive ? 'cloze-active' : ''}">
          <div class="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
            <div class="font-bold text-slate-900 dark:text-white">1. 物件偵測指標與輸出維度</div>
            <p class="font-mono text-xs sm:text-sm bg-white dark:bg-slate-900 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700">
              Precision = <strong class="kw">TP / (TP + FP)</strong> ｜ Recall = <strong class="kw">TP / (TP + FN)</strong> ｜ IoU = <strong class="kw">交集 / 聯集</strong>
            </p>
            <ul class="text-sm text-slate-700 dark:text-slate-300 list-disc pl-5 space-y-1">
              <li>調低信心門檻 → <strong class="kw">Recall 上升、Precision 下降</strong>；僅 FP 增加時 → Precision 降、Recall 不變。</li>
              <li>NMS 門檻調高 → 必須高度重疊才移除 → <strong class="kw">留下的框較多</strong>（對剩餘框重複直到清單清空）。</li>
              <li>YOLO v1 輸出維度：<strong class="kw">S × S × (B × 5 + C)</strong>，5 個值為 <strong class="kw">(x, y, w, h, Confidence)</strong>。</li>
            </ul>
          </div>

          <div class="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
            <div class="font-bold text-slate-900 dark:text-white">2. 分割架構差異與評估換算</div>
            <p class="font-mono text-xs sm:text-sm bg-white dark:bg-slate-900 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700">
              Dice = <strong class="kw">(2 × IoU) / (1 + IoU)</strong> ｜ 棋盤格修正：<strong class="kw">kernel = 4, stride = 2</strong> 或 <strong class="kw">先放大再卷積</strong>
            </p>
            <ul class="text-sm text-slate-700 dark:text-slate-300 list-disc pl-5 space-y-1">
              <li>Skip Connection 融合：FCN 用 <strong class="kw">逐元素相加</strong>；U-Net 用 <strong class="kw">特徵圖串接 (Concatenate)</strong>；SegNet 傳 <strong class="kw">Max Pooling Index</strong>（Unpooling 後須接卷積填補稀疏 0 值）。</li>
              <li>Mask R-CNN 的 <strong class="kw">RoIAlign</strong> 保留小數並用 <strong class="kw">Bilinear Interpolation</strong>，解決 RoIPool 兩次四捨五入的位置偏移。</li>
              <li><strong class="kw">mIoU</strong> 各類權重相同；同一組預測下 <strong class="kw">Dice 恆大於 IoU</strong>（如 IoU = 0.5 → Dice = 2/3 ≈ 0.667）。</li>
            </ul>
          </div>

          <div class="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
            <div class="font-bold text-slate-900 dark:text-white">3. 生成模型公式與訓練機制</div>
            <p class="font-mono text-xs sm:text-sm bg-white dark:bg-slate-900 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700">
              VAE 重參數化：z = <strong class="kw">μ + σ ⊙ ε</strong> ｜ Loss = <strong class="kw">Loss_Recon + Loss_KL</strong>
            </p>
            <ul class="text-sm text-slate-700 dark:text-slate-300 list-disc pl-5 space-y-1">
              <li>VAE 拔河：重建損失使 <strong class="kw">σ 趨近 0</strong> 退回 AE；KL 散度拉向 <strong class="kw">標準常態分布</strong>消除斷層；生成偏糊因 <strong class="kw">MSE 取平均</strong>。</li>
              <li>GAN 更新生成器時必須 <strong class="kw">凍結判別器 D 的權重</strong>（僅用來傳遞梯度），並把假圖標籤設為 <strong class="kw">真 (1)</strong> 算 BCE。</li>
              <li>LDM（Stable Diffusion）借用 <strong class="kw">VAE</strong> 把圖片壓縮至潛在空間再跑 Diffusion，大幅降低計算量。</li>
            </ul>
          </div>

          <div class="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
            <div class="font-bold text-slate-900 dark:text-white">4. 模型壓縮必考算式</div>
            <p class="font-mono text-xs sm:text-sm bg-white dark:bg-slate-900 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700">
              KD Loss = α·L_hard + (1 − α)·<strong class="kw">T²</strong>·L_soft ｜ Clustering bits = <strong class="kw">N × ⌈log₂K⌉ + K × 32</strong>
            </p>
            <ul class="text-sm text-slate-700 dark:text-slate-300 list-disc pl-5 space-y-1">
              <li>FP32 → INT8：權重空間變 <strong class="kw">1/4（減少 75%）</strong>；對稱量化 <strong class="kw">Z = 0、S = max|x| / 127</strong>；非對稱量化 <strong class="kw">Z ≠ 0</strong> 適合 ReLU 激活值。</li>
              <li>Weight Pruning 需用 <strong class="kw">CSR / CSC</strong> 稀疏格式才縮檔；Neuron Pruning 看 <strong class="kw">APoZ（越高越該剪）</strong>；QAT 用 <strong class="kw">STE</strong> 繞過 round() 梯度為 0。</li>
              <li>Weight Clustering 微調更新群中心時，同群權重的梯度必須 <strong class="kw">直接加總</strong>。</li>
            </ul>
          </div>
        </div>
      </section>
    </div>
  `;

  container.querySelectorAll('[data-map-unit]').forEach(btn => {
    btn.addEventListener('click', () => {
      callbacks.goToUnit(btn.dataset.mapUnit);
    });
  });

  const clozeBtn = container.querySelector('#toggleClozeBtn');
  const body = container.querySelector('#formulaSheetBody');
  clozeBtn?.addEventListener('click', () => {
    state.clozeActive = !state.clozeActive;
    renderMapView(container, data, callbacks);
  });

  body?.querySelectorAll('strong.kw').forEach(el => {
    el.addEventListener('click', () => {
      if (state.clozeActive) {
        el.classList.toggle('cloze-revealed');
      }
    });
  });
}
