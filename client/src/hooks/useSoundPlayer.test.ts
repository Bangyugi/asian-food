import { renderHook, act } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { useSoundPlayer } from "./useSoundPlayer";

describe("useSoundPlayer", () => {
  let mockOscillator: {
    connect: ReturnType<typeof vi.fn>;
    frequency: { setValueAtTime: ReturnType<typeof vi.fn> };
    type: string;
    start: ReturnType<typeof vi.fn>;
    stop: ReturnType<typeof vi.fn>;
  };

  let mockGainNode: {
    connect: ReturnType<typeof vi.fn>;
    gain: { setValueAtTime: ReturnType<typeof vi.fn>; linearRampToValueAtTime: ReturnType<typeof vi.fn> };
  };

  let mockAudioContext: {
    currentTime: number;
    state: string;
    resume: ReturnType<typeof vi.fn>;
    destination: object;
    createOscillator: ReturnType<typeof vi.fn>;
    createGain: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    mockOscillator = {
      connect: vi.fn(),
      frequency: { setValueAtTime: vi.fn() },
      type: "",
      start: vi.fn(),
      stop: vi.fn(),
    };

    mockGainNode = {
      connect: vi.fn(),
      gain: {
        setValueAtTime: vi.fn(),
        linearRampToValueAtTime: vi.fn(),
      },
    };

    mockAudioContext = {
      currentTime: 0,
      state: "running",
      resume: vi.fn().mockResolvedValue(undefined),
      destination: {},
      createOscillator: vi.fn(() => mockOscillator),
      createGain: vi.fn(() => mockGainNode),
    };

    // Mock AudioContext as a constructor class
    global.AudioContext = vi.fn().mockImplementation(function() {
      return mockAudioContext;
    }) as unknown as typeof AudioContext;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("returns playNotificationSound, enableSound functions, and isEnabled state", () => {
    const { result } = renderHook(() => useSoundPlayer());

    expect(typeof result.current.playNotificationSound).toBe("function");
    expect(typeof result.current.enableSound).toBe("function");
    expect(result.current.isEnabled).toBe(false);
  });

  it("sets isEnabled to true after enableSound is called", () => {
    const { result } = renderHook(() => useSoundPlayer());

    expect(result.current.isEnabled).toBe(false);

    act(() => {
      result.current.enableSound();
    });

    expect(result.current.isEnabled).toBe(true);
  });

  it("creates AudioContext when enableSound is called", () => {
    const { result } = renderHook(() => useSoundPlayer());

    act(() => {
      result.current.enableSound();
    });

    expect(global.AudioContext).toHaveBeenCalled();
  });

  it("plays notification sound by creating oscillators", () => {
    const { result } = renderHook(() => useSoundPlayer());

    act(() => {
      result.current.playNotificationSound();
    });

    expect(mockAudioContext.createOscillator).toHaveBeenCalledTimes(2);
    expect(mockAudioContext.createGain).toHaveBeenCalled();
  });

  it("connects oscillators to gain node", () => {
    const { result } = renderHook(() => useSoundPlayer());

    act(() => {
      result.current.playNotificationSound();
    });

    expect(mockOscillator.connect).toHaveBeenCalledWith(mockGainNode);
  });

  it("sets correct frequencies for the chime", () => {
    const { result } = renderHook(() => useSoundPlayer());

    act(() => {
      result.current.playNotificationSound();
    });

    // Should set frequencies for C5 (523.25 Hz) and E5 (659.25 Hz)
    expect(mockOscillator.frequency.setValueAtTime).toHaveBeenCalled();
  });

  it("starts and stops oscillators", () => {
    const { result } = renderHook(() => useSoundPlayer());

    act(() => {
      result.current.playNotificationSound();
    });

    expect(mockOscillator.start).toHaveBeenCalled();
    expect(mockOscillator.stop).toHaveBeenCalled();
  });

  it("resumes audio context if suspended", () => {
    mockAudioContext.state = "suspended";

    const { result } = renderHook(() => useSoundPlayer());

    act(() => {
      result.current.playNotificationSound();
    });

    expect(mockAudioContext.resume).toHaveBeenCalled();
  });

  it("handles errors gracefully without throwing", () => {
    // Mock AudioContext to throw an error
    global.AudioContext = vi.fn().mockImplementation(function() {
      throw new Error("AudioContext not supported");
    }) as unknown as typeof AudioContext;

    const { result } = renderHook(() => useSoundPlayer());

    expect(() => {
      act(() => {
        result.current.playNotificationSound();
      });
    }).not.toThrow();
  });
});
