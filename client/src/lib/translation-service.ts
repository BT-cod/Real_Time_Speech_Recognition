import { apiRequest } from './queryClient';

export interface TranslationResponse {
  translatedText: string;
  originalText: string;
  source: string;
  target: string;
}

export interface TranslationApiStatus {
  status: 'connected' | 'disconnected';
  languages?: Array<{ code: string; name: string }>;
  error?: string;
}

export class TranslationService {
  private cache = new Map<string, string>();
  private rateLimitQueue = new Map<string, number>();
  private readonly RATE_LIMIT_DELAY = 2000; // 2 seconds between requests
  
  // Simple client-side translation fallbacks
  private basicTranslations: Record<string, Record<string, string>> = {
    'en-hi': {
      'hello': 'नमस्ते',
      'thank you': 'धन्यवाद',
      'good morning': 'सुप्रभात',
      'good evening': 'शुभ संध्या',
      'how are you': 'आप कैसे हैं',
      'what is your name': 'आपका नाम क्या है',
      'nice to meet you': 'आपसे मिलकर खुशी हुई'
    },
    'en-kn': {
      'hello': 'ನಮಸ್ಕಾರ',
      'thank you': 'ಧನ್ಯವಾದಗಳು',
      'good morning': 'ಶುಭೋದಯ',
      'good evening': 'ಶುಭ ಸಂಜೆ',
      'how are you': 'ನೀವು ಹೇಗಿದ್ದೀರಿ',
      'what is your name': 'ನಿಮ್ಮ ಹೆಸರೇನು',
      'nice to meet you': 'ನಿಮ್ಮನ್ನು ಭೇಟಿಯಾಗಿ ಸಂತೋಷವಾಯಿತು'
    }
  };

  async translate(text: string, source: string, target: string): Promise<string> {
    const cacheKey = `${source}-${target}-${text}`;
    
    // Check cache first
    if (this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey)!;
    }

    // Rate limiting check
    const rateLimitKey = `${source}-${target}`;
    const lastRequest = this.rateLimitQueue.get(rateLimitKey) || 0;
    const now = Date.now();
    
    if (now - lastRequest < this.RATE_LIMIT_DELAY) {
      console.log('Rate limited, using cache or returning original');
      return text; // Return original text if rate limited
    }

    try {
      this.rateLimitQueue.set(rateLimitKey, now);
      
      const response = await apiRequest('POST', '/api/translate', {
        text,
        source,
        target
      });

      const result: TranslationResponse = await response.json();
      
      // Cache the result
      this.cache.set(cacheKey, result.translatedText);
      
      return result.translatedText;
    } catch (error) {
      console.error('Translation failed:', error);
      
      // Try basic client-side translation as fallback
      const fallbackTranslation = this.getBasicTranslation(text, source, target);
      if (fallbackTranslation) {
        console.log('Using fallback translation:', fallbackTranslation);
        return fallbackTranslation;
      }
      
      return text; // Return original text on failure
    }
  }
  
  private getBasicTranslation(text: string, source: string, target: string): string | null {
    const key = `${source}-${target}`;
    const translations = this.basicTranslations[key];
    
    if (!translations) return null;
    
    const lowerText = text.toLowerCase().trim();
    return translations[lowerText] || null;
  }

  async checkApiStatus(): Promise<TranslationApiStatus> {
    try {
      const response = await apiRequest('GET', '/api/translate/status');
      return await response.json();
    } catch (error) {
      console.error('Failed to check translation API status:', error);
      return { status: 'disconnected', error: 'Cannot connect to translation service' };
    }
  }

  clearCache(): void {
    this.cache.clear();
  }
}

export const translationService = new TranslationService();
