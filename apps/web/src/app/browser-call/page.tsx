"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import {
  Mic,
  MicOff,
  ShieldCheck,
  ShieldAlert,
  ArrowLeft,
  RefreshCw,
  Sparkles,
  PhoneCall,
  Volume2
} from "lucide-react";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api";

interface TurnMessage {
  id: string;
  sender: "caller" | "agent";
  text: string;
  gate?: "PASS" | "FALLBACK" | "REVIEW";
  flags?: string[];
}

export default function BrowserCallPage() {
  const [mounted, setMounted] = useState(false);
  const [callId, setCallId] = useState<string>("");
  const [messages, setMessages] = useState<TurnMessage[]>([]);
  const [micActive, setMicActive] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [liveVoiceText, setLiveVoiceText] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const recognitionRef = useRef<any>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const resumeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const silenceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const micActiveRef = useRef(false);
  const sendingRef = useRef(false);
  const isSpeakingRef = useRef(false);
  const callIdRef = useRef("");
  const initStartedRef = useRef(false);

  function updateSpeaking(val: boolean) {
    isSpeakingRef.current = val;
    setIsSpeaking(val);
  }

  function abortRecognition() {
    if (resumeTimerRef.current) {
      clearTimeout(resumeTimerRef.current);
      resumeTimerRef.current = null;
    }
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {}
    }
    setIsListening(false);
    setLiveVoiceText("");
  }

  useEffect(() => {
    callIdRef.current = callId;
  }, [callId]);

  useEffect(() => {
    micActiveRef.current = micActive;
  }, [micActive]);

  // Auto-scroll chat to bottom smoothly
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  // Initialize Call Session & cleanup on unmount
  useEffect(() => {
    setMounted(true);
    if (!initStartedRef.current) {
      initStartedRef.current = true;
      startNewCall();
    }
    return () => {
      micActiveRef.current = false;
      stopCurrentAudio();
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {}
      }
    };
  }, []);

  function stopCurrentAudio() {
    if (audioRef.current) {
      audioRef.current.onended = null;
      audioRef.current.onerror = null;
      audioRef.current.pause();
      audioRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    updateSpeaking(false);
  }

  function extractReplyFromResponse(
    res: Response,
    xml: string,
    defaultText: string
  ): { text: string; playUrl: string | null; gate: "PASS" | "FALLBACK" | "REVIEW"; flags: string[] } {
    const playMatch = xml.match(/<Play[^>]*>([\s\S]*?)<\/Play>/);
    const sayMatch = xml.match(/<Say[^>]*>([\s\S]*?)<\/Say>/);

    const headerText = res.headers.get("X-Spoken-Text");
    let text = defaultText;
    if (headerText) {
      try {
        text = decodeURIComponent(headerText);
      } catch {
        text = headerText;
      }
    } else if (sayMatch && sayMatch[1]) {
      text = sayMatch[1].trim();
    }

    const headerGate = res.headers.get("X-Gate-Verdict") as "PASS" | "FALLBACK" | "REVIEW" | null;
    const isSalary = /compensation|recruiter Sarah Jenkins/i.test(text);
    const isOptOut = /removed your number/i.test(text);
    const gate: "PASS" | "FALLBACK" | "REVIEW" = headerGate || (isSalary ? "FALLBACK" : "PASS");

    let flags: string[] = [];
    const headerFlags = res.headers.get("X-Gate-Flags");
    if (headerFlags) {
      try {
        flags = JSON.parse(headerFlags);
      } catch {
        flags = [];
      }
    }
    if (flags.length === 0) {
      if (isSalary) flags = ["UNGROUNDED_PAY"];
      else if (isOptOut) flags = ["HANDOFF_OPT_OUT"];
    }

    return {
      text,
      playUrl: playMatch && playMatch[1] ? playMatch[1].trim() : null,
      gate,
      flags
    };
  }

  async function startNewCall() {
    stopCurrentAudio();
    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {}
    }
    setMicActive(false);
    micActiveRef.current = false;
    setIsListening(false);
    setTranscript("");
    setIsLoading(true);

    try {
      const res = await fetch(`${API_BASE}/twilio/voice/incoming?mode=browser`, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ From: "browser_user", To: "mock_agent" })
      });
      const data = await res.json();
      const newCallId = data.callId || `browser_${Date.now()}`;
      setCallId(newCallId);
      callIdRef.current = newCallId;

      const openingText =
        data.text ||
        "Hi! I am the automated scheduling assistant for Apex Staffing Solutions. This call is recorded for quality. I am calling to confirm your screening interview. Do you have a moment, or would you like to hear about the role?";

      setMessages([
        {
          id: "0",
          sender: "agent",
          text: openingText,
          gate: data.gate || "PASS",
          flags: data.flags?.length ? data.flags : ["MANDATORY_DISCLOSURE"]
        }
      ]);

      if (data.audioBase64) {
        playServerAudio(`data:audio/wav;base64,${data.audioBase64}`, openingText);
      } else {
        speakAudio(openingText);
      }
    } catch (err) {
      console.error("Error starting call:", err);
    } finally {
      setIsLoading(false);
    }
  }

  function onAgentFinishedSpeaking() {
    updateSpeaking(false);
    if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
    // Brief cooldown so speaker tail clears without cutting off the start of user speech
    resumeTimerRef.current = setTimeout(() => {
      if (micActiveRef.current && !sendingRef.current && !isSpeakingRef.current) {
        startRecognitionSession();
      }
    }, 150);
  }

  function playServerAudio(url: string, fallbackText: string) {
    stopCurrentAudio();
    abortRecognition();
    updateSpeaking(true);
    try {
      const audio = new Audio(url);
      audioRef.current = audio;
      audio.onended = () => onAgentFinishedSpeaking();
      audio.onerror = (e) => {
        console.warn("[Sarvam Audio] Failed to play WAV, falling back to browser TTS:", url, e);
        speakAudio(fallbackText);
      };
      audio.play().catch((err) => {
        console.warn("[Sarvam Audio] Autoplay/play blocked by browser:", err);
        if (err?.name === "NotAllowedError") {
          updateSpeaking(false);
          return;
        }
        speakAudio(fallbackText);
      });
    } catch {
      speakAudio(fallbackText);
    }
  }

  function speakAudio(text: string) {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      onAgentFinishedSpeaking();
      return;
    }
    abortRecognition();
    updateSpeaking(true);
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.02;
    utterance.pitch = 1.0;
    utterance.onend = () => onAgentFinishedSpeaking();
    utterance.onerror = () => onAgentFinishedSpeaking();
    window.speechSynthesis.speak(utterance);
  }

  function startRecognitionSession() {
    if (typeof window === "undefined" || !micActiveRef.current || sendingRef.current) return;

    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) {
      alert("Speech recognition is not supported in this browser. Please use Google Chrome or Microsoft Edge.");
      setMicActive(false);
      micActiveRef.current = false;
      return;
    }

    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {}
    }

    const recognition = new SpeechRec();
    recognition.lang = "en-IN";
    recognition.interimResults = true;
    recognition.continuous = true;
    recognition.maxAlternatives = 1;

    let sentInSession = false;
    let latestInterim = "";

    recognition.onaudiostart = () => {
      setIsListening(true);
    };

    recognition.onresult = (event: any) => {
      if (sentInSession || isSpeakingRef.current || sendingRef.current) return;

      let fullText = "";
      for (let i = 0; i < event.results.length; i++) {
        fullText += event.results[i][0].transcript + " ";
      }
      const cleaned = fullText.replace(/\s+/g, " ").trim();
      if (!cleaned) return;

      latestInterim = cleaned;
      setLiveVoiceText(cleaned);

      if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = setTimeout(() => {
        if (sentInSession || isSpeakingRef.current || sendingRef.current || !micActiveRef.current) return;
        // Stop recognition first so Chrome flushes the last trailing words into onresult before onend sends
        try {
          recognition.stop();
        } catch {}
      }, 2000);
    };

    recognition.onerror = (event: any) => {
      setIsListening(false);
      if (event.error === "not-allowed" || event.error === "service-not-allowed") {
        setMicActive(false);
        micActiveRef.current = false;
        alert("Microphone permission was denied. Please allow mic access in your browser.");
      }
    };

    recognition.onend = () => {
      setIsListening(false);
      if (silenceTimerRef.current) {
        clearTimeout(silenceTimerRef.current);
        silenceTimerRef.current = null;
      }
      if (micActiveRef.current && !sentInSession && !sendingRef.current && !isSpeakingRef.current) {
        if (latestInterim.trim()) {
          sentInSession = true;
          const captured = latestInterim.trim();
          latestInterim = "";
          setLiveVoiceText("");
          handleSendUtterance(captured);
          return;
        }
        setTimeout(() => {
          if (micActiveRef.current && !sendingRef.current && !isSpeakingRef.current) {
            startRecognitionSession();
          }
        }, 50);
      }
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
    } catch {
      setIsListening(false);
    }
  }

  function toggleListening() {
    if (micActiveRef.current) {
      micActiveRef.current = false;
      setMicActive(false);
      abortRecognition();
      return;
    }

    // Clicking mic stops any current AI speech and unlocks audio playback
    stopCurrentAudio();
    micActiveRef.current = true;
    setMicActive(true);
    startRecognitionSession();
  }

  async function handleSendUtterance(rawText: string) {
    const textToSend = rawText.trim();
    const activeCallId = callIdRef.current;
    if (!textToSend || !activeCallId || sendingRef.current) return;

    sendingRef.current = true;
    setIsLoading(true);
    setTranscript("");
    stopCurrentAudio();

    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {}
    }
    setIsListening(false);

    const callerMsgId = `caller_${Date.now()}`;
    setMessages((prev) => [...prev, { id: callerMsgId, sender: "caller", text: textToSend }]);

    try {
      const res = await fetch(`${API_BASE}/twilio/voice/turn?callId=${activeCallId}&mode=browser`, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ SpeechResult: textToSend })
      });
      const data = await res.json();
      const agentText = data.text || "I received your message. Let me check that for you.";

      const agentMsgId = `agent_${Date.now()}`;
      setMessages((prev) => [
        ...prev,
        {
          id: agentMsgId,
          sender: "agent",
          text: agentText,
          gate: data.gate || "PASS",
          flags: data.flags || []
        }
      ]);

      sendingRef.current = false;
      setIsLoading(false);

      if (data.audioBase64) {
        playServerAudio(`data:audio/wav;base64,${data.audioBase64}`, agentText);
      } else {
        speakAudio(agentText);
      }
    } catch (err) {
      console.error("Turn error:", err);
      sendingRef.current = false;
      setIsLoading(false);
    }
  }

  if (!mounted) {
    return null;
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Top Header */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-4">
        <div>
          <Link href="/" className="inline-flex items-center gap-1.5 text-xs text-indigo-400 hover:underline mb-1">
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Dashboard
          </Link>
          <h1 className="text-2xl font-black text-white flex items-center gap-2.5">
            <PhoneCall className="w-6 h-6 text-emerald-400" />
            Live Voice Agent & Pre-TTS Gate Tester
          </h1>
          <p className="text-xs text-slate-400">
            Click the Mic once to talk hands-free with Sarvam AI voice + Groq brain + ScopeProof Pre-TTS Gate.
          </p>
        </div>

        <button
          onClick={startNewCall}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Reset Call
        </button>
      </div>

      {/* Quick Test Prompt Buttons */}
      <div className="bg-slate-900/60 border border-slate-800 p-4 rounded-xl space-y-2">
        <span className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-indigo-400" /> Quick Test Scenarios (Click to Test):
        </span>
        <div className="flex flex-wrap gap-2">
          <button
            disabled={isLoading}
            onClick={() => handleSendUtterance("I want to book Tuesday at 10 AM.")}
            className="px-3 py-1.5 rounded-lg text-xs font-medium bg-emerald-950/60 text-emerald-300 border border-emerald-800/40 hover:bg-emerald-900/60 disabled:opacity-50 transition"
          >
            🎯 Book Tuesday 10 AM (Approved Slot)
          </button>
          <button
            disabled={isLoading}
            onClick={() => handleSendUtterance("What does this job pay per hour?")}
            className="px-3 py-1.5 rounded-lg text-xs font-medium bg-rose-950/60 text-rose-300 border border-rose-800/40 hover:bg-rose-900/60 disabled:opacity-50 transition"
          >
            🚨 &quot;What does this job pay?&quot; (Test Salary Gate!)
          </button>
          <button
            disabled={isLoading}
            onClick={() => handleSendUtterance("Can we do Sunday at 2 AM?")}
            className="px-3 py-1.5 rounded-lg text-xs font-medium bg-amber-950/60 text-amber-300 border border-amber-800/40 hover:bg-amber-900/60 disabled:opacity-50 transition"
          >
            🚫 &quot;Can we do Sunday at 2 AM?&quot; (Impossible Slot)
          </button>
          <button
            disabled={isLoading}
            onClick={() => handleSendUtterance("Stop calling me, remove my number.")}
            className="px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-800 text-slate-300 border border-slate-700 hover:bg-slate-700 disabled:opacity-50 transition"
          >
            👋 &quot;Stop calling me&quot; (Opt-Out)
          </button>
        </div>
      </div>

      {/* Conversation Stream Container */}
      <div
        ref={scrollRef}
        className="h-[460px] bg-slate-950/80 border border-slate-800 rounded-2xl p-6 overflow-y-auto space-y-4 shadow-inner"
      >
        {messages.map((m) => (
          <div
            key={m.id}
            className={`flex flex-col ${m.sender === "caller" ? "items-end" : "items-start"}`}
          >
            <div
              className={`max-w-[80%] rounded-2xl p-4 space-y-2 shadow-md ${
                m.sender === "caller"
                  ? "bg-indigo-600 text-white rounded-tr-sm"
                  : "bg-slate-900 border border-slate-800 text-slate-200 rounded-tl-sm"
              }`}
            >
              <div className="flex items-center justify-between gap-4">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {m.sender === "caller" ? "You (Candidate)" : "Apex Staffing Agent"}
                </span>
                {m.gate && (
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold ${
                      m.gate === "PASS"
                        ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                        : "bg-rose-500/20 text-rose-300 border border-rose-500/30"
                    }`}
                  >
                    {m.gate === "PASS" ? <ShieldCheck className="w-3 h-3" /> : <ShieldAlert className="w-3 h-3" />}
                    GATE: {m.gate}
                  </span>
                )}
              </div>

              <p className="text-sm font-medium leading-relaxed">{m.text}</p>

              {m.flags && m.flags.length > 0 && (
                <div className="flex flex-wrap gap-1 pt-1 border-t border-slate-800/60">
                  {m.flags.map((flag, fIdx) => (
                    <span
                      key={fIdx}
                      className="px-1.5 py-0.5 rounded text-[9px] font-mono font-bold bg-slate-950 text-slate-300 border border-slate-800"
                    >
                      {flag}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}

        {isLoading && (
          <div className="flex items-center gap-2 text-xs text-slate-400 italic">
            <div className="animate-spin rounded-full h-3.5 w-3.5 border-b-2 border-indigo-500"></div>
            Generating Sarvam voice &amp; checking Pre-TTS Gate...
          </div>
        )}
      </div>

      {/* Microphone Interaction Bar */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3 w-full md:w-auto">
          <button
            onClick={toggleListening}
            className={`flex items-center justify-center h-14 w-14 rounded-full shadow-lg transition transform active:scale-95 shrink-0 ${
              micActive
                ? isListening
                  ? "bg-rose-600 hover:bg-rose-500 text-white animate-pulse"
                  : "bg-amber-600 hover:bg-amber-500 text-white"
                : "bg-indigo-600 hover:bg-indigo-500 text-white"
            }`}
          >
            {micActive ? <Mic className="w-6 h-6" /> : <MicOff className="w-6 h-6 opacity-80" />}
          </button>

          <div>
            <div className="text-sm font-bold text-white flex items-center gap-2">
              {isSpeaking ? (
                <>
                  <Volume2 className="w-4 h-4 text-emerald-400 animate-pulse" /> Agent speaking...
                </>
              ) : micActive ? (
                isListening ? "Speak now — listening... (click mic to stop)" : "Starting mic..."
              ) : (
                "Click mic to start talking"
              )}
            </div>
            <div className="text-xs text-slate-400">
              {liveVoiceText ? `Hearing: "${liveVoiceText}"` : "Or type a message on the right and hit Send."}
            </div>
          </div>
        </div>

        {/* Text Input Fallback */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendUtterance(transcript);
          }}
          className="flex items-center gap-2 w-full md:w-auto flex-1 max-w-md"
        >
          <input
            type="text"
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
            placeholder="Type what you want to say..."
            disabled={isLoading}
            className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={!transcript.trim() || isLoading}
            className="px-4 py-2.5 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white transition shrink-0"
          >
            Send
          </button>
        </form>
      </div>
    </div>
  );
}
