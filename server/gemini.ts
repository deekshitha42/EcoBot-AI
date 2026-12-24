import { GoogleGenAI } from '@google/genai';
import type { Language, WasteAnalysisResult, WasteCategory } from '../src/types/eco.ts';

const LANGUAGE_NAME: Record<Language, string> = {
  en: 'English',
  kn: 'Kannada (ಕನ್ನಡ)',
  hi: 'Hindi (हिन्दी)',
};

const VALID_CATEGORIES = new Set<WasteCategory>([
  'plastic',
  'paper',
  'cardboard',
  'food_waste',
  'batteries',
  'electronic_waste',
  'glass',
  'metal',
  'clothes',
  'medical_waste',
  'hazardous_waste',
  'unknown',
]);

const HIGH_RISK_SAFETY_FALLBACK: Record<string, string[]> = {
  batteries: [
    'Never place batteries in household trash or regular recycling bins.',
    'Tape over exposed metal terminals before storing in a dry, non-metallic container.',
    'Never puncture, crush, heat, or disassemble a battery—hand it over only to an authorised battery or e-waste collection point.',
  ],
  medical_waste: [
    'Never place needles, syringes, blood-soiled dressings, or expired medicines in household waste or flush them down sinks or toilets.',
    'Store sharps strictly in a rigid puncture-resistant container and return medicines to a participating pharmacy or authorised biomedical take-back centre.',
  ],
  hazardous_waste: [
    'Never pour paints, solvents, pesticides, bleach, or motor oil down drains or onto soil, and never mix household chemicals.',
    'Keep hazardous items tightly sealed in original labelled containers and take them only to an authorised Household Hazardous Waste facility.',
  ],
};

let cachedClient: GoogleGenAI | null = null;
let cachedKey: string | undefined;

export function isGeminiConfigured(): boolean {
  const key = process.env.GEMINI_API_KEY?.trim();
  return Boolean(key && key !== 'MY_GEMINI_API_KEY');
}

function getGeminiClient(): GoogleGenAI {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key || key === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_NOT_CONFIGURED');
  }
  if (!cachedClient || cachedKey !== key) {
    cachedClient = new GoogleGenAI({
      apiKey: key,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
    cachedKey = key;
  }
  return cachedClient;
}

const ANALYSIS_SCHEMA = {
  type: 'object',
  properties: {
    itemName: { type: 'string', description: 'Concise identified waste item name.' },
    material: { type: 'string', description: 'Primary material composition (e.g. PET plastic, corrugated cardboard, lithium-ion).' },
    category: {
      type: 'string',
      enum: [
        'plastic',
        'paper',
        'cardboard',
        'food_waste',
        'batteries',
        'electronic_waste',
        'glass',
        'metal',
        'clothes',
        'medical_waste',
        'hazardous_waste',
        'unknown',
      ],
    },
    confidence: { type: 'string', enum: ['high', 'medium', 'low'] },
    confidencePercent: { type: 'integer', description: 'Estimated recognition certainty 0 to 100.' },
    isUnclear: {
      type: 'boolean',
      description: 'True if the photo is blurry, too dark, obstructed, contains no identifiable waste item, or certainty is low.',
    },
    uncertaintyNote: {
      type: 'string',
      description: 'If unclear or uncertain, explain why and politely ask the user to upload a clearer well-lit photo.',
    },
    recyclability: {
      type: 'string',
      enum: ['recyclable', 'compostable', 'special_disposal', 'reusable', 'non_recyclable', 'uncertain'],
    },
    recyclabilityLabel: { type: 'string', description: 'Short human-readable recyclability label.' },
    dustbinColor: { type: 'string', description: 'Recommended bin colour/type (e.g. Blue Dry Bin, Green Wet Bin, Authorised Drop-off).' },
    segregationMethod: { type: 'string', description: 'One concise sentence describing how to segregate this item before disposal.' },
    disposalInstructions: {
      type: 'array',
      items: { type: 'string' },
      description: '3 to 4 safe, practical step-by-step disposal instructions.',
    },
    recyclingPossibilities: {
      type: 'array',
      items: { type: 'string' },
      description: '2 to 3 realistic recycling outcomes or local collection channels.',
    },
    reuseIdeas: {
      type: 'array',
      items: { type: 'string' },
      description: '2 practical safe reuse ideas, or an empty array if unsafe to reuse (e.g. medical/hazardous waste).',
    },
    compostingInstructions: {
      type: 'string',
      description: 'Composting guidance if organic/compostable; otherwise briefly explain why it must not be composted.',
    },
    safetyPrecautions: {
      type: 'array',
      items: { type: 'string' },
      description: 'Important safety precautions, mandatory for batteries, e-waste, chemicals, sharps, broken glass, and medical waste.',
    },
    estimatedWeightKg: {
      type: 'number',
      description: 'Conservative estimated weight of one typical item in kilograms (e.g. 0.03 for plastic bottle, 0.0 if unclear).',
    },
    estimatedCo2SavedKg: {
      type: 'number',
      description: 'Conservative approximate CO2e avoided in kg if properly diverted/recycled instead of landfilled (0.0 if unclear or non-recyclable).',
    },
  },
  required: [
    'itemName',
    'material',
    'category',
    'confidence',
    'confidencePercent',
    'isUnclear',
    'uncertaintyNote',
    'recyclability',
    'recyclabilityLabel',
    'dustbinColor',
    'segregationMethod',
    'disposalInstructions',
    'recyclingPossibilities',
    'reuseIdeas',
    'compostingInstructions',
    'safetyPrecautions',
    'estimatedWeightKg',
    'estimatedCo2SavedKg',
  ],
};

function sanitizeStringArray(val: unknown, max = 6): string[] {
  if (!Array.isArray(val)) return [];
  return val
    .map((item) => (typeof item === 'string' ? item.trim() : ''))
    .filter(Boolean)
    .slice(0, max);
}

const PRIMARY_MODEL = 'gemini-3.5-flash-lite';
const FALLBACK_MODEL = 'gemini-helium';

function isRetryableModelError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as { status?: number; statusCode?: number; message?: string };
  const code = e.status ?? e.statusCode;
  const msg = (e.message || '').toLowerCase();
  return (
    code === 429 ||
    code === 503 ||
    msg.includes('rate limit') ||
    msg.includes('quota') ||
    msg.includes('resource_exhausted') ||
    msg.includes('high demand') ||
    msg.includes('service_unavailable') ||
    msg.includes('unavailable')
  );
}

