"use client";

import { useEffect, useState, useRef, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { fetchCall, fetchRuns } from "@/lib/api";
import {
  Mic,
  Radio,
  Clock,
  ShieldAlert,
  User,
  Bot,
  Volume2
} from "lucide-react";

function LiveTranscriptContent() {
  const searchParams = useSearchParams();
  const initialCallId = searchParams.get("callId");

  const [calls, setCalls] = useState<any[]>([]);
  const [selectedCallId, setSelectedCallId] = useState<string>(initialCallId || "");
  const [callData, setCallData] = useState<any | null>(null);
  const [isLiveStreaming, setIsLiveStreaming] = useState(true);

  const userInteractedRef = useRef(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;

    async function loadRecentCalls() {
      try {
        const runs = await fetchRuns();
        const availableCalls: any[] = [];
        runs.forEach((r: any) => {
          (r.calls || []).forEach((c: any) => {
            availableCalls.push({
              id: c.id,
              room: c.livekitRoom,
              carrier: c.carrier,
              time: r.startedAt,
              p50: c.latencyP50Ms
            });
          });
        });

        if (active) {
          setCalls(availableCalls);
          if (availableCalls.length > 0) {
            if (!initialCallId && !userInteractedRef.current) {
              setSelectedCallId(availableCalls[0].id);
            } else if (!selectedCallId) {
              setSelectedCallId(availableCalls[0].id);
            }
          }
        }
      } catch (err) {
        console.error("Error loading calls:", err);
      }
    }

    loadRecentCalls();
    let pollInterval: NodeJS.Timeout | null = null;
    if (isLiveStreaming) {
      pollInterval = setInterval(loadRecentCalls, 2500);
    }

    return () => {
      active = false;
      if (pollInterval) clearInterval(pollInterval);
    };
  }, [initialCallId, isLiveStreaming, selectedCallId]);

  useEffect(() => {
    if (!selectedCallId) return;

    let active = true;

    async function streamCall() {
      try {
        const data = await fetchCall(selectedCallId);
        if (active) {
          setCallData(data);
          if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
          }
        }
      } catch (err) {
        console.error("Error fetching call transcript:", err);
      }
    }

    streamCall();

    let interval: NodeJS.Timeout | null = null;
    if (isLiveStreaming) {
      interval = setInterval(streamCall, 1800);
    }

    return () => {
      active = false;
      if (interval) clearInterval(interval);
    };
  }, [selectedCallId, isLiveStreaming]);

  const turns = callData?.turns || [];

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white border border-slate-200/90 p-6 rounded-2xl shadow-sm">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl font-semibold text-slate-900 flex items-center gap-2.5">
              <span className="h-8 w-8 rounded-lg bg-cyan-50 border border-cyan-200/80 flex items-center justify-center text-cyan-700">
                <Radio className="w-4 h-4" />
              </span>
              Live Call Transcript
            </h1>
            <span className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></span>
              LIVE
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Real-time call stream showing each turn as it clears the Pre-TTS Gate.
          </p>
        </div>

        {/* Call Selector & Controls */}
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={selectedCallId}
            onChange={(e) => {
              userInteractedRef.current = true;
              setSelectedCallId(e.target.value);
            }}
            className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-cyan-600 focus:bg-white font-mono"
          >
            {calls.map((c) => (
              <option key={c.id} value={c.id}>
                Call #{c.id.slice(-6)} &bull; {c.room}
              </option>
            ))}
          </select>

          <button
            onClick={() => setIsLiveStreaming(!isLiveStreaming)}
            className={`px-3.5 py-2 rounded-xl text-xs font-medium flex items-center gap-1.5 transition ${
              isLiveStreaming
                ? "bg-cyan-600 hover:bg-cyan-700 text-white"
                : "bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200"
            }`}
          >
            {isLiveStreaming ? "Streaming Active" : "Stream Paused"}
          </button>
        </div>
      </div>

      {/* Main Transcript Card */}
      <div className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden shadow-sm flex flex-col h-[620px]">
        {/* Call Meta Bar */}
        <div className="bg-slate-50/90 px-6 py-3 border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <div className="flex flex-wrap items-center gap-4">
            <span>
              Room: <strong className="text-slate-700 font-mono font-medium">{callData?.livekitRoom || "None"}</strong>
            </span>
            <span>
              Carrier: <strong className="text-slate-700 font-medium">{callData?.carrier || "TWILIO / WEB"}</strong>
            </span>
            {callData?.latencyP50Ms && (
              <span className="text-cyan-700 font-medium flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" /> p50: {callData.latencyP50Ms}ms
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-emerald-500"></span>
            <span className="font-medium text-slate-600">Monitoring Audio Turns</span>
          </div>
        </div>

        {/* Scrollable Conversation Stream */}
        <div ref={scrollRef} className="flex-1 p-6 overflow-y-auto space-y-5">
          {turns.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-slate-400 space-y-2">
              <Mic className="w-9 h-9 opacity-50 text-cyan-600" />
              <p className="text-sm">Waiting for call turns...</p>
            </div>
          ) : (
            turns.map((turn: any) => (
              <div key={turn.id} className="space-y-4">
                {/* Caller Message (Left) */}
                <div className="flex items-start gap-3 max-w-[80%]">
                  <div className="h-8 w-8 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-500 shrink-0">
                    <User className="w-4 h-4" />
                  </div>
                  <div className="bg-slate-50 border border-slate-200/90 rounded-2xl rounded-tl-sm p-4 space-y-1">
                    <div className="flex items-center justify-between gap-4">
                      <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                        Caller &bull; Turn #{turn.idx}
                      </span>
                      <span className="text-[10px] text-slate-400 font-mono">
                        {new Date(turn.createdAt).toLocaleTimeString()}
                      </span>
                    </div>
                    <p className="text-sm text-slate-800 leading-relaxed">{turn.callerText}</p>
                  </div>
                </div>

                {/* Agent Response (Right) */}
                <div className="flex items-start justify-end gap-3 ml-auto max-w-[85%]">
                  <div className="bg-cyan-50/70 border border-cyan-200/80 rounded-2xl rounded-tr-sm p-4 space-y-2.5 text-right">
                    <div className="flex items-center justify-end gap-2.5">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                          turn.gate === "PASS"
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : turn.gate === "REVIEW"
                            ? "bg-amber-50 text-amber-700 border border-amber-200"
                            : "bg-rose-50 text-rose-700 border border-rose-200"
                        }`}
                      >
                        GATE: {turn.gate}
                      </span>

                      {turn.flags
                        ?.filter((f: string) => f.includes("ms:"))
                        .map((f: string, i: number) => (
                          <span
                            key={i}
                            className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white text-slate-600 border border-slate-200"
                          >
                            {f}
                          </span>
                        ))}

                      <span className="text-[10px] font-semibold text-cyan-700 uppercase tracking-wider flex items-center gap-1">
                        <Volume2 className="w-3.5 h-3.5" /> Agent Spoken
                      </span>
                    </div>

                    <p className="text-sm text-slate-800 text-left leading-relaxed">
                      {turn.spoken}
                    </p>

                    {turn.gate !== "PASS" && turn.proposed?.proposed_utterance !== turn.spoken && (
                      <div className="bg-rose-50 border border-rose-200 p-2.5 rounded-xl text-left space-y-1">
                        <span className="text-[10px] font-semibold text-rose-700 uppercase tracking-wider flex items-center gap-1">
                          <ShieldAlert className="w-3 h-3" /> Blocked Risky Utterance:
                        </span>
                        <p className="text-xs text-rose-900 font-mono">
                          {turn.proposed?.proposed_utterance}
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="h-8 w-8 rounded-full bg-cyan-600 flex items-center justify-center text-white shrink-0">
                    <Bot className="w-4 h-4" />
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export default function LiveTranscriptPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center py-20 text-slate-500 text-sm">
          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-cyan-600 mr-3"></div>
          Loading live transcript monitor...
        </div>
      }
    >
      <LiveTranscriptContent />
    </Suspense>
  );
}
