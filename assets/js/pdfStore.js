// Client-side local PDF mounting & rendering via same-origin PDF.js legacy + IndexedDB.
// Files stay 100% on the user's device and are NEVER uploaded anywhere.

const DB_NAME = 'cv_review_local_pdfs';
const DB_VERSION = 1;
const STORE_NAME = 'pdfs';
const PDFJS_LOCAL = new URL('../vendor/pdfjs/pdf.min.js', import.meta.url).href;
const PDFJS_WORKER_LOCAL = new URL('../vendor/pdfjs/pdf.worker.min.js', import.meta.url).href;
const MAX_OPEN_DOCS = 2;

let dbPromise = null;
let pdfJsLoading = null;
let forceDisableWorker = false;
const statusMap = new Map(); // chapterId -> { fileName, size, updatedAt }
const docCache = new Map();  // chapterId -> PDFDocumentProxy (LRU capped at MAX_OPEN_DOCS)
const activeRenderTasks = new WeakMap(); // canvas -> RenderTask

function openDB() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (!window.indexedDB) {
      reject(new Error('此瀏覽器不支援 IndexedDB'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'chapterId' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

export async function ensurePdfJs() {
  if (window.pdfjsLib) {
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER_LOCAL;
    return window.pdfjsLib;
  }
  if (!pdfJsLoading) {
    pdfJsLoading = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = PDFJS_LOCAL;
      script.async = true;
      script.onload = () => {
        if (window.pdfjsLib) {
          window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER_LOCAL;
          resolve(window.pdfjsLib);
        } else {
          pdfJsLoading = null;
          reject(new Error('PDF.js 引擎初始化失敗（window.pdfjsLib 不存在）'));
        }
      };
      script.onerror = () => {
        pdfJsLoading = null;
        reject(new Error('無法載入同源 PDF.js 引擎，請重新整理網頁後再試'));
      };
      document.head.appendChild(script);
    });
  }
  return pdfJsLoading;
}

function hasPdfHeader(arrayBuffer) {
  const limit = Math.min(arrayBuffer.byteLength, 1024);
  const bytes = new Uint8Array(arrayBuffer, 0, limit);
  for (let i = 0; i <= limit - 5; i++) {
    if (
      bytes[i] === 0x25 && // %
      bytes[i + 1] === 0x50 && // P
      bytes[i + 2] === 0x44 && // D
      bytes[i + 3] === 0x46 && // F
      bytes[i + 4] === 0x2d // -
    ) {
      return true;
    }
  }
  return false;
}

async function openPdfDocument(pdfjs, arrayBuffer) {
  if (!arrayBuffer || arrayBuffer.byteLength === 0) {
    throw new Error('讀到 0 bytes 空資料（若檔案存在 iCloud Drive／雲端，請先在「檔案」或 Finder 下載到本機再選取）');
  }
  if (!hasPdfHeader(arrayBuffer)) {
    throw new Error('檔案開頭不是有效的 %PDF- 格式（可能尚未從雲端完整下載或檔案已損毀）');
  }

  const makeParams = (disableWorker) => ({
    data: new Uint8Array(arrayBuffer.slice(0)),
    disableWorker
  });

  if (forceDisableWorker) {
    return await pdfjs.getDocument(makeParams(true)).promise;
  }

  try {
    return await pdfjs.getDocument(makeParams(false)).promise;
  } catch (workerErr) {
    console.warn('PDF.js worker failed, retrying with disableWorker=true:', workerErr);
    forceDisableWorker = true;
    return await pdfjs.getDocument(makeParams(true)).promise;
  }
}

async function cacheSetDoc(chapterId, doc) {
  if (docCache.has(chapterId)) {
    const old = docCache.get(chapterId);
    docCache.delete(chapterId);
    if (old && old !== doc) {
      try { await old.destroy(); } catch (_) {}
    }
  }
  docCache.set(chapterId, doc);
  while (docCache.size > MAX_OPEN_DOCS) {
    const oldestKey = docCache.keys().next().value;
    const oldestDoc = docCache.get(oldestKey);
    docCache.delete(oldestKey);
    if (oldestDoc) {
      try { await oldestDoc.destroy(); } catch (_) {}
    }
  }
}

export async function initPdfStore() {
  try {
    const db = await openDB();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        statusMap.clear();
        for (const rec of req.result || []) {
          statusMap.set(rec.chapterId, {
            fileName: rec.fileName,
            size: rec.size,
            updatedAt: rec.updatedAt
          });
        }
        resolve();
      };
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.warn('IndexedDB init fallback:', err);
  }
}

