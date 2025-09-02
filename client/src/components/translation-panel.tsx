import { useState } from 'react';
import { cn } from "@/lib/utils";
import { getAvailableTranslations, getLanguageName, type TranslationPair } from '@/lib/language-detector';

interface TranslationPanelProps {
  detectedLanguage: string;
  selectedTranslation: TranslationPair | null;
  onSelectTranslation: (pair: TranslationPair | null) => void;
  translationApiStatus: 'connected' | 'disconnected';
  speechRecognitionStatus: 'active' | 'inactive';
  hasPermissions: boolean;
  isCameraEnabled: boolean;
  recentTranscripts: Array<{ time: string; language: string; text: string; }>;
  onClose: () => void;
}

export function TranslationPanel({
  detectedLanguage,
  selectedTranslation,
  onSelectTranslation,
  translationApiStatus,
  speechRecognitionStatus,
  hasPermissions,
  isCameraEnabled,
  recentTranscripts,
  onClose
}: TranslationPanelProps) {
  const [selectedApi, setSelectedApi] = useState('libretranslate');
  const [webSpeechEnabled, setWebSpeechEnabled] = useState(true);
  const [continuousRecognition, setContinuousRecognition] = useState(true);
  const [autoDetectLanguage, setAutoDetectLanguage] = useState(true);

  const availableTranslations = getAvailableTranslations(detectedLanguage);

  return (
    <div className="w-80 side-panel rounded-l-lg m-4 ml-0 p-6 overflow-y-auto">
      <div className="space-y-6">
        {/* Panel Header */}
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-foreground">Translation Settings</h2>
          <button 
            className="w-8 h-8 rounded-lg bg-muted hover:bg-border flex items-center justify-center transition-colors"
            onClick={onClose}
            data-testid="button-close-panel"
          >
            <i className="fas fa-times text-sm"></i>
          </button>
        </div>

        {/* Language Detection Status */}
        <div className="bg-primary/10 border border-primary/20 rounded-lg p-4">
          <div className="flex items-center gap-2 mb-2">
            <i className="fas fa-microphone-alt text-primary text-sm"></i>
            <span className="text-sm font-medium text-primary">Detected Language</span>
          </div>
          <div className="language-pill bg-primary text-primary-foreground">
            <i className="fas fa-flag text-xs"></i>
            <span data-testid="text-detected-language-panel">{getLanguageName(detectedLanguage)}</span>
          </div>
        </div>

        {/* Available Translations */}
        <div>
          <h3 className="text-sm font-medium text-foreground mb-3">Available Translations</h3>
          <div className="space-y-2">
            {availableTranslations.length > 0 ? (
              availableTranslations.map((pair, index) => (
                <div 
                  key={`${pair.from}-${pair.to}`}
                  className="translation-card bg-card border border-border rounded-lg p-3 cursor-pointer transition-all hover:bg-muted hover:border-secondary"
                  onClick={() => {
                    if (selectedTranslation?.from === pair.from && selectedTranslation?.to === pair.to) {
                      onSelectTranslation(null); // Deselect if already selected
                    } else {
                      onSelectTranslation(pair);
                    }
                  }}
                  data-testid={`translation-option-${index}`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <i className="fas fa-arrow-right text-muted-foreground text-xs"></i>
                      <div>
                        <p className="text-sm font-medium text-foreground">{pair.toName}</p>
                        <p className="text-xs text-muted-foreground">{pair.fromName} → {pair.toName}</p>
                      </div>
                    </div>
                    <div className="w-4 h-4 border-2 border-border rounded-full flex items-center justify-center">
                      {selectedTranslation?.from === pair.from && selectedTranslation?.to === pair.to && (
                        <div className="w-2 h-2 bg-secondary rounded-full"></div>
                      )}
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-sm text-muted-foreground text-center py-4">
                No translations available for {getLanguageName(detectedLanguage)}
              </div>
            )}
          </div>
        </div>

        {/* Translation API Settings */}
        <div>
          <h3 className="text-sm font-medium text-foreground mb-3">Translation Service</h3>
          <select 
            className="w-full bg-input border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            value={selectedApi}
            onChange={(e) => setSelectedApi(e.target.value)}
            data-testid="select-translation-api"
          >
            <option value="libretranslate">LibreTranslate (Free)</option>
            <option value="huggingface">Hugging Face Models</option>
            <option value="offline">Offline Models</option>
          </select>
        </div>

        {/* Speech Recognition Settings */}
        <div>
          <h3 className="text-sm font-medium text-foreground mb-3">Speech Recognition</h3>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-foreground">Use Web Speech API</span>
              <div 
                className={cn(
                  "w-11 h-6 rounded-full relative cursor-pointer transition-colors",
                  webSpeechEnabled ? "bg-primary" : "bg-muted"
                )}
                onClick={() => setWebSpeechEnabled(!webSpeechEnabled)}
                data-testid="toggle-web-speech"
              >
                <div className={cn(
                  "w-5 h-5 bg-white rounded-full absolute top-0.5 transition-transform",
                  webSpeechEnabled ? "right-0.5" : "left-0.5"
                )}></div>
              </div>
            </div>
            
            <div className="flex items-center justify-between">
              <span className="text-sm text-foreground">Continuous Recognition</span>
              <div 
                className={cn(
                  "w-11 h-6 rounded-full relative cursor-pointer transition-colors",
                  continuousRecognition ? "bg-primary" : "bg-muted"
                )}
                onClick={() => setContinuousRecognition(!continuousRecognition)}
                data-testid="toggle-continuous"
              >
                <div className={cn(
                  "w-5 h-5 bg-white rounded-full absolute top-0.5 transition-transform",
                  continuousRecognition ? "right-0.5" : "left-0.5"
                )}></div>
              </div>
            </div>
            
            <div className="flex items-center justify-between">
              <span className="text-sm text-foreground">Auto-detect Language</span>
              <div 
                className={cn(
                  "w-11 h-6 rounded-full relative cursor-pointer transition-colors",
                  autoDetectLanguage ? "bg-primary" : "bg-muted"
                )}
                onClick={() => setAutoDetectLanguage(!autoDetectLanguage)}
                data-testid="toggle-auto-detect"
              >
                <div className={cn(
                  "w-5 h-5 bg-white rounded-full absolute top-0.5 transition-transform",
                  autoDetectLanguage ? "right-0.5" : "left-0.5"
                )}></div>
              </div>
            </div>
          </div>
        </div>

        {/* Real-time Status */}
        <div className="bg-muted/50 rounded-lg p-4">
          <h3 className="text-sm font-medium text-foreground mb-3">System Status</h3>
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Microphone Access</span>
              <span className={cn(
                hasPermissions ? "text-green-400" : "text-destructive"
              )} data-testid="status-microphone">
                {hasPermissions ? "✓ Granted" : "✗ Denied"}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Camera Access</span>
              <span className={cn(
                isCameraEnabled ? "text-green-400" : "text-yellow-400"
              )} data-testid="status-camera">
                {isCameraEnabled ? "✓ Enabled" : "⚠ Disabled"}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Speech Recognition</span>
              <span className={cn(
                speechRecognitionStatus === 'active' ? "text-green-400" : "text-muted-foreground"
              )} data-testid="status-speech-recognition">
                {speechRecognitionStatus === 'active' ? "✓ Active" : "○ Inactive"}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Translation API</span>
              <span className={cn(
                translationApiStatus === 'connected' ? "text-green-400" : "text-destructive"
              )} data-testid="status-translation-api">
                {translationApiStatus === 'connected' ? "✓ Connected" : "✗ Disconnected"}
              </span>
            </div>
          </div>
        </div>

        {/* Subtitle History */}
        <div>
          <h3 className="text-sm font-medium text-foreground mb-3">Recent Transcripts</h3>
          <div className="space-y-2 max-h-40 overflow-y-auto" data-testid="transcript-history">
            {recentTranscripts.length > 0 ? (
              recentTranscripts.map((transcript, index) => (
                <div key={index} className="bg-muted/30 rounded-lg p-2 text-xs">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-muted-foreground">{transcript.time}</span>
                    <span className="text-primary text-xs">{transcript.language.toUpperCase()}</span>
                  </div>
                  <p className="text-foreground">{transcript.text}</p>
                </div>
              ))
            ) : (
              <div className="text-xs text-muted-foreground text-center py-4">
                No transcripts yet
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
