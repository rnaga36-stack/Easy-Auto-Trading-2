import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import {
  X,
  Mic,
  Square,
  Volume2,
  Send,
  Sparkles,
  TrendingUp,
  TrendingDown,
  Minus,
  Loader2,
  AlertCircle,
  CalendarClock,
  BarChart3,
  Compass,
} from 'lucide-react';
import type { AppLang, StockItem } from '../types/trading';
import { summarizeAllTimeframes } from '../utils/stockChartData';
import type {
  DailyVoiceSnapshot,
  VoiceAnalysisPayload,
} from './StockChartModal';

interface AIVoiceAssistantProps {
  isOpen: boolean;
  onClose: () => void;
  lang: AppLang;
  stocks: StockItem[];
  dailySnapshot: DailyVoiceSnapshot;
  tr: (key: string) => string;
}

const AUTO_READ_KEY = 'easy_auto_trade_ai_autoread';

function loadAutoReadPref(): boolean {
  try {
    const saved = window.localStorage.getItem(AUTO_READ_KEY);
    if (saved === 'false') return false;
  } catch {
    // Ignore storage read errors
  }
  return true;
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      resolve(base64);
    };
    reader.onerror = () => reject(new Error('Failed to read voice recording'));
    reader.readAsDataURL(blob);
  });
}

