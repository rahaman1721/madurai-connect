import { containsNonCivicServiceRequest } from '../utils/complaintValidation.ts';
import type { LanguageCode } from '../types/domain.ts';
import { getSupabaseClient } from './supabaseClient.ts';

export interface AiAssistSuggestion {
  suggestedCategoryId: string;
  suggestedSubcategoryId: string;
  rejected: boolean;
  rationale: string;
  source: 'gemini_2_0_flash' | 'deterministic_rules';
}

export interface AiPolishResult {
  polishedTitle: string;
  polishedDescription: string;
  source: 'gemini_2_0_flash' | 'deterministic_rules';
}

const KEYWORD_MAP: Array<{ categoryId: string; subcategoryId: string; words: string[]; rationale: string }> = [
  { categoryId: 'electricity', subcategoryId: 'exposed_wire', words: ['wire', 'transformer', 'spark', 'electric', 'power', 'மின்சார', 'கம்பி'], rationale: 'Matches electrical infrastructure keywords.' },
  { categoryId: 'drainage', subcategoryId: 'sewage_overflow', words: ['drain', 'sewage', 'wastewater', 'manhole', 'gutter', 'கழிவுநீர்', 'வடிகால்'], rationale: 'Matches drainage & sewage keywords.' },
  { categoryId: 'water', subcategoryId: 'pipe_leak', words: ['drinking water', 'water supply', 'water pipe', 'pipe', 'leak', 'tap', 'water', 'குடிநீர்', 'குழாய்'], rationale: 'Matches drinking water supply keywords.' },
  { categoryId: 'garbage', subcategoryId: 'uncollected_waste', words: ['garbage', 'trash', 'waste', 'bin', 'dump', 'குப்பை'], rationale: 'Matches sanitation & garbage keywords.' },
  { categoryId: 'streetlights', subcategoryId: 'light_out', words: ['streetlight', 'lamp', 'dark', 'தெருவிளக்கு'], rationale: 'Matches street lighting keywords.' },
  { categoryId: 'roads', subcategoryId: 'pothole', words: ['pothole', 'road', 'asphalt', 'footpath', 'சாலை', 'குழி'], rationale: 'Matches road or footpath keywords.' },
  { categoryId: 'safety', subcategoryId: 'traffic_hazard', words: ['traffic', 'signal', 'unsafe', 'police', 'போக்குவரத்து'], rationale: 'Matches public safety keywords.' },
];

export async function requestAiClassification(params: {
  consentGranted: boolean;
  title: string;
  description: string;
  locality: string;
  language: LanguageCode;
}): Promise<AiAssistSuggestion> {
  if (!params.consentGranted) {
    throw new Error('Explicit AI assistance consent is required before analyzing complaint text.');
  }

  const combined = `${params.title} ${params.description}`;
  if (containsNonCivicServiceRequest(combined)) {
    return {
      suggestedCategoryId: 'other',
      suggestedSubcategoryId: 'public_civic_general',
      rejected: true,
      rationale: 'Detected private home/commercial repair request instead of a public civic issue.',
      source: 'deterministic_rules',
    };
  }

  const client = getSupabaseClient();
  if (client) {
    const { data, error } = await client.functions.invoke('ai-assist', {
      body: {
        mode: 'classify',
        consentGranted: true,
        language: params.language,
        title: params.title,
        description: params.description,
        locality: params.locality,
      },
    });
    if (!error && data?.suggestedCategoryId) {
      return data as AiAssistSuggestion;
    }
  }

  const lower = combined.toLowerCase();
  for (const rule of KEYWORD_MAP) {
    if (rule.words.some((w) => lower.includes(w))) {
      return {
        suggestedCategoryId: rule.categoryId,
        suggestedSubcategoryId: rule.subcategoryId,
        rejected: false,
        rationale: rule.rationale,
        source: 'deterministic_rules',
      };
    }
  }

  return {
    suggestedCategoryId: 'other',
    suggestedSubcategoryId: 'public_civic_general',
    rejected: false,
    rationale: 'General civic issue suggested locally.',
    source: 'deterministic_rules',
  };
}

export async function requestAiPolish(params: {
  consentGranted: boolean;
  title: string;
  description: string;
  locality: string;
  language: LanguageCode;
}): Promise<AiPolishResult> {
  if (!params.consentGranted) {
    throw new Error('Explicit AI assistance consent is required before polishing text.');
  }

  const client = getSupabaseClient();
  if (client) {
    const { data, error } = await client.functions.invoke('ai-assist', {
      body: {
        mode: 'polish',
        consentGranted: true,
        language: params.language,
        title: params.title,
        description: params.description,
        locality: params.locality,
      },
    });
    if (!error && data?.polishedDescription) {
      return data as AiPolishResult;
    }
  }

  const trimmedTitle = params.title.trim();
  const cleanTitle = trimmedTitle
    ? `${trimmedTitle.charAt(0).toUpperCase()}${trimmedTitle.slice(1)}`
    : 'Madurai Civic Issue Report';
  const cleanDesc = `${params.description.trim()}${
    params.locality && !params.description.toLowerCase().includes(params.locality.toLowerCase())
      ? ` Location: ${params.locality}, Madurai.`
      : ''
  }`;

  return {
    polishedTitle: cleanTitle,
    polishedDescription: cleanDesc,
    source: 'deterministic_rules',
  };
}