export function hasPdf(chapterId) {
  return statusMap.has(chapterId);
}

export function getPdfStatus(chapterId) {
  return statusMap.get(chapterId) || null;
}

export function getLoadedPdfCount() {
  return statusMap.size;
}

async function getRecord(chapterId) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const req = tx.objectStore(STORE_NAME).get(chapterId);
    req.onsuccess = () => resolve(req.result || null);
    req.onerror = () => reject(req.error);
  });
}

export async function savePdf(chapterId, file, expectedPages = null) {
  let buffer;
  try {
    buffer = await file.arrayBuffer();
  } catch (err) {
    const detail = err?.message || String(err);
    throw new Error(`無法讀取「${file.name}」（${detail}；若為 iCloud/雲端檔案請先下載至本機）`);
  }

  let numPages = null;
  let doc = null;
  try {
    const pdfjs = await ensurePdfJs();
    doc = await openPdfDocument(pdfjs, buffer);
    numPages = doc.numPages;
  } catch (err) {
    console.warn('PDF parse check:', err);
    const detail = err?.message || String(err);
    const sizeKB = Math.round((buffer?.byteLength || file.size || 0) / 1024);
    throw new Error(`無法解析「${file.name}」（${sizeKB} KB）：${detail}`);
  } finally {
    // Release parsed PDF immediately during import to avoid Safari memory spikes
    if (doc) {
      try { await doc.destroy(); } catch (_) {}
    }
  }

  // Clear stale cached doc if replacing this chapter
  if (docCache.has(chapterId)) {
    const old = docCache.get(chapterId);
    docCache.delete(chapterId);
    if (old) {
      try { await old.destroy(); } catch (_) {}
    }
  }

  try {
    const db = await openDB();
    const record = {
      chapterId,
      fileName: file.name,
      size: file.size,
      updatedAt: Date.now(),
      buffer
    };
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('IndexedDB 寫入失敗'));
      tx.onabort = () => reject(tx.error || new Error('IndexedDB 寫入中止'));
    });

    statusMap.set(chapterId, {
      fileName: file.name,
      size: file.size,
      updatedAt: record.updatedAt
    });
  } catch (err) {
    if (err?.name === 'QuotaExceededError') {
      throw new Error(`瀏覽器本機儲存空間不足，無法寫入「${file.name}」（請確認非無痕模式並釋出空間）。`);
    }
    throw new Error(`儲存「${file.name}」至本機快取失敗：${err?.message || err}`);
  }

  return {
    chapterId,
    fileName: file.name,
    numPages,
    pageMismatch: expectedPages ? numPages !== expectedPages : false
  };
}

