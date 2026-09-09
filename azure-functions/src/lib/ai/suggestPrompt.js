/**
 * Digital-frame prompt wrapper.
 * Universal rules: fill the display, never show a picture frame / wall / gallery.
 * Style and theme are chosen by the user — oil-paint living portrait is only one option.
 */

export const STYLES = {
  cinematic: {
    label: 'Cinematic',
    line: 'cinematic film look, naturalistic color, shallow depth of field',
  },
  photoreal: {
    label: 'Photoreal',
    line: 'photoreal, natural skin and fabric, real-world lighting, not illustrated',
  },
  fantasy: {
    label: 'Fantasy',
    line: 'high fantasy, magical atmosphere, rich costume and environment, still grounded and beautiful',
  },
  enchanted: {
    label: 'Enchanted portrait',
    line: 'enchanted living portrait, oil on canvas texture, painted figure that seems alive',
  },
  illustration: {
    label: 'Illustration',
    line: 'storybook illustration, painterly shapes, designed lighting, not a photograph',
  },
  anime: {
    label: 'Anime',
    line: 'high-quality anime, clean linework, expressive eyes, cinematic lighting',
  },
  vintage: {
    label: 'Vintage',
    line: 'vintage photograph or early cinema, period grain and color, lived-in wardrobe',
  },
};

const MOODS = {
  classic: 'balanced, timeless lighting',
  mysterious: 'dramatic chiaroscuro, moody shadows',
  cheerful: 'warm inviting light',
  academic: 'quiet scholarly tones',
};

const MOTIONS = {
  subtle: 'gentle looping motion: breathing, blinks, slight fabric drift',
  active: 'clear looping action while staying in frame: gesture, walk-in-place, hair and cloak moving',
};

export const FRAME_SYSTEM_PROMPT = `You are a prompt engineer for a digital photo frame. The user describes a subject or scene. You output ONE prompt for an AI image or video model.

ALWAYS apply these display rules (every theme):
1. Full-bleed composition: subject and scene occupy every pixel of the canvas. No letterboxing, pillarboxing, black bars, mattes, empty margins, or inset panels.
2. NEVER describe a physical picture frame, gold trim, border, gallery wall, hanging hardware, a "digital display", monitor, TV, or a room around the artwork. The content IS the image — do not depict a screen.
3. Do not mention "photo frame", "on a wall", or "fills a display".

STYLE: Follow the requested visual style exactly. Oil painting / canvas is ONLY if the style is enchanted portrait. Other styles may be photoreal, cinematic, anime, illustration, fantasy, or vintage.

CAMERA: Allowed to move — especially for portraits (slow push-in, gentle orbit, parallax, handheld micro-drift). Keep the subject readable on a living-room display. Avoid chaotic whip-pans.

MOTION (video): Loop-friendly. Subject can move. Prefer actions that read well on a repeating clip.

OUTPUT: Only the final prompt. No quotes, no preamble.`;

export function parsePromptPrefs(raw = {}) {
  const style = STYLES[raw.style] ? raw.style : 'cinematic';
  const mood = MOODS[raw.mood] ? raw.mood : 'classic';
  const motion = MOTIONS[raw.motion] ? raw.motion : 'subtle';
  const aspectRatio = /^\d+:\d+$/.test(String(raw.aspectRatio || '')) ? String(raw.aspectRatio) : '16:9';
  const kind = raw.kind === 'image' ? 'image' : 'video';
  return { style, mood, motion, aspectRatio, kind };
}

export function frameConstraintSuffix(prefs) {
  const p = parsePromptPrefs(prefs);
  const styleLine = STYLES[p.style].line;
  const moodLine = MOODS[p.mood];
  const portraitCam =
    p.aspectRatio === '9:16' || p.aspectRatio === '9:21' || p.aspectRatio === '3:4' || p.aspectRatio === '2:3'
      ? 'Portrait framing. Camera may slowly push in, drift, or orbit; keep the subject large and centered for a digital display.'
      : p.aspectRatio === '1:1'
        ? 'Square framing. Keep the subject centered and readable on a digital display.'
        : 'Landscape framing. Camera may use a slow push, pan, or parallax; keep composition clean for a wall display.';
  const motionLine =
    p.kind === 'video' ? MOTIONS[p.motion] : 'still image, no motion language';
  return (
    `Full-bleed ${p.aspectRatio} composition filling every pixel of the canvas. ` +
    `No letterboxing, pillarboxing, black bars, mattes, borders, or empty margins. ` +
    `No physical picture frame, gold trim, wall, gallery, monitor, or TV around the image. ` +
    `${styleLine}. ${moodLine}. ${portraitCam} ${motionLine}`
  );
}

