// Supabase Edge Function: ai-assist
// Opt-in Gemini 2.0 Flash civic complaint assistant with strict privacy safeguards
// and deterministic keyword fallback when AI is not configured or unavailable.

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

type AiAssistMode = 'classify' | 'polish' | 'duplicate_hint';

interface AiAssistRequest {
  mode: AiAssistMode;
  language?: 'en' | 'ta';
  consentGranted: boolean;
  title?: string;
  description?: string;
  locality?: string;
  candidateSummaries?: Array<{ id: string; categoryId: string; locality: string; title: string }>;
}

interface ClassificationRule {
  categoryId: string;
  subcategoryId: string;
  keywords: string[];
  reason: string;
}

const RULES: ClassificationRule[] = [
  {
    categoryId: 'electricity',
    subcategoryId: 'exposed_wire',
    keywords: ['wire', 'cable', 'shock', 'transformer', 'current', 'power cut', 'மின்சார', 'கம்பி', 'மின்'],
    reason: 'Matches electrical hazard or power outage keywords.',
  },
  {
    categoryId: 'drainage',
    subcategoryId: 'sewage_overflow',
    keywords: ['drain', 'sewage', 'wastewater', 'manhole', 'gutter', 'stagnant', 'flood', 'சாக்கடை', 'கழிவுநீர்', 'வடிகால்'],
    reason: 'Matches drainage, sewage overflow, or stormwater blockage keywords.',
  },
  {
    categoryId: 'water',
    subcategoryId: 'pipe_leak',
    keywords: ['drinking water', 'water supply', 'water', 'pipe', 'leak', 'tap', 'tank', 'குடிநீர்', 'குழாய்', 'தண்ணீர்'],
    reason: 'Matches drinking water supply or pipeline leakage keywords.',
  },
  {
    categoryId: 'garbage',
    subcategoryId: 'uncollected_waste',
    keywords: ['garbage', 'trash', 'waste', 'bin', 'dump', 'clean', 'குப்பை', 'தூய்மை'],
    reason: 'Matches solid waste or sanitation keywords.',
  },
  {
    categoryId: 'streetlights',
    subcategoryId: 'light_out',
    keywords: ['streetlight', 'street light', 'lamp', 'dark', 'bulb', 'தெருவிளக்கு', 'விளக்கு'],
    reason: 'Matches streetlight outage or pole maintenance keywords.',
  },
  {
    categoryId: 'roads',
    subcategoryId: 'pothole',
    keywords: ['pothole', 'road', 'asphalt', 'footpath', 'speed breaker', 'சாலை', 'குழி'],
    reason: 'Matches road surface, pothole, or footpath condition keywords.',
  },
  {
    categoryId: 'safety',
    subcategoryId: 'traffic_hazard',
    keywords: ['traffic', 'signal', 'unsafe', 'cctv', 'accident', 'police', 'போக்குவரத்து', 'பாதுகாப்பு'],
    reason: 'Matches public safety or traffic hazard keywords.',
  },
];

function classifyDeterministic(text: string) {
  const lower = text.toLowerCase();
  for (const rule of RULES) {
    if (rule.keywords.some((kw) => lower.includes(kw))) {
      return {
        suggestedCategoryId: rule.categoryId,
        suggestedSubcategoryId: rule.subcategoryId,
        confidence: 0.78,
        source: 'deterministic_rules' as const,
        rationale: rule.reason,
      };
    }
  }
  return {
    suggestedCategoryId: 'other',
    suggestedSubcategoryId: 'public_civic_general',
    confidence: 0.45,
    source: 'deterministic_rules' as const,
    rationale: 'No specific hazard keyword matched; defaulting to general public civic grievance.',
  };
}

function redactSensitiveText(input: string): string {
  // Never send Aadhaar-like 12-digit IDs, phone numbers, or emails to external LLMs.
  return input
    .replace(/\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g, '[REDACTED_ID]')
    .replace(/(?:\+91[\s-]?)?[6-9]\d{9}\b/g, '[REDACTED_PHONE]')
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[REDACTED_EMAIL]');
}

