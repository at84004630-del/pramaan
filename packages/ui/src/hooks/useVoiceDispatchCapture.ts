import { useCallback, useEffect, useRef, useState } from 'react';

export type SupportedCaptureLanguage = 'hi' | 'en';

export type VoiceCaptureStatus =
  | 'idle'
  | 'starting'
  | 'listening'
  | 'audio-only'
  | 'transcribing'
  | 'error';

export interface SpeechResultLike {
  isFinal: boolean;
  0: { transcript: string };
}

export interface SpeechResultsListLike {
  length: number;
  [index: number]: SpeechResultLike;
}

export interface MergedSpeechResult {
  finalText: string;
  interimText: string;
  combinedText: string;
}

const DEFAULT_BAR_COUNT = 24;
const IDLE_BARS = new Array<number>(DEFAULT_BAR_COUNT).fill(0.14);

function joinTranscriptParts(parts: string[]): string {
  return parts
    .map((p) => p.trim())
    .filter(Boolean)
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Combines finalized transcript from prior restarted recognition sessions
 * with the current session's finalized and interim segments without duplicating words.
 */
export function mergeSpeechRecognitionResults(
  priorCommittedText: string,
  results: SpeechResultsListLike | null | undefined
): MergedSpeechResult {
  const finalSegments: string[] = [];
  const interimSegments: string[] = [];

  if (results && typeof results.length === 'number') {
    for (let i = 0; i < results.length; i += 1) {
      const item = results[i];
      const text = item?.[0]?.transcript?.trim();
      if (!text) continue;
      if (item.isFinal) {
        finalSegments.push(text);
      } else {
        interimSegments.push(text);
      }
    }
  }

  const sessionFinal = joinTranscriptParts(finalSegments);
  const interimText = joinTranscriptParts(interimSegments);
  const finalText = joinTranscriptParts([priorCommittedText, sessionFinal]);
  const combinedText = joinTranscriptParts([finalText, interimText]);

  return {
    finalText,
    interimText,
    combinedText,
  };
}

/**
 * Produces an actionable, user-facing diagnostic notice for Web Speech or mic failures
 * so the UI never silently spins while dropping user speech.
 */
export function formatSpeechErrorMessage(
  errorCode: string,
  options: { hasAudioSignal?: boolean; sttServerAvailable?: boolean } = {}
): string {
  const { hasAudioSignal = false, sttServerAvailable = false } = options;

  switch (errorCode) {
    case 'not-allowed':
    case 'PermissionDeniedError':
      return 'Microphone permission denied by browser. Allow mic access in your browser address bar, or click the transcript box below to type or dictate (Win + H on Windows).';
    case 'audio-capture':
    case 'NotFoundError':
    case 'DevicesNotFoundError':
      return 'No working microphone input detected. Check your active mic device / unmute headset, or dictate directly into the transcript box below (Win + H).';
    case 'network':
    case 'service-not-allowed':
      if (sttServerAvailable) {
        return `Browser live speech (${errorCode}) is unavailable here — recording audio via microphone for server transcription when you tap Stop.`;
      }
      if (hasAudioSignal) {
        return `Your microphone IS picking up sound, but this browser blocked built-in cloud Speech-to-Text (${errorCode}, common in IDE preview browsers & Brave). Open this URL in Google Chrome for automatic voice, or click the transcript box below and press Win + H (Windows Voice Typing).`;
      }
      return `Built-in browser Speech-to-Text could not connect (${errorCode}, common in IDE preview browsers, Brave, or offline mode). Open in Google Chrome for hands-free voice, or click the transcript box below and press Win + H (Windows Voice Typing) / type directly.`;
    case 'not-supported':
      return 'Web Speech recognition is unavailable in this browser. Open in Google Chrome, or click the transcript box below and press Win + H (Windows Voice Typing).';
    case 'no-speech':
      return 'Listening... No speech recognized yet — speak clearly closer to your mic (गाड़ी नंबर, खरीदार, मात्रा बोलिए).';
    case 'language-not-supported':
      return 'Primary voice language pack not available — switching automatically to Indian English (en-IN).';
    default:
      return `Voice input interrupted (${errorCode}). Try speaking again in Chrome or dictate/type directly in the transcript box below.`;
  }
}

export interface UseVoiceDispatchCaptureOptions {
  lang: SupportedCaptureLanguage;
  sttEndpoint?: string;
  onBeforeStart?: () => void;
  onTranscriptChange?: (text: string, meta: { isFinal: boolean }) => void;
}

export interface StopCaptureResult {
  transcript: string;
  audioBlob: Blob | null;
  speechError: string | null;
  peakAudioLevel: number;
}

export function useVoiceDispatchCapture(options: UseVoiceDispatchCaptureOptions) {
  const { lang, sttEndpoint = '/api/stt', onBeforeStart, onTranscriptChange } = options;

  const [isRecording, setIsRecording] = useState(false);
  const [durationMs, setDurationMs] = useState(0);
  const [transcript, setTranscript] = useState('');
  const [interimText, setInterimText] = useState('');
  const [speechStatus, setSpeechStatus] = useState<VoiceCaptureStatus>('idle');
  const [micSignalLevel, setMicSignalLevel] = useState(0);
  const [hasAudioSignal, setHasAudioSignal] = useState(false);
  const [audioLevels, setAudioLevels] = useState<number[]>(IDLE_BARS);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [sttServerAvailable, setSttServerAvailable] = useState<boolean | null>(null);

  const onTranscriptChangeRef = useRef(onTranscriptChange);
  onTranscriptChangeRef.current = onTranscriptChange;
  const onBeforeStartRef = useRef(onBeforeStart);
  onBeforeStartRef.current = onBeforeStart;

  const isActiveRef = useRef(false);
  const isStoppingRef = useRef(false);
  const recognitionRef = useRef<any>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const meterIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const restartTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const committedPriorSessionsRef = useRef('');
  const lastSessionFinalRef = useRef('');
  const latestCombinedTextRef = useRef('');
  const fatalSpeechErrorRef = useRef<string | null>(null);
  const restartCountRef = useRef(0);
  const activeLangIndexRef = useRef(0);
  const peakRmsRef = useRef(0);
  const stopEndResolverRef = useRef<(() => void) | null>(null);
  const recorderStopResolverRef = useRef<((blob: Blob | null) => void) | null>(null);
  const sttAvailableRef = useRef<boolean | null>(null);

  const checkSttAvailability = useCallback(async (): Promise<boolean> => {
    if (sttAvailableRef.current !== null) return sttAvailableRef.current;
    if (!sttEndpoint || typeof fetch === 'undefined') {
      sttAvailableRef.current = false;
      setSttServerAvailable(false);
      return false;
    }
    try {
      const res = await fetch(sttEndpoint, { method: 'GET' });
      if (!res.ok) {
        sttAvailableRef.current = false;
        setSttServerAvailable(false);
        return false;
      }
      const data = await res.json();
      const available = Boolean(data?.available);
      sttAvailableRef.current = available;
      setSttServerAvailable(available);
      return available;
    } catch {
      sttAvailableRef.current = false;
      setSttServerAvailable(false);
      return false;
    }
  }, [sttEndpoint]);

  const cleanupHardware = useCallback(() => {
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }
    if (meterIntervalRef.current) {
      clearInterval(meterIntervalRef.current);
      meterIntervalRef.current = null;
    }
    if (restartTimeoutRef.current) {
      clearTimeout(restartTimeoutRef.current);
      restartTimeoutRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {}
      });
      mediaStreamRef.current = null;
    }
    if (audioCtxRef.current) {
      try {
        void audioCtxRef.current.close();
      } catch {}
      audioCtxRef.current = null;
    }
    setAudioLevels(IDLE_BARS);
    setMicSignalLevel(0);
  }, []);

  useEffect(() => {
    void checkSttAvailability();
    return () => {
      isActiveRef.current = false;
      isStoppingRef.current = true;
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {}
        recognitionRef.current = null;
      }
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        try {
          mediaRecorderRef.current.stop();
        } catch {}
      }
      cleanupHardware();
    };
  }, [checkSttAvailability, cleanupHardware]);

  const getLanguageFallbacks = useCallback((): string[] => {
    return lang === 'hi' ? ['hi-IN', 'en-IN', 'en-US'] : ['en-IN', 'en-US'];
  }, [lang]);

  const startRecognitionSession = useCallback(
    (SpeechRecCtor: any) => {
      if (!isActiveRef.current || isStoppingRef.current) return;

      const langs = getLanguageFallbacks();
      const chosenLang = langs[Math.min(activeLangIndexRef.current, langs.length - 1)] || 'hi-IN';

      const recognition = new SpeechRecCtor();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;
      recognition.lang = chosenLang;

      recognition.onstart = () => {
        if (!isActiveRef.current) return;
        setSpeechStatus('listening');
      };

      recognition.onaudiostart = () => {
        if (!isActiveRef.current) return;
        setSpeechStatus('listening');
      };

      recognition.onresult = (event: any) => {
        const merged = mergeSpeechRecognitionResults(
          committedPriorSessionsRef.current,
          event.results
        );
        lastSessionFinalRef.current = merged.finalText.startsWith(committedPriorSessionsRef.current)
          ? merged.finalText.slice(committedPriorSessionsRef.current.length).trim()
          : merged.finalText;

        latestCombinedTextRef.current = merged.combinedText;
        setTranscript(merged.combinedText);
        setInterimText(merged.interimText);
        setErrorCode(null);
        setStatusNotice('Receiving your voice live...');
        onTranscriptChangeRef.current?.(merged.combinedText, {
          isFinal: merged.interimText.length === 0,
        });
      };

      recognition.onerror = (event: any) => {
        const code: string = event?.error || 'unknown';
        if (isStoppingRef.current && code === 'aborted') {
          return;
        }

        if (code === 'language-not-supported') {
          if (activeLangIndexRef.current + 1 < langs.length) {
            activeLangIndexRef.current += 1;
            setStatusNotice(formatSpeechErrorMessage(code));
            return;
          }
        }

        if (code === 'no-speech') {
          // Non-fatal while user pauses before speaking; onend will restart cleanly
          if (!latestCombinedTextRef.current) {
            setStatusNotice(formatSpeechErrorMessage('no-speech'));
          }
          return;
        }

        if (code === 'network' || code === 'service-not-allowed') {
          fatalSpeechErrorRef.current = code;
          setErrorCode(code);
          const canFallbackToServer = Boolean(sttAvailableRef.current && mediaRecorderRef.current);

          if (canFallbackToServer) {
            setSpeechStatus('audio-only');
            setStatusNotice(
              formatSpeechErrorMessage(code, {
                hasAudioSignal: peakRmsRef.current > 0.015,
                sttServerAvailable: true,
              })
            );
            return;
          }

          // Fail fast and inform user honestly instead of leaving a dead red timer running
          isActiveRef.current = false;
          isStoppingRef.current = true;
          if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
            try {
              mediaRecorderRef.current.stop();
            } catch {}
          }
          cleanupHardware();
          setIsRecording(false);
          setSpeechStatus('error');
          setStatusNotice(
            formatSpeechErrorMessage(code, {
              hasAudioSignal: peakRmsRef.current > 0.015,
              sttServerAvailable: false,
            })
          );
          return;
        }

        if (code === 'not-allowed' || code === 'audio-capture') {
          fatalSpeechErrorRef.current = code;
          isActiveRef.current = false;
          isStoppingRef.current = true;
          cleanupHardware();
          setIsRecording(false);
          setErrorCode(code);
          setSpeechStatus('error');
          setStatusNotice(formatSpeechErrorMessage(code));
        }
      };

      recognition.onend = () => {
        if (lastSessionFinalRef.current) {
          committedPriorSessionsRef.current = joinTranscriptParts([
            committedPriorSessionsRef.current,
            lastSessionFinalRef.current,
          ]);
          lastSessionFinalRef.current = '';
        }

        if (stopEndResolverRef.current) {
          const resolve = stopEndResolverRef.current;
          stopEndResolverRef.current = null;
          resolve();
          return;
        }

        if (
          isActiveRef.current &&
          !isStoppingRef.current &&
          !fatalSpeechErrorRef.current &&
          restartCountRef.current < 8
        ) {
          restartCountRef.current += 1;
          restartTimeoutRef.current = setTimeout(() => {
            if (isActiveRef.current && !isStoppingRef.current) {
              try {
                startRecognitionSession(SpeechRecCtor);
              } catch {
                // Ignore restart errors if session closed
              }
            }
          }, 120);
        }
      };

      recognitionRef.current = recognition;
      recognition.start();
    },
    [cleanupHardware, getLanguageFallbacks]
  );

  const startCapture = useCallback(async (): Promise<boolean> => {
    onBeforeStartRef.current?.();

    if (typeof window === 'undefined') return false;

    cleanupHardware();
    committedPriorSessionsRef.current = '';
    lastSessionFinalRef.current = '';
    latestCombinedTextRef.current = '';
    fatalSpeechErrorRef.current = null;
    restartCountRef.current = 0;
    activeLangIndexRef.current = 0;
    peakRmsRef.current = 0;
    audioChunksRef.current = [];
    isStoppingRef.current = false;
    isActiveRef.current = true;

    setTranscript('');
    setInterimText('');
    setDurationMs(0);
    setErrorCode(null);
    setHasAudioSignal(false);
    setSpeechStatus('starting');
    setStatusNotice('Checking microphone access...');

    const sttAvailable = await checkSttAvailability();

    // 1. Acquire microphone hardware first to verify permission + drive live RMS levels
    let stream: MediaStream | null = null;
    if (navigator.mediaDevices && typeof navigator.mediaDevices.getUserMedia === 'function') {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        });
        mediaStreamRef.current = stream;

        // Live AudioContext RMS level + spectrum bars
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        if (AudioCtx) {
          const audioCtx: AudioContext = new AudioCtx();
          if (audioCtx.state === 'suspended') {
            await audioCtx.resume().catch(() => {});
          }
          audioCtxRef.current = audioCtx;
          const source = audioCtx.createMediaStreamSource(stream);
          const analyser = audioCtx.createAnalyser();
          analyser.fftSize = 64;
          source.connect(analyser);

          const freqData = new Uint8Array(analyser.frequencyBinCount);
          const timeData = new Uint8Array(analyser.fftSize);

          meterIntervalRef.current = setInterval(() => {
            if (!isActiveRef.current) return;
            analyser.getByteTimeDomainData(timeData);
            let sumSquares = 0;
            for (let i = 0; i < timeData.length; i += 1) {
              const centered = (timeData[i] - 128) / 128;
              sumSquares += centered * centered;
            }
            const rms = Math.sqrt(sumSquares / timeData.length);
            if (rms > peakRmsRef.current) {
              peakRmsRef.current = rms;
              if (rms > 0.015) setHasAudioSignal(true);
            }
            const normalizedLevel = Math.min(100, Math.round(rms * 380));
            setMicSignalLevel(normalizedLevel);

            analyser.getByteFrequencyData(freqData);
            const bars = Array.from({ length: DEFAULT_BAR_COUNT }, (_, idx) => {
              const bin = freqData[idx % freqData.length] || 0;
              return Math.max(0.12, Math.min(1, bin / 180 + rms * 1.4));
            });
            setAudioLevels(bars);
          }, 80);
        }

        // MediaRecorder backup stream for /api/stt fallback when available
        if (typeof MediaRecorder !== 'undefined') {
          try {
            const recorder = new MediaRecorder(stream);
            recorder.ondataavailable = (ev) => {
              if (ev.data && ev.data.size > 0) {
                audioChunksRef.current.push(ev.data);
              }
            };
            recorder.onstop = () => {
              const blob =
                audioChunksRef.current.length > 0
                  ? new Blob(audioChunksRef.current, { type: recorder.mimeType || 'audio/webm' })
                  : null;
              if (recorderStopResolverRef.current) {
                const resolve = recorderStopResolverRef.current;
                recorderStopResolverRef.current = null;
                resolve(blob);
              }
            };
            mediaRecorderRef.current = recorder;
            recorder.start(250);
          } catch {
            mediaRecorderRef.current = null;
          }
        }
      } catch (err: any) {
        isActiveRef.current = false;
        cleanupHardware();
        const errName = err?.name || 'not-allowed';
        const mapped =
          errName === 'NotFoundError' || errName === 'DevicesNotFoundError'
            ? 'audio-capture'
            : 'not-allowed';
        setIsRecording(false);
        setErrorCode(mapped);
        setSpeechStatus('error');
        setStatusNotice(formatSpeechErrorMessage(mapped));
        return false;
      }
    }

    const SpeechRecCtor =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition || null;

    if (!SpeechRecCtor && !sttAvailable) {
      isActiveRef.current = false;
      cleanupHardware();
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        try {
          mediaRecorderRef.current.stop();
        } catch {}
      }
      setIsRecording(false);
      setErrorCode('not-supported');
      setSpeechStatus('error');
      setStatusNotice(formatSpeechErrorMessage('not-supported'));
      return false;
    }

    setIsRecording(true);
    timerIntervalRef.current = setInterval(() => {
      setDurationMs((prev) => prev + 100);
    }, 100);

    if (SpeechRecCtor) {
      setStatusNotice('Listening to your microphone... Speak now (गाड़ी नंबर, खरीदार, मात्रा बोलिए)');
      try {
        startRecognitionSession(SpeechRecCtor);
      } catch (err: any) {
        if (!sttAvailable) {
          isActiveRef.current = false;
          cleanupHardware();
          setIsRecording(false);
          const code = err?.name || 'service-not-allowed';
          setErrorCode(code);
          setSpeechStatus('error');
          setStatusNotice(formatSpeechErrorMessage(code));
          return false;
        }
        setSpeechStatus('audio-only');
        setStatusNotice('Recording audio — server transcription will run when you tap Stop.');
      }
    } else {
      setSpeechStatus('audio-only');
      setStatusNotice('Recording audio — server transcription will run when you tap Stop.');
    }

    return true;
  }, [checkSttAvailability, cleanupHardware, startRecognitionSession]);

  const stopCapture = useCallback(async (): Promise<StopCaptureResult> => {
    isActiveRef.current = false;
    isStoppingRef.current = true;
    setIsRecording(false);

    // Wait briefly for Web Speech final onresult before reading transcript
    if (recognitionRef.current) {
      const recognition = recognitionRef.current;
      recognitionRef.current = null;
      await new Promise<void>((resolve) => {
        const timeout = setTimeout(() => {
          stopEndResolverRef.current = null;
          resolve();
        }, 450);
        stopEndResolverRef.current = () => {
          clearTimeout(timeout);
          resolve();
        };
        try {
          recognition.stop();
        } catch {
          clearTimeout(timeout);
          stopEndResolverRef.current = null;
          resolve();
        }
      });
    }

    let recordedBlob: Blob | null = null;
    if (mediaRecorderRef.current) {
      const recorder = mediaRecorderRef.current;
      mediaRecorderRef.current = null;
      if (recorder.state !== 'inactive') {
        recordedBlob = await new Promise<Blob | null>((resolve) => {
          const timeout = setTimeout(() => {
            recorderStopResolverRef.current = null;
            resolve(
              audioChunksRef.current.length > 0
                ? new Blob(audioChunksRef.current, { type: 'audio/webm' })
                : null
            );
          }, 450);
          recorderStopResolverRef.current = (blob) => {
            clearTimeout(timeout);
            resolve(blob);
          };
          try {
            recorder.stop();
          } catch {
            clearTimeout(timeout);
            recorderStopResolverRef.current = null;
            resolve(null);
          }
        });
      }
    }

    cleanupHardware();

    let finalText = latestCombinedTextRef.current.trim();
    let finalError = fatalSpeechErrorRef.current;

    // Fallback to server STT if Web Speech failed or produced empty text while mic captured audio
    if (!finalText && recordedBlob && recordedBlob.size > 512 && sttEndpoint) {
      const sttAvailable = await checkSttAvailability();
      if (sttAvailable) {
        try {
          setSpeechStatus('transcribing');
          setStatusNotice('Transcribing recorded audio...');
          const form = new FormData();
          form.append('audio', recordedBlob, 'dispatch.webm');
          form.append('lang', lang === 'hi' ? 'hi-IN' : 'en-IN');

          const res = await fetch(sttEndpoint, { method: 'POST', body: form });
          if (res.ok) {
            const payload = await res.json();
            if (payload?.transcript && typeof payload.transcript === 'string') {
              finalText = payload.transcript.trim();
              latestCombinedTextRef.current = finalText;
              setTranscript(finalText);
              setInterimText('');
              onTranscriptChangeRef.current?.(finalText, { isFinal: true });
            }
          }
        } catch {
          finalError = finalError || 'stt-network-error';
        }
      }
    }

    if (finalText) {
      setSpeechStatus('idle');
      setStatusNotice(null);
    } else if (finalError) {
      setSpeechStatus('error');
      setStatusNotice(
        formatSpeechErrorMessage(finalError, {
          hasAudioSignal: peakRmsRef.current > 0.015,
          sttServerAvailable: Boolean(sttAvailableRef.current),
        })
      );
    } else if (peakRmsRef.current > 0.015) {
      setSpeechStatus('idle');
      setStatusNotice(
        'Your microphone picked up sound, but no words were transcribed. Speak clearly, or click the transcript box below and press Win + H (Windows Voice Typing) / type directly.'
      );
    } else {
      setSpeechStatus('idle');
      setStatusNotice(
        'Zero audio signal reached your microphone. Check your mic input / mute switch, or dictate (Win + H) / type directly in the transcript box below.'
      );
    }

    return {
      transcript: finalText,
      audioBlob: recordedBlob,
      speechError: finalError,
      peakAudioLevel: peakRmsRef.current,
    };
  }, [checkSttAvailability, cleanupHardware, lang, sttEndpoint]);

  const setManualTranscript = useCallback((text: string) => {
    committedPriorSessionsRef.current = text;
    lastSessionFinalRef.current = '';
    latestCombinedTextRef.current = text;
    setTranscript(text);
    setInterimText('');
  }, []);

  const resetTranscript = useCallback((nextValue = '') => {
    committedPriorSessionsRef.current = nextValue;
    lastSessionFinalRef.current = '';
    latestCombinedTextRef.current = nextValue;
    setTranscript(nextValue);
    setInterimText('');
    setErrorCode(null);
    setStatusNotice(null);
    setSpeechStatus('idle');
  }, []);

  return {
    isRecording,
    durationMs,
    transcript,
    interimText,
    speechStatus,
    micSignalLevel,
    hasAudioSignal,
    audioLevels,
    errorCode,
    statusNotice,
    sttServerAvailable,
    startCapture,
    stopCapture,
    setManualTranscript,
    resetTranscript,
  };
}
