import { useEffect, useRef, useState, useCallback } from 'react';
import { detectLanguageFromSpeech } from '@/lib/language-detector';

export interface SpeechRecognitionResult {
  text: string;
  confidence: number;
  isFinal: boolean;
}

export function useSpeechRecognition() {
  const [isListening, setIsListening] = useState(false);
  const [isSupported, setIsSupported] = useState(false);
  const [currentTranscript, setCurrentTranscript] = useState('');
  const [detectedLanguage, setDetectedLanguage] = useState('en');
  const [error, setError] = useState<string | null>(null);
  
  const recognitionRef = useRef<any>(null);
  const onTranscriptRef = useRef<((result: SpeechRecognitionResult) => void) | null>(null);

  useEffect(() => {
    // Check if Web Speech API is supported
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    
    if (SpeechRecognition) {
      setIsSupported(true);
      
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = 'en-US';
      recognition.maxAlternatives = 1;
      
      recognition.onstart = () => {
        console.log('Speech recognition started');
        setIsListening(true);
        setError(null);
      };

      recognition.onend = () => {
        console.log('Speech recognition ended');
        setIsListening(false);
        // Auto-restart if we were supposed to be listening
        if (isListening) {
          setTimeout(() => {
            if (recognitionRef.current && !isListening) {
              try {
                recognitionRef.current.start();
              } catch (e) {
                console.error('Failed to restart recognition:', e);
              }
            }
          }, 100);
        }
      };

      recognition.onerror = (event: any) => {
        console.error('Speech recognition error:', event.error);
        if (event.error !== 'aborted' && event.error !== 'network') {
          setError(`Speech recognition error: ${event.error}`);
        }
        setIsListening(false);
        
        // Auto-restart on network errors after a delay
        if (event.error === 'network') {
          console.log('Network error, attempting to restart speech recognition...');
          setTimeout(() => {
            if (recognitionRef.current && !isListening) {
              try {
                recognitionRef.current.start();
              } catch (e) {
                console.error('Failed to restart after network error:', e);
              }
            }
          }, 2000);
        }
      };

      recognition.onresult = (event: any) => {
        let interimTranscript = '';
        let finalTranscript = '';

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const transcript = event.results[i][0].transcript;
          const confidence = event.results[i][0].confidence || 0.5;

          if (event.results[i].isFinal) {
            finalTranscript += transcript + ' ';
            
            // Detect language and trigger callback
            const detectedLang = detectLanguageFromSpeech(transcript);
            setDetectedLanguage(detectedLang);
            
            if (onTranscriptRef.current) {
              onTranscriptRef.current({
                text: transcript.trim(),
                confidence,
                isFinal: true
              });
            }
          } else {
            interimTranscript += transcript;
          }
        }

        setCurrentTranscript(finalTranscript + interimTranscript);

        // Send interim results too
        if (interimTranscript && onTranscriptRef.current) {
          onTranscriptRef.current({
            text: interimTranscript.trim(),
            confidence: 0.5,
            isFinal: false
          });
        }
      };

      recognitionRef.current = recognition;
    } else {
      setIsSupported(false);
      setError('Web Speech API is not supported in this browser. Please use Chrome or Edge.');
    }

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, []);

  const startListening = useCallback(() => {
    if (recognitionRef.current && !isListening) {
      try {
        // Reset any previous state
        recognitionRef.current.abort();
        setTimeout(() => {
          if (recognitionRef.current) {
            recognitionRef.current.start();
          }
        }, 100);
      } catch (error) {
        console.error('Failed to start speech recognition:', error);
        setError('Failed to start speech recognition');
      }
    }
  }, [isListening]);

  const stopListening = useCallback(() => {
    if (recognitionRef.current && isListening) {
      recognitionRef.current.stop();
    }
  }, [isListening]);

  const setOnTranscript = useCallback((callback: (result: SpeechRecognitionResult) => void) => {
    onTranscriptRef.current = callback;
  }, []);

  return {
    isSupported,
    isListening,
    currentTranscript,
    detectedLanguage,
    error,
    startListening,
    stopListening,
    setOnTranscript
  };
}