function isQuotaOrRateLimit(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as { status?: number; statusCode?: number; message?: string };
  const code = e.status ?? e.statusCode;
  const msg = (e.message || '').toLowerCase();
  return code === 429 || msg.includes('rate limit') || msg.includes('quota') || msg.includes('resource_exhausted');
}

async function createInteractionWithResilience(
  ai: GoogleGenAI,
  params: Record<string, unknown> & { stream?: false }
): Promise<{ output_text?: string }> {
  const attempts: Array<{ model: string; delayMs: number }> = [
    { model: PRIMARY_MODEL, delayMs: 0 },
    { model: FALLBACK_MODEL, delayMs: 200 },
    { model: PRIMARY_MODEL, delayMs: 1200 },
  ];
  let lastError: unknown;
  for (let i = 0; i < attempts.length; i++) {
    const attempt = attempts[i];
    if (attempt.delayMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, attempt.delayMs));
    }
    try {
      const interaction = await ai.interactions.create({
        ...(params as unknown as Parameters<typeof ai.interactions.create>[0]),
        model: attempt.model,
        stream: false,
      });
      return interaction as { output_text?: string };
    } catch (err) {
      lastError = err;
      if (!isRetryableModelError(err)) {
        throw err;
      }
      // On 429 quota exhaustion, skip retrying the same exhausted model immediately
      if (isQuotaOrRateLimit(err) && i === 0) {
        continue;
      }
    }
  }
  throw lastError;
}

