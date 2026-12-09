import JSZip from 'jszip';
import * as pdfjsLib from 'pdfjs-dist';
import type { Question } from '../types';

// Configure pdf.js worker for offline bundling
pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url
).toString();

export function normalizeText(str: string): string {
  return str.toLowerCase().replace(/[^a-z0-9áéíóúñ]+/g, ' ').trim();
}

export function buildDedupKey(q: Question): string {
  const enNorm = normalizeText(q.text.en || q.text.es);
  const ansNorm = normalizeText(
    q.options[q.correctIndex]?.en || q.options[q.correctIndex]?.es || ''
  );
  if (enNorm.length > 45 && !enNorm.includes('symbol')) {
    return enNorm;
  }
  return `${enNorm}||${ansNorm}`;
}

export function deduplicateQuestions(
  incoming: Question[],
  existing: Question[]
): { newQuestions: Question[]; skippedCount: number } {
  const existingKeys = new Set(existing.map(buildDedupKey));
  const newQuestions: Question[] = [];
  let skippedCount = 0;

  for (const q of incoming) {
    const key = buildDedupKey(q);
    if (!key || existingKeys.has(key)) {
      skippedCount++;
    } else {
      existingKeys.add(key);
      newQuestions.push(q);
    }
  }
  return { newQuestions, skippedCount };
}

function parseCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }
  result.push(current.trim());
  return result;
}

export function parseCSVQuestions(csvText: string, defaultCategory = 'CUSTOM'): Question[] {
  const lines = csvText.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) return [];

  const questions: Question[] = [];
  const ts = Date.now();

  for (let i = 1; i < lines.length; i++) {
    const cols = parseCSVLine(lines[i]);
    // Expected columns:
    // 0:category, 1:text_en, 2:text_es, 3:optA_en, 4:optA_es, 5:optB_en, 6:optB_es,
    // 7:optC_en, 8:optC_es, 9:optD_en, 10:optD_es, 11:correct_letter(A/B/C/D), 12:exp_en, 13:exp_es, 14:reference
    const textEn = cols[1] || '';
    const textEs = cols[2] || '';
    if (!textEn && !textEs) continue;

    const options = [
      { en: cols[3] || '', es: cols[4] || '' },
      { en: cols[5] || '', es: cols[6] || '' },
      { en: cols[7] || '', es: cols[8] || '' },
      { en: cols[9] || '', es: cols[10] || '' }
    ].filter((o) => o.en || o.es);

    if (options.length < 2) continue;

    const letter = (cols[11] || 'A').trim().toUpperCase();
    const letterIdx = ['A', 'B', 'C', 'D', 'E'].indexOf(letter);
    const correctIndex = letterIdx >= 0 && letterIdx < options.length ? letterIdx : 0;

    questions.push({
      id: `IMP-CSV-${ts}-${i}`,
      category: (cols[0] || defaultCategory).toUpperCase(),
      text: { en: textEn || textEs, es: textEs },
      options,
      correctIndex,
      explanation: { en: cols[12] || '', es: cols[13] || '' },
      reference: cols[14] || '',
      source: 'imported',
      createdAt: ts
    });
  }
  return questions;
}

export function parsePlainTextQuestions(rawText: string, defaultCategory = 'PDF'): Question[] {
  const cleaned = rawText.replace(/\r/g, '\n');
  const blocks = cleaned.split(/(?=\n\s*\d{1,3}\.\s+)/);
  const questions: Question[] = [];
  const ts = Date.now();

  blocks.forEach((block, idx) => {
    const m = block.match(/^\s*\d{1,3}\.\s+([\s\S]+)/);
    if (!m) return;
    const body = m[1].trim();

    // Try splitting by a. / b. / c. / d. or A) / B)
    const parts = body.split(/(?=\n\s*[a-eA-E][.)]\s+)/);
    if (parts.length < 3) return;

    const qText = parts[0].replace(/\n+/g, ' ').trim();
    const opts = parts
      .slice(1)
      .map((p) => p.replace(/^\s*[a-eA-E][.)]\s+/, '').replace(/\n+/g, ' ').trim())
      .filter((o) => o.length > 0 && !/^i don['’]t know$/i.test(o));

    if (!qText || opts.length < 2) return;

    questions.push({
      id: `IMP-PDF-${ts}-${idx}`,
      category: defaultCategory.toUpperCase(),
      text: { en: qText, es: '' },
      options: opts.map((o) => ({ en: o, es: '' })),
      correctIndex: 0, // User can adjust in preview
      explanation: { en: '', es: '' },
      reference: '',
      source: 'imported',
      createdAt: ts
    });
  });

  return questions;
}

