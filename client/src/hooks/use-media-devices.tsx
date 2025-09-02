import { useEffect, useRef, useState, useCallback } from 'react';

export function useMediaDevices() {
  const [isCameraEnabled, setIsCameraEnabled] = useState(false);
  const [isMicrophoneEnabled, setIsMicrophoneEnabled] = useState(false);
  const [hasPermissions, setHasPermissions] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [audioLevel, setAudioLevel] = useState(0);
  
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animationRef = useRef<number | null>(null);

  const startAudioLevelMonitoring = useCallback((stream: MediaStream) => {
    try {
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      const analyser = audioContext.createAnalyser();
      const microphone = audioContext.createMediaStreamSource(stream);
      
      analyser.fftSize = 256;
      microphone.connect(analyser);
      
      audioContextRef.current = audioContext;
      analyserRef.current = analyser;

      const dataArray = new Uint8Array(analyser.frequencyBinCount);

      const updateAudioLevel = () => {
        if (analyserRef.current) {
          analyserRef.current.getByteFrequencyData(dataArray);
          const average = dataArray.reduce((a, b) => a + b) / dataArray.length;
          setAudioLevel(average / 255); // Normalize to 0-1
        }
        animationRef.current = requestAnimationFrame(updateAudioLevel);
      };

      updateAudioLevel();
    } catch (error) {
      console.error('Failed to start audio monitoring:', error);
    }
  }, []);

  const stopAudioLevelMonitoring = useCallback(() => {
    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
    }
    if (audioContextRef.current) {
      audioContextRef.current.close();
    }
    setAudioLevel(0);
  }, []);

  const requestPermissions = useCallback(async () => {
    try {
      setError(null);
      
      const stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true
      });

      streamRef.current = stream;
      setHasPermissions(true);
      setIsCameraEnabled(true);
      setIsMicrophoneEnabled(true);

      // Connect video stream to video element
      if (videoRef.current) {
        console.log('Setting video source object:', stream);
        videoRef.current.srcObject = stream;
        // Ensure video plays
        videoRef.current.play().then(() => {
          console.log('Video is playing successfully');
        }).catch((error) => {
          console.error('Failed to play video:', error);
        });
      }

      // Start audio level monitoring
      startAudioLevelMonitoring(stream);

    } catch (err: any) {
      console.error('Media access error:', err);
      setError(`Failed to access media devices: ${err.message}`);
      setHasPermissions(false);
    }
  }, [startAudioLevelMonitoring]);

  const toggleCamera = useCallback(async () => {
    if (!hasPermissions) {
      await requestPermissions();
      return;
    }

    if (isCameraEnabled) {
      // Disable camera
      if (streamRef.current) {
        const videoTracks = streamRef.current.getVideoTracks();
        videoTracks.forEach(track => track.stop());
      }
      setIsCameraEnabled(false);
    } else {
      // Enable camera
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: isMicrophoneEnabled
        });
        
        streamRef.current = stream;
        setIsCameraEnabled(true);
        
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          // Ensure video plays
          videoRef.current.play().catch(console.error);
        }
      } catch (err: any) {
        setError(`Failed to enable camera: ${err.message}`);
      }
    }
  }, [hasPermissions, isCameraEnabled, isMicrophoneEnabled, requestPermissions]);

  const toggleMicrophone = useCallback(async () => {
    if (!hasPermissions) {
      await requestPermissions();
      return;
    }

    if (isMicrophoneEnabled) {
      // Disable microphone
      if (streamRef.current) {
        const audioTracks = streamRef.current.getAudioTracks();
        audioTracks.forEach(track => track.stop());
      }
      stopAudioLevelMonitoring();
      setIsMicrophoneEnabled(false);
    } else {
      // Enable microphone
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: isCameraEnabled,
          audio: true
        });
        
        streamRef.current = stream;
        setIsMicrophoneEnabled(true);
        startAudioLevelMonitoring(stream);
        
        if (isCameraEnabled && videoRef.current) {
          videoRef.current.srcObject = stream;
          // Ensure video plays
          videoRef.current.play().catch(console.error);
        }
      } catch (err: any) {
        setError(`Failed to enable microphone: ${err.message}`);
      }
    }
  }, [hasPermissions, isCameraEnabled, isMicrophoneEnabled, requestPermissions, startAudioLevelMonitoring, stopAudioLevelMonitoring]);

  useEffect(() => {
    return () => {
      // Cleanup
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
      stopAudioLevelMonitoring();
    };
  }, [stopAudioLevelMonitoring]);

  return {
    videoRef,
    isCameraEnabled,
    isMicrophoneEnabled,
    hasPermissions,
    audioLevel,
    error,
    requestPermissions,
    toggleCamera,
    toggleMicrophone
  };
}
