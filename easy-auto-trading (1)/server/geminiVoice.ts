import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

type SupportedLang = 'ta' | 'en' | 'hi';

export interface VoiceAnalysisResult {
  headline: string;
  spokenSummary: string;
  whyProfitOrLoss: string;
  timeframeCheck: string;
  directionOutlook: 'UP' | 'DOWN' | 'SIDEWAYS';
  outlookReason: string;
  disclaimer: string;
}

// Module-scope Gemini clients (server-side only, never exposed to client)
const ai = new GoogleGenAI({
  apiKey: process.env['GEMINI_API_KEY'],
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// Dedicated v1beta client for Gemini 3.8 TTS (speechMetadata / speechConfig require v1beta)
const ttsAi = new GoogleGenAI({
  apiKey: process.env['GEMINI_API_KEY'],
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

function ensureGeminiKey(): void {
  const key = (process.env['GEMINI_API_KEY'] || '').trim();
  if (!key || key === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY is not configured in Settings > Secrets.'
    );
  }
}

const LANG_INSTRUCTIONS: Record<SupportedLang, string> = {
  ta: 'Respond ENTIRELY in clear, natural, everyday spoken Tamil (தமிழ்) that sounds friendly and easy to understand for Indian retail traders. Keep Indian stock symbols (like HDFCBANK, RELIANCE) and ₹ numbers crisp.',
  en: 'Respond ENTIRELY in clear, concise, natural Indian English suitable for retail stock market traders. Keep ₹ amounts and percentages crisp.',
  hi: 'Respond ENTIRELY in clear, natural, everyday spoken Hindi (हिंदी) suitable for Indian retail traders. Keep stock symbols and ₹ numbers crisp.',
};

const TTS_STYLE: Record<SupportedLang, string> = {
  ta: 'Warm, clear, articulate Tamil financial analyst speaking naturally at a calm conversational pace',
  en: 'Clear, calm, articulate Indian English financial market analyst',
  hi: 'Warm, clear, articulate Hindi financial market analyst speaking naturally',
};

export async function generateVoiceAnalysis(params: {
  lang: SupportedLang;
  mode: 'daily_update' | 'stock_analysis' | 'question';
  question: string;
  dailySnapshot: Record<string, unknown>;
  stockSnapshot?: Record<string, unknown> | null;
}): Promise<VoiceAnalysisResult> {
  ensureGeminiKey();

  const systemInstruction = [
    'You are the AI Voice Market Analyst inside Easy Auto Trading (an NSE blue-chip intraday app across 10 sectors).',
    LANG_INSTRUCTIONS[params.lang],
    'Your job is to:',
    '1. If asked about today ("daily_update" or general daily question), summarize today’s balance, P&L, active trades, completed trades, daily loss limit safety, and the strongest Safe-to-Buy stocks.',
    '2. If a stock snapshot is provided, explicitly verify the 1D, 1W, 1M, 3M, 6M, and 1Y timeframe metrics (confirming whether the data and trend progression make sense), explain WHY it moved into profit or loss, cite the exact dates/times when it rallied up from its low and when it dropped down from its peak, and give an honest overall directional estimate (UP, DOWN, or SIDEWAYS) based on momentum score + multi-timeframe structure.',
    '3. Keep spokenSummary natural for text-to-speech (3 to 5 clear sentences, no markdown bullets, no asterisks, no emojis, smooth punctuation).',
    '4. Always include a short 1-sentence disclaimer noting that directional estimates are AI analytical projections based on chart data, not guaranteed financial advice.',
  ].join('\n');

  const userPayload = JSON.stringify({
    mode: params.mode,
    userQuestion: params.question,
    dailyTradingSession: params.dailySnapshot,
    selectedStock: params.stockSnapshot ?? null,
  });

  const responseSchema = {
    type: Type.OBJECT,
    properties: {
      headline: {
        type: Type.STRING,
        description: 'Short headline summarizing the verdict.',
      },
      spokenSummary: {
        type: Type.STRING,
        description:
          'Natural 3-5 sentence spoken voice script without markdown symbols or emojis.',
      },
      whyProfitOrLoss: {
        type: Type.STRING,
        description:
          'Clear explanation of why profit or loss occurred, when it climbed from low to high, and when it pulled back from peak.',
      },
      timeframeCheck: {
        type: Type.STRING,
        description:
          'Verification summary of 1D, 1W, 1M, 3M, 6M, and 1Y data consistency and trend alignment.',
      },
      directionOutlook: {
        type: Type.STRING,
        enum: ['UP', 'DOWN', 'SIDEWAYS'],
        description: 'Overall directional bias estimate.',
      },
      outlookReason: {
        type: Type.STRING,
        description:
          'Concise explanation for the UP, DOWN, or SIDEWAYS overall estimate.',
      },
      disclaimer: {
        type: Type.STRING,
        description:
          'One-sentence educational risk disclaimer in the requested language.',
      },
    },
    required: [
      'headline',
      'spokenSummary',
      'whyProfitOrLoss',
      'timeframeCheck',
      'directionOutlook',
      'outlookReason',
      'disclaimer',
    ],
  };

  const attempts: Array<{ model: string; thinkingLevel: ThinkingLevel }> = [
    { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.LOW },
    { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.LOW },
    { model: 'gemini-3.5-flash-lite', thinkingLevel: ThinkingLevel.MINIMAL },
  ];

  let response: Awaited<ReturnType<typeof ai.models.generateContent>> | null =
    null;
  let lastErr: unknown = null;

  for (let i = 0; i < attempts.length; i += 1) {
    const attempt = attempts[i];
    try {
      response = await ai.models.generateContent({
        model: attempt.model,
        contents: `Analyze this live trading context and answer the user's request:\n${userPayload}`,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: attempt.thinkingLevel },
          responseMimeType: 'application/json',
          responseSchema,
        },
      });
      break;
    } catch (err) {
      lastErr = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isTransient =
        msg.includes('503') ||
        msg.includes('UNAVAILABLE') ||
        msg.includes('high demand');
      if (!isTransient || i === attempts.length - 1) {
        throw err;
      }
      await new Promise((r) => setTimeout(r, 600 * (i + 1)));
    }
  }

  if (!response) {
    throw lastErr instanceof Error
      ? lastErr
      : new Error('Gemini analysis request failed');
  }

  const rawText = (response.text ?? '{}').trim();
  const parsed = JSON.parse(rawText) as Partial<VoiceAnalysisResult>;

  const direction: 'UP' | 'DOWN' | 'SIDEWAYS' =
    parsed.directionOutlook === 'UP' ||
    parsed.directionOutlook === 'DOWN' ||
    parsed.directionOutlook === 'SIDEWAYS'
      ? parsed.directionOutlook
      : 'SIDEWAYS';

  return {
    headline: parsed.headline || 'AI Market Update',
    spokenSummary: parsed.spokenSummary || '',
    whyProfitOrLoss: parsed.whyProfitOrLoss || '',
    timeframeCheck: parsed.timeframeCheck || '',
    directionOutlook: direction,
    outlookReason: parsed.outlookReason || '',
    disclaimer: parsed.disclaimer || '',
  };
}

export async function generateSpeechWavBase64(
  text: string,
  lang: SupportedLang
): Promise<string | null> {
  ensureGeminiKey();
  const cleanText = text.replace(/[*#_`]/g, '').trim().slice(0, 1200);
  if (!cleanText) return null;

  const response = await ttsAi.models.generateContent({
    model: 'gemini-3.8-flash-lite-tts',
    contents: [
      {
        role: 'user',
        parts: [
          {
            text: cleanText,
            speechMetadata: {
              style: TTS_STYLE[lang],
            },
          },
        ],
      },
    ],
    config: {
      responseModalities: ['AUDIO'],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName: 'Kore' },
        },
      },
    },
  });

  // Unary Gemini 3.8 TTS returns a complete WAV file (audio/wav, 24kHz mono 16-bit)
  const base64Audio =
    response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  return typeof base64Audio === 'string' && base64Audio.length > 0
    ? base64Audio
    : null;
}

export async function transcribeVoiceQuery(
  audioBase64: string,
  mimeType: string,
  lang: SupportedLang
): Promise<string> {
  ensureGeminiKey();

  const langHint =
    lang === 'ta'
      ? 'Tamil (or Tamil mixed with English stock names)'
      : lang === 'hi'
        ? 'Hindi (or Hindi mixed with English stock names)'
        : 'English';

  const response = await ai.models.generateContent({
    model: 'gemini-3.5-transcribe',
    contents: {
      parts: [
        {
          inlineData: {
            mimeType,
            data: audioBase64,
          },
        },
        {
          text: `Transcribe this spoken trading question accurately in ${langHint}. Return only the spoken text.`,
        },
      ],
    },
  });

  return (response.text ?? '').trim();
}