export async function deletePdf(chapterId) {
  const old = docCache.get(chapterId);
  docCache.delete(chapterId);
  if (old) {
    try { await old.destroy(); } catch (_) {}
  }
  statusMap.delete(chapterId);
  const db = await openDB();
  await new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(chapterId);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function clearAllPdfs() {
  for (const doc of docCache.values()) {
    try { await doc.destroy(); } catch (_) {}
  }
  docCache.clear();
  statusMap.clear();
  const db = await openDB();
  await new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function autoMatchAndSaveFiles(fileList, chapters) {
  // Snapshot FileList synchronously before any awaits (Safari safety)
  const files = Array.from(fileList || []);
  const results = [];

  for (const file of files) {
    const lower = file.name.toLowerCase();
    if (!lower.endsWith('.pdf')) {
      results.push({ fileName: file.name, status: 'skipped', reason: '非 PDF 檔案' });
      continue;
    }
    if (lower.includes('c8') && lower.includes('pt1')) {
      results.push({
        fileName: file.name,
        status: 'skipped',
        reason: '這是 Ch8 前半部精簡版（47 頁），請改載入完整版 c8_autoencoders_and_GAN_full.pdf（62 頁）。'
      });
      continue;
    }

    let matched = chapters.find(ch =>
      ch.fileHints.some(hint => lower.includes(hint.toLowerCase()))
    );

    if (!matched) {
      // Fallback by page count (36, 71, 42, 62)
      let probeDoc = null;
      try {
        const pdfjs = await ensurePdfJs();
        const buf = await file.arrayBuffer();
        probeDoc = await openPdfDocument(pdfjs, buf);
        const n = probeDoc.numPages;
        if (n === 36) matched = chapters.find(c => c.id === 'ch6_pt1');
        else if (n === 71) matched = chapters.find(c => c.id === 'ch6_pt2');
        else if (n === 42) matched = chapters.find(c => c.id === 'ch7');
        else if (n === 62) {
          const p1 = await probeDoc.getPage(1);
          const txt = (await p1.getTextContent()).items.map(it => it.str).join(' ').toLowerCase();
          if (txt.includes('compression')) matched = chapters.find(c => c.id === 'ch9');
          else matched = chapters.find(c => c.id === 'ch8');
        }
      } catch (_) {
      } finally {
        if (probeDoc) {
          try { await probeDoc.destroy(); } catch (_) {}
        }
      }
    }

    if (!matched) {
      results.push({ fileName: file.name, status: 'unmatched', reason: '無法自動識別對應章節，請用下方單章按鈕手動掛載。' });
      continue;
    }

    try {
      const saved = await savePdf(matched.id, file, matched.pageCount);
      results.push({
        fileName: file.name,
        status: 'saved',
        chapterId: matched.id,
        chapterTitle: matched.shortTitle,
        numPages: saved.numPages,
        pageMismatch: saved.pageMismatch
      });
    } catch (err) {
      results.push({ fileName: file.name, status: 'error', reason: err.message });
    }
  }
  return results;
}

async function getDocumentProxy(chapterId) {
  if (docCache.has(chapterId)) {
    const existing = docCache.get(chapterId);
    // Refresh LRU order
    docCache.delete(chapterId);
    docCache.set(chapterId, existing);
    return existing;
  }
  const rec = await getRecord(chapterId);
  if (!rec) return null;
  const pdfjs = await ensurePdfJs();
  const doc = await openPdfDocument(pdfjs, rec.buffer);
  await cacheSetDoc(chapterId, doc);
  return doc;
}

export async function renderPdfPage(chapterId, pageNum, canvas, targetWidth = 960) {
  if (!canvas) return false;

  // Cancel any in-flight render on this canvas
  const prevTask = activeRenderTasks.get(canvas);
  if (prevTask) {
    try { prevTask.cancel(); } catch (_) {}
    activeRenderTasks.delete(canvas);
  }

  const doc = await getDocumentProxy(chapterId);
  if (!doc || pageNum < 1 || pageNum > doc.numPages) return false;

  const page = await doc.getPage(pageNum);
  const baseVp = page.getViewport({ scale: 1 });
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const scale = (targetWidth / baseVp.width) * dpr;
  const vp = page.getViewport({ scale });

  canvas.width = Math.floor(vp.width);
  canvas.height = Math.floor(vp.height);
  const ctx = canvas.getContext('2d');
  const task = page.render({ canvasContext: ctx, viewport: vp });
  activeRenderTasks.set(canvas, task);

  try {
    await task.promise;
    return true;
  } catch (err) {
    if (err && err.name === 'RenderingCancelledException') return false;
    throw err;
  } finally {
    if (activeRenderTasks.get(canvas) === task) {
      activeRenderTasks.delete(canvas);
    }
  }
}
