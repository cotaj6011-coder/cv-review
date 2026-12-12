// Original SVG diagrams for all 32 units (zero third-party copyright material).
// Uses CSS variables defined in style.css so light/dark themes adapt automatically.

function svgWrap(title, body, footer = '') {
  return `
    <svg viewBox="0 0 720 405" class="w-full h-auto rounded-xl select-none" role="img" aria-label="${title}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <marker id="arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--svg-muted)" />
        </marker>
        <marker id="arr-blue" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--svg-blue)" />
        </marker>
        <marker id="arr-rose" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--svg-rose)" />
        </marker>
        <marker id="arr-emerald" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--svg-emerald)" />
        </marker>
      </defs>
      <rect width="720" height="405" rx="14" fill="var(--svg-bg)" />
      <text x="28" y="34" font-size="16" font-weight="700" fill="var(--svg-text)">${title}</text>
      ${body}
      ${footer ? `<text x="28" y="384" font-size="12.5" fill="var(--svg-muted)">${footer}</text>` : ''}
    </svg>
  `;
}

function escSvg(s) {
  return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function box(x, y, w, h, title, sub = '', stroke = 'var(--svg-border)', fill = 'var(--svg-card)', titleColor = 'var(--svg-text)') {
  const titleLines = title ? String(title).split('\n').filter(Boolean) : [];
  const subLines = sub ? String(sub).split('\n').filter(Boolean) : [];
  const tSize = titleLines.length > 1 || w < 120 ? 12.5 : 13.5;
  const sSize = subLines.length >= 4 || w >= 600 ? 11.2 : 11.5;
  const tLH = tSize + 4;
  const sLH = sSize + 4.5;
  const gap = (titleLines.length > 0 && subLines.length > 0) ? 5 : 0;
  const totalH = titleLines.length * tLH + gap + subLines.length * sLH;
  let curY = y + Math.max(16, (h - totalH) / 2 + tSize * 0.85);

  const tSpans = titleLines.map((line, i) => {
    const yy = curY + i * tLH;
    return `<text x="${x + w / 2}" y="${yy}" text-anchor="middle" font-size="${tSize}" font-weight="700" fill="${titleColor}">${escSvg(line)}</text>`;
  }).join('');

  if (titleLines.length > 0) curY += titleLines.length * tLH + gap;

  const sSpans = subLines.map((line, i) => {
    const yy = curY + i * sLH;
    return `<text x="${x + w / 2}" y="${yy}" text-anchor="middle" font-size="${sSize}" fill="var(--svg-muted)">${escSvg(line)}</text>`;
  }).join('');

  return `
    <g>
      <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="${fill}" stroke="${stroke}" stroke-width="2" />
      ${tSpans}
      ${sSpans}
    </g>
  `;
}

function arrow(x1, y1, x2, y2, color = 'var(--svg-muted)', dashed = false, marker = 'arr') {
  return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="2.2" ${dashed ? 'stroke-dasharray="6 4"' : ''} marker-end="url(#${marker})" />`;
}

const DIAGRAMS = {
  tasks_compare: () => svgWrap(
    '三大視覺任務輸出比較：Classification / Detection / Segmentation',
    `
      ${box(28, 62, 152, 265, '', '', 'var(--svg-border)')}
      <text x="104" y="88" text-anchor="middle" font-size="13.5" font-weight="700" fill="var(--svg-blue)">1. Classification</text>
      <rect x="46" y="106" width="116" height="120" rx="8" fill="var(--svg-soft-blue)" stroke="var(--svg-blue)" stroke-width="1.5" />
      <circle cx="88" cy="162" r="22" fill="var(--svg-amber)" opacity="0.7" />
      <circle cx="128" cy="176" r="18" fill="var(--svg-emerald)" opacity="0.7" />
      <text x="104" y="256" text-anchor="middle" font-size="13" font-weight="700" fill="var(--svg-text)">整張圖標籤：狗</text>
      <text x="104" y="278" text-anchor="middle" font-size="11.5" fill="var(--svg-muted)">無個別位置、無數量</text>

      ${box(198, 62, 152, 265, '', '', 'var(--svg-border)')}
      <text x="274" y="88" text-anchor="middle" font-size="13.5" font-weight="700" fill="var(--svg-indigo)">2. Detection</text>
      <rect x="216" y="106" width="116" height="120" rx="8" fill="var(--svg-soft-blue)" stroke="var(--svg-border)" />
      <circle cx="256" cy="162" r="22" fill="var(--svg-amber)" opacity="0.65" />
      <circle cx="298" cy="176" r="18" fill="var(--svg-emerald)" opacity="0.65" />
      <rect x="228" y="134" width="56" height="58" fill="none" stroke="var(--svg-rose)" stroke-width="2.5" />
      <rect x="275" y="152" width="46" height="46" fill="none" stroke="var(--svg-indigo)" stroke-width="2.5" />
      <text x="274" y="256" text-anchor="middle" font-size="13" font-weight="700" fill="var(--svg-text)">矩形邊界框 + 類別</text>
      <text x="274" y="278" text-anchor="middle" font-size="11.5" fill="var(--svg-muted)">定位「在哪裡」+ 分類</text>

      ${box(368, 62, 152, 265, '', '', 'var(--svg-border)')}
      <text x="444" y="88" text-anchor="middle" font-size="13.5" font-weight="700" fill="var(--svg-teal)">3. Semantic Seg.</text>
      <rect x="386" y="106" width="116" height="120" rx="8" fill="var(--svg-soft-teal)" stroke="var(--svg-teal)" stroke-width="1.5" />
      <path d="M405 162 q20-35 42 0 t-42 0" fill="var(--svg-teal)" opacity="0.8" />
      <path d="M448 176 q16-28 34 0 t-34 0" fill="var(--svg-teal)" opacity="0.8" />
      <text x="444" y="256" text-anchor="middle" font-size="13" font-weight="700" fill="var(--svg-text)">像素級分類（同類同色）</text>
      <text x="444" y="278" text-anchor="middle" font-size="11.5" fill="var(--svg-muted)">不區分同類不同個體</text>

      ${box(538, 62, 154, 265, '', '', 'var(--svg-border)')}
      <text x="615" y="88" text-anchor="middle" font-size="13.5" font-weight="700" fill="var(--svg-purple)">4. Instance Seg.</text>
      <rect x="556" y="106" width="116" height="120" rx="8" fill="var(--svg-soft-purple)" stroke="var(--svg-purple)" stroke-width="1.5" />
      <path d="M575 162 q20-35 42 0 t-42 0" fill="var(--svg-blue)" opacity="0.85" />
      <path d="M618 176 q16-28 34 0 t-34 0" fill="var(--svg-rose)" opacity="0.85" />
      <text x="615" y="256" text-anchor="middle" font-size="13" font-weight="700" fill="var(--svg-text)">個體獨立像素遮罩</text>
      <text x="615" y="278" text-anchor="middle" font-size="11.5" fill="var(--svg-muted)">區分「狗 A」與「狗 B」</text>
    `,
    '精細度演進：整張標籤 → 矩形框 → 像素輪廓 → 區分同類個體 Mask'
  ),

  iou_nms_diagram: () => svgWrap(
    'IoU 交集除以聯集 & NMS 抑制重複框流程',
    `
      ${box(28, 60, 315, 285, '', '', 'var(--svg-border)')}
      <text x="46" y="88" font-size="14" font-weight="700" fill="var(--svg-teal)">IoU = Intersection / Union</text>
      <rect x="74" y="114" width="120" height="110" rx="6" fill="var(--svg-soft-emerald)" stroke="var(--svg-emerald)" stroke-width="2.5" />
      <rect x="130" y="144" width="130" height="110" rx="6" fill="var(--svg-soft-rose)" stroke="var(--svg-rose)" stroke-width="2.5" />
      <rect x="130" y="144" width="64" height="80" fill="var(--svg-amber)" opacity="0.55" />
      <text x="162" y="188" text-anchor="middle" font-size="12.5" font-weight="700" fill="var(--svg-text)">交集</text>
      <text x="104" y="132" font-size="12" font-weight="700" fill="var(--svg-emerald)">GT 真實框</text>
      <text x="215" y="242" font-size="12" font-weight="700" fill="var(--svg-rose)">預測框</text>
      <text x="185" y="294" text-anchor="middle" font-size="13" font-weight="700" fill="var(--svg-text)">防止「框整張圖覆蓋 100%」作弊</text>
      <text x="185" y="318" text-anchor="middle" font-size="11.5" fill="var(--svg-muted)">用途 1：NMS 框比框 ｜ 用途 2：評分框比答案</text>

      ${box(366, 60, 326, 285, '', '', 'var(--svg-border)')}
      <text x="384" y="88" font-size="14" font-weight="700" fill="var(--svg-blue)">NMS（逐類執行，直到候選清單清空）</text>
      ${box(392, 108, 274, 44, '1. 挑最高分框保留 (Score 0.92)', '', 'var(--svg-emerald)', 'var(--svg-soft-emerald)')}
      ${arrow(529, 152, 529, 174, 'var(--svg-blue)', false, 'arr-blue')}
      ${box(392, 176, 274, 48, '2. 計算其餘框與它的 IoU', '框比框，不需要真實框 GT', 'var(--svg-blue)', 'var(--svg-soft-blue)')}
      ${arrow(529, 224, 529, 246, 'var(--svg-rose)', false, 'arr-rose')}
      ${box(392, 248, 274, 48, '3. 移除 IoU > 門檻（如 0.5）者', '對剩餘清單重複（可能屬其他物件）', 'var(--svg-rose)', 'var(--svg-soft-rose)')}
      <text x="529" y="324" text-anchor="middle" font-size="12" font-weight="700" fill="var(--svg-amber)">門檻調高 → 較難被刪 → 留較多框</text>
    `,
    '可在互動模擬器中拖動方框與門檻，即時觀察 IoU 與 NMS 變化'
  ),

  pr_map_diagram: () => svgWrap(
    'Precision / Recall 取捨、PR 曲線與 AP / mAP',
    `
      ${box(28, 60, 330, 285, '', '', 'var(--svg-border)')}
      <text x="48" y="88" font-size="14" font-weight="700" fill="var(--svg-blue)">TP / FP / FN 與雙指標</text>
      ${box(48, 106, 290, 56, 'Precision = TP / (TP + FP)', '模型框出來的裡面，有多少是真的？', 'var(--svg-blue)', 'var(--svg-soft-blue)')}
      ${box(48, 174, 290, 56, 'Recall = TP / (TP + FN)', '所有真實物件裡，有多少被找到？', 'var(--svg-teal)', 'var(--svg-soft-teal)')}
      ${box(48, 244, 290, 82, '調低信心門檻效應', '更多框輸出 → Recall ↑，誤框增加 → Precision ↓\n若僅 FP 增加 (TP/FN 不變)：Precision ↓、Recall 不變', 'var(--svg-amber)', 'var(--svg-soft-amber)')}

      ${box(378, 60, 314, 285, '', '', 'var(--svg-border)')}
      <text x="398" y="88" font-size="14" font-weight="700" fill="var(--svg-indigo)">PR 曲線下面積 = AP</text>
      <line x1="422" y1="278" x2="660" y2="278" stroke="var(--svg-text)" stroke-width="2" />
      <line x1="422" y1="115" x2="422" y2="278" stroke="var(--svg-text)" stroke-width="2" />
      <path d="M 422 135 Q 520 138 560 175 T 645 262 L 645 278 L 422 278 Z" fill="var(--svg-soft-indigo)" stroke="var(--svg-indigo)" stroke-width="2.5" />
      <text x="518" y="220" text-anchor="middle" font-size="14" font-weight="700" fill="var(--svg-indigo)">面積 = AP</text>
      <text x="540" y="298" text-anchor="middle" font-size="12" fill="var(--svg-muted)">Recall（高門檻在左 → 低門檻在右）</text>
      <text x="404" y="195" text-anchor="middle" font-size="12" fill="var(--svg-muted)" transform="rotate(-90 404 195)">Precision</text>
      <text x="535" y="326" text-anchor="middle" font-size="12.5" font-weight="700" fill="var(--svg-text)">mAP = 所有類別 AP 的平均值</text>
    `,
    '物件偵測沒有 TN（背景框無限多）；同真實框重複預測的高分次框算 FP'
  ),

  rcnn_pipeline: () => svgWrap(
    'R-CNN 四大步驟與核心痛點（2000 次重複運算）',
    `
      ${box(24, 96, 118, 110, '輸入影像', '一張原始照片', 'var(--svg-border)')}
      ${arrow(142, 151, 166, 151)}
      ${box(168, 86, 134, 130, '1. 產生候選區', 'Selective Search\n約 2000 個區域\n(縮放 227×227)', 'var(--svg-amber)', 'var(--svg-soft-amber)')}
      ${arrow(302, 151, 326, 151)}
      ${box(328, 86, 122, 130, '2. CNN 抽特徵', '每個區域各跑\n一次 CNN！\n(大量重複計算)', 'var(--svg-rose)', 'var(--svg-soft-rose)')}
      ${arrow(450, 151, 474, 151)}
      ${box(476, 72, 214, 72, '3. 各類獨立 SVM', '只收真實框為正樣本分類', 'var(--svg-blue)', 'var(--svg-soft-blue)')}
      ${box(476, 164, 214, 76, '4. 邊界框線性回歸器', '輸出 4 個相對調整量\n(平移 Δx,Δy ＋ 縮放 Δw,Δh)', 'var(--svg-teal)', 'var(--svg-soft-teal)')}
      ${arrow(450, 130, 474, 108)}
      ${arrow(450, 170, 474, 202)}

      ${box(24, 260, 666, 86, '為什麼回歸器預測「調整量」而非新座標？ & R-CNN 瓶頸', 'CNN 只看見剪下來的小框，不知道原圖絕對座標；且 2000 次重跑 CNN ＋ 三階段分離訓練 ＋ 硬碟爆滿 → 催生 Fast R-CNN', 'var(--svg-rose)', 'var(--svg-soft-rose)')}
    `,
    '口訣：Selective Search (2k) → 縮放進 CNN (×2000) → SVM 分類 → 回歸微調'
  ),

  fast_rcnn_roipool: () => svgWrap(
    'Fast R-CNN：整張圖只過一次 CNN ＋ RoI Pooling 統一尺寸',
    `
      ${box(24, 82, 110, 95, '輸入影像', '整張圖送入', 'var(--svg-border)')}
      ${arrow(134, 130, 162, 130, 'var(--svg-emerald)', false, 'arr-emerald')}
      ${box(164, 76, 146, 108, '共用 CNN', '整張圖只算 1 次\n產生共用特徵圖', 'var(--svg-emerald)', 'var(--svg-soft-emerald)')}
      ${arrow(310, 130, 342, 130)}
      ${box(344, 76, 148, 108, 'RoI Pooling', '不同長寬 RoI 切\n7×7 格取 Max\n輸出固定 7×7', 'var(--svg-blue)', 'var(--svg-soft-blue)')}
      ${arrow(492, 115, 524, 96)}
      ${arrow(492, 145, 524, 164)}
      ${box(526, 66, 166, 56, 'Softmax 分類', '取代 SVM 聯合訓練', 'var(--svg-indigo)', 'var(--svg-soft-indigo)')}
      ${box(526, 138, 166, 56, 'BBox 回歸頭', 'Multi-task 同步優化', 'var(--svg-teal)', 'var(--svg-soft-teal)')}

      ${box(24, 224, 240, 74, 'Selective Search（外部）', '依然在 CPU 慢慢剪 ~2 秒\n座標直接投影到共用特徵圖上', 'var(--svg-amber)', 'var(--svg-soft-amber)')}
      ${arrow(264, 260, 418, 260, 'var(--svg-amber)', true)}
      <line x1="418" y1="260" x2="418" y2="188" stroke="var(--svg-amber)" stroke-width="2.2" stroke-dasharray="6 4" marker-end="url(#arr)" />

      ${box(24, 314, 668, 46, '仍未解決的瓶頸：純推論快 100 倍，但 Selective Search 仍需 ~2 秒（總計 2.3 秒）→ 需要 RPN！', '', 'var(--svg-rose)', 'var(--svg-soft-rose)')}
    `,
    'RoI Pooling 注意伏筆：切格時做兩次四捨五入，Mask R-CNN 將升級為 RoIAlign'
  ),

  faster_rcnn_rpn: () => svgWrap(
    'Faster R-CNN：RPN 神經網路 + 9 個 Anchor（取代 Selective Search）',
    `
      ${box(24, 90, 136, 110, '共用 CNN 骨幹', '輸出共用特徵圖\n(如 60×40)', 'var(--svg-blue)', 'var(--svg-soft-blue)')}
      ${arrow(160, 145, 194, 145, 'var(--svg-blue)', false, 'arr-blue')}
      ${box(196, 72, 198, 148, 'RPN（只需 ~10ms）', '每個點放 9 個 Anchor\n(3 尺寸 × 3 長寬比)\n• 物件分支：9×2=18 通道\n• 位移分支：9×4=36 通道', 'var(--svg-indigo)', 'var(--svg-soft-indigo)')}
      ${arrow(394, 145, 428, 145)}
      ${box(430, 90, 118, 110, 'NMS 篩選', '保留前 ~300\n高品質候選框', 'var(--svg-amber)', 'var(--svg-soft-amber)')}
      ${arrow(548, 145, 574, 145)}
      ${box(576, 82, 118, 126, 'Fast R-CNN 頭', 'RoI Pooling\n→ 細分類＋修框', 'var(--svg-emerald)', 'var(--svg-soft-emerald)')}
      <path d="M 92 200 L 92 262 L 635 262 L 635 212" fill="none" stroke="var(--svg-blue)" stroke-width="2" stroke-dasharray="6 4" marker-end="url(#arr-blue)" />
      <text x="360" y="252" text-anchor="middle" font-size="12" font-weight="700" fill="var(--svg-blue)">共用同一張骨幹特徵圖（Two-Stage 完全端到端加速）</text>
      ${box(24, 290, 670, 62, 'RPN 只判斷「有沒有物件（前景/背景）」，不判斷具體類別！', '具體是什麼類別（狗/貓/車）交給後面 Fast R-CNN 偵測頭判斷。', 'var(--svg-border)')}
    `,
    '候選區時間從 2 秒縮短為 10 毫秒，Two-Stage 終極完成體'
  ),

  yolo_v1_grid: () => svgWrap(
    'YOLO v1 One-Stage：7×7 網格與 S × S × (B × 5 + C) 輸出張量',
    `
      ${box(28, 66, 200, 200, '', '', 'var(--svg-border)')}
      <text x="128" y="88" text-anchor="middle" font-size="13" font-weight="700" fill="var(--svg-blue)">1. 切成 S × S = 7 × 7 格</text>
      <g stroke="var(--svg-border)" stroke-width="1">
        ${Array.from({length: 6}, (_, i) => `<line x1="${58 + (i+1)*20}" y1="104" x2="${58 + (i+1)*20}" y2="244" />`).join('')}
        ${Array.from({length: 6}, (_, i) => `<line x1="58" y1="${104 + (i+1)*20}" x2="198" y2="${104 + (i+1)*20}" />`).join('')}
      </g>
      <rect x="58" y="104" width="140" height="140" fill="none" stroke="var(--svg-text)" stroke-width="1.5" />
      <rect x="118" y="164" width="20" height="20" fill="var(--svg-amber)" opacity="0.65" />
      <circle cx="128" cy="174" r="4" fill="var(--svg-rose)" />
      <rect x="92" y="136" width="72" height="76" fill="none" stroke="var(--svg-rose)" stroke-width="2" />
      <text x="128" y="259" text-anchor="middle" font-size="11.5" fill="var(--svg-rose)">紅點（物件中心）落哪格就由該格負責</text>

      ${arrow(235, 166, 268, 166, 'var(--svg-blue)', false, 'arr-blue')}

      ${box(274, 66, 418, 200, '', '', 'var(--svg-border)')}
      <text x="483" y="92" text-anchor="middle" font-size="14" font-weight="700" fill="var(--svg-indigo)">2. 每格輸出 B×5 + C 維（VOC: 7×7×30）</text>
      ${box(294, 112, 116, 86, 'Box 1 (5 數值)', 'x, y, w, h\nConfidence', 'var(--svg-blue)', 'var(--svg-soft-blue)')}
      ${box(422, 112, 116, 86, 'Box 2 (5 數值)', 'x, y, w, h\nConfidence', 'var(--svg-blue)', 'var(--svg-soft-blue)')}
      ${box(550, 112, 124, 86, '共用類別機率', 'C 個類別條件機率\nPr(Class | Object)', 'var(--svg-rose)', 'var(--svg-soft-rose)')}
      <text x="483" y="226" text-anchor="middle" font-size="13" font-weight="700" fill="var(--svg-text)">Class Score = Confidence × Pr(Class | Object)</text>
      <text x="483" y="248" text-anchor="middle" font-size="11.5" fill="var(--svg-rose)">痛點：一格只有 1 組類別機率＋僅 2 框 → 密集小物件易漏抓！</text>

      ${box(28, 282, 664, 72, '網路流程：448×448×3 → 24 Conv → 2 FC → Reshape 成 7×7×30 → 門檻過濾 → NMS', '單次前向傳遞速度飆到 45 FPS，背景誤判少，但定位較粗', 'var(--svg-emerald)', 'var(--svg-soft-emerald)')}
    `,
    '輸出公式：S × S × (B × 5 + C)，VOC 中 S=7, B=2, C=20 → 7×7×30'
  ),

  yolo_v1_loss: () => svgWrap(
    'YOLO v1 訓練分配與三大 Loss 計算對象',
    `
      ${box(24, 62, 205, 210, '有物件中心落入的 Cell', '負責框（與 GT IoU 較高）\n✓ Localization Loss\n✓ Confidence (目標 = IoU)\n✓ Classification (Cell 計)', 'var(--svg-emerald)', 'var(--svg-soft-emerald)')}
      ${box(254, 62, 215, 210, '同 Cell 的另一個預測框', '沒被選上負責該物件：\n✗ 不算 Localization Loss\n✓ Confidence (目標 = 0)\n(Classification 同 Cell 計)', 'var(--svg-amber)', 'var(--svg-soft-amber)')}
      ${box(494, 62, 202, 210, '沒有物件的 48 個空 Cell', '不負責任何物體：\n✗ 不算 Localization Loss\n✓ Confidence (目標 = 0)\n✗ 不算 Classification', 'var(--svg-border)', 'var(--svg-card)')}

      ${box(24, 290, 672, 66, '三大 Loss 總和 = Localization Loss + Confidence Loss + Classification Loss', 'Confidence 目標對負責框是「IoU」而非死板的 1；無物體格子只把信心度壓向 0', 'var(--svg-blue)', 'var(--svg-soft-blue)')}
    `,
    '關鍵考點：只有「負責框」學座標；所有框都要學 Confidence；有物件的 Cell 才學類別'
  ),

  ssd_multiscale: () => svgWrap(
    'SSD：多尺度特徵圖 + Default Boxes（無深淺融合）',
    `
      ${box(24, 88, 130, 128, 'VGG16 骨幹', '基礎特徵擷取', 'var(--svg-blue)', 'var(--svg-soft-blue)')}
      ${arrow(154, 152, 180, 152)}
      ${box(182, 70, 122, 164, '淺層大特徵圖', '如 38×38 / 8×8\n格子密＋小框\n→ 抓小貓（小物）', 'var(--svg-teal)', 'var(--svg-soft-teal)')}
      ${arrow(304, 152, 330, 152)}
      ${box(332, 92, 114, 120, '中層特徵圖', '如 10×10 / 5×5\n多長寬比\n1:1, 2:1, 1:2', 'var(--svg-indigo)', 'var(--svg-soft-indigo)')}
      ${arrow(446, 152, 472, 152)}
      ${box(474, 110, 102, 84, '深層小特徵圖', '如 4×4 / 1×1\n大 Default Box\n→ 抓大狗', 'var(--svg-purple)', 'var(--svg-soft-purple)')}
      ${arrow(576, 152, 602, 152)}
      ${box(604, 96, 92, 112, '合併 NMS', '過濾重疊', 'var(--svg-amber)', 'var(--svg-soft-amber)')}

      ${arrow(243, 70, 243, 48, 'var(--svg-teal)', false, 'arr')}
      ${arrow(389, 92, 389, 48, 'var(--svg-indigo)', false, 'arr')}
      ${arrow(525, 110, 525, 48, 'var(--svg-purple)', false, 'arr')}

      ${box(24, 256, 672, 98, 'SSD vs YOLO v1 三大差異 & 限制', '• 每個 Default Box 各自一組類別機率（背景直接列為一類，免獨立 Confidence）\n• 預測相對於固定 Default Box 的偏移量 (dx, dy, dw, dh)；Hard Negative Mining 維持正負 1:3\n• 限制：負責小物件的淺層 (conv4_3) 語意不足，抓小物體仍不理想 → 催生 YOLOv3 / FPN', 'var(--svg-rose)', 'var(--svg-soft-rose)')}
    `,
    '各層特徵圖「各自直接輸出預測」，深層語意沒有回頭幫助淺層'
  ),

  yolov3_fpn: () => svgWrap(
    'YOLOv3：類 FPN 多尺度串接融合 + k-means Anchor + Multi-Label',
    `
      ${box(24, 68, 180, 74, 'Darknet-53 淺層', '52×52 高解析度空間細節', 'var(--svg-teal)', 'var(--svg-soft-teal)')}
      ${box(24, 156, 180, 74, 'Darknet-53 中層', '26×26 中尺度特徵', 'var(--svg-blue)', 'var(--svg-soft-blue)')}
      ${box(24, 244, 180, 74, 'Darknet-53 深層', '13×13 豐富語意資訊', 'var(--svg-indigo)', 'var(--svg-soft-indigo)')}

      ${arrow(204, 281, 276, 281, 'var(--svg-indigo)', false, 'arr-blue')}
      ${box(278, 244, 176, 74, '13×13 預測大物件', '最大 3 個 Anchor\n(116,90) 等', 'var(--svg-indigo)', 'var(--svg-soft-indigo)')}

      <path d="M 240 281 L 240 193 L 274 193" fill="none" stroke="var(--svg-rose)" stroke-width="2.2" marker-end="url(#arr-rose)" />
      <text x="234" y="238" text-anchor="end" font-size="11" font-weight="700" fill="var(--svg-rose)">上採樣＋串接</text>
      ${arrow(204, 193, 276, 193)}
      ${box(278, 156, 176, 74, '26×26 預測中物件', '中等 3 個 Anchor', 'var(--svg-blue)', 'var(--svg-soft-blue)')}

      <path d="M 240 193 L 240 105 L 274 105" fill="none" stroke="var(--svg-rose)" stroke-width="2.2" marker-end="url(#arr-rose)" />
      ${arrow(204, 105, 276, 105)}
      ${box(278, 68, 176, 74, '52×52 預測小物件', '最小 3 個 Anchor\n既有高解析又有深層語意！', 'var(--svg-teal)', 'var(--svg-soft-teal)')}

      ${box(476, 68, 218, 250, 'YOLOv3 四大升級重點', '1. 類 FPN 上採樣串接融合\n   (解決淺層語意不足)\n\n2. Darknet-53 殘差骨幹\n\n3. k-means 聚類 9 個 Anchor\n   (3 尺度各分 3 個)\n\n4. 每個 Anchor 各自預測類別\n   ＋ 獨立 Sigmoid 多標籤', 'var(--svg-emerald)', 'var(--svg-soft-emerald)')}
    `,
    '注意：原始 FPN 是逐元素「相加」；YOLOv3 改為通道「串接」融合'
  ),

  efficientdet_bifpn: () => svgWrap(
    'EfficientDet：EfficientNet + 雙向加權 BiFPN + Compound Scaling',
    `
      ${box(24, 72, 146, 200, 'EfficientNet\n骨幹 (P3–P7)', '輸出 5 種解析度\nP3 (1/8) ~ P7 (1/128)', 'var(--svg-blue)', 'var(--svg-soft-blue)')}
      ${arrow(170, 172, 202, 172)}
      ${box(204, 62, 278, 220, '', '', 'var(--svg-teal)', 'var(--svg-soft-teal)')}
      <text x="343" y="88" text-anchor="middle" font-size="14" font-weight="700" fill="var(--svg-teal)">BiFPN（重複堆疊 N 層）</text>
      <circle cx="250" cy="126" r="14" fill="var(--svg-card)" stroke="var(--svg-teal)" stroke-width="2" />
      <circle cx="250" cy="176" r="14" fill="var(--svg-card)" stroke="var(--svg-teal)" stroke-width="2" />
      <circle cx="250" cy="226" r="14" fill="var(--svg-card)" stroke="var(--svg-teal)" stroke-width="2" />
      <circle cx="343" cy="150" r="14" fill="var(--svg-card)" stroke="var(--svg-blue)" stroke-width="2" />
      <circle cx="343" cy="200" r="14" fill="var(--svg-card)" stroke="var(--svg-blue)" stroke-width="2" />
      <circle cx="436" cy="126" r="14" fill="var(--svg-card)" stroke="var(--svg-emerald)" stroke-width="2" />
      <circle cx="436" cy="176" r="14" fill="var(--svg-card)" stroke="var(--svg-emerald)" stroke-width="2" />
      <circle cx="436" cy="226" r="14" fill="var(--svg-card)" stroke="var(--svg-emerald)" stroke-width="2" />
      ${arrow(264, 126, 420, 126, 'var(--svg-amber)', true)}
      ${arrow(264, 226, 420, 226, 'var(--svg-amber)', true)}
      ${arrow(264, 176, 327, 150)}
      ${arrow(357, 150, 420, 176)}
      ${arrow(357, 200, 420, 226)}
      <text x="343" y="264" text-anchor="middle" font-size="11.5" font-weight="700" fill="var(--svg-text)">雙向流動 ＋ 同層跳接 ＋ 可學習權重 wᵢ 相加</text>

      ${arrow(482, 172, 514, 172)}
      ${box(516, 72, 178, 92, 'Class Pred. Head', 'Depthwise Sep. Conv\n預測每個 Anchor 類別', 'var(--svg-indigo)', 'var(--svg-soft-indigo)')}
      ${box(516, 180, 178, 92, 'Box Reg. Head', 'Depthwise Sep. Conv\n預測 4 個座標偏移量', 'var(--svg-purple)', 'var(--svg-soft-purple)')}

      ${box(24, 296, 670, 58, '⚠ GPU 實務陷阱：Depthwise 卷積記憶體搬運多 ＋ BiFPN 小型步驟依序啟動開銷 → FLOPs 低不代表 GPU 速度等比例快', '', 'var(--svg-rose)', 'var(--svg-soft-rose)')}
    `,
    '單一 Compound Scaling 係數 φ (D0~D7) 同步縮放解析度、骨幹、BiFPN 與預測網'
  ),

  vit_architecture: () => svgWrap(
    'Vision Transformer (ViT)：切 Patch → 線性投影 → Encoder 全域互動',
    `
      ${box(24, 88, 120, 120, '輸入影像', '224×224×3\n切 16×16 塊\n共 196 個 Patch', 'var(--svg-blue)', 'var(--svg-soft-blue)')}
      ${arrow(144, 148, 170, 148)}
      ${box(172, 76, 142, 144, 'Linear Projection', '每個 Patch 攤平\n(768維) 投影成\nPatch Embedding\n＋ 位置嵌入 + [CLS]', 'var(--svg-purple)', 'var(--svg-soft-purple)')}
      ${arrow(314, 148, 340, 148)}
      ${box(342, 66, 194, 164, 'Transformer Encoder', 'Norm → Multi-Head\nSelf-Attention → +\nNorm → MLP → +\n(從第 1 層即全圖視野!)', 'var(--svg-indigo)', 'var(--svg-soft-indigo)')}
      ${arrow(536, 148, 562, 148)}
      ${box(564, 96, 130, 104, 'MLP Head', '只取 [class] token\n輸出最終分類', 'var(--svg-emerald)', 'var(--svg-soft-emerald)')}

      ${box(24, 258, 326, 94, 'ViT vs CNN 感受野', 'CNN 3×3 卷積需疊很深才看全圖；\nViT Self-Attention 第 1 層就讓任意兩 Patch 直接互動', 'var(--svg-teal)', 'var(--svg-soft-teal)')}
      ${box(368, 258, 326, 94, '為什麼 ViT 更需要海量資料？', 'CNN 天生內建「局部性」與「平移不變性」先驗假設；\nViT 無此假設，須靠大資料 (如 ImageNet-21k) 學回來', 'var(--svg-amber)', 'var(--svg-soft-amber)')}
    `,
    '影像切塊視為詞彙序列（Tokens），打破 CNN 局部視野限制'
  ),

  detr_set_prediction: () => svgWrap(
    'DETR：集合預測（Set Prediction）+ 100 個 Object Queries + 匈牙利配對',
    `
      ${box(24, 86, 126, 114, 'CNN 骨幹', '輸出特徵圖\n(1/32 尺寸)\n+ 2D 正弦位置編碼', 'var(--svg-blue)', 'var(--svg-soft-blue)')}
      ${arrow(150, 143, 176, 143)}
      ${box(178, 86, 132, 114, 'Transformer\nEncoder', '全圖特徵之間\nSelf-Attention', 'var(--svg-indigo)', 'var(--svg-soft-indigo)')}
      ${arrow(310, 143, 336, 143)}
      ${box(338, 66, 186, 154, 'Transformer Decoder', '100 個 Object Queries\n• Self-Attn：彼此協調分工\n• Cross-Attn：去特徵圖找物體', 'var(--svg-purple)', 'var(--svg-soft-purple)')}
      ${arrow(524, 143, 550, 143)}
      ${box(552, 76, 142, 134, 'FFN 平行輸出', '直接輸出 100 組\n(類別 + 框) 集合\n多餘輸出 no object\n→ 免 NMS！', 'var(--svg-emerald)', 'var(--svg-soft-emerald)')}

      ${box(24, 246, 326, 106, '優點：3 大突破', '1. 端到端訓練（免 NMS 後處理）\n2. 不依賴 Anchor 設計\n3. 全域注意力（大物體強）', 'var(--svg-teal)', 'var(--svg-soft-teal)')}
      ${box(368, 246, 326, 106, '缺點：收斂慢（~500 epochs）與小物件弱', '匈牙利演算法一對一配對（正樣本稀疏・初期不穩）\n＋ Attention 初期分散 ＋ 僅用 1/32 低解析度特徵', 'var(--svg-rose)', 'var(--svg-soft-rose)')}
    `,
    '匈牙利演算法（Hungarian Algorithm）只在訓練時計算 Loss 前用於找出全域最低成本一對一配對'
  ),

  encoder_decoder_seg: () => svgWrap(
    '語意分割 Encoder–Decoder 架構：先降採樣取語意、再升採樣還原像素',
    `
      ${box(24, 100, 106, 106, '輸入影像', 'H × W × 3', 'var(--svg-border)')}
      ${arrow(130, 153, 158, 153)}
      ${box(160, 74, 174, 158, 'Encoder（編碼器）', '沿用 VGG / ResNet 等\n\n空間長寬 ↓ 變小\n通道數 C ↑ 變多\n→ 擷取高層語意脈絡', 'var(--svg-blue)', 'var(--svg-soft-blue)')}
      ${arrow(334, 153, 362, 153)}
      ${box(364, 114, 72, 78, '瓶頸', '小尺寸\n高語意', 'var(--svg-purple)', 'var(--svg-soft-purple)')}
      ${arrow(436, 153, 464, 153)}
      ${box(466, 74, 174, 158, 'Decoder（解碼器）', '逐步升採樣放大\n\n空間長寬 ↑ 變大\n通道數 ↓ 降至 C 類\n→ 產生逐像素預測', 'var(--svg-teal)', 'var(--svg-soft-teal)')}
      ${arrow(640, 153, 662, 153)}
      ${box(664, 100, 42, 106, '輸出', 'H×W\n×C', 'var(--svg-emerald)', 'var(--svg-soft-emerald)')}

      ${box(24, 260, 672, 92, '為什麼不能全程維持 H×W 原圖大小？核心問題：細節流失怎麼辦？', '• 全程維持高解析度計算量過大；先降採樣才能有效看懂整體語意脈絡。\n• 降採樣遺失的邊界細節如何找回？→ FCN（相加 Skip）、U-Net（每層串接）、SegNet（Pooling 索引）！', 'var(--svg-amber)', 'var(--svg-soft-amber)')}
    `,
    '最終對每個像素的 C 維分數取 argmax，即得 H × W 類別標籤圖'
  ),

  fcn_transposed_conv: () => svgWrap(
    'FCN：全連接層改卷積 + 轉置卷積升採樣 + 相加 Skip Connection',
    `
      ${box(24, 68, 140, 96, 'Encoder 淺層', 'pool3 (1/8) / pool4\n保留位置與邊界細節', 'var(--svg-teal)', 'var(--svg-soft-teal)')}
      ${arrow(164, 116, 206, 116)}
      ${box(208, 68, 134, 96, '1×1 卷積', '把通道數調整為\n類別數 C', 'var(--svg-blue)', 'var(--svg-soft-blue)')}
      ${arrow(342, 116, 404, 140)}

      ${box(24, 184, 140, 90, '深層 conv7', '全連接層換成卷積\n(支援任意尺寸輸入)', 'var(--svg-indigo)', 'var(--svg-soft-indigo)')}
      ${arrow(164, 229, 206, 229)}
      ${box(208, 184, 134, 90, 'Transposed Conv', '一對多升採樣放大\n恢復空間大小', 'var(--svg-purple)', 'var(--svg-soft-purple)')}
      ${arrow(342, 229, 404, 180)}

      ${box(406, 118, 126, 92, '逐元素相加 (+)', 'FCN-16s / FCN-8s\n補回粗糙邊界細節', 'var(--svg-emerald)', 'var(--svg-soft-emerald)')}
      ${arrow(532, 164, 560, 164)}
      ${box(562, 118, 130, 92, 'One-hot 訓練', 'Cross-Entropy\n如貓=[0,1,0]', 'var(--svg-amber)', 'var(--svg-soft-amber)')}

      ${box(24, 294, 668, 64, '棋盤格效應 (Checkerboard Artifacts)：Kernel 不能被 Stride 整除 (如 k=3, s=2) 時重疊不均！', '解法：(1) 改能整除的 kernel（k=4, s=2）；(2) 先用 Nearest/Bilinear 固定規則放大，再接一般卷積（最常見）', 'var(--svg-rose)', 'var(--svg-soft-rose)')}
    `,
    '去除了全連接層限制，FCN 可接受任意解析度圖片；Skip Connection 採「逐元素相加」'
  ),

  unet_arch: () => svgWrap(
    'U-Net：對稱 U 形結構 ＋ 每一層通道「串接 (Concatenate)」',
    `
      ${box(40, 68, 116, 48, 'Enc 層 1 (高解析)', '', 'var(--svg-blue)', 'var(--svg-soft-blue)')}
      ${box(80, 136, 116, 48, 'Enc 層 2', '', 'var(--svg-blue)', 'var(--svg-soft-blue)')}
      ${box(120, 204, 116, 48, 'Enc 層 3', '', 'var(--svg-blue)', 'var(--svg-soft-blue)')}
      ${box(296, 266, 128, 44, 'Bottleneck 底部', '', 'var(--svg-purple)', 'var(--svg-soft-purple)')}
      ${box(484, 204, 116, 48, 'Dec 層 3 + 2×Conv', '', 'var(--svg-teal)', 'var(--svg-soft-teal)')}
      ${box(524, 136, 116, 48, 'Dec 層 2 + 2×Conv', '', 'var(--svg-teal)', 'var(--svg-soft-teal)')}
      ${box(564, 68, 116, 48, 'Dec 層 1 → 輸出', '', 'var(--svg-emerald)', 'var(--svg-soft-emerald)')}

      ${arrow(98, 116, 118, 136)}
      ${arrow(138, 184, 158, 204)}
      ${arrow(198, 252, 296, 286)}
      ${arrow(424, 286, 514, 252)}
      ${arrow(542, 204, 562, 184)}
      ${arrow(582, 136, 602, 116)}

      ${arrow(156, 92, 562, 92, 'var(--svg-amber)', false, 'arr')}
      ${arrow(196, 160, 522, 160, 'var(--svg-amber)', false, 'arr')}
      ${arrow(236, 228, 482, 228, 'var(--svg-amber)', false, 'arr')}
      <text x="360" y="84" text-anchor="middle" font-size="12.5" font-weight="700" fill="var(--svg-amber)">每一層橫向 Skip Connection：通道串接 (Concatenate)</text>

      ${box(24, 322, 672, 42, '優點：完整保留細節、分割極精細（還用在 Diffusion）｜ 代價：需暫存每層 Encoder 特徵圖＋串接增倍通道 → 吃記憶體', '', 'var(--svg-rose)', 'var(--svg-soft-rose)')}
    `,
    'vs FCN：FCN 2 條 Skip 相加且 Decoder 無卷積；U-Net 每層串接＋對稱兩層 3×3 卷積'
  ),

  segnet_unpooling: () => svgWrap(
    'SegNet：只記 Max Pooling 位置索引 → Unpooling 補 0 ＋ 卷積填補',
    `
      ${box(24, 72, 160, 148, 'Encoder (VGG16)', '2×2 Max Pooling 時\n除了取最大值，還\n記錄「原本座位」\n(Pooling Index)', 'var(--svg-blue)', 'var(--svg-soft-blue)')}
      <path d="M 184 110 L 420 110" stroke="var(--svg-amber)" stroke-width="2.5" stroke-dasharray="6 4" marker-end="url(#arr)" />
      <text x="302" y="100" text-anchor="middle" font-size="12.5" font-weight="700" fill="var(--svg-amber)">只傳位置索引（不存整張特徵圖 → 超省記憶體）</text>

      ${arrow(184, 184, 240, 184)}
      ${box(242, 152, 134, 68, '極低解析度圖', '語意瓶頸', 'var(--svg-purple)', 'var(--svg-soft-purple)')}
      ${arrow(376, 184, 418, 184)}

      ${box(420, 72, 138, 148, 'Unpooling', '依索引放回最大值\n其餘 3 格補 0\n→ 特徵圖極稀疏！', 'var(--svg-teal)', 'var(--svg-soft-teal)')}
      ${arrow(558, 146, 582, 146)}
      ${box(584, 72, 112, 148, '卷積層填滿', '把補 0 空白\n填補整合特徵\n→ Softmax', 'var(--svg-emerald)', 'var(--svg-soft-emerald)')}

      ${box(24, 246, 672, 108, '考題重點（vs U-Net）：為什麼省記憶體？為什麼 Unpooling 後還要接卷積？', '1. 省記憶體：U-Net 需保留整張特徵圖；SegNet 每 2×2 區塊只傳 2-bit 位置索引，適合自駕車等邊緣裝置。\n2. 代價：只傳「位置」沒傳完整「特徵內容」，精細邊界細節通常不如 U-Net。\n3. Unpooling 後必須接卷積：因為 Unpooling 產生的特徵圖非常稀疏（多數為 0），需要卷積產生並整合該處特徵。', 'var(--svg-border)')}
    `,
    'Unpooling 本身沒有可學習參數，可學習的部分在後面的卷積層'
  ),

  roialign_bilinear: () => svgWrap(
    'Mask R-CNN 與 RoIAlign：保留小數 + 雙線性內插消除位置偏移',
    `
      ${box(24, 68, 290, 128, 'RoIPool（Fast R-CNN）的問題', '做了「兩次四捨五入」：\n1. RoI 投影至特徵圖時取整\n2. 劃分格子時再取整\n→ 位置偏移，像素級 Mask 會歪掉！', 'var(--svg-rose)', 'var(--svg-soft-rose)')}
      ${arrow(314, 132, 356, 132, 'var(--svg-emerald)', false, 'arr-emerald')}
      ${box(358, 68, 336, 128, 'RoIAlign（Mask R-CNN）解法', '1. 保留小數座標、完全不四捨五入\n2. 劃分固定格子（如 3×3）\n3. 格內採樣點用 Bilinear Interpolation 內插\n4. 各格彙整（Max/Avg）成固定輸出', 'var(--svg-emerald)', 'var(--svg-soft-emerald)')}

      ${box(24, 216, 670, 138, '', '', 'var(--svg-border)')}
      <text x="44" y="242" font-size="13.5" font-weight="700" fill="var(--svg-blue)">雙線性內插直覺（距離越近，權重越大）</text>
      <circle cx="110" cy="272" r="6" fill="var(--svg-text)" /><text x="90" y="264" font-size="11.5" fill="var(--svg-muted)">0.1</text>
      <circle cx="220" cy="272" r="6" fill="var(--svg-text)" /><text x="230" y="264" font-size="11.5" fill="var(--svg-muted)">0.2</text>
      <circle cx="110" cy="332" r="6" fill="var(--svg-text)" /><text x="90" y="338" font-size="11.5" fill="var(--svg-muted)">1.0</text>
      <circle cx="220" cy="332" r="6" fill="var(--svg-text)" /><text x="230" y="338" font-size="11.5" fill="var(--svg-muted)">0.7</text>
      <line x1="110" y1="272" x2="220" y2="272" stroke="var(--svg-muted)" stroke-dasharray="4 3" />
      <line x1="110" y1="332" x2="220" y2="332" stroke="var(--svg-muted)" stroke-dasharray="4 3" />
      <line x1="158" y1="272" x2="158" y2="332" stroke="var(--svg-blue)" stroke-dasharray="4 3" />
      <circle cx="158" cy="304" r="7" fill="var(--svg-emerald)" />
      <text x="172" y="308" font-size="12" font-weight="700" fill="var(--svg-emerald)">P ≈ 0.51</text>
      <text x="300" y="280" font-size="12.5" fill="var(--svg-text)">① 上排水平內插 → A = 0.56×0.1 + 0.44×0.2 = 0.144</text>
      <text x="300" y="304" font-size="12.5" fill="var(--svg-text)">② 下排水平內插 → B = 0.56×1.0 + 0.44×0.7 = 0.868</text>
      <text x="300" y="328" font-size="12.5" font-weight="700" fill="var(--svg-emerald)">③ 上下內插 → P = 0.49×0.144 + 0.51×0.868 ≈ 0.51</text>
    `,
    'Mask R-CNN = Faster R-CNN + 平行 Mask 分支 + RoIAlign（實例分割代表）'
  ),

  seg_metrics_venn: () => svgWrap(
    '分割指標：Pixel Accuracy vs IoU / mIoU vs Dice Coefficient',
    `
      ${box(24, 64, 210, 174, 'Pixel Accuracy', '正確像素 / 總像素\n\n⚠ 盲點：背景 95% 時\n全猜背景也拿 95%\n對小物體極不敏感', 'var(--svg-rose)', 'var(--svg-soft-rose)')}
      ${box(254, 64, 212, 174, 'IoU & mIoU', 'IoU = TP / (TP+FP+FN)\n不看大量背景 (TN)\n\nmIoU = 各類 IoU 等權平均\n(各類權重相同!)', 'var(--svg-blue)', 'var(--svg-soft-blue)')}
      ${box(486, 64, 210, 174, 'Dice (F1)', 'Dice = 2TP / (2TP+FP+FN)\n著重前景重疊、不看 TN\n\n小病灶常用 Dice Loss\n避免被背景淹沒', 'var(--svg-teal)', 'var(--svg-soft-teal)')}

      ${box(24, 256, 672, 98, '必考換算與大小關係：Dice = 2 × IoU / (1 + IoU)', '• 同一組預測下（0 < IoU < 1），Dice 恆大於 IoU！（因為把重疊交集算了兩次）\n• 題庫算例：若前景 IoU = 0.5 → Dice = 2(0.5) / (1 + 0.5) = 2/3 ≈ 0.667 > 0.5\n• 5×5 網格例：實際 13、預測 8、交集 8、聯集 13 → Acc=20/25=0.8、IoU=8/13≈0.615、Dice=16/21≈0.762', 'var(--svg-amber)', 'var(--svg-soft-amber)')}
    `,
    '比較不同模型時，Dice 與 IoU 單調遞增、排名一致性完全相同'
  ),

  ae_bottleneck: () => svgWrap(
    'Autoencoder (AE)：瓶頸層壓縮與重建學習（非監督）',
    `
      ${box(24, 92, 114, 114, '輸入影像 X', '如 28×28\n(784 維)', 'var(--svg-border)')}
      ${arrow(138, 149, 168, 149)}
      ${box(170, 92, 126, 114, 'Encoder', '卷積逐步縮小\n善用相關特徵壓縮', 'var(--svg-blue)', 'var(--svg-soft-blue)')}
      ${arrow(296, 149, 326, 149)}
      ${box(328, 112, 74, 74, 'Bottleneck', '32 維\n(~4.1%)', 'var(--svg-amber)', 'var(--svg-soft-amber)')}
      ${arrow(402, 149, 432, 149)}
      ${box(434, 92, 126, 114, 'Decoder', '上採樣逐步放大', 'var(--svg-teal)', 'var(--svg-soft-teal)')}
      ${arrow(560, 149, 590, 149)}
      ${box(592, 92, 104, 114, '重建 X̂', '維度必同 X\n算 MSE/BCE', 'var(--svg-emerald)', 'var(--svg-soft-emerald)')}

      ${box(24, 238, 326, 116, '瓶頸層維度設錯的後果', '• 過大：直接複製輸入，學不到精簡特徵\n• 過小：資訊量不足，重建誤差大、細節流失', 'var(--svg-purple)', 'var(--svg-soft-purple)')}
      ${box(368, 238, 328, 116, '應用與根本限制', '• 去雜訊/修補（壞輸入→好原圖）、檢索、良品異常偵測\n• 限制：有損壓縮、資料特定、空間不連續無法生新圖', 'var(--svg-rose)', 'var(--svg-soft-rose)')}
    `,
    'Target 即輸入本身故屬非監督學習；若用 BCE Loss 須先將像素正規化至 [0, 1]'
  ),

  vae_reparam: () => svgWrap(
    'VAE：壓成機率分布 (μ, σ) ＋ 重參數化技巧 ＋ 雙損失拔河',
    `
      ${box(24, 72, 134, 120, 'Encoder', '輸出兩個向量：\n• 平均 μ (中心)\n• 標準差 σ (範圍)', 'var(--svg-blue)', 'var(--svg-soft-blue)')}
      ${arrow(158, 108, 196, 108)}
      ${arrow(158, 158, 196, 158)}
      ${box(198, 72, 186, 120, '重參數化技巧', 'z = μ + σ ⊙ ε\nε ~ N(0, I) 外部雜訊\n(讓梯度能回傳 μ 和 σ!)', 'var(--svg-amber)', 'var(--svg-soft-amber)')}
      ${arrow(384, 132, 414, 132)}
      ${box(416, 72, 130, 120, 'Decoder', '從區域抽樣 z\n還原影像', 'var(--svg-teal)', 'var(--svg-soft-teal)')}
      ${arrow(546, 132, 574, 132)}
      ${box(576, 86, 118, 92, '生成偏模糊', '範圍重疊＋MSE\n取平均疊影', 'var(--svg-rose)', 'var(--svg-soft-rose)')}

      ${box(24, 214, 330, 140, '損失函數的拔河（Loss = Recon + KL）', '← Reconstruction Loss：希望重建超像，把 σ 壓向 0（退回 AE）\n→ KL Divergence：拉向標準常態 N(0,1)，空間緊密消斷層', 'var(--svg-purple)', 'var(--svg-soft-purple)')}
      ${box(370, 214, 324, 140, '為何重參數化能反向傳播？', '直接抽樣沒有算式，算不出「μ 改一點 loss 變多少」。\n把隨機性踢給外部 ε 並固定住后，z 成為 μ、σ 的可微算式！', 'var(--svg-emerald)', 'var(--svg-soft-emerald)')}
    `,
    '訓練完成後生成新圖：不需經過 Encoder，直接從標準常態抽 z 送進 Decoder'
  ),

  gan_duel: () => svgWrap(
    'GAN 架構：偽鈔製造者 (Generator) vs 鑑定專家 (Discriminator)',
    `
      ${box(24, 110, 116, 94, '隨機雜訊 z', '標準常態或\n均勻分布', 'var(--svg-border)')}
      ${arrow(140, 157, 174, 157)}
      ${box(176, 100, 144, 114, 'Generator (G)', '偽鈔製造者\n生成假樣本 G(z)', 'var(--svg-blue)', 'var(--svg-soft-blue)')}
      ${arrow(320, 157, 360, 157)}
      ${box(362, 122, 108, 70, '假樣本 G(z)', '標籤 = 0 (假)', 'var(--svg-rose)', 'var(--svg-soft-rose)')}

      ${box(362, 46, 108, 60, '真樣本 x', '標籤 = 1 (真)', 'var(--svg-emerald)', 'var(--svg-soft-emerald)')}
      ${arrow(470, 76, 518, 122)}
      ${arrow(470, 157, 518, 142)}

      ${box(520, 82, 174, 126, 'Discriminator (D)', '鑑定專家（二元 BCE）\n輸出「為真的機率」\n0 ~ 1', 'var(--svg-purple)', 'var(--svg-soft-purple)')}

      ${box(24, 240, 670, 114, '為什麼 GAN 生成圖比 VAE 清晰銳利？ & 條件應用類型', '• GAN 不逐像素算 MSE 取平均，而是靠 D 判斷「像不像真的」——模糊平均圖一眼被 D 識破，逼 G 畫出銳利細節！\n• 轉換應用：Image-to-Image (pix2pix 白天轉黑夜)、Text-to-Image (StackGAN)、Semantic-to-Photo、NVIDIA Maxine', 'var(--svg-teal)', 'var(--svg-soft-teal)')}
    `,
    '對抗目標：D 希望 D(x)→1 且 D(G(z))→0；G 希望 D(G(z))→1'
  ),

  gan_training_loop: () => svgWrap(
    'GAN 交替凍結訓練循環 & 不穩定三大挑戰',
    `
      ${box(24, 66, 324, 156, '階段 A：訓練 Discriminator（凍結 G）', '1. 抽隨機雜訊 z 送入 G 產生假樣本\n2. 抽真實樣本，與假樣本混合\n3. 真標 1、假標 0 → 計算 BCE 更新 D 權重', 'var(--svg-purple)', 'var(--svg-soft-purple)')}
      ${arrow(348, 144, 374, 144)}
      ${box(376, 66, 318, 156, '階段 B：訓練 Generator（必須凍結 D！）', '4. 產生新假樣本，故意標成「真 (1)」送進 D\n5. 凍結 D 權重不更新（避免教壞 D 把假當真）\n6. D 只負責把梯度傳回 G 更新 G 的權重', 'var(--svg-blue)', 'var(--svg-soft-blue)')}

      ${box(24, 242, 670, 112, '訓練挑戰與常見考題陷阱', '• 訓練震盪不穩定：Loss 取決於對手強弱，不能看 Loss 決定何時停訓 → 改看生成影像或 FID（越低越好）。\n• 超參數敏感：若長期 D(真)=0.99、D(假)=0.01 代表 D 壓倒 G（理論平衡點為 D ≈ 0.5）。\n• Mode Collapse（模式崩潰）：G 只生少數騙過 D 的樣本（如只畫 1 和 7）；平均輸出 0.7 不代表過半騙過 D！', 'var(--svg-rose)', 'var(--svg-soft-rose)')}
    `,
    '交替循環直到 D 難辨真假且 FID 与生成畫質穩定'
  ),

  diffusion_ldm: () => svgWrap(
    'Diffusion Model 去噪流程 ＋ Latent Diffusion (LDM) ＋ 生成三雄比較',
    `
      ${box(24, 66, 670, 134, '', '', 'var(--svg-border)')}
      <text x="42" y="90" font-size="13.5" font-weight="700" fill="var(--svg-indigo)">Latent Diffusion Model (LDM / Stable Diffusion)：在 VAE 潛在空間擴散降算力！</text>
      ${box(42, 108, 118, 72, '原圖 x₀', '512×512×3\n(~78 萬數值)', 'var(--svg-border)')}
      ${arrow(160, 144, 186, 144)}
      ${box(188, 108, 128, 72, 'VAE Encoder', '壓縮至潛在空間\n(~1.6 萬數值)', 'var(--svg-teal)', 'var(--svg-soft-teal)')}
      ${arrow(316, 144, 342, 144)}
      ${box(344, 104, 186, 80, 'U-Net 反覆去噪', '輸入 z_t ＋ Time Emb (t)\n＋ CLIP Cross-Attention\n→ 預測並減去雜訊', 'var(--svg-indigo)', 'var(--svg-soft-indigo)')}
      ${arrow(530, 144, 556, 144)}
      ${box(558, 108, 118, 72, 'VAE Decoder', '重建回高清影像', 'var(--svg-emerald)', 'var(--svg-soft-emerald)')}

      ${box(24, 218, 326, 136, 'Forward vs Reverse Process', '• Forward：固定逐步加高斯雜訊至純雜訊（不需訓練）\n• Reverse：U-Net 預測每步雜訊並減去（需要訓練）\n• Time Embedding 類似 Positional Encoding', 'var(--svg-blue)', 'var(--svg-soft-blue)')}
      ${box(368, 218, 326, 136, '三大生成模型特性記憶', '• VAE：快、穩、多樣性高，但較模糊\n• GAN：快、銳利，但難訓易 Mode Collapse\n• Diffusion：極銳利細緻、穩、高多樣，但多步慢', 'var(--svg-amber)', 'var(--svg-soft-amber)')}
    `,
    '生成推論時不需 VAE Encoder，直接從潛在空間純高斯雜訊開始去噪'
  ),

  double_descent: () => svgWrap(
    '模型壓縮哲學：過參數化平滑路徑 ＋ Double Descent 雙重下降',
    `
      ${box(24, 62, 340, 282, '', '', 'var(--svg-border)')}
      <text x="42" y="88" font-size="14" font-weight="700" fill="var(--svg-blue)">Double Descent（雙重下降曲線）</text>
      <line x1="60" y1="286" x2="342" y2="286" stroke="var(--svg-text)" stroke-width="2" />
      <line x1="60" y1="114" x2="60" y2="286" stroke="var(--svg-text)" stroke-width="2" />
      <path d="M 68 145 Q 112 248 150 245 Q 176 242 195 140 Q 225 258 332 270" fill="none" stroke="var(--svg-rose)" stroke-width="3" />
      <line x1="195" y1="118" x2="195" y2="286" stroke="var(--svg-amber)" stroke-dasharray="5 4" stroke-width="1.8" />
      <text x="195" y="114" text-anchor="middle" font-size="11.5" font-weight="700" fill="var(--svg-amber)">過參數化臨界門檻</text>
      <text x="115" y="266" font-size="11.5" fill="var(--svg-muted)">傳統下降</text>
      <text x="276" y="254" font-size="11.5" font-weight="700" fill="var(--svg-emerald)">二次下降！</text>
      <text x="200" y="310" text-anchor="middle" font-size="12" fill="var(--svg-muted)">模型參數量 / 容量 →</text>
      <text x="44" y="200" text-anchor="middle" font-size="12" fill="var(--svg-muted)" transform="rotate(-90 44 200)">Test Error</text>

      ${box(382, 62, 312, 134, '為何先訓大模型再壓縮，比直接訓小模型好？', '直接訓小模型像走崎嶇山路，易陷局部最佳解。\n過參數化大模型在幾何高維空間擁有更多可行路徑，地形平滑且易找到平坦泛化好解！', 'var(--svg-emerald)', 'var(--svg-soft-emerald)')}
      ${box(382, 210, 312, 134, '邊緣裝置部署的好處', '1. 減少 Flash 儲存空間需求\n2. 降低推論延遲（免等雲端連線）\n3. 減少 RAM 頻繁讀寫與省電', 'var(--svg-teal)', 'var(--svg-soft-teal)')}
    `,
    '啟示：不能單憑參數量多寡直接斷言泛化能力，高度過參數化仍能找到泛化極佳的解'
  ),

  weight_vs_neuron_pruning: () => svgWrap(
    'Weight Pruning（非結構化）vs Neuron Pruning（結構化）',
    `
      ${box(24, 64, 326, 200, 'Weight Pruning（剪單條連線）', '', 'var(--svg-amber)', 'var(--svg-soft-amber)')}
      <circle cx="95" cy="134" r="14" fill="var(--svg-card)" stroke="var(--svg-text)" stroke-width="2" />
      <circle cx="95" cy="196" r="14" fill="var(--svg-card)" stroke="var(--svg-text)" stroke-width="2" />
      <circle cx="245" cy="134" r="14" fill="var(--svg-card)" stroke="var(--svg-text)" stroke-width="2" />
      <circle cx="245" cy="196" r="14" fill="var(--svg-card)" stroke="var(--svg-text)" stroke-width="2" />
      <line x1="109" y1="134" x2="231" y2="134" stroke="var(--svg-blue)" stroke-width="2.5" />
      <line x1="109" y1="134" x2="231" y2="196" stroke="var(--svg-rose)" stroke-width="2" stroke-dasharray="4 4" />
      <line x1="109" y1="196" x2="231" y2="134" stroke="var(--svg-rose)" stroke-width="2" stroke-dasharray="4 4" />
      <line x1="109" y1="196" x2="231" y2="196" stroke="var(--svg-blue)" stroke-width="2.5" />
      <text x="187" y="244" text-anchor="middle" font-size="12" font-weight="700" fill="var(--svg-text)">不規則稀疏矩陣：矩陣尺寸沒變小！</text>

      ${box(370, 64, 326, 200, 'Neuron Pruning（剪整顆神經元）', '', 'var(--svg-emerald)', 'var(--svg-soft-emerald)')}
      <circle cx="440" cy="134" r="14" fill="var(--svg-card)" stroke="var(--svg-text)" stroke-width="2" />
      <circle cx="440" cy="196" r="14" fill="var(--svg-soft-rose)" stroke="var(--svg-rose)" stroke-width="2" stroke-dasharray="4 3" />
      <text x="440" y="201" text-anchor="middle" font-size="14" font-weight="700" fill="var(--svg-rose)">✕</text>
      <circle cx="590" cy="134" r="14" fill="var(--svg-card)" stroke="var(--svg-text)" stroke-width="2" />
      <circle cx="590" cy="196" r="14" fill="var(--svg-card)" stroke="var(--svg-text)" stroke-width="2" />
      <line x1="454" y1="134" x2="576" y2="134" stroke="var(--svg-emerald)" stroke-width="2.5" />
      <line x1="454" y1="134" x2="576" y2="196" stroke="var(--svg-emerald)" stroke-width="2.5" />
      <text x="533" y="244" text-anchor="middle" font-size="12" font-weight="700" fill="var(--svg-emerald)">結構化：整行整列縮小 → 硬體真加速！</text>

      ${box(24, 280, 672, 76, '為什麼 Weight Pruning 75% 權重歸零卻「沒省空間也沒變快」？', '1. 沒省空間：仍以標準密集矩陣格式存 0 值（需改存 CSR / CSC 稀疏格式才縮小）。\n2. 沒加速：一般硬體／函式庫不支援高效稀疏運算，照常乘 0 或因索引跳躍開銷甚至變慢 (Speedup < 1)。', 'var(--svg-rose)', 'var(--svg-soft-rose)')}
    `,
    'Weight Pruning 依 |w| 閾值剪；Neuron Pruning 依 APoZ 等指標剪整顆'
  ),

  apoz_lth: () => svgWrap(
    'Neuron Pruning：APoZ 指標、多輪少量剪枝 ＋ 中獎彩券假說',
    `
      ${box(24, 64, 326, 152, 'APoZ (Average Percentage of Zeros)', '統計神經元經 ReLU 後輸出為 0 的比例\n• 神經元 A：425/500 = 85%（幾乎不激活 → 優先剪！）\n• 神經元 B：100/500 = 20%（高活躍 → 保留）\n結論：APoZ 越高越不重要！', 'var(--svg-blue)', 'var(--svg-soft-blue)')}
      ${box(368, 64, 326, 152, '為什麼分多輪少量剪 (如每輪 10%)？', '一次剪光準確率會直接崩壞救不回來。\n標準流程：Train → 用 APoZ 剪一小部分 →\n「沿用（繼承）保留權重」→ 微調恢復 → 下一輪', 'var(--svg-teal)', 'var(--svg-soft-teal)')}

      ${box(24, 232, 670, 122, 'Lottery Ticket Hypothesis（中獎彩券假說）', '剪出稀疏子網路後，若將保留的權重「倒回訓練最開始的原始初始值」單獨重訓，表現竟能接近原大網路！\n但換成「一組新的隨機初始值」重訓效果就變差 → 證明子網路結構與原始初始化共同組成了 Winning Ticket。\n（註：隨機初始化重訓易導致更多死神經元輸出為 0）', 'var(--svg-amber)', 'var(--svg-soft-amber)')}
    `,
    '三種剪後權重處理：繼承微調（常用實務）、隨機重設（差）、倒回原始初始值（Lottery Ticket）'
  ),

  kd_distillation: () => svgWrap(
    'Knowledge Distillation：軟標籤、溫度 T 與三大蒸餾類型',
    `
      ${box(24, 64, 206, 144, '教師模型 (Teacher)', '大而準，輸出 logits z_t\n經 Softmax(z_t / T)\n得「軟標籤」Soft Label\n如 [貓0.52, 狗0.29, 狐0.19]', 'var(--svg-indigo)', 'var(--svg-soft-indigo)')}
      ${arrow(230, 136, 266, 136)}
      ${box(268, 64, 206, 144, '學生模型 (Student)', '輕巧，同時學兩項目標：\n1. L_hard (與真標籤 CE, T=1)\n2. L_soft (與老師 KL, 同 T)\n推論時用 T = 1！', 'var(--svg-blue)', 'var(--svg-soft-blue)')}
      ${arrow(474, 136, 502, 136)}
      ${box(504, 64, 190, 144, '為何乘 T²？', 'L = α·L_hard +\n    (1−α)·T²·L_soft\n溫度 T 升高會讓梯度縮小\n1/T² 倍，乘 T² 補償！', 'var(--svg-rose)', 'var(--svg-soft-rose)')}

      ${box(24, 226, 212, 126, '1. Response-Based', '只模仿最後輸出 Soft Label\n實作最簡、算力最低\n(未學中間層過程)', 'var(--svg-emerald)', 'var(--svg-soft-emerald)')}
      ${box(254, 226, 212, 126, '2. Feature-Based', '模仿中間層特徵圖 (MSE)\n通道不同 (如 128 vs 512)\n加 1×1 Conv 投影對齊', 'var(--svg-teal)', 'var(--svg-soft-teal)')}
      ${box(484, 226, 210, 126, '3. Relation-Based', '模仿 Batch 內樣本距離關係\n不同維度免轉接頭！\n適合人臉辨識；成本 O(N²)', 'var(--svg-amber)', 'var(--svg-soft-amber)')}
    `,
    '溫度 T 調高使機率分布更平滑，讓隱藏在小機率中的類別相似關係浮現'
  ),

  quant_sym_asym: () => svgWrap(
    '量化基礎：對稱量化（權重 Z=0）vs 非對稱量化（激活值 Z≠0）',
    `
      ${box(24, 64, 326, 174, '對稱量化 Symmetric（常用於權重）', '• 以 0 為中心對稱映射（Z = 0）\n• S = max(|x_min|, |x_max|) / (2^(b-1) − 1)\n  (8-bit 分母為 127)\n• Q = round(x / S) ｜ x ≈ S × Q', 'var(--svg-blue)', 'var(--svg-soft-blue)')}
      ${box(370, 64, 326, 174, '非對稱量化 Asymmetric（常用於激活值）', '• 貼齊實際 [x_min, x_max]（如 ReLU 後非負）\n• S = (x_max − x_min) / (2^b − 1) (8-bit 為 255)\n• Z = round(Q_min − x_min / S)（Z ≠ 0）\n• Q = round(x/S + Z) ｜ x ≈ S × (Q − Z)', 'var(--svg-teal)', 'var(--svg-soft-teal)')}

      ${box(24, 254, 672, 100, 'FP32 → INT8 空間節省 & 必考對稱計算例', '• 位元從 32 bits 變 8 bits → 權重儲存空間變原本的 1/4（減少 75%）\n• 算例：8-bit 對稱 [-127,127]，max|x|=12.7 → S = 12.7/127 = 0.1\n  x = 2.34 → Q = round(2.34/0.1) = 23 → 反量化 x̂ = 23 × 0.1 = 2.3 → 絕對誤差 = |2.34 − 2.3| = 0.04', 'var(--svg-amber)', 'var(--svg-soft-amber)')}
    `,
    '可在互動模擬器親自試算不同 min/max 與輸入 x 的 Scale、Zero-point 與誤差'
  ),

  qat_ste: () => svgWrap(
    'PTQ vs QAT：Fake Quantization 模擬誤差與 STE 直通梯度',
    `
      ${box(24, 64, 240, 122, 'PTQ (訓後量化)', '訓練完成直接量化、免重訓\n權重已知；激活值須靠\nCalibration Set 統計 S 與 Z\n(極快但低位元易掉點)', 'var(--svg-amber)', 'var(--svg-soft-amber)')}
      ${box(282, 64, 412, 122, 'QAT (量化感知訓練)', '在訓練／微調中插入 Fake Quantization：\nQuantize → Dequantize（維持 FP32 格式但帶入階梯誤差）\n讓權重提早適應誤差 → 準確率最高（近乎無損）', 'var(--svg-emerald)', 'var(--svg-soft-emerald)')}

      ${box(24, 204, 670, 150, '', '', 'var(--svg-border)')}
      <text x="42" y="230" font-size="13.5" font-weight="700" fill="var(--svg-rose)">Straight-Through Estimator (STE) 解決 round() 梯度為零</text>
      ${box(44, 248, 126, 76, 'FP32 權重 W', '可做微小梯度更新', 'var(--svg-blue)', 'var(--svg-soft-blue)')}
      ${arrow(170, 280, 212, 280, 'var(--svg-emerald)', false, 'arr-emerald')}
      ${box(214, 248, 224, 76, 'Fake Quant (round 階梯)', 'Forward：算 x_fake 模擬誤差\nBackward：導數處處為 0！', 'var(--svg-rose)', 'var(--svg-soft-rose)')}
      ${arrow(438, 280, 480, 280, 'var(--svg-emerald)', false, 'arr-emerald')}
      ${box(482, 248, 192, 76, 'Layer 運算 & Loss', 'W·x + b', 'var(--svg-teal)', 'var(--svg-soft-teal)')}
      <path d="M 550 326 L 550 344 L 107 344 L 107 328" fill="none" stroke="var(--svg-rose)" stroke-width="2.2" stroke-dasharray="5 4" marker-end="url(#arr-rose)" />
      <text x="330" y="340" text-anchor="middle" font-size="11.5" font-weight="700" fill="var(--svg-rose)">STE 反向傳播：假裝 y = x 直線（斜率=1），梯度繞過 round() 直通更新 W</text>
    `,
    '推論部署時直接把 FP32 權重存為 INT8，移除 Fake Quant 換成真實整數運算'
  ),

  weight_clustering: () => svgWrap(
    'Weight Clustering（權重聚類／非均勻量化）與中心微調',
    `
      ${box(24, 66, 336, 174, '儲存壓縮：Codebook ＋ 群索引', '1. 將相近權重分成 K 群（格點跟著權重分布走）\n2. 儲存 K 個 FP32 群中心（Codebook）\n3. 每個權重只存群編號（每索引 ⌈log₂K⌉ bits）\n\n算例：1000 權重分 4 群（每索引 2 bits）\n總空間 = 1000×2 + 4×32 = 2128 bits', 'var(--svg-blue)', 'var(--svg-soft-blue)')}
      ${box(378, 66, 316, 174, '微調更新：同群權重梯度「直接加總」', '• 分群歸屬固定不變，只更新群中心\n• 算例：3 權重共用中心 0.8 (lr = 0.1)\n  梯度為 0.2, -0.1, 0.4\n  → 中心梯度 = 0.2 - 0.1 + 0.4 = 0.5\n  → 新中心 = 0.8 − 0.1 × 0.5 = 0.75', 'var(--svg-emerald)', 'var(--svg-soft-emerald)')}

      ${box(24, 258, 670, 96, '進階優化與實務缺點', '• 誘導分群：Loss = L_orig + λ·L_cluster，逼權重先聚成幾堆再分群，降低量化誤差。\n• 可結合 PTQ 再將 Codebook 壓成 INT8；但推論時需查 Codebook 表，計算速度不會自動變快。', 'var(--svg-amber)', 'var(--svg-soft-amber)')}
    `,
    '注意微調中心計算：梯度是「加總（Sum）」，不是取平均！'
  ),

  dynamic_computation: () => svgWrap(
    '動態計算（不縮檔但省算力）與壓縮組合技',
    `
      ${box(24, 64, 212, 168, '1. Early Exiting\n(Dynamic Depth)', '中途設早退出口\n信心度 ≥ 門檻直接輸出\n(例 A=0.90 ≥ 0.85 早退)\n降門檻省算力但錯率↑\n設太多出口會增額外開銷', 'var(--svg-blue)', 'var(--svg-soft-blue)')}
      ${box(254, 64, 212, 168, '2. Layer Skipping\n(Dynamic Depth)', '每個 Block 前加輕量 Gate\n輸出 Binary Decision：\n• 0：直接跳過 (Skip)\n• 1：執行卷積 (F(x)+x)\n(如 SkipNet)', 'var(--svg-teal)', 'var(--svg-soft-teal)')}
      ${box(484, 64, 210, 168, '3. Dynamic Width\n(動態寬度)', '依樣本難度或電量\n動態啟用/禁用部分通道\n(如 Slimmable Networks\n資源少時開 25% 通道)', 'var(--svg-purple)', 'var(--svg-soft-purple)')}

      ${box(24, 250, 670, 104, '必勝壓縮組合技：Pruning → Knowledge Distillation → Quantization', '1. Network Pruning + KD：剪枝後微調用原始大模型當 Teacher 做蒸餾，比純 Label 微調更有效救回準確率。\n2. Weight Clustering + Quantization：權重聚類存索引，Codebook 與激活值再量化成 INT8 實現整數運算加速。', 'var(--svg-emerald)', 'var(--svg-soft-emerald)')}
    `,
    '名詞辨析：推論動態提前輸出叫 Early Exiting；訓練防止過擬合提早停叫 Early Stopping'
  )
};

export function hasDiagram(key) {
  return Object.prototype.hasOwnProperty.call(DIAGRAMS, key);
}

export function renderDiagram(key) {
  const fn = DIAGRAMS[key];
  if (!fn) {
    return svgWrap('概念圖解', box(60, 110, 600, 140, key || '概念示意圖', '請對照右側白話陪讀解析或載入老師講義 PDF 原圖'));
  }
  return fn();
}

export const DIAGRAM_KEYS = Object.keys(DIAGRAMS);
