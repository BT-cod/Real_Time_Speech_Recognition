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

  async translate(text: string, source: string, target: string): Promise<string> {
    const cacheKey = `${source}-${target}-${text}`;
    
    // Check cache first
    if (this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey)!;
    }

    try {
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
      return text; // Return original text on failure
    }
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
