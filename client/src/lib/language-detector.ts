export interface LanguageOption {
  code: string;
  name: string;
  nativeName: string;
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { code: 'en', name: 'English', nativeName: 'English' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी' },
  { code: 'kn', name: 'Kannada', nativeName: 'ಕನ್ನಡ' },
];

export interface TranslationPair {
  from: string;
  to: string;
  fromName: string;
  toName: string;
}

export function getAvailableTranslations(detectedLanguage: string): TranslationPair[] {
  const pairs: TranslationPair[] = [];
  
  switch (detectedLanguage) {
    case 'en':
      pairs.push(
        {
          from: 'en',
          to: 'hi',
          fromName: 'English',
          toName: 'Hindi'
        },
        {
          from: 'en',
          to: 'kn',
          fromName: 'English',
          toName: 'Kannada'
        }
      );
      break;
    case 'hi':
      pairs.push({
        from: 'hi',
        to: 'en',
        fromName: 'Hindi',
        toName: 'English'
      });
      break;
    case 'kn':
      pairs.push({
        from: 'kn',
        to: 'en',
        fromName: 'Kannada',
        toName: 'English'
      });
      break;
  }
  
  return pairs;
}

export function detectLanguageFromSpeech(text: string): string {
  // Simple heuristic-based language detection
  // In a production app, you might use a more sophisticated language detection library
  
  // Check for Devanagari script (Hindi)
  const hindiPattern = /[\u0900-\u097F]/;
  if (hindiPattern.test(text)) {
    return 'hi';
  }
  
  // Check for Kannada script
  const kannadaPattern = /[\u0C80-\u0CFF]/;
  if (kannadaPattern.test(text)) {
    return 'kn';
  }
  
  // Default to English
  return 'en';
}

export function getLanguageName(code: string): string {
  const language = SUPPORTED_LANGUAGES.find(lang => lang.code === code);
  return language?.name || code;
}

export function getNativeLanguageName(code: string): string {
  const language = SUPPORTED_LANGUAGES.find(lang => lang.code === code);
  return language?.nativeName || code;
}
