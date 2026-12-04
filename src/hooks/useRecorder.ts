import { useCallback, useEffect, useRef, useState } from 'react';

export type RecorderStatus = 'idle' | 'starting' | 'recording' | 'recorded';

export type RecorderHook = {
  status: RecorderStatus;
  error: string | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  waveform: number[];
  waveformLoading: boolean;
  waveformError: string | null;
  record: () => Promise<void>;
  stopRecording: () => Promise<void>;
  playback: () => void;
  togglePlayback: () => void;
  seekAndPlay: (time: number) => void;
  reset: () => void;
};

const MIME_CANDIDATES = ['audio/mp4', 'audio/aac', 'audio/webm;codecs=opus', 'audio/webm'];

function pickMimeType(): string | null {
  if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') {
    return null;
  }
  for (const type of MIME_CANDIDATES) {
    try {
      if (MediaRecorder.isTypeSupported(type)) return type;
    } catch {
      // Continue with the next browser-supported recording format.
    }
  }
  return null;
}

function friendlyMicError(err: unknown): string {
  const name = err instanceof DOMException ? err.name : err instanceof Error ? err.name : '';
  if (name === 'NotAllowedError' || name === 'PermissionDeniedError' || name === 'SecurityError') {
    return 'Microphone access is blocked. On iPad: open Settings → Safari → Microphone, choose "Allow", then reload this page.';
  }
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
    return 'No microphone was found. Please connect a microphone and try again.';
  }
  if (name === 'NotReadableError' || name === 'TrackStartError') {
    return 'The microphone is already in use by another app. Close it and try again.';
  }
  if (!window.isSecureContext && location.hostname !== 'localhost') {
    return 'Microphone recording requires a secure connection (HTTPS).';
  }
  const message = err instanceof Error ? err.message : 'Could not access the microphone.';
  return `Microphone error: ${message}`;
}