export function AIVoiceAssistant({
  isOpen,
  onClose,
  lang,
  stocks,
  dailySnapshot,
  tr,
}: AIVoiceAssistantProps) {
  const [voiceLang, setVoiceLang] = useState<AppLang>(lang);
  const [autoRead, setAutoRead] = useState<boolean>(loadAutoReadPref);
  const [selectedSymbol, setSelectedSymbol] = useState<string>(
    stocks[0]?.symbol || 'HDFCBANK'
  );
  const [questionInput, setQuestionInput] = useState<string>('');
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [isTranscribing, setIsTranscribing] = useState<boolean>(false);
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<VoiceAnalysisPayload | null>(null);
  const [audioBase64, setAudioBase64] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    setVoiceLang(lang);
  }, [lang]);

  const stopAudio = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  }, []);

  const stopRecordingTracks = useCallback(() => {
    if (mediaRecorderRef.current) {
      if (mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
      mediaRecorderRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
    setIsRecording(false);
  }, []);

  useEffect(() => {
    if (!isOpen) {
      stopAudio();
      stopRecordingTracks();
      return;
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        stopAudio();
        stopRecordingTracks();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handleKey);
      document.body.style.overflow = prevOverflow;
      stopAudio();
      stopRecordingTracks();
    };
  }, [isOpen, onClose, stopAudio, stopRecordingTracks]);

  const playAudio = useCallback(
    (b64: string | null, fallbackText?: string, targetLang: AppLang = voiceLang) => {
      stopAudio();
      if (b64) {
        const audio = new Audio(`data:audio/wav;base64,${b64}`);
        audioRef.current = audio;
        setIsSpeaking(true);
        audio.onended = () => {
          setIsSpeaking(false);
          audioRef.current = null;
        };
        audio.onerror = () => {
          setIsSpeaking(false);
          audioRef.current = null;
        };
        void audio.play().catch(() => setIsSpeaking(false));
        return;
      }

      if (
        fallbackText &&
        typeof window !== 'undefined' &&
        'speechSynthesis' in window
      ) {
        const utter = new SpeechSynthesisUtterance(fallbackText);
        utter.lang =
          targetLang === 'ta'
            ? 'ta-IN'
            : targetLang === 'hi'
              ? 'hi-IN'
              : 'en-IN';
        utter.onend = () => setIsSpeaking(false);
        utter.onerror = () => setIsSpeaking(false);
        setIsSpeaking(true);
        window.speechSynthesis.speak(utter);
      }
    },
    [stopAudio, voiceLang]
  );

  // Detect if user question mentions any specific NSE stock symbol or name
  const resolveStockForQuery = useCallback(
    (queryText: string, forceSelectedStock: boolean): StockItem | null => {
      const upper = queryText.toUpperCase();
      const matched = stocks.find(
        (s) =>
          upper.includes(s.symbol) ||
          (s.symbol === 'HDFCBANK' && upper.includes('HDFC')) ||
          (s.symbol === 'ICICIBANK' && upper.includes('ICICI')) ||
          (s.symbol === 'SBIN' && (upper.includes('SBI') || upper.includes('STATE BANK'))) ||
          (s.symbol === 'RELIANCE' && upper.includes('RELIANCE')) ||
          (s.symbol === 'TATASTEEL' && upper.includes('TATA STEEL')) ||
          (s.symbol === 'GOLDBEES' && upper.includes('GOLD')) ||
          upper.includes(s.name.split(' ')[0].toUpperCase())
      );
      if (matched) {
        setSelectedSymbol(matched.symbol);
        return matched;
      }
      if (forceSelectedStock) {
        return stocks.find((s) => s.symbol === selectedSymbol) ?? stocks[0] ?? null;
      }
      return null;
    },
    [selectedSymbol, stocks]
  );

  const runAnalysis = useCallback(
    async (opts: {
      mode: 'daily_update' | 'stock_analysis' | 'question';
      question: string;
      includeStock?: boolean;
      overrideLang?: AppLang;
    }) => {
      stopAudio();
      setError(null);
      setIsAnalyzing(true);
      const targetLang = opts.overrideLang ?? voiceLang;

      const stockObj = resolveStockForQuery(
        opts.question,
        Boolean(opts.includeStock)
      );

      const stockSnapshot = stockObj
        ? {
            symbol: stockObj.symbol,
            name: stockObj.name,
            sector: stockObj.sector,
            livePrice: stockObj.price,
            prevPrice: stockObj.prevPrice,
            momentumScore: stockObj.momentumScore,
            isSafeToBuy: stockObj.isSafeToBuy,
            timeframes: summarizeAllTimeframes(stockObj),
          }
        : null;

      try {
        const resp = await fetch('/api/ai/voice-analyze', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            lang: targetLang,
            mode: opts.mode,
            question: opts.question,
            autoSpeak: autoRead,
            dailySnapshot,
            stockSnapshot,
          }),
        });
        const data = (await resp.json().catch(() => ({}))) as {
          analysis?: VoiceAnalysisPayload;
          audioBase64?: string | null;
          error?: string;
        };
        if (!resp.ok || !data.analysis) {
          throw new Error(data.error || 'AI Voice analysis failed');
        }
        setResult(data.analysis);
        setAudioBase64(data.audioBase64 ?? null);
        if (autoRead) {
          playAudio(
            data.audioBase64 ?? null,
            data.analysis.spokenSummary,
            targetLang
          );
        }
      } catch (err) {
        setError(
          err instanceof Error ? err.message : 'Unable to reach AI Voice engine'
        );
      } finally {
        setIsAnalyzing(false);
      }
    },
    [autoRead, dailySnapshot, playAudio, resolveStockForQuery, stopAudio, voiceLang]
  );

  const handleToggleRecord = async () => {
    setError(null);
    stopAudio();

    if (isRecording && mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      return;
    }

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      setError(tr('ai_mic_denied'));
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      audioChunksRef.current = [];

      const preferredMime = MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : MediaRecorder.isTypeSupported('audio/mp4')
          ? 'audio/mp4'
          : '';

      const recorder = preferredMime
        ? new MediaRecorder(stream, { mimeType: preferredMime })
        : new MediaRecorder(stream);

      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        mediaStreamRef.current = null;
        mediaRecorderRef.current = null;

        const mimeType = recorder.mimeType || 'audio/webm';
        const blob = new Blob(audioChunksRef.current, { type: mimeType });
        if (blob.size < 256) return;

        setIsTranscribing(true);
        try {
          const base64 = await blobToBase64(blob);
          const resp = await fetch('/api/ai/transcribe', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              audioBase64: base64,
              mimeType,
              lang: voiceLang,
            }),
          });
          const data = (await resp.json().catch(() => ({}))) as {
            transcript?: string;
            error?: string;
          };
          if (!resp.ok || !data.transcript) {
            throw new Error(data.error || 'Could not understand speech');
          }
          setQuestionInput(data.transcript);
          setIsTranscribing(false);
          await runAnalysis({
            mode: 'question',
            question: data.transcript,
            includeStock: true,
          });
        } catch (err) {
          setIsTranscribing(false);
          setError(
            err instanceof Error ? err.message : 'Voice transcription failed'
          );
        }
      };

      recorder.start();
      setIsRecording(true);
    } catch {
      setError(tr('ai_mic_denied'));
      setIsRecording(false);
    }
  };

  const handleSubmitForm = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = questionInput.trim();
    if (!trimmed || isAnalyzing) return;
    void runAnalysis({
      mode: 'question',
      question: trimmed,
      includeStock: true,
    });
  };

  const handleReplayClick = async () => {
    if (!result) return;
    if (audioBase64) {
      playAudio(audioBase64, result.spokenSummary, voiceLang);
      return;
    }
    setIsSpeaking(true);
    try {
      const resp = await fetch('/api/ai/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: result.spokenSummary, lang: voiceLang }),
      });
      const data = (await resp.json().catch(() => ({}))) as {
        audioBase64?: string;
      };
      if (resp.ok && data.audioBase64) {
        setAudioBase64(data.audioBase64);
        playAudio(data.audioBase64, result.spokenSummary, voiceLang);
      } else {
        playAudio(null, result.spokenSummary, voiceLang);
      }
    } catch {
      playAudio(null, result.spokenSummary, voiceLang);
    }
  };

  const toggleAutoRead = (checked: boolean) => {
    setAutoRead(checked);
    try {
      window.localStorage.setItem(AUTO_READ_KEY, String(checked));
    } catch {
      // Ignore storage write errors
    }
    if (!checked) stopAudio();
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1B17]/55 p-3 backdrop-blur-[2px] sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label={tr('ai_voice_title')}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          stopAudio();
          stopRecordingTracks();
          onClose();
        }
      }}
    >
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#DCE6E1] bg-white shadow-xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[#EBF0EE] px-5 py-4 shrink-0">
          <div className="flex items-start gap-2.5">
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#E9F5F1] text-[#0D7A5F]">
              <Sparkles className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#111917]">
                {tr('ai_voice_title')}
              </h2>
              <p className="mt-0.5 text-xs text-[#52605B]">
                {tr('ai_voice_subtitle')}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              stopAudio();
              stopRecordingTracks();
              onClose();
            }}
            aria-label={tr('close_label')}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#E2E8E5] bg-[#F8FAF9] text-[#52605B] transition-colors hover:border-[#0D7A5F] hover:text-[#111917] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="space-y-4 overflow-y-auto px-5 py-4">
          {/* Controls Strip: 3-Language Selector (Tamil & English Primary + Hindi) + Auto-Read */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E5ECE9] bg-[#F8FAF9] px-3.5 py-2.5">
            <div className="inline-flex items-center gap-1 rounded-lg bg-white p-1 border border-[#E2E8E5]">
              {(
                [
                  { code: 'ta', label: 'தமிழ் (Main)' },
                  { code: 'en', label: 'English (Main)' },
                  { code: 'hi', label: 'हिंदी' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.code}
                  type="button"
                  onClick={() => setVoiceLang(opt.code)}
                  className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    voiceLang === opt.code
                      ? 'bg-[#0D7A5F] text-white'
                      : 'text-[#3D4A45] hover:text-[#111917]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#111917]">
              <input
                type="checkbox"
                checked={autoRead}
                onChange={(e) => toggleAutoRead(e.target.checked)}
                className="h-4 w-4 accent-[#0D7A5F]"
              />
              <span>{tr('ai_auto_read')}</span>
            </label>
          </div>

          {/* Focus Stock Picker + Quick One-Tap Voice Actions */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <label
                htmlFor="ai-focus-stock"
                className="text-xs font-semibold text-[#3D4A45]"
              >
                {tr('ai_select_stock_label')}
              </label>
              <select
                id="ai-focus-stock"
                value={selectedSymbol}
                onChange={(e) => setSelectedSymbol(e.target.value)}
                className="h-8 rounded-lg border border-[#D5DFDB] bg-white px-2.5 font-mono text-xs font-semibold text-[#111917] focus:border-[#0D7A5F] focus:outline-none"
              >
                {stocks.map((s) => (
                  <option key={s.symbol} value={s.symbol}>
                    {s.symbol} — {s.name} ({s.sector})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <button
                type="button"
                disabled={isAnalyzing || isRecording || isTranscribing}
                onClick={() =>
                  void runAnalysis({
                    mode: 'daily_update',
                    question: tr('ai_quick_today'),
                    includeStock: false,
                  })
                }
                className="flex items-center gap-2 rounded-lg border border-[#D4E3DD] bg-[#EFF8F5] px-3 py-2.5 text-left text-xs font-semibold text-[#0D7A5F] transition-colors hover:border-[#0D7A5F] cursor-pointer disabled:opacity-50"
              >
                <CalendarClock className="h-4 w-4 shrink-0" />
                <span>{tr('ai_quick_today')}</span>
              </button>

              <button
                type="button"
                disabled={isAnalyzing || isRecording || isTranscribing}
                onClick={() =>
                  void runAnalysis({
                    mode: 'stock_analysis',
                    question: `Verify ${selectedSymbol} 1D, 1W, 1M, 3M, 6M, and 1Y charts. Explain why it went into profit or loss, when it climbed up and when it dropped down.`,
                    includeStock: true,
                  })
                }
                className="flex items-center gap-2 rounded-lg border border-[#E2E8E5] bg-white px-3 py-2.5 text-left text-xs font-semibold text-[#111917] transition-colors hover:border-[#0D7A5F] hover:text-[#0D7A5F] cursor-pointer disabled:opacity-50"
              >
                <BarChart3 className="h-4 w-4 shrink-0 text-[#0D7A5F]" />
                <span>
                  {selectedSymbol}: {tr('ai_quick_stock_check')}
                </span>
              </button>

              <button
                type="button"
                disabled={isAnalyzing || isRecording || isTranscribing}
                onClick={() =>
                  void runAnalysis({
                    mode: 'stock_analysis',
                    question: `Give an overall directional guess for ${selectedSymbol} — will it likely move up or down based on its 1D to 1Y trend and momentum score?`,
                    includeStock: true,
                  })
                }
                className="flex items-center gap-2 rounded-lg border border-[#E2E8E5] bg-white px-3 py-2.5 text-left text-xs font-semibold text-[#111917] transition-colors hover:border-[#0D7A5F] hover:text-[#0D7A5F] cursor-pointer disabled:opacity-50"
              >
                <Compass className="h-4 w-4 shrink-0 text-[#0D7A5F]" />
                <span>
                  {selectedSymbol}: {tr('ai_quick_outlook')}
                </span>
              </button>
            </div>
          </div>

          {/* Voice Mic + Text Query Form */}
          <form onSubmit={handleSubmitForm} className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void handleToggleRecord()}
              disabled={isAnalyzing || isTranscribing}
              aria-label={
                isRecording ? tr('ai_listening') : tr('ai_speak_prompt')
              }
              className={`inline-flex h-11 items-center gap-1.5 rounded-lg px-3.5 text-xs font-bold text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 ${
                isRecording
                  ? 'bg-[#DC2626] hover:bg-[#B91C1C]'
                  : 'bg-[#0D7A5F] hover:bg-[#095945]'
              }`}
            >
              {isRecording ? (
                <Square className="h-3.5 w-3.5 fill-current" />
              ) : (
                <Mic className="h-4 w-4" />
              )}
              <span className="hidden sm:inline">
                {isRecording ? tr('ai_listening') : tr('ai_speak_prompt')}
              </span>
            </button>

            <input
              type="text"
              value={questionInput}
              onChange={(e) => setQuestionInput(e.target.value)}
              disabled={isRecording || isTranscribing || isAnalyzing}
              placeholder={tr('ai_input_placeholder')}
              className="h-11 flex-1 rounded-lg border border-[#D5DFDB] bg-[#F8FAF9] px-3 text-xs text-[#111917] placeholder:text-[#7E8C86] focus:border-[#0D7A5F] focus:bg-white focus:outline-none disabled:opacity-55"
            />

            <button
              type="submit"
              disabled={
                !questionInput.trim() ||
                isAnalyzing ||
                isRecording ||
                isTranscribing
              }
              className="inline-flex h-11 items-center gap-1.5 rounded-lg border border-[#0D7A5F] bg-white px-4 text-xs font-semibold text-[#0D7A5F] transition-colors hover:bg-[#0D7A5F] hover:text-white whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45"
            >
              <Send className="h-3.5 w-3.5" />
              {tr('ai_ask_btn')}
            </button>
          </form>

          {/* Status Feedback */}
          {(isTranscribing || isAnalyzing) && (
            <div className="flex items-center gap-2.5 rounded-xl border border-[#D4E3DD] bg-[#EFF8F5] px-4 py-3 text-xs font-semibold text-[#0D7A5F]">
              <Loader2 className="h-4 w-4 animate-spin shrink-0" />
              <span>
                {isTranscribing ? tr('ai_transcribing') : tr('ai_analyzing')}
              </span>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-[#F2C6C6] bg-[#FFF5F5] px-3.5 py-2.5 text-xs text-[#B91C1C]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* AI Structured Voice Answer Card */}
          {result && (
            <div className="space-y-3.5 rounded-xl border border-[#DCE6E1] bg-[#F8FAF9] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-[#111917]">
                  {result.headline}
                </h3>

                <div className="flex items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-bold ${
                      result.directionOutlook === 'UP'
                        ? 'bg-[#E6F7EE] text-[#15803D]'
                        : result.directionOutlook === 'DOWN'
                          ? 'bg-[#FEECEC] text-[#DC2626]'
                          : 'bg-[#EEF2F0] text-[#3D4A45]'
                    }`}
                  >
                    {result.directionOutlook === 'UP' ? (
                      <TrendingUp className="h-3.5 w-3.5" />
                    ) : result.directionOutlook === 'DOWN' ? (
                      <TrendingDown className="h-3.5 w-3.5" />
                    ) : (
                      <Minus className="h-3.5 w-3.5" />
                    )}
                    {tr(`ai_dir_${result.directionOutlook}`)}
                  </span>

                  {isSpeaking ? (
                    <button
                      type="button"
                      onClick={stopAudio}
                      className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[#F2C6C6] bg-[#FFF5F5] px-2.5 text-xs font-semibold text-[#DC2626] cursor-pointer"
                    >
                      <Square className="h-3 w-3 fill-current" />
                      {tr('ai_stop_voice')}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void handleReplayClick()}
                      className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[#D5DFDB] bg-white px-2.5 text-xs font-semibold text-[#0D7A5F] hover:border-[#0D7A5F] cursor-pointer"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                      {tr('ai_play_voice')}
                    </button>
                  )}
                </div>
              </div>

              {/* Spoken Summary */}
              <div className="rounded-lg border border-[#E5ECE9] bg-white p-3.5">
                {isSpeaking && (
                  <span className="mb-1.5 inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#0D7A5F]">
                    <Volume2 className="h-3.5 w-3.5 animate-pulse" />
                    {tr('ai_speaking_now')}
                  </span>
                )}
                <p className="text-sm leading-relaxed text-[#111917]">
                  {result.spokenSummary}
                </p>
              </div>

              {/* Profit/Loss Turning Points + 1D-1Y Verification */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-lg bg-white p-3">
                  <span className="block text-[11px] font-semibold text-[#0D7A5F]">
                    {tr('ai_section_profit_loss')}
                  </span>
                  <p className="mt-1 text-xs leading-relaxed text-[#3D4A45]">
                    {result.whyProfitOrLoss}
                  </p>
                </div>

                <div className="rounded-lg bg-white p-3">
                  <span className="block text-[11px] font-semibold text-[#0D7A5F]">
                    {tr('ai_section_timeframe')}
                  </span>
                  <p className="mt-1 text-xs leading-relaxed text-[#3D4A45]">
                    {result.timeframeCheck}
                  </p>
                </div>
              </div>

              {/* Overall Directional Outlook */}
              <div className="rounded-lg bg-white p-3">
                <span className="block text-[11px] font-semibold text-[#0D7A5F]">
                  {tr('ai_section_outlook')}
                </span>
                <p className="mt-1 text-xs leading-relaxed text-[#3D4A45]">
                  {result.outlookReason}
                </p>
              </div>

              <p className="text-[11px] text-[#64706B]">{result.disclaimer}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
