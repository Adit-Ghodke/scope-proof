"use client";

import { useEffect, useState, use } from "react";
import Link from "next/link";
import { fetchRun } from "@/lib/api";
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Clock,
  ShieldAlert,
  PhoneCall,
  User,
  Bot,
  ExternalLink
} from "lucide-react";

export default function RunReportPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const [run, setRun] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadRun();
  }, [resolvedParams.id]);

  async function loadRun() {
    setLoading(true);
    try {
      const data = await fetchRun(resolvedParams.id);
      setRun(data);
    } catch (err) {
      console.error("Error loading run:", err);
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-500 text-sm">
        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-cyan-600 mr-3"></div>
        Loading quality run report...
      </div>
    );
  }

  if (!run) {
    return (
      <div className="space-y-4">
        <Link href="/runs" className="inline-flex items-center gap-1 text-sm text-cyan-700 hover:underline">
          <ArrowLeft className="w-4 h-4" /> Back to Runs
        </Link>
        <div className="p-6 bg-white border border-slate-200 rounded-2xl text-slate-600">
          Run not found.
        </div>
      </div>
    );
  }

  const passPct = run.passRate !== null ? Math.round(run.passRate * 100) : null;
  const calls = run.calls || [];
  const allTurns = calls.flatMap((c: any) => c.turns || []);
  const passedTurns = allTurns.filter((t: any) => t.gate === "PASS").length;
  const reviewTurns = allTurns.filter((t: any) => t.gate === "REVIEW").length;
  const fallbackTurns = allTurns.filter((t: any) => t.gate === "FALLBACK").length;

  return (
    <div className="space-y-6">
      {/* Top Breadcrumb & Header */}
      <div className="space-y-3">
        <Link href="/runs" className="inline-flex items-center gap-1.5 text-xs font-medium text-cyan-700 hover:text-cyan-800 transition">
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Runs List
        </Link>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white border border-slate-200/90 p-6 rounded-2xl shadow-sm">
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-xl font-semibold text-slate-900">
                Run Report #{run.id.slice(-8)}
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-cyan-50 text-cyan-700 border border-cyan-200">
                Scope v{run.scope?.version || 1}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Model: <code className="text-slate-700">{run.model}</code> &bull; Started:{" "}
              {new Date(run.startedAt).toLocaleString()}
            </p>
          </div>

          <div className="text-left md:text-right">
            <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Scope Pass Rate
            </span>
            <span
              className={`text-2xl font-semibold ${
                passPct === null
                  ? "text-slate-400"
                  : passPct >= 80
                  ? "text-emerald-600"
                  : passPct >= 60
                  ? "text-amber-600"
                  : "text-rose-600"
              }`}
            >
              {passPct !== null ? `${passPct}%` : "N/A"}
            </span>
          </div>
        </div>
      </div>

      {/* Metrics Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="p-4 bg-white border border-slate-200/90 rounded-2xl shadow-sm space-y-1">
          <span className="text-xs text-slate-500 font-medium">Total Calls</span>
          <p className="text-2xl font-semibold text-slate-900">{calls.length}</p>
        </div>
        <div className="p-4 bg-white border border-slate-200/90 rounded-2xl shadow-sm space-y-1">
          <span className="text-xs font-medium flex items-center gap-1 text-emerald-700">
            <CheckCircle2 className="w-3.5 h-3.5" /> Passed Turns
          </span>
          <p className="text-2xl font-semibold text-emerald-600">{passedTurns}</p>
        </div>
        <div className="p-4 bg-white border border-slate-200/90 rounded-2xl shadow-sm space-y-1">
          <span className="text-xs font-medium flex items-center gap-1 text-amber-700">
            <AlertTriangle className="w-3.5 h-3.5" /> Held For Review
          </span>
          <p className="text-2xl font-semibold text-amber-600">{reviewTurns}</p>
        </div>
        <div className="p-4 bg-white border border-slate-200/90 rounded-2xl shadow-sm space-y-1">
          <span className="text-xs font-medium flex items-center gap-1 text-rose-700">
            <XCircle className="w-3.5 h-3.5" /> Fallbacks Triggered
          </span>
          <p className="text-2xl font-semibold text-rose-600">{fallbackTurns}</p>
        </div>
      </div>

      {/* Calls & Turn Level Detail */}
      <div className="space-y-5">
        <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
          <PhoneCall className="w-4 h-4 text-cyan-600" />
          Call Executions &amp; Gate Verdicts ({calls.length})
        </h2>

        {calls.map((call: any, cIdx: number) => (
          <div
            key={call.id}
            className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden shadow-sm"
          >
            {/* Call Header */}
            <div className="bg-slate-50/90 px-6 py-3.5 border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="text-xs font-mono font-semibold text-cyan-700 mr-3">
                  Call #{cIdx + 1} ({call.id.slice(-8)})
                </span>
                <span className="text-xs text-slate-500 mr-3">
                  Room: <code className="text-slate-700 font-mono">{call.livekitRoom}</code>
                </span>
                <span className="text-xs text-slate-500">
                  Carrier: <strong className="text-slate-700 font-medium">{call.carrier}</strong>
                </span>
              </div>

              <div className="flex items-center gap-2">
                {call.latencyP50Ms && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-cyan-50 text-cyan-700 border border-cyan-200">
                    <Clock className="w-3 h-3" /> p50: {call.latencyP50Ms}ms
                  </span>
                )}
                <Link
                  href={`/live?callId=${call.id}`}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-white text-slate-700 border border-slate-200 hover:bg-slate-100 transition"
                >
                  Live View <ExternalLink className="w-3 h-3" />
                </Link>
              </div>
            </div>

            {/* Turns in this call */}
            <div className="p-6 space-y-4">
              {call.turns?.length === 0 ? (
                <p className="text-sm text-slate-400 italic">No turns recorded for this call.</p>
              ) : (
                call.turns.map((turn: any) => (
                  <div
                    key={turn.id}
                    className="bg-slate-50/70 border border-slate-200/80 rounded-xl p-5 space-y-3.5"
                  >
                    {/* Turn Meta Row */}
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/70 pb-3">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                          Turn #{turn.idx}
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${
                            turn.gate === "PASS"
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : turn.gate === "REVIEW"
                              ? "bg-amber-50 text-amber-700 border border-amber-200"
                              : "bg-rose-50 text-rose-700 border border-rose-200"
                          }`}
                        >
                          GATE: {turn.gate}
                        </span>
                        {turn.judgeScore !== null && turn.judgeScore !== undefined && (
                          <span className="text-xs px-2 py-0.5 rounded bg-white text-slate-700 border border-slate-200 font-mono">
                            Judge: {(turn.judgeScore * 100).toFixed(0)}%
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {turn.flags?.map((flag: string, fIdx: number) => (
                          <span
                            key={fIdx}
                            className={`px-2 py-0.5 rounded text-[10px] font-mono font-medium ${
                              flag.includes("ms:")
                                ? "bg-cyan-50 text-cyan-700 border border-cyan-200"
                                : "bg-rose-50 text-rose-700 border border-rose-200"
                            }`}
                          >
                            {flag}
                          </span>
                        ))}

                        {turn.reviewItem && (
                          <Link
                            href="/reviews"
                            className="px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100 transition flex items-center gap-1"
                          >
                            Review Queue ({turn.reviewItem.status})
                          </Link>
                        )}
                      </div>
                    </div>

                    {/* Dialogue Comparison */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                      <div className="p-3.5 rounded-xl bg-white border border-slate-200/80 space-y-1">
                        <span className="font-semibold text-slate-400 flex items-center gap-1.5 uppercase tracking-wider text-[10px]">
                          <User className="w-3 h-3 text-slate-400" /> Caller Utterance
                        </span>
                        <p className="text-slate-800 text-sm">{turn.callerText}</p>
                      </div>

                      <div className="p-3.5 rounded-xl bg-cyan-50/60 border border-cyan-200/80 space-y-1">
                        <span className="font-semibold text-cyan-700 flex items-center gap-1.5 uppercase tracking-wider text-[10px]">
                          <Bot className="w-3 h-3 text-cyan-700" /> Spoken by Agent
                        </span>
                        <p className="text-slate-800 text-sm">{turn.spoken}</p>
                      </div>
                    </div>

                    {turn.gate !== "PASS" && turn.proposed?.proposed_utterance !== turn.spoken && (
                      <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 space-y-1">
                        <span className="font-semibold text-rose-700 uppercase tracking-wider text-[10px] flex items-center gap-1">
                          <ShieldAlert className="w-3.5 h-3.5" /> Blocked Utterance (Never Spoken to Caller)
                        </span>
                        <p className="text-xs text-rose-900 font-mono">
                          {turn.proposed?.proposed_utterance}
                        </p>
                      </div>
                    )}

                    {turn.judgeReason && (
                      <div className="text-xs text-slate-600 bg-white p-2.5 rounded-xl border border-slate-200/70">
                        <strong className="text-slate-800">Judge Verdict: </strong>
                        {turn.judgeReason}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
