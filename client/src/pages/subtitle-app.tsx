import { useState, useEffect, useCallback } from 'react';
import { VideoContainer } from '@/components/video-container';
import { ControlBar } from '@/components/control-bar';
import { TranslationPanel } from '@/components/translation-panel';
import { SubtitleOverlay } from '@/components/subtitle-overlay';
import { useMediaDevices } from '@/hooks/use-media-devices';
import { useSpeechRecognition } from '@/hooks/use-speech-recognition';
import { useWebSocket } from '@/hooks/use-websocket';
import { useToast } from '@/hooks/use-toast';
import { translationService } from '@/lib/translation-service';
import { type TranslationPair } from '@/lib/language-detector';
import { apiRequest } from '@/lib/queryClient';

interface RecentTranscript {
  time: string;
  language: string;
  text: string;
}

export default function SubtitleApp() {
  const [isRecording, setIsRecording] = useState(false);
  const [isTranslationEnabled, setIsTranslationEnabled] = useState(false);
  const [showTranslationPanel, setShowTranslationPanel] = useState(true);
  const [selectedTranslation, setSelectedTranslation] = useState<TranslationPair | null>(null);
  const [currentTranslation, setCurrentTranslation] = useState('');
  const [translationApiStatus, setTranslationApiStatus] = useState<'connected' | 'disconnected'>('disconnected');
  const [recentTranscripts, setRecentTranscripts] = useState<RecentTranscript[]>([]);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const { toast } = useToast();
  
  const {
    videoRef,
    isCameraEnabled,
    isMicrophoneEnabled,
    hasPermissions,
    audioLevel,
    error: mediaError,
    requestPermissions,
    toggleCamera,
    toggleMicrophone
  } = useMediaDevices();

  const {
    isSupported: speechSupported,
    isListening,
    currentTranscript,
    detectedLanguage,
    error: speechError,
    startListening,
    stopListening,
    setOnTranscript
  } = useSpeechRecognition();

  const { isConnected: wsConnected, lastMessage, sendMessage } = useWebSocket();

  // Check translation API status on mount
  useEffect(() => {
    const checkApiStatus = async () => {
      const status = await translationService.checkApiStatus();
      setTranslationApiStatus(status.status);
    };
    checkApiStatus();
  }, []);

  // Create session when component mounts
  useEffect(() => {
    const createSession = async () => {
      try {
        const response = await apiRequest('POST', '/api/sessions', {
          language: 'en',
          targetLanguage: null,
          isActive: 'true'
        });
        const session = await response.json();
        setSessionId(session.id);
      } catch (error) {
        console.error('Failed to create session:', error);
        toast({
          variant: 'destructive',
          title: 'Session Error',
          description: 'Failed to create subtitle session'
        });
      }
    };
    createSession();
  }, [toast]);

  // Handle WebSocket messages
  useEffect(() => {
    if (lastMessage) {
      switch (lastMessage.type) {
        case 'transcript':
          if (lastMessage.transcript) {
            const transcript = lastMessage.transcript;
            const time = new Date().toLocaleTimeString('en-US', {
              hour: 'numeric',
              minute: '2-digit',
              hour12: true
            });
            
            setRecentTranscripts(prev => [
              {
                time,
                language: detectedLanguage,
                text: transcript.originalText
              },
              ...prev.slice(0, 9) // Keep only last 10 transcripts
            ]);
          }
          break;
          
        case 'translation':
          setCurrentTranslation(lastMessage.translatedText);
          break;
          
        case 'language_detected':
          // Language detection handled by speech recognition hook
          break;
          
        case 'error':
          toast({
            variant: 'destructive',
            title: 'WebSocket Error',
            description: lastMessage.message
          });
          break;
      }
    }
  }, [lastMessage, detectedLanguage, toast]);

  // Handle speech recognition results
  const handleTranscript = useCallback(async (result: any) => {
    if (!sessionId || !wsConnected) return;

    console.log('Speech result received:', {
      text: result.text,
      isFinal: result.isFinal,
      isTranslationEnabled,
      hasSelectedTranslation: !!selectedTranslation,
      selectedTranslation
    });

    // Send transcript via WebSocket
    sendMessage({
      type: 'transcript',
      sessionId,
      text: result.text,
      confidence: result.confidence.toString(),
      isFinal: result.isFinal
    });

    // Handle translation if enabled - only for final results to reduce API calls
    if (isTranslationEnabled && selectedTranslation && result.text.trim() && result.isFinal) {
      console.log('Attempting translation:', result.text, 'from', selectedTranslation.from, 'to', selectedTranslation.to);
      try {
        const translatedText = await translationService.translate(
          result.text,
          selectedTranslation.from,
          selectedTranslation.to
        );
        if (translatedText !== result.text) {
          setCurrentTranslation(translatedText);
          console.log('Translation completed:', result.text, '→', translatedText);
        } else {
          console.log('Translation rate limited or failed, keeping original');
        }
      } catch (error) {
        console.error('Translation failed:', error);
        toast({
          variant: 'destructive',
          title: 'Translation Error',
          description: 'Failed to translate text'
        });
      }
    } else {
      console.log('Translation skipped because:', {
        isTranslationEnabled,
        hasSelectedTranslation: !!selectedTranslation,
        hasText: !!result.text.trim(),
        isFinal: result.isFinal
      });
    }
  }, [sessionId, wsConnected, sendMessage, isTranslationEnabled, selectedTranslation, translationService]);

  useEffect(() => {
    setOnTranscript(handleTranscript);
  }, [setOnTranscript, handleTranscript]);

  // Handle errors
  useEffect(() => {
    if (mediaError) {
      toast({
        variant: 'destructive',
        title: 'Media Access Error',
        description: mediaError
      });
    }
  }, [mediaError, toast]);

  useEffect(() => {
    if (speechError) {
      toast({
        variant: 'destructive',
        title: 'Speech Recognition Error',
        description: speechError
      });
    }
  }, [speechError, toast]);

  const handleToggleRecording = async () => {
    if (!speechSupported) {
      toast({
        variant: 'destructive',
        title: 'Not Supported',
        description: 'Speech recognition is not supported in this browser. Please use Chrome or Edge.'
      });
      return;
    }

    if (!hasPermissions) {
      setIsLoading(true);
      await requestPermissions();
      setIsLoading(false);
      return;
    }

    if (isRecording) {
      stopListening();
      setIsRecording(false);
    } else {
      startListening();
      setIsRecording(true);
    }
  };

  const handleSelectTranslation = (pair: TranslationPair | null) => {
    console.log('Translation selected:', pair);
    setSelectedTranslation(pair);
    if (!pair) {
      setIsTranslationEnabled(false);
      setCurrentTranslation('');
    } else {
      setIsTranslationEnabled(true);
    }
  };

  const handleToggleTranslation = () => {
    console.log('Toggle translation clicked. Current state:', {
      selectedTranslation,
      isTranslationEnabled
    });
    
    if (!selectedTranslation) {
      toast({
        title: 'Select Translation',
        description: 'Please select a translation option first'
      });
      return;
    }
    setIsTranslationEnabled(!isTranslationEnabled);
    if (!isTranslationEnabled) {
      setCurrentTranslation('');
    }
  };

  return (
    <div className="flex h-screen">
      {/* Main Video Area */}
      <div className="flex-1 flex flex-col p-4">
        {/* Header */}
        <header className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center">
              <i className="fas fa-language text-primary-foreground text-lg"></i>
            </div>
            <div>
              <h1 className="text-xl font-semibold text-foreground">AI Live Subtitles</h1>
              <p className="text-sm text-muted-foreground">Real-time speech recognition & translation</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="status-badge bg-muted text-muted-foreground">
              <i className="fas fa-wifi text-xs"></i>
              <span data-testid="status-connection">{wsConnected ? 'Connected' : 'Disconnected'}</span>
            </div>
            {isRecording && (
              <div className="status-badge bg-green-500/10 text-green-400 border border-green-500/20">
                <div className="w-2 h-2 bg-green-400 rounded-full recording-indicator"></div>
                <span>Recording</span>
              </div>
            )}
          </div>
        </header>

        {/* Video Container with Subtitles */}
        <VideoContainer
          videoRef={videoRef}
          isCameraEnabled={isCameraEnabled}
          detectedLanguage={detectedLanguage}
          audioLevel={audioLevel}
          onEnableCamera={toggleCamera}
        >
          <SubtitleOverlay
            transcript={currentTranscript}
            translatedText={isTranslationEnabled ? currentTranslation : undefined}
            targetLanguage={selectedTranslation?.toName}
            isRecording={isRecording}
          />
        </VideoContainer>

        {/* Control Bar */}
        <ControlBar
          isRecording={isRecording}
          isMicrophoneEnabled={isMicrophoneEnabled}
          isCameraEnabled={isCameraEnabled}
          isTranslationEnabled={isTranslationEnabled}
          onToggleRecording={handleToggleRecording}
          onToggleMicrophone={toggleMicrophone}
          onToggleCamera={toggleCamera}
          onToggleTranslation={handleToggleTranslation}
          onOpenSettings={() => setShowTranslationPanel(true)}
        />
      </div>

      {/* Side Panel */}
      {showTranslationPanel && (
        <TranslationPanel
          detectedLanguage={detectedLanguage}
          selectedTranslation={selectedTranslation}
          onSelectTranslation={handleSelectTranslation}
          translationApiStatus={translationApiStatus}
          speechRecognitionStatus={isListening ? 'active' : 'inactive'}
          hasPermissions={hasPermissions}
          isCameraEnabled={isCameraEnabled}
          recentTranscripts={recentTranscripts}
          onClose={() => setShowTranslationPanel(false)}
        />
      )}

      {/* Loading Overlay */}
      {isLoading && (
        <div className="fixed inset-0 bg-background/80 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-card border border-border rounded-lg p-6 text-center">
            <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-foreground font-medium">Initializing Speech Recognition...</p>
            <p className="text-muted-foreground text-sm mt-1">Please allow microphone access</p>
          </div>
        </div>
      )}
    </div>
  );
}