function normalizeCategory(raw: unknown): WasteCategory {
  const val = String(raw ?? 'unknown').trim().toLowerCase().replace(/[\s-]+/g, '_');
  if (VALID_CATEGORIES.has(val as WasteCategory)) {
    return val as WasteCategory;
  }
  if (val.includes('plastic') || val.includes('bottle') || val.includes('pet') || val.includes('hdpe')) return 'plastic';
  if (val.includes('cardboard') || val.includes('carton') || val.includes('corrugated')) return 'cardboard';
  if (val.includes('paper') || val.includes('newspaper') || val.includes('magazine')) return 'paper';
  if (val.includes('food') || val.includes('organic') || val.includes('compost') || val.includes('vegetable') || val.includes('fruit') || val.includes('eggshell') || val.includes('egg_shell') || val.includes('coconut') || val.includes('shell')) return 'food_waste';
  if (val.includes('batter')) return 'batteries';
  if (val.includes('electron') || val.includes('e_waste') || val.includes('ewaste') || val.includes('phone') || val.includes('cable')) return 'electronic_waste';
  if (val.includes('glass') || val.includes('jar')) return 'glass';
  if (val.includes('metal') || val.includes('alumin') || val.includes('steel') || val.includes('tin') || val.includes('can')) return 'metal';
  if (val.includes('cloth') || val.includes('textile') || val.includes('fabric') || val.includes('garment')) return 'clothes';
  if (val.includes('medical') || val.includes('syringe') || val.includes('needle') || val.includes('pharma') || val.includes('medicine')) return 'medical_waste';
  if (val.includes('hazard') || val.includes('chemical') || val.includes('paint') || val.includes('pesticide') || val.includes('solvent')) return 'hazardous_waste';
  return 'unknown';
}

function formatNormalizedAnalysis(
  parsed: Record<string, unknown>,
  localHint?: string
): Omit<WasteAnalysisResult, 'id' | 'savedToDatabase' | 'imagePreview' | 'createdAt'> {
  const category = normalizeCategory(parsed.category);
  const isUnclear = Boolean(parsed.isUnclear) || category === 'unknown';
  const confidenceRaw = String(parsed.confidence ?? (isUnclear ? 'low' : 'medium')).toLowerCase();
  const confidence =
    confidenceRaw === 'high' || confidenceRaw === 'medium' || confidenceRaw === 'low'
      ? confidenceRaw
      : 'medium';

  const safetyPrecautions = sanitizeStringArray(parsed.safetyPrecautions);
  const mandatorySafety = HIGH_RISK_SAFETY_FALLBACK[category];
  if (mandatorySafety) {
    for (const rule of mandatorySafety) {
      if (!safetyPrecautions.some((s) => s.toLowerCase().includes(rule.slice(0, 22).toLowerCase()))) {
        safetyPrecautions.unshift(rule);
      }
    }
  }

  const isHighRisk = category === 'batteries' || category === 'medical_waste' || category === 'hazardous_waste';

  const rawRecyclability = String(parsed.recyclability ?? 'uncertain').toLowerCase().replace(/[\s-]+/g, '_');
  const allowedRecyclability = new Set([
    'recyclable',
    'compostable',
    'special_disposal',
    'reusable',
    'non_recyclable',
    'uncertain',
  ]);
  const recyclability = isUnclear
    ? 'uncertain'
    : isHighRisk || category === 'electronic_waste'
      ? 'special_disposal'
      : allowedRecyclability.has(rawRecyclability)
        ? rawRecyclability
        : category === 'food_waste'
          ? 'compostable'
          : category === 'clothes'
            ? 'reusable'
            : 'recyclable';

  const rawWeight = Number(parsed.estimatedWeightKg);
  const rawCo2 = Number(parsed.estimatedCo2SavedKg);

  return {
    itemName: typeof parsed.itemName === 'string' && parsed.itemName.trim() ? parsed.itemName.trim() : 'Unidentified item',
    material: typeof parsed.material === 'string' && parsed.material.trim() ? parsed.material.trim() : 'Unknown',
    category,
    confidence,
    confidencePercent: Math.max(0, Math.min(100, Math.round(Number(parsed.confidencePercent) || (isUnclear ? 20 : 75)))),
    isUnclear,
    uncertaintyNote: typeof parsed.uncertaintyNote === 'string' ? parsed.uncertaintyNote.trim() : '',
    recyclability: recyclability as WasteAnalysisResult['recyclability'],
    recyclabilityLabel: typeof parsed.recyclabilityLabel === 'string' && parsed.recyclabilityLabel.trim() ? parsed.recyclabilityLabel.trim() : recyclability.replace('_', ' '),
    dustbinColor: typeof parsed.dustbinColor === 'string' && parsed.dustbinColor.trim() ? parsed.dustbinColor.trim() : 'Check local guidance',
    segregationMethod: typeof parsed.segregationMethod === 'string' ? parsed.segregationMethod.trim() : '',
    disposalInstructions: sanitizeStringArray(parsed.disposalInstructions),
    recyclingPossibilities: sanitizeStringArray(parsed.recyclingPossibilities),
    reuseIdeas: category === 'medical_waste' || category === 'hazardous_waste' ? [] : sanitizeStringArray(parsed.reuseIdeas),
    compostingInstructions: typeof parsed.compostingInstructions === 'string' ? parsed.compostingInstructions.trim() : '',
    safetyPrecautions: safetyPrecautions.slice(0, 6),
    localRecommendation:
      localHint ||
      'Check the Nearby Recycling Centres map to find verified collection facilities and verify accepted waste types before visiting.',
    estimatedWeightKg: isUnclear || !Number.isFinite(rawWeight) ? 0 : Math.max(0, Math.min(25, Number(rawWeight.toFixed(3)))),
    estimatedCo2SavedKg:
      isUnclear || recyclability === 'non_recyclable' || !Number.isFinite(rawCo2)
        ? 0
        : Math.max(0, Math.min(50, Number(rawCo2.toFixed(3)))),
  };
}

