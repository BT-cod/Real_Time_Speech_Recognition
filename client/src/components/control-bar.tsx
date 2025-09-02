import { cn } from "@/lib/utils";

interface ControlBarProps {
  isRecording: boolean;
  isMicrophoneEnabled: boolean;
  isCameraEnabled: boolean;
  isTranslationEnabled: boolean;
  onToggleRecording: () => void;
  onToggleMicrophone: () => void;
  onToggleCamera: () => void;
  onToggleTranslation: () => void;
  onOpenSettings: () => void;
}

export function ControlBar({
  isRecording,
  isMicrophoneEnabled,
  isCameraEnabled,
  isTranslationEnabled,
  onToggleRecording,
  onToggleMicrophone,
  onToggleCamera,
  onToggleTranslation,
  onOpenSettings
}: ControlBarProps) {
  return (
    <div className="flex items-center justify-center gap-4 mt-4 p-4 bg-card/50 backdrop-blur border border-border rounded-lg">
      {/* Start/Stop Recording */}
      <button 
        className={cn(
          "control-button w-14 h-14 rounded-full flex items-center justify-center transition-all",
          isRecording 
            ? "bg-destructive border-destructive text-destructive-foreground active" 
            : "bg-card text-foreground"
        )}
        onClick={onToggleRecording}
        data-testid="button-toggle-recording"
      >
        <i className={cn("text-xl", isRecording ? "fas fa-stop" : "fas fa-play")}></i>
      </button>

      {/* Microphone */}
      <button 
        className={cn(
          "control-button w-12 h-12 rounded-full bg-card flex items-center justify-center",
          !isMicrophoneEnabled && "text-muted-foreground"
        )}
        onClick={onToggleMicrophone}
        data-testid="button-toggle-microphone"
      >
        <i className={cn("text-lg", isMicrophoneEnabled ? "fas fa-microphone" : "fas fa-microphone-slash")}></i>
      </button>

      {/* Camera */}
      <button 
        className={cn(
          "control-button w-12 h-12 rounded-full bg-card flex items-center justify-center",
          !isCameraEnabled && "text-muted-foreground"
        )}
        onClick={onToggleCamera}
        data-testid="button-toggle-camera"
      >
        <i className={cn("text-lg", isCameraEnabled ? "fas fa-video" : "fas fa-video-slash")}></i>
      </button>

      {/* Settings */}
      <button 
        className="control-button w-12 h-12 rounded-full bg-card flex items-center justify-center"
        onClick={onOpenSettings}
        data-testid="button-open-settings"
      >
        <i className="fas fa-cog text-lg"></i>
      </button>

      {/* Translation Toggle */}
      <button 
        className={cn(
          "control-button w-12 h-12 rounded-full flex items-center justify-center",
          isTranslationEnabled 
            ? "bg-secondary text-secondary-foreground" 
            : "bg-card text-foreground"
        )}
        onClick={onToggleTranslation}
        data-testid="button-toggle-translation"
      >
        <i className="fas fa-language text-lg"></i>
      </button>
    </div>
  );
}
