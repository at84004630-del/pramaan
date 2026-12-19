import { NextResponse } from 'next/server';

type SttBackend = 'sarvam' | 'groq' | 'openai' | 'gemini';

function detectConfiguredStt(): { available: boolean; provider: SttBackend | null } {
  if (process.env.SARVAM_API_KEY) return { available: true, provider: 'sarvam' };
  if (process.env.GROQ_API_KEY) return { available: true, provider: 'groq' };
  if (process.env.OPENAI_API_KEY) return { available: true, provider: 'openai' };
  if (process.env.GEMINI_API_KEY) return { available: true, provider: 'gemini' };
  return { available: false, provider: null };
}

/**
 * Capability probe so the client knows before finishing a recording
 * whether server-side audio transcription is configured.
 */
export async function GET() {
  const status = detectConfiguredStt();
  return NextResponse.json(status);
}

/**
 * Accepts recorded microphone audio (`multipart/form-data` with `audio` Blob and optional `lang`)
 * and transcribes via configured STT provider (Sarvam, Groq Whisper, OpenAI Whisper, or Gemini).
 */
export async function POST(req: Request) {
  const { available, provider } = detectConfiguredStt();
  if (!available || !provider) {
    return NextResponse.json(
      { available: false, transcript: '', reason: 'NO_STT_KEY' },
      { status: 200 }
    );
  }

  try {
    const formData = await req.formData();
    const audioFile = formData.get('audio');
    const lang = (formData.get('lang') as string) || 'hi-IN';

    if (!(audioFile instanceof Blob)) {
      return NextResponse.json(
        { available: true, transcript: '', error: 'Missing audio blob' },
        { status: 400 }
      );
    }

    if (provider === 'sarvam') {
      const upstreamForm = new FormData();
      upstreamForm.append('file', audioFile, 'dispatch.webm');
      upstreamForm.append('model', 'saaras:v2');
      upstreamForm.append('language_code', lang === 'en-IN' ? 'en-IN' : 'hi-IN');

      const res = await fetch('https://api.sarvam.ai/speech-to-text', {
        method: 'POST',
        headers: { 'api-subscription-key': process.env.SARVAM_API_KEY! },
        body: upstreamForm,
      });

      if (!res.ok) {
        return NextResponse.json(
          { available: true, provider, transcript: '', error: `Upstream HTTP ${res.status}` },
          { status: 502 }
        );
      }
      const data = await res.json();
      return NextResponse.json({
        available: true,
        provider,
        transcript: (data?.transcript || '').trim(),
      });
    }

    if (provider === 'groq' || provider === 'openai') {
      const isGroq = provider === 'groq';
      const url = isGroq
        ? 'https://api.groq.com/openai/v1/audio/transcriptions'
        : 'https://api.openai.com/v1/audio/transcriptions';
      const apiKey = isGroq ? process.env.GROQ_API_KEY! : process.env.OPENAI_API_KEY!;

      const upstreamForm = new FormData();
      upstreamForm.append('file', audioFile, 'dispatch.webm');
      upstreamForm.append('model', isGroq ? 'whisper-large-v3-turbo' : 'whisper-1');
      upstreamForm.append('language', 'hi');

      const res = await fetch(url, {
        method: 'POST',
        headers: { Authorization: `Bearer ${apiKey}` },
        body: upstreamForm,
      });

      if (!res.ok) {
        return NextResponse.json(
          { available: true, provider, transcript: '', error: `Upstream HTTP ${res.status}` },
          { status: 502 }
        );
      }
      const data = await res.json();
      return NextResponse.json({
        available: true,
        provider,
        transcript: (data?.text || '').trim(),
      });
    }

    // Gemini multimodal inline audio transcription
    const buffer = Buffer.from(await audioFile.arrayBuffer());
    const base64Audio = buffer.toString('base64');
    const mimeType = audioFile.type || 'audio/webm';

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
        process.env.GEMINI_API_KEY!
      )}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: 'Transcribe this Indian building-material yard dispatch audio verbatim in Romanized Hinglish or Hindi. Preserve vehicle plate numbers (e.g. UP32 KT 4412), contractor names, concrete grades (M20/M25/M30), quantities, and driver bhatta amounts accurately. Return only the spoken transcript text.',
                },
                {
                  inline_data: {
                    mime_type: mimeType,
                    data: base64Audio,
                  },
                },
              ],
            },
          ],
        }),
      }
    );

    if (!res.ok) {
      return NextResponse.json(
        { available: true, provider, transcript: '', error: `Upstream HTTP ${res.status}` },
        { status: 502 }
      );
    }

    const data = await res.json();
    const transcript =
      data?.candidates?.[0]?.content?.parts
        ?.map((p: any) => p?.text || '')
        .join(' ')
        .trim() || '';

    return NextResponse.json({ available: true, provider, transcript });
  } catch (err: any) {
    return NextResponse.json(
      { available: true, transcript: '', error: err?.message || 'STT transcription failed' },
      { status: 500 }
    );
  }
}