async function callGeminiIfConfigured(prompt: string): Promise<string | null> {
  const apiKey = Deno.env.get('GEMINI_API_KEY');
  if (!apiKey) return null;

  const response = await fetch(
    'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.2,
          maxOutputTokens: 400,
          responseMimeType: 'application/json',
        },
      }),
    },
  );

  if (!response.ok) {
    return null;
  }

  const data = await response.json();
  return data?.candidates?.[0]?.content?.parts?.[0]?.text ?? null;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS_HEADERS });
  }

  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
    });
  }

  try {
    const body = (await req.json()) as AiAssistRequest;
    if (!body.consentGranted) {
      return new Response(
        JSON.stringify({
          error: 'AI assistance requires explicit user consent (consentGranted=true).',
        }),
        { status: 403, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } },
      );
    }

    const safeTitle = redactSensitiveText((body.title ?? '').slice(0, 160));
    const safeDesc = redactSensitiveText((body.description ?? '').slice(0, 1200));
    const safeLocality = redactSensitiveText((body.locality ?? '').slice(0, 100));
    const lang = body.language === 'ta' ? 'ta' : 'en';

    if (body.mode === 'classify') {
      const prompt = [
        'Classify this civic public-infrastructure grievance in Madurai, India into ONE of:',
        'roads, water, drainage, garbage, streetlights, electricity, safety, other.',
        'Do NOT classify private home repairs (AC/plumbing/appliance); mark non-civic requests as rejected=true.',
        `Title: ${safeTitle}`,
        `Description: ${safeDesc}`,
        `Locality: ${safeLocality}`,
        'Respond strictly in JSON: {"suggestedCategoryId":string,"suggestedSubcategoryId":string,"rejected":boolean,"rationale":string}',
      ].join('\n');

      const raw = await callGeminiIfConfigured(prompt);
      if (raw) {
        try {
          const parsed = JSON.parse(raw);
          return new Response(JSON.stringify({ ...parsed, source: 'gemini_2_0_flash' }), {
            status: 200,
            headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
          });
        } catch {
          // Fall back cleanly if model output is malformed
        }
      }

      const fallback = classifyDeterministic(`${safeTitle} ${safeDesc}`);
      return new Response(JSON.stringify({ ...fallback, rejected: false }), {
        status: 200,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      });
    }

    if (body.mode === 'polish') {
      const prompt = [
        `Rewrite this civic complaint clearly and respectfully in ${lang === 'ta' ? 'Tamil' : 'English'} for submission to Madurai public authorities.`,
        'Preserve all factual details without adding unverified numbers or ward claims.',
        `Title: ${safeTitle}`,
        `Description: ${safeDesc}`,
        `Locality: ${safeLocality}`,
        'Respond strictly in JSON: {"polishedTitle":string,"polishedDescription":string}',
      ].join('\n');

      const raw = await callGeminiIfConfigured(prompt);
      if (raw) {
        try {
          const parsed = JSON.parse(raw);
          return new Response(JSON.stringify({ ...parsed, source: 'gemini_2_0_flash' }), {
            status: 200,
            headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
          });
        } catch {
          // Fall through
        }
      }

      return new Response(
        JSON.stringify({
          polishedTitle: safeTitle.trim() || 'Civic Issue Report',
          polishedDescription: `${safeDesc.trim()}${safeLocality ? ` (Location: ${safeLocality}, Madurai)` : ''}`,
          source: 'deterministic_rules',
        }),
        { status: 200, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } },
      );
    }

    if (body.mode === 'duplicate_hint') {
      const candidates = (body.candidateSummaries ?? []).slice(0, 10);
      const tokens = new Set(
        `${safeTitle} ${safeDesc}`
          .toLowerCase()
          .split(/[^a-z0-9\u0B80-\u0BFF]+/)
          .filter((w) => w.length > 3),
      );
      const matches = candidates
        .map((c) => {
          const score = c.title
            .toLowerCase()
            .split(/[^a-z0-9\u0B80-\u0BFF]+/)
            .filter((w) => tokens.has(w)).length;
          return { id: c.id, title: c.title, locality: c.locality, overlapScore: score };
        })
        .filter((m) => m.overlapScore >= 2)
        .sort((a, b) => b.overlapScore - a.overlapScore)
        .slice(0, 3);

      return new Response(JSON.stringify({ possibleDuplicates: matches, source: 'deterministic_rules' }), {
        status: 200,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({ error: 'Unsupported mode' }), {
      status: 400,
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({
        error: 'Unable to process AI assist request.',
        detail: err instanceof Error ? err.message : 'Unknown error',
      }),
      { status: 500, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } },
    );
  }
});
