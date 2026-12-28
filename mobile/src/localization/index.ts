import type { LanguageCode } from '../types/domain.ts';
import { EN_STRINGS } from './en.ts';
import { TA_STRINGS } from './ta.ts';

export function getStrings(language: LanguageCode) {
  return language === 'ta' ? TA_STRINGS : EN_STRINGS;
}