export async function analyzeWasteImageWithGemini(
  base64Data: string,
  mimeType: string,
  language: Language,
  itemNameHint?: string,
  localHint?: string
): Promise<Omit<WasteAnalysisResult, 'id' | 'savedToDatabase' | 'imagePreview' | 'createdAt'>> {
  const ai = getGeminiClient();
  const targetLang = LANGUAGE_NAME[language] || 'English';
  const cleanHint = itemNameHint?.trim() ? itemNameHint.trim().slice(0, 120) : '';

  const systemInstruction = `You are EcoBot AI, an environmental waste-segregation and recycling vision expert.
Carefully inspect the uploaded photograph. ${cleanHint ? `The user also provided an optional hint: "${cleanHint}". Verify it against the image carefully.` : 'Do not require any text description from the user.'}
Identify the primary waste item and its material, then classify it into exactly one supported category:
plastic, paper, cardboard, food_waste, batteries, electronic_waste, glass, metal, clothes, medical_waste, hazardous_waste, or unknown.

SPECIFIC RECOGNITION GUIDANCE:
- Clear or coloured PET/HDPE plastic bottles, caps, jugs, cups, and wrappers -> category: "plastic", recyclability: "recyclable".
- Natural organic shells such as eggshells, coconut shells, nutshells, or fruit/vegetable peels -> category: "food_waste", recyclability: "compostable" (note coconut shells break down slowly and can be shredded or used as craft/planter bowls; seashells are mainly calcium carbonate—mention reuse/garden/craft or local waste rules clearly).
- Only set isUnclear: true if the image is genuinely blank, pitch dark, severely blurred, or shows no identifiable object at all. Do NOT mark recognizable everyday items (like a bottle, shell, peel, can, paper, box, or cable) as unclear.

STRICT SAFETY RULES (NEVER VIOLATE):
- For batteries, electronic_waste, medical_waste, or hazardous_waste:
  - Set recyclability to "special_disposal".
  - NEVER recommend regular household trash, burning, pouring down drains/sinks/toilets, puncturing, crushing, opening batteries, or DIY chemical mixing.
  - Always direct users to authorised collection points, pharmacies (for medicines), biomedical waste rules, or Household Hazardous Waste (HHW) facilities.
  - Leave reuseIdeas empty for medical_waste and unsafe hazardous items.

Write every human-readable text field in ${targetLang}. Keep category, confidence, and recyclability enum values strictly in lowercase English as specified by the JSON schema.
For estimatedWeightKg and estimatedCo2SavedKg, give realistic conservative single-item estimates (or 0 if unclear or non-recyclable).`;

  const interaction = await createInteractionWithResilience(ai, {
    system_instruction: systemInstruction,
    input: [
      {
        type: 'image',
        mime_type: mimeType,
        data: base64Data,
      },
      {
        type: 'text',
        text: cleanHint
          ? `Identify this waste item from the image (user hint: "${cleanHint}") and return structured JSON disposal guidance in ${targetLang}.`
          : `Identify this waste item from the image and return structured JSON disposal guidance in ${targetLang}.`,
      },
    ],
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: ANALYSIS_SCHEMA,
    },
    store: false,
  });

  const rawText = interaction.output_text?.trim();
  if (!rawText) {
    throw new Error('EMPTY_MODEL_RESPONSE');
  }

  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(rawText) as Record<string, unknown>;
  } catch {
    throw new Error('INVALID_MODEL_JSON');
  }

  return formatNormalizedAnalysis(parsed, localHint);
}

