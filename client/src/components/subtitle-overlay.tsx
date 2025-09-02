import { cn } from "@/lib/utils";

interface SubtitleOverlayProps {
  transcript: string;
  translatedText?: string;
  targetLanguage?: string;
  isRecording: boolean;
}

export function SubtitleOverlay({ 
  transcript, 
  translatedText, 
  targetLanguage,
  isRecording 
}: SubtitleOverlayProps) {
  if (!transcript && !translatedText) {
    return null;
  }

  return (
    <>
      {/* Main Subtitles */}
      {transcript && (
        <div className="subtitle-overlay" data-testid="subtitle-overlay">
          <div className="flex items-center justify-center gap-2 mb-2">
            <div className={cn(
              "w-2 h-2 rounded-full",
              isRecording ? "bg-destructive pulse-dot" : "bg-muted"
            )}></div>
            <span className="text-xs text-muted-foreground uppercase tracking-wide">
              Live Transcription
            </span>
          </div>
          <p data-testid="text-transcript">{transcript}</p>
        </div>
      )}

      {/* Translation Overlay */}
      {translatedText && targetLanguage && (
        <div 
          className="absolute bottom-24 left-5 right-5 bg-secondary/10 backdrop-blur border border-secondary/30 rounded-lg p-4"
          data-testid="translation-overlay"
        >
          <div className="flex items-center gap-2 mb-2">
            <i className="fas fa-language text-secondary text-sm"></i>
            <span className="text-xs text-secondary-foreground uppercase tracking-wide">
              Translation: {targetLanguage}
            </span>
          </div>
          <p className="text-secondary-foreground font-medium" data-testid="text-translation">
            {translatedText}
          </p>
        </div>
      )}
    </>
  );
}
