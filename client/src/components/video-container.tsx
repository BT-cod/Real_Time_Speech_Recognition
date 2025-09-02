import { cn } from "@/lib/utils";

interface VideoContainerProps {
  videoRef: React.RefObject<HTMLVideoElement>;
  isCameraEnabled: boolean;
  detectedLanguage: string;
  audioLevel: number;
  onEnableCamera: () => void;
  children: React.ReactNode;
}

export function VideoContainer({
  videoRef,
  isCameraEnabled,
  detectedLanguage,
  audioLevel,
  onEnableCamera,
  children
}: VideoContainerProps) {
  const getLanguageDisplay = (code: string) => {
    const languages: Record<string, string> = {
      'en': 'English (US)',
      'hi': 'Hindi',
      'kn': 'Kannada'
    };
    return languages[code] || 'Unknown';
  };

  const renderAudioLevelBars = () => {
    const bars = [];
    const level = Math.floor(audioLevel * 5); // Convert to 0-5 scale
    
    for (let i = 0; i < 5; i++) {
      const isActive = i < level;
      const height = `${(i + 1) * 0.25 + 0.25}rem`; // Varying heights
      
      bars.push(
        <div
          key={i}
          className={cn(
            "w-1 rounded-full transition-colors",
            isActive ? "bg-green-400" : "bg-muted"
          )}
          style={{ height }}
        />
      );
    }
    
    return bars;
  };

  return (
    <div className="flex-1 video-container relative">
      {isCameraEnabled ? (
        <video
          ref={videoRef}
          autoPlay
          muted
          playsInline
          className="w-full h-full object-cover"
          data-testid="video-feed"
          onLoadedMetadata={() => console.log('Video metadata loaded')}
          onPlay={() => console.log('Video started playing')}
          onError={(e) => console.error('Video error:', e)}
        />
      ) : (
        <div className="w-full h-full bg-gradient-to-br from-muted to-card flex items-center justify-center">
          <div className="text-center">
            <div className="w-24 h-24 bg-muted rounded-full flex items-center justify-center mb-4 mx-auto">
              <i className="fas fa-video text-3xl text-muted-foreground"></i>
            </div>
            <p className="text-muted-foreground mb-2">Camera is disabled</p>
            <button 
              className="text-primary hover:text-primary/80 text-sm font-medium"
              onClick={onEnableCamera}
              data-testid="button-enable-camera"
            >
              <i className="fas fa-video mr-1"></i>
              Enable Camera
            </button>
          </div>
        </div>
      )}

      {/* Detected Language Indicator */}
      <div className="absolute top-4 left-4">
        <div className="language-pill">
          <i className="fas fa-microphone text-xs"></i>
          <span data-testid="text-detected-language">{getLanguageDisplay(detectedLanguage)}</span>
        </div>
      </div>

      {/* Audio Level Indicator */}
      <div className="absolute top-4 right-4 flex items-center gap-2 bg-card/80 backdrop-blur border border-border rounded-lg px-3 py-2">
        <i className="fas fa-microphone text-sm text-muted-foreground"></i>
        <div className="flex gap-1" data-testid="audio-level-indicator">
          {renderAudioLevelBars()}
        </div>
      </div>

      {children}
    </div>
  );
}