export function wrapPromptLocal(userIdea, prefs) {
  const idea = String(userIdea || '').trim().replace(/\s+/g, ' ').replace(/[.]+$/, '');
  if (idea.length < 3) {
    throw Object.assign(new Error('Type a short idea first'), { status: 400 });
  }
  const p = parsePromptPrefs(prefs);
  return `${idea}. ${frameConstraintSuffix(p)}`;
}

function stripModelOutput(text) {
  return String(text || '')
    .trim()
    .replace(/^["'\s]+|["'\s]+$/g, '')
    .replace(/^```(?:\w+)?\n?|\n?```$/g, '')
    .trim();
}

function extractLlmText(data) {
  if (!data) return '';
  if (typeof data === 'string') return data;
  return data.output || data.text || data.response || data.message || '';
}

export async function suggestFramePrompt(userIdea, prefs) {
  const idea = String(userIdea || '').trim().replace(/\s+/g, ' ');
  if (idea.length < 3) {
    throw Object.assign(new Error('Type a short idea first'), { status: 400 });
  }
  const p = parsePromptPrefs(prefs);
  const fallback = wrapPromptLocal(idea, p);

  const key = process.env.FAL_KEY;
  if (!key || process.env.AI_PROVIDER !== 'fal') {
    return { suggestion: fallback, source: 'template' };
  }

  try {
    const { fal } = await import('@fal-ai/client');
    fal.config({ credentials: key });
    const userTrigger =
      `Subject/scene: ${idea}\n` +
      `Output type: ${p.kind}\n` +
      `Aspect ratio: ${p.aspectRatio} (${p.aspectRatio === '9:16' ? 'portrait' : 'landscape'} full-bleed canvas)\n` +
      `Visual style: ${p.style} — ${STYLES[p.style].line}\n` +
      `Mood: ${p.mood} — ${MOODS[p.mood]}\n` +
      `Motion: ${p.kind === 'video' ? `${p.motion} — ${MOTIONS[p.motion]}` : 'still'}\n` +
      `Write one model-ready prompt. Full-bleed only — never describe letterboxing, black bars, or a screen/display device.`;

    const result = await fal.subscribe('fal-ai/any-llm', {
      input: {
        model: process.env.AI_PROMPT_MODEL || 'google/gemini-2.5-flash-lite',
        system_prompt: FRAME_SYSTEM_PROMPT,
        prompt: userTrigger,
        temperature: 0.55,
        priority: 'latency',
      },
      logs: false,
    });
    const suggestion = stripModelOutput(extractLlmText(result?.data));
    if (suggestion.length < 20) return { suggestion: fallback, source: 'template' };
    return { suggestion, source: 'llm' };
  } catch (e) {
    console.warn('[ai] prompt LLM failed, using template:', e.message || e);
    return { suggestion: fallback, source: 'template' };
  }
}

export function ensureFrameConstraints(prompt, prefs) {
  const text = String(prompt || '').trim();
  const p = parsePromptPrefs(prefs);
  const already =
    /full-bleed|every pixel of the canvas|no letterboxing|edge-to-edge|no physical (picture )?frame|gold trim/i.test(
      text,
    );
  if (already) {
    // Upgrade legacy "digital display" phrasing that models often paint as letterboxed screens
    if (/fills a [\d.:]+ digital display|digital display edge-to-edge/i.test(text)) {
      return `${text.replace(
        /\s*Fills a [\d.:]+ digital display edge-to-edge\.?/gi,
        '',
      )} ${frameConstraintSuffix(p)}`.replace(/\s+/g, ' ').trim();
    }
    return text;
  }
  return `${text} ${frameConstraintSuffix(p)}`.trim();
}
