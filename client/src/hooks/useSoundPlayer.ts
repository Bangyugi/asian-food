import { useCallback, useRef, useState } from "react";

/**
 * Custom hook for playing notification sounds using Web Audio API.
 * Handles browser autoplay policies by requiring user interaction first.
 */
export function useSoundPlayer() {
  const audioContextRef = useRef<AudioContext | null>(null);
  const [isEnabled, setIsEnabled] = useState(false);

  // Initialize AudioContext on first user interaction
  const initAudioContext = useCallback(() => {
    if (!audioContextRef.current) {
      audioContextRef.current = new AudioContext();
    }
    setIsEnabled(true);
    return audioContextRef.current;
  }, []);

  // Play a notification chime sound
  const playNotificationSound = useCallback(() => {
    try {
      const audioContext = audioContextRef.current || new AudioContext();
      audioContextRef.current = audioContext;

      // Resume context if suspended (browser autoplay policy)
      if (audioContext.state === "suspended") {
        audioContext.resume();
      }

      const now = audioContext.currentTime;

      // Create oscillator for a pleasant two-tone chime
      const oscillator1 = audioContext.createOscillator();
      const oscillator2 = audioContext.createOscillator();
      const gainNode = audioContext.createGain();

      // Connect nodes
      oscillator1.connect(gainNode);
      oscillator2.connect(gainNode);
      gainNode.connect(audioContext.destination);

      // First tone: C5 (523.25 Hz)
      oscillator1.type = "sine";
      oscillator1.frequency.setValueAtTime(523.25, now);

      // Second tone: E5 (659.25 Hz) - creates a pleasant major third
      oscillator2.type = "sine";
      oscillator2.frequency.setValueAtTime(659.25, now);

      // Envelope for smooth attack and decay
      gainNode.gain.setValueAtTime(0, now);
      gainNode.gain.linearRampToValueAtTime(0.3, now + 0.05); // Quick attack
      gainNode.gain.linearRampToValueAtTime(0.15, now + 0.15); // Sustain
      gainNode.gain.linearRampToValueAtTime(0, now + 0.4); // Decay

      // Start and stop oscillators
      oscillator1.start(now);
      oscillator2.start(now);
      oscillator1.stop(now + 0.4);
      oscillator2.stop(now + 0.4);
    } catch (error) {
      console.warn("Failed to play notification sound:", error);
    }
  }, []);

  // Enable sound after user interaction (call this on any user click/tap)
  const enableSound = useCallback(() => {
    initAudioContext();
  }, [initAudioContext]);

  return {
    playNotificationSound,
    enableSound,
    isEnabled,
  };
}