function encodeWav(chunks: Float32Array[], sampleRate: number): Blob {
  const sampleCount = chunks.reduce((count, chunk) => count + chunk.length, 0);
  const buffer = new ArrayBuffer(44 + sampleCount * 2);
  const view = new DataView(buffer);
  const writeString = (offset: number, value: string) => {
    for (let index = 0; index < value.length; index += 1) {
      view.setUint8(offset + index, value.charCodeAt(index));
    }
  };
  writeString(0, 'RIFF');
  view.setUint32(4, 36 + sampleCount * 2, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeString(36, 'data');
  view.setUint32(40, sampleCount * 2, true);
  let offset = 44;
  for (const chunk of chunks) {
    for (const sample of chunk) {
      const clamped = Math.max(-1, Math.min(1, sample));
      view.setInt16(offset, clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff, true);
      offset += 2;
    }
  }
  return new Blob([buffer], { type: 'audio/wav' });
}

function getAudioContextConstructor(): typeof AudioContext | undefined {
  return window.AudioContext
    ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
}

function makeWaveform(samples: Float32Array, barCount = 80): number[] {
  if (samples.length === 0) return [];
  const peaks: number[] = [];
  const samplesPerBar = Math.max(1, Math.ceil(samples.length / barCount));
  for (let start = 0; start < samples.length; start += samplesPerBar) {
    let peak = 0;
    const end = Math.min(start + samplesPerBar, samples.length);
    for (let index = start; index < end; index += 1) {
      peak = Math.max(peak, Math.abs(samples[index]));
    }
    peaks.push(peak);
  }
  const maxPeak = Math.max(...peaks);
  return peaks.map((peak) => (maxPeak > 0 ? Math.max(0.08, peak / maxPeak) : 0));
}

export function useRecorder(): RecorderHook {
  const [status, setStatus] = useState<RecorderStatus>('idle');
  const [error, setError] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [waveform, setWaveform] = useState<number[]>([]);
  const [waveformLoading, setWaveformLoading] = useState(false);
  const [waveformError, setWaveformError] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioUrlRef = useRef<string | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recordingAttemptRef = useRef(0);
  const recordingStartRef = useRef(false);
  const mountedRef = useRef(false);
  const waveformRequestRef = useRef(0);
  const fallbackContextRef = useRef<AudioContext | null>(null);
  const fallbackSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const fallbackProcessorRef = useRef<ScriptProcessorNode | null>(null);
  const fallbackChunksRef = useRef<Float32Array[]>([]);

  const stopTracks = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  }, []);

  const stopFallback = useCallback(async () => {
    const processor = fallbackProcessorRef.current;
    const source = fallbackSourceRef.current;
    const context = fallbackContextRef.current;
    fallbackProcessorRef.current = null;
    fallbackSourceRef.current = null;
    fallbackContextRef.current = null;
    if (processor) {
      processor.onaudioprocess = null;
      processor.disconnect();
    }
    source?.disconnect();
    if (context && context.state !== 'closed') await context.close();
  }, []);

  const clearAudio = useCallback(() => {
    waveformRequestRef.current += 1;
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
    }
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
    }
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    setWaveform([]);
    setWaveformLoading(false);
    setWaveformError(null);
  }, []);

  const generateWaveform = useCallback(async (blob: Blob, attempt: number) => {
    const requestId = ++waveformRequestRef.current;
    setWaveformLoading(true);
    setWaveformError(null);
    let context: AudioContext | null = null;
    try {
      const AudioContextConstructor = getAudioContextConstructor();
      if (!AudioContextConstructor) throw new Error('Audio waveform decoding is not supported.');

      context = new AudioContextConstructor();
      const audioBuffer = await context.decodeAudioData(await blob.arrayBuffer());
      if (!mountedRef.current || attempt !== recordingAttemptRef.current || requestId !== waveformRequestRef.current) return;
      const peaks = makeWaveform(audioBuffer.getChannelData(0));
      if (peaks.length === 0) throw new Error('The recording contains no audio samples.');
      setWaveform(peaks);
      setDuration(audioBuffer.duration);
      setWaveformError(null);
    } catch (decodeError) {
      if (mountedRef.current && attempt === recordingAttemptRef.current && requestId === waveformRequestRef.current) {
        setWaveform([]);
        setWaveformError('The recording could not be displayed as a waveform in this browser.');
      }
      console.error('Could not decode the recording waveform.', decodeError);
    } finally {
      if (mountedRef.current && attempt === recordingAttemptRef.current && requestId === waveformRequestRef.current) {
        setWaveformLoading(false);
      }
      if (context && context.state !== 'closed') {
        void context.close().catch((closeError) => console.error('Could not close the waveform audio context.', closeError));
      }
    }
  }, []);

  const finishRecording = useCallback((blob: Blob, attempt: number) => {
    stopTracks();
    if (!mountedRef.current || attempt !== recordingAttemptRef.current) return;
    if (blob.size === 0) {
      setStatus('idle');
      setError('No audio was recorded. Please try again.');
      return;
    }

    clearAudio();
    const url = URL.createObjectURL(blob);
    audioUrlRef.current = url;
    const audio = audioRef.current;
    if (!audio) {
      setStatus('idle');
      setError('Audio playback is not available in this browser.');
      return;
    }
    audio.src = url;
    audio.load();
    setStatus('recorded');
    void generateWaveform(blob, attempt);
  }, [clearAudio, generateWaveform, stopTracks]);

  const reset = useCallback(() => {
    recordingAttemptRef.current += 1;
    recordingStartRef.current = false;
    const recorder = recorderRef.current;
    recorderRef.current = null;
    if (recorder && recorder.state !== 'inactive') {
      try {
        recorder.stop();
      } catch (stopError) {
        console.error('Could not stop the discarded recording.', stopError);
      }
    }
    stopTracks();
    void stopFallback().catch((stopError) => console.error('Could not stop the recording fallback.', stopError));
    fallbackChunksRef.current = [];
    setStatus('idle');
    setError(null);
    clearAudio();
  }, [clearAudio, stopFallback, stopTracks]);

  const stopRecording = useCallback(async () => {
    if (recordingStartRef.current && !recorderRef.current && !fallbackProcessorRef.current) {
      recordingAttemptRef.current += 1;
      recordingStartRef.current = false;
      stopTracks();
      void stopFallback().catch((stopError) => console.error('Could not cancel the recording audio context.', stopError));
      setStatus('idle');
      return;
    }

    const attempt = recordingAttemptRef.current;
    const recorder = recorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      await new Promise<void>((resolve) => {
        const handleStop = () => resolve();
        recorder.addEventListener('stop', handleStop, { once: true });
        try {
          recorder.stop();
        } catch (stopError) {
          recorder.removeEventListener('stop', handleStop);
          setError('Could not stop the recording. Please try again.');
          resolve();
        }
      });
      return;
    }

    if (fallbackProcessorRef.current) {
      const samples = fallbackChunksRef.current;
      fallbackChunksRef.current = [];
      const sampleRate = fallbackContextRef.current?.sampleRate ?? 44100;
      const blob = samples.length > 0 ? encodeWav(samples, sampleRate) : new Blob();
      try {
        await stopFallback();
      } catch (stopError) {
        console.error('Could not stop the recording audio context.', stopError);
      }
      stopTracks();
      finishRecording(blob, attempt);
    }
  }, [finishRecording, stopFallback, stopTracks]);

  const record = useCallback(async () => {
    if (recordingStartRef.current || recorderRef.current?.state === 'recording' || fallbackProcessorRef.current) return;

    const attempt = recordingAttemptRef.current + 1;
    recordingAttemptRef.current = attempt;
    recordingStartRef.current = true;
    fallbackChunksRef.current = [];
    clearAudio();
    setStatus('starting');
    setError(null);
    const AudioContextConstructor = getAudioContextConstructor();
    if (AudioContextConstructor) {
      try {
        const context = new AudioContextConstructor();
        fallbackContextRef.current = context;
        void context.resume().catch(() => {
          // MediaRecorder may still work if the browser blocks Web Audio startup.
        });
      } catch {
        fallbackContextRef.current = null;
      }
    }

    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error('Recording is not supported in this browser. Please use Safari or Chrome over HTTPS.');
      }
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!mountedRef.current || attempt !== recordingAttemptRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      streamRef.current = stream;

      if (typeof MediaRecorder !== 'undefined') {
        let mediaRecorder: MediaRecorder | null = null;
        try {
          const mimeType = pickMimeType();
          const activeRecorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
          mediaRecorder = activeRecorder;
          const recordingChunks: Blob[] = [];
          activeRecorder.ondataavailable = (event) => {
            if (event.data.size > 0 && attempt === recordingAttemptRef.current) {
              recordingChunks.push(event.data);
            }
          };
          activeRecorder.onerror = (event) => {
            if (attempt === recordingAttemptRef.current) {
              setError('Something went wrong while recording. Please try again.');
              console.error('MediaRecorder reported a recording error.', event);
              if (activeRecorder.state !== 'inactive') activeRecorder.stop();
            }
          };
          activeRecorder.onstop = () => {
            const blob = new Blob(recordingChunks, { type: activeRecorder.mimeType || mimeType || 'audio/webm' });
            if (recorderRef.current === activeRecorder) recorderRef.current = null;
            if (attempt !== recordingAttemptRef.current) return;
            finishRecording(blob, attempt);
          };
          activeRecorder.start(250);
          recorderRef.current = activeRecorder;
          setStatus('recording');
          void stopFallback().catch((stopError) => console.error('Could not close the unused recording context.', stopError));
          return;
        } catch (recorderError) {
          if (mediaRecorder && mediaRecorder.state !== 'inactive') {
            try {
              mediaRecorder.stop();
            } catch (stopError) {
              console.error('Could not stop the unsupported MediaRecorder.', stopError);
            }
          }
          console.warn('MediaRecorder is unavailable; using the local PCM recorder.', recorderError);
        }
      }

      const FallbackAudioContext = getAudioContextConstructor();
      if (!FallbackAudioContext) {
        throw new Error('Audio recording is not supported in this browser.');
      }
      const context = fallbackContextRef.current ?? new FallbackAudioContext();
      fallbackContextRef.current = context;
      await context.resume();
      if (!mountedRef.current || attempt !== recordingAttemptRef.current) {
        await stopFallback();
        stopTracks();
        return;
      }
      const source = context.createMediaStreamSource(stream);
      const processor = context.createScriptProcessor(4096, 1, 1);
      processor.onaudioprocess = (event) => {
        if (attempt !== recordingAttemptRef.current) return;
        fallbackChunksRef.current.push(new Float32Array(event.inputBuffer.getChannelData(0)));
        event.outputBuffer.getChannelData(0).fill(0);
      };
      source.connect(processor);
      processor.connect(context.destination);
      fallbackSourceRef.current = source;
      fallbackProcessorRef.current = processor;
      setStatus('recording');
    } catch (recordingError) {
      if (attempt === recordingAttemptRef.current) {
        setError(friendlyMicError(recordingError));
        setStatus('idle');
      }
      stopTracks();
      try {
        await stopFallback();
      } catch (stopError) {
        console.error('Could not clean up the failed recording.', stopError);
      }
    } finally {
      if (attempt === recordingAttemptRef.current) recordingStartRef.current = false;
    }
  }, [clearAudio, finishRecording, stopFallback, stopTracks]);

  const playback = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || !audio.src) return;
    audio.currentTime = 0;
    void audio.play().catch((playError) => {
      setError('Could not play the recording. Please try again.');
      console.error('Could not play the recording.', playError);
    });
  }, []);

  const togglePlayback = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || !audio.src) return;
    if (!audio.paused) {
      audio.pause();
      return;
    }
    if (audio.ended || (Number.isFinite(audio.duration) && audio.currentTime >= audio.duration)) {
      audio.currentTime = 0;
    }
    void audio.play().catch((playError) => {
      setError('Could not play the recording. Please try again.');
      console.error('Could not play the recording.', playError);
    });
  }, []);

  const seekAndPlay = useCallback((time: number) => {
    const audio = audioRef.current;
    if (!audio || !audio.src) return;
    const maxTime = Number.isFinite(audio.duration) ? audio.duration : Math.max(0, time);
    audio.currentTime = Math.max(0, Math.min(time, maxTime));
    if (audio.paused) {
      void audio.play().catch((playError) => {
        setError('Could not play the recording. Please try again.');
        console.error('Could not play the recording.', playError);
      });
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    const audio = new Audio();
    audio.preload = 'auto';
    audio.onplay = () => setIsPlaying(true);
    audio.onpause = () => setIsPlaying(false);
    audio.ontimeupdate = () => setCurrentTime(audio.currentTime);
    audio.onloadedmetadata = () => {
      if (Number.isFinite(audio.duration)) setDuration(audio.duration);
    };
    audio.onended = () => {
      setIsPlaying(false);
      setCurrentTime(Number.isFinite(audio.duration) ? audio.duration : 0);
    };
    audio.onerror = () => {
      if (audio.src) setError('The recording could not be loaded for playback.');
    };
    audioRef.current = audio;
    return () => {
      mountedRef.current = false;
      recordingAttemptRef.current += 1;
      waveformRequestRef.current += 1;
      const recorder = recorderRef.current;
      recorderRef.current = null;
      if (recorder && recorder.state !== 'inactive') {
        try {
          recorder.stop();
        } catch (stopError) {
          console.error('Could not stop recording during cleanup.', stopError);
        }
      }
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      const processor = fallbackProcessorRef.current;
      if (processor) {
        processor.onaudioprocess = null;
        processor.disconnect();
      }
      fallbackSourceRef.current?.disconnect();
      const fallbackContext = fallbackContextRef.current;
      if (fallbackContext && fallbackContext.state !== 'closed') {
        void fallbackContext.close().catch((closeError) => console.error('Could not close the recording context.', closeError));
      }
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
      audio.onplay = null;
      audio.onpause = null;
      audio.ontimeupdate = null;
      audio.onloadedmetadata = null;
      audio.onended = null;
      audio.onerror = null;
      if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
    };
  }, []);

  return {
    status,
    error,
    isPlaying,
    currentTime,
    duration,
    waveform,
    waveformLoading,
    waveformError,
    record,
    stopRecording,
    playback,
    togglePlayback,
    seekAndPlay,
    reset,
  };
}
