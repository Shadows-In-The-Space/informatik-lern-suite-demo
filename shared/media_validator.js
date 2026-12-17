/**
 * Shared DOM-free schema & security validator for Informatik Lern-Suite
 * offline NotebookLM media manifests and assets.
 */

export const MAX_MINDMAP_DEPTH = 8;
export const MAX_MINDMAP_NODES = 300;
export const MAX_TEXT_LENGTH = 5000;

export function findExternalUrls(text) {
  const str = String(text || '');
  const matches = str.match(/https?:\/\/[^\s)>"']+/gi) || [];
  return matches.filter((u) => !/^https?:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/i.test(u));
}

export function isSafeLocalFilename(name) {
  if (typeof name !== 'string') return false;
  const trimmed = name.trim();
  if (!trimmed || trimmed.length > 120) return false;
  if (trimmed.startsWith('/') || trimmed.includes('..') || trimmed.includes('\\') || trimmed.includes(':')) {
    return false;
  }
  return /^[a-zA-Z0-9._-]+$/.test(trimmed);
}

export function validateManifest(raw) {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, error: 'manifest.json ist kein gueltiges Objekt.' };
  }
  if (raw.version !== 1) {
    return { ok: false, error: 'manifest.json benoetigt version: 1.' };
  }
  if (typeof raw.trainerId !== 'string' || !/^[a-z0-9_-]+$/.test(raw.trainerId)) {
    return { ok: false, error: 'manifest.json benoetigt eine gueltige trainerId.' };
  }
  if (typeof raw.title !== 'string' || !raw.title.trim()) {
    return { ok: false, error: 'manifest.json benoetigt einen nichtleeren Titel.' };
  }
  if (!raw.media || typeof raw.media !== 'object') {
    return { ok: false, error: 'manifest.json benoetigt das Objekt "media".' };
  }

  const requiredKeys = ['video', 'audio', 'poster', 'sheet', 'flashcards', 'quiz', 'mindmap'];
  const normalizedMedia = {};
  for (const key of requiredKeys) {
    const entry = raw.media[key];
    if (!entry || typeof entry !== 'object') {
      return { ok: false, error: `manifest.json: Feld media.${key} fehlt.` };
    }
    const status = entry.status === 'standard_only'
      ? 'standard_only'
      : (entry.status === 'pending' ? 'pending' : 'included');
    if (status === 'included') {
      if (!isSafeLocalFilename(entry.file)) {
        return { ok: false, error: `manifest.json: media.${key}.file "${entry.file}" ist kein sicherer lokaler Dateiname.` };
      }
    }
    normalizedMedia[key] = {
      status,
      file: status === 'included' ? entry.file.trim() : null,
      title: typeof entry.title === 'string' ? entry.title.trim() : key,
      description: typeof entry.description === 'string' ? entry.description.trim() : '',
      downloadName: isSafeLocalFilename(entry.downloadName) ? entry.downloadName.trim() : (entry.file || key),
    };
  }

  return {
    ok: true,
    data: {
      version: 1,
      trainerId: raw.trainerId,
      title: raw.title.trim(),
      practiceLabel: typeof raw.practiceLabel === 'string' ? raw.practiceLabel.trim() : 'Praxis (Sandbox)',
      sheetTabLabel: typeof raw.sheetTabLabel === 'string' ? raw.sheetTabLabel.trim() : '📄 Spickzettel',
      tipText: typeof raw.tipText === 'string'
        ? raw.tipText.trim()
        : 'Tipp: Erst Theorie schauen/hören, dann direkt in der Praxis üben!',
      media: normalizedMedia,
    },
  };
}

export function extractCardText(side) {
  if (!side) return '';
  if (typeof side === 'string') return side.trim();
  if (typeof side === 'object' && Array.isArray(side.flashcardContentBlock)) {
    return side.flashcardContentBlock
      .map((b) => (b && typeof b.content === 'string' ? b.content : ''))
      .join('\n')
      .trim();
  }
  return '';
}

export function validateFlashcards(raw) {
  const cards = Array.isArray(raw) ? raw : raw?.cards;
  if (!Array.isArray(cards) || cards.length === 0) {
    return { ok: false, error: 'Lernkarten-Datei enthaelt keine gueltige Kartenliste.' };
  }
  const normalized = [];
  for (let i = 0; i < cards.length; i += 1) {
    const item = cards[i];
    if (!item || typeof item !== 'object') {
      return { ok: false, error: `Lernkarte ${i + 1} hat ein ungueltiges Format.` };
    }
    const front = extractCardText(item.front);
    const back = extractCardText(item.back);
    if (!front || !back) {
      return { ok: false, error: `Lernkarte ${i + 1} braucht eine nichtleere Vorder- und Rueckseite.` };
    }
    if (front.length > MAX_TEXT_LENGTH || back.length > MAX_TEXT_LENGTH) {
      return { ok: false, error: `Lernkarte ${i + 1} ueberschreitet die zulaessige Textlaenge.` };
    }
    normalized.push({ front, back });
  }
  return {
    ok: true,
    data: {
      title: typeof raw?.title === 'string' ? raw.title : 'Lernkarten',
      cards: normalized,
    },
  };
}

