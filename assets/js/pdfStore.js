// Client-side local PDF mounting & rendering via PDF.js + IndexedDB.
// Files stay 100% on the user's device and are NEVER uploaded anywhere.

const DB_NAME = 'cv_review_local_pdfs';
const DB_VERSION = 1;
const STORE_NAME = 'pdfs';
const PDFJS_CDN = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
const PDFJS_WORKER = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

let dbPromise = null;
let pdfJsLoading = null;
const statusMap = new Map(); // chapterId -> { fileName, size, updatedAt }
const docCache = new Map();  // chapterId -> PDFDocumentProxy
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
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER;
    return window.pdfjsLib;
  }
  if (!pdfJsLoading) {
    pdfJsLoading = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = PDFJS_CDN;
      script.async = true;
      script.onload = () => {
        if (window.pdfjsLib) {
          window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER;
          resolve(window.pdfjsLib);
        } else {
          reject(new Error('PDF.js 載入失敗'));
        }
      };
      script.onerror = () => reject(new Error('無法連線載入 PDF.js 引擎（若處於離線狀態請先恢復連線一次）'));
      document.head.appendChild(script);
    });
  }
  return pdfJsLoading;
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
  const buffer = await file.arrayBuffer();
  let numPages = null;
  try {
    const pdfjs = await ensurePdfJs();
    const doc = await pdfjs.getDocument({ data: buffer.slice(0) }).promise;
    numPages = doc.numPages;
    docCache.set(chapterId, doc);
  } catch (err) {
    console.warn('PDF parse check:', err);
    throw new Error(`無法解析「${file.name}」，請確認是否為有效的 PDF 檔案。`);
  }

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
    tx.onerror = () => reject(tx.error);
  });

  statusMap.set(chapterId, {
    fileName: file.name,
    size: file.size,
    updatedAt: record.updatedAt
  });

  return {
    chapterId,
    fileName: file.name,
    numPages,
    pageMismatch: expectedPages ? numPages !== expectedPages : false
  };
}

export async function deletePdf(chapterId) {
  docCache.delete(chapterId);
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
  const results = [];
  for (const file of fileList) {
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
      try {
        const pdfjs = await ensurePdfJs();
        const buf = await file.arrayBuffer();
        const doc = await pdfjs.getDocument({ data: buf }).promise;
        const n = doc.numPages;
        if (n === 36) matched = chapters.find(c => c.id === 'ch6_pt1');
        else if (n === 71) matched = chapters.find(c => c.id === 'ch6_pt2');
        else if (n === 42) matched = chapters.find(c => c.id === 'ch7');
        else if (n === 62) {
          // Disambiguate ch8 vs ch9 via first-page text
          const p1 = await doc.getPage(1);
          const txt = (await p1.getTextContent()).items.map(it => it.str).join(' ').toLowerCase();
          if (txt.includes('compression')) matched = chapters.find(c => c.id === 'ch9');
          else matched = chapters.find(c => c.id === 'ch8');
        }
      } catch (_) {}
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
  if (docCache.has(chapterId)) return docCache.get(chapterId);
  const rec = await getRecord(chapterId);
  if (!rec) return null;
  const pdfjs = await ensurePdfJs();
  const doc = await pdfjs.getDocument({ data: rec.buffer.slice(0) }).promise;
  docCache.set(chapterId, doc);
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