export async function identifyWasteByNameWithGemini(
  itemName: string,
  language: Language,
  localHint?: string
): Promise<Omit<WasteAnalysisResult, 'id' | 'savedToDatabase' | 'imagePreview' | 'createdAt'>> {
  const ai = getGeminiClient();
  const targetLang = LANGUAGE_NAME[language] || 'English';
  const cleanName = itemName.trim().slice(0, 140);

  const systemInstruction = `You are EcoBot AI, an environmental waste-segregation and recycling expert.
The user typed a waste item name instead of uploading a photo. Identify its typical material, classify it into exactly one supported category:
plastic, paper, cardboard, food_waste, batteries, electronic_waste, glass, metal, clothes, medical_waste, hazardous_waste, or unknown,
and return safe, practical segregation, recycling, reuse, composting, and safety instructions.

GUIDANCE:
- Plastic bottle -> "plastic", recyclable.
- Eggshell / coconut shell / vegetable peel / fruit peel / tea leaves -> "food_waste", compostable (note hard coconut shells decompose slowly and seashells are best reused or placed per local dry/inert waste guidance rather than fast kitchen compost).
- If the entered text is nonsensical or not a recognizable item, set isUnclear: true, category: "unknown", and ask the user to enter a specific item name (e.g. "plastic bottle", "coconut shell", "AA battery").

STRICT SAFETY RULES (NEVER VIOLATE):
- For batteries, electronic_waste, medical_waste, or hazardous_waste:
  - Set recyclability to "special_disposal".
  - NEVER recommend regular household trash, burning, pouring down drains/sinks/toilets, puncturing, crushing, opening batteries, or DIY chemical mixing.
  - Always direct users to authorised collection points, pharmacies, biomedical waste rules, or Household Hazardous Waste (HHW) facilities.
  - Leave reuseIdeas empty for medical_waste and unsafe hazardous items.

Write every human-readable text field in ${targetLang}. Keep category, confidence, and recyclability enum values strictly in lowercase English.`;

  const interaction = await createInteractionWithResilience(ai, {
    system_instruction: systemInstruction,
    input: `Provide complete waste segregation and disposal guidance for: "${cleanName}" in ${targetLang}.`,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: ANALYSIS_SCHEMA,
    },
    store: false,
  });

  const rawText = interaction.output_text?.trim();
  if (!rawText) {
    throw new Error('EMPTY_MODEL_RESPONSE');
  }

  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(rawText) as Record<string, unknown>;
  } catch {
    throw new Error('INVALID_MODEL_JSON');
  }

  return formatNormalizedAnalysis(parsed, localHint);
}

export async function chatWithEcoBot(
  history: Array<{ role: 'user' | 'assistant'; content: string }>,
  userMessage: string,
  language: Language
): Promise<string> {
  const ai = getGeminiClient();
  const targetLang = LANGUAGE_NAME[language] || 'English';

  const systemInstruction = `You are EcoBot AI, a friendly, practical environmental assistant specializing in:
- Household and community waste segregation
- Recycling best practices and contamination avoidance
- Home composting and vermicomposting
- Air, water, plastic, and soil pollution reduction
- Safe disposal of e-waste, batteries, medical waste, and household chemicals

Rules:
- Reply clearly and concisely in ${targetLang}.
- Use short readable paragraphs or clean bullet points.
- STRICT SAFETY: Never instruct users to burn waste, flush medicines down drains/toilets, throw batteries/electronics in regular trash, crush/puncture batteries, or mix household chemicals. Always direct hazardous, biomedical, and battery waste to authorised collection facilities.
- If asked about something unrelated to waste or environmental protection, politely redirect back to sustainability and waste management.
- Do not fabricate specific local addresses or claim live municipal schedules you cannot verify.`;

  const inputBlocks = [
    ...history.slice(-10).map((turn) =>
      turn.role === 'user'
        ? { type: 'user_input' as const, content: [{ type: 'text' as const, text: turn.content }] }
        : { type: 'model_output' as const, content: [{ type: 'text' as const, text: turn.content }] }
    ),
    { type: 'user_input' as const, content: [{ type: 'text' as const, text: userMessage }] },
  ];

  const interaction = await createInteractionWithResilience(ai, {
    system_instruction: systemInstruction,
    input: inputBlocks,
    store: false,
  });

  const text = interaction.output_text?.trim();
  if (!text) {
    throw new Error('EMPTY_MODEL_RESPONSE');
  }
  return text;
}