export function validateQuiz(raw) {
  const questions = Array.isArray(raw) ? raw : raw?.questions;
  if (!Array.isArray(questions) || questions.length === 0) {
    return { ok: false, error: 'Quiz-Datei enthaelt keine gueltige Fragenliste.' };
  }
  const normalized = [];
  for (let i = 0; i < questions.length; i += 1) {
    const q = questions[i];
    if (!q || typeof q !== 'object') {
      return { ok: false, error: `Quizfrage ${i + 1} hat ein ungueltiges Format.` };
    }
    const prompt = typeof q.question === 'string' ? q.question.trim() : '';
    if (!prompt || prompt.length > MAX_TEXT_LENGTH) {
      return { ok: false, error: `Quizfrage ${i + 1} hat keinen gueltigen Fragetext.` };
    }
    const hint = typeof q.hint === 'string' ? q.hint.trim() : '';

    if (Array.isArray(q.answerOptions) && q.answerOptions.length >= 2) {
      let correctCount = 0;
      const opts = [];
      for (let j = 0; j < q.answerOptions.length; j += 1) {
        const o = q.answerOptions[j];
        if (!o || typeof o !== 'object' || typeof o.text !== 'string' || !o.text.trim()) {
          return { ok: false, error: `Quizfrage ${i + 1}, Option ${j + 1} ist ungueltig.` };
        }
        const isCorrect = Boolean(o.isCorrect);
        if (isCorrect) correctCount += 1;
        opts.push({
          text: o.text.trim(),
          isCorrect,
          rationale: typeof o.rationale === 'string' ? o.rationale.trim() : '',
        });
      }
      if (correctCount < 1) {
        return { ok: false, error: `Quizfrage ${i + 1} hat keine als richtig markierte Antwort.` };
      }
      const normalizedType = q.type === 'multiple_select'
        ? 'multiple_select'
        : (q.type === 'multiple_choice' ? 'multiple_choice' : (correctCount > 1 ? 'multiple_select' : 'multiple_choice'));
      normalized.push({
        type: normalizedType,
        question: prompt,
        hint,
        answerOptions: opts,
      });
    } else if (
      q.type === 'fill_in_the_blank'
      && Array.isArray(q.acceptableAnswers || q.acceptedAnswers)
      && (q.acceptableAnswers || q.acceptedAnswers).length > 0
    ) {
      const accepted = (q.acceptableAnswers || q.acceptedAnswers)
        .map((a) => String(a).trim())
        .filter(Boolean);
      normalized.push({
        type: 'fill_in_the_blank',
        question: prompt,
        hint,
        bestAnswer: typeof q.bestAnswer === 'string' ? q.bestAnswer.trim() : accepted[0],
        acceptableAnswers: accepted,
        rationale: typeof q.rationale === 'string'
          ? q.rationale.trim()
          : (typeof q.explanation === 'string' ? q.explanation.trim() : ''),
      });
    } else if (
      q.type === 'short_answer'
      && q.grading
      && typeof q.grading.modelAnswer === 'string'
      && q.grading.modelAnswer.trim().length > 0
    ) {
      normalized.push({
        type: 'short_answer',
        question: prompt,
        hint,
        modelAnswer: q.grading.modelAnswer.trim(),
        rationale: typeof q.grading.rationale === 'string' ? q.grading.rationale.trim() : '',
      });
    } else {
      return { ok: false, error: `Quizfrage ${i + 1} hat keine gueltigen Antwortoptionen.` };
    }
  }
  return {
    ok: true,
    data: {
      title: typeof raw?.title === 'string' ? raw.title : 'Quiz',
      questions: normalized,
    },
  };
}

export function validateMindmap(raw) {
  if (!raw || typeof raw !== 'object' || typeof raw.name !== 'string' || !raw.name.trim()) {
    return { ok: false, error: 'Mindmap-Datei benoetigt ein Wurzelobjekt mit nichtleerem "name".' };
  }
  let count = 0;

  function checkNode(node, depth) {
    if (depth > MAX_MINDMAP_DEPTH) {
      return `Mindmap ueberschreitet die maximale Tiefe (${MAX_MINDMAP_DEPTH}).`;
    }
    count += 1;
    if (count > MAX_MINDMAP_NODES) {
      return `Mindmap ueberschreitet die maximale Knotenzahl (${MAX_MINDMAP_NODES}).`;
    }
    if (!node || typeof node !== 'object' || typeof node.name !== 'string' || !node.name.trim()) {
      return 'Mindmap-Knoten benoetigt einen nichtleeren Namen.';
    }
    if (node.name.length > 350) {
      return 'Mindmap-Knotenname ist zu lang.';
    }
    if (node.children !== undefined) {
      if (!Array.isArray(node.children)) {
        return 'Mindmap "children" muss ein Array sein.';
      }
      for (const child of node.children) {
        const err = checkNode(child, depth + 1);
        if (err) return err;
      }
    }
    return null;
  }

  const err = checkNode(raw, 1);
  if (err) return { ok: false, error: err };
  return { ok: true, data: raw, nodeCount: count };
}

export function validateMarkdownSheet(text) {
  if (typeof text !== 'string' || text.trim().length < 20) {
    return { ok: false, error: 'Spickzettel-Markdown ist leer oder ungueltig.' };
  }
  const externalUrls = findExternalUrls(text);
  if (externalUrls.length > 0) {
    return {
      ok: false,
      error: `Spickzettel enthaelt unerlaubte externe URLs: ${externalUrls.slice(0, 3).join(', ')}`,
    };
  }
  return { ok: true, text };
}