export async function parseUploadedFile(
  file: File,
  defaultCategory = 'CUSTOM'
): Promise<Question[]> {
  const name = file.name.toLowerCase();

  if (name.endsWith('.json')) {
    const text = await file.text();
    const parsed = JSON.parse(text);
    const arr = Array.isArray(parsed) ? parsed : parsed.questions || [];
    const ts = Date.now();
    return arr.map((item: any, idx: number) => ({
      id: item.id || `IMP-JSON-${ts}-${idx}`,
      category: (item.category || defaultCategory).toUpperCase(),
      text:
        typeof item.text === 'string'
          ? { en: item.text, es: item.textEs || '' }
          : { en: item.text?.en || '', es: item.text?.es || '' },
      options: (item.options || []).map((o: any) =>
        typeof o === 'string' ? { en: o, es: '' } : { en: o.en || '', es: o.es || '' }
      ),
      correctIndex:
        typeof item.correctIndex === 'number'
          ? item.correctIndex
          : item.correctAnswerIndex ?? 0,
      explanation:
        typeof item.explanation === 'string'
          ? { en: item.explanation, es: '' }
          : { en: item.explanation?.en || '', es: item.explanation?.es || '' },
      reference: item.reference || '',
      image: item.image || item.imageUrl || '',
      source: 'imported',
      createdAt: ts
    }));
  }

  if (name.endsWith('.zip')) {
    const zip = await JSZip.loadAsync(file);
    let jsonFile: JSZip.JSZipObject | null = null;
    const imageMap: Record<string, string> = {};

    for (const [path, entry] of Object.entries(zip.files)) {
      if (entry.dir) continue;
      const lower = path.toLowerCase();
      if (lower.endsWith('.json') && !jsonFile) {
        jsonFile = entry;
      } else if (/\.(png|jpg|jpeg|webp|svg)$/.test(lower)) {
        const base64 = await entry.async('base64');
        const ext = lower.split('.').pop();
        const mime =
          ext === 'svg'
            ? 'image/svg+xml'
            : ext === 'jpg' || ext === 'jpeg'
            ? 'image/jpeg'
            : `image/${ext}`;
        const fileName = path.split('/').pop() || path;
        imageMap[fileName] = `data:${mime};base64,${base64}`;
        imageMap[path] = `data:${mime};base64,${base64}`;
      }
    }

    if (!jsonFile) throw new Error('No se encontró archivo .json dentro del .zip');
    const jsonText = await jsonFile.async('string');
    const dummyFile = new File([jsonText], 'questions.json', { type: 'application/json' });
    const parsed = await parseUploadedFile(dummyFile, defaultCategory);
    return parsed.map((q) => {
      if (q.image) {
        const fname = q.image.split('/').pop() || q.image;
        if (imageMap[q.image]) q.image = imageMap[q.image];
        else if (imageMap[fname]) q.image = imageMap[fname];
      }
      return q;
    });
  }

  if (name.endsWith('.csv')) {
    const text = await file.text();
    return parseCSVQuestions(text, defaultCategory);
  }

  if (name.endsWith('.txt')) {
    const text = await file.text();
    return parsePlainTextQuestions(text, defaultCategory);
  }

  if (name.endsWith('.pdf')) {
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    let fullText = '';
    for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
      const page = await pdf.getPage(pageNum);
      const content = await page.getTextContent();
      const strings = content.items.map((it: any) => it.str || '');
      fullText += '\n' + strings.join(' ');
    }
    return parsePlainTextQuestions(fullText, defaultCategory);
  }

  throw new Error('Formato no soportado. Usa .json, .zip, .csv, .pdf o .txt');
}

export function downloadTextFile(filename: string, content: string, mime = 'text/plain') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export const CSV_TEMPLATE = `category,text_en,text_es,optA_en,optA_es,optB_en,optB_es,optC_en,optC_es,optD_en,optD_es,correct_letter,exp_en,exp_es,reference
COLREGS,"What light is displayed at the stern of a vessel underway?","¿Qué luz se exhibe en la popa de un buque en navegación?","White sternlight (135°)","Luz de alcance blanca (135°)","Red sidelight","Luz de costado roja","Green sidelight","Luz de costado verde","Yellow towing light","Luz de remolque amarilla",A,"Rule 21 defines the sternlight as a white light placed as nearly as practicable at the stern showing an unbroken light over an arc of 135 degrees.","La Regla 21 define la luz de alcance como una luz blanca colocada lo más cerca posible de la popa con un arco de 135 grados.","COLREGs Rule 21(c)"
`;

export const JSON_TEMPLATE = JSON.stringify(
  [
    {
      id: 'MARPOL-1',
      category: 'MARPOL',
      text: {
        en: 'Which MARPOL Annex regulates the prevention of pollution by garbage from ships?',
        es: '¿Qué Anexo de MARPOL regula la prevención de la contaminación por basuras de los buques?'
      },
      options: [
        { en: 'Annex I', es: 'Anexo I' },
        { en: 'Annex III', es: 'Anexo III' },
        { en: 'Annex V', es: 'Anexo V' },
        { en: 'Annex VI', es: 'Anexo VI' }
      ],
      correctIndex: 2,
      explanation: {
        en: 'MARPOL Annex V governs the prevention of pollution by garbage from ships.',
        es: 'El Anexo V de MARPOL establece las reglas para prevenir la contaminación por basuras ocasionada por los buques.'
      },
      reference: 'MARPOL Annex V'
    }
  ],
  null,
  2
);
