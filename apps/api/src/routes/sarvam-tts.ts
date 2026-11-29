import { config } from "../config.js";
import * as crypto from "node:crypto";

/** In-memory cache: audioId → WAV Buffer. Entries expire after 5 minutes. */
const audioCache = new Map<string, { buffer: Buffer; expires: number }>();
/** Text-keyed cache: `${lang}:${text}` → audioId for instant reuse of repeated/fallback lines */
const textToAudioId = new Map<string, string>();

const CACHE_TTL_MS = 5 * 60 * 1000;

/** Clean expired entries */
function pruneCache() {
  const now = Date.now();
  for (const [id, entry] of audioCache) {
    if (now > entry.expires) audioCache.delete(id);
  }
  for (const [key, id] of textToAudioId) {
    if (!audioCache.has(id)) textToAudioId.delete(key);
  }
}

/**
 * Convert text to speech via Sarvam Bulbul TTS API.
 * Returns { audioId, buffer } where audioId can be used to serve the WAV.
 */
export async function sarvamTTS(
  text: string,
  language: string = "en-IN"
): Promise<{ audioId: string; buffer: Buffer }> {
  // Map our locale codes to Sarvam language codes
  const langMap: Record<string, string> = {
    "en-IN": "en-IN",
    "en-US": "en-IN",
    "en-GB": "en-IN",
    "en-AU": "en-IN",
    "hi-IN": "hi-IN"
  };

  const sarvamLang = langMap[language] || "en-IN";
  const cacheKey = `${sarvamLang}:${text}`;
  const cachedId = textToAudioId.get(cacheKey);
  if (cachedId) {
    const cachedBuf = getAudioBuffer(cachedId);
    if (cachedBuf) {
      return { audioId: cachedId, buffer: cachedBuf };
    }
  }

  const res = await fetch("https://api.sarvam.ai/text-to-speech", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "api-subscription-key": config.SARVAM_API_KEY || ""
    },
    body: JSON.stringify({
      text: text.slice(0, 2500),
      language_code: sarvamLang,
      model: "bulbul:v4-flash",
      speaker: "simran_en_customer",
      speech_sample_rate: 22050,
      pace: 1.0
    })
  });

  if (!res.ok) {
    const errText = await res.text();
    console.error("[Sarvam TTS Error]", res.status, errText);
    throw new Error(`Sarvam TTS failed: ${res.status}`);
  }

  const data = (await res.json()) as { audios?: string[] };
  const base64Audio = data.audios?.[0];
  if (!base64Audio) {
    throw new Error("Sarvam TTS returned no audio");
  }

  const buffer = Buffer.from(base64Audio, "base64");
  const audioId = crypto.randomUUID();

  pruneCache();
  audioCache.set(audioId, { buffer, expires: Date.now() + CACHE_TTL_MS });
  textToAudioId.set(cacheKey, audioId);

  return { audioId, buffer };
}

/**
 * Retrieve a cached WAV buffer by audioId. Returns null if expired/missing.
 */
export function getAudioBuffer(audioId: string): Buffer | null {
  const entry = audioCache.get(audioId);
  if (!entry) return null;
  if (Date.now() > entry.expires) {
    audioCache.delete(audioId);
    return null;
  }
  return entry.buffer;
}

/**
 * Check if Sarvam TTS is configured (API key present).
 */
export function isSarvamEnabled(): boolean {
  return !!(config.SARVAM_API_KEY && config.SARVAM_API_KEY.length > 0);
}

/**
 * Transcribe audio buffer via Sarvam Saaras Speech-to-Text API.
 */
export async function sarvamSTT(
  audioBase64: string,
  mimeType: string = "audio/webm"
): Promise<string> {
  const cleanBase64 = audioBase64.replace(/^data:[^;]+;base64,/, "");
  const buffer = Buffer.from(cleanBase64, "base64");

  const ext = mimeType.includes("mp4") ? "mp4" : mimeType.includes("wav") ? "wav" : mimeType.includes("ogg") ? "ogg" : "webm";
  const form = new FormData();
  form.append("file", new Blob([buffer], { type: mimeType }), `speech.${ext}`);
  form.append("model", "saaras:v3");
  form.append("mode", "transcribe");
  form.append("language_code", "en-IN");

  const res = await fetch("https://api.sarvam.ai/speech-to-text", {
    method: "POST",
    headers: {
      "api-subscription-key": config.SARVAM_API_KEY || ""
    },
    body: form
  });

  if (!res.ok) {
    const errText = await res.text();
    console.error("[Sarvam STT Error]", res.status, errText);
    throw new Error(`Sarvam STT failed: ${res.status}`);
  }

  const data = (await res.json()) as { transcript?: string };
  return (data.transcript || "").trim();
}
