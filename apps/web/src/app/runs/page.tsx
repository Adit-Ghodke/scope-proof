"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { fetchRuns } from "@/lib/api";
import {
  Activity,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ArrowRight,
  PhoneCall,
  Calendar,
  Cpu
} from "lucide-react";

export default function RunsListPage() {
  const [runs, setRuns] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadRuns();
  }, []);

  async function loadRuns() {
    setLoading(true);
    try {
      const data = await fetchRuns();
      setRuns(data);
    } catch (err) {
      console.error("Error loading runs:", err);
    } finally {
      setLoading(false);
    }
  }

  const getPassRateBadge = (passRate: number | null) => {
    if (passRate === null || passRate === undefined) {
      return (
        <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-600 border border-slate-200">
          IN PROGRESS
        </span>
      );
    }
    const pct = Math.round(passRate * 100);
    if (pct >= 85) {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
          <CheckCircle2 className="w-3.5 h-3.5" /> {pct}% PASS
        </span>
      );
    }
    if (pct >= 60) {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200">
          <AlertTriangle className="w-3.5 h-3.5" /> {pct}% MIXED
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-rose-50 text-rose-700 border border-rose-200">
        <XCircle className="w-3.5 h-3.5" /> {pct}% BREACH
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white border border-slate-200/90 p-6 rounded-2xl shadow-sm">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 flex items-center gap-2.5">
            <span className="h-8 w-8 rounded-lg bg-cyan-50 border border-cyan-200/80 flex items-center justify-center text-cyan-700">
              <Activity className="w-4 h-4" />
            </span>
            Test Runs &amp; Quality Reports
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Automated test call runs evaluating scope enforcement, hallucination boundaries, and latency.
          </p>
        </div>

        <button
          onClick={loadRuns}
          className="px-4 py-2 rounded-xl text-xs font-medium bg-slate-100 hover:bg-slate-200/80 text-slate-700 border border-slate-200 transition self-start md:self-auto"
        >
          Refresh Runs
        </button>
      </div>

      {/* Runs Table */}
      <div className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden shadow-sm">
        {loading ? (
          <div className="flex items-center justify-center py-20 text-slate-500 text-sm">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-cyan-600 mr-3"></div>
            Loading test runs...
          </div>
        ) : runs.length === 0 ? (
          <div className="p-12 text-center text-slate-500 text-sm">
            No test runs recorded yet. Start a call in Talk to Agent to generate runs.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {runs.map((run: any) => (
              <div
                key={run.id}
                className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50/80 transition"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono text-sm font-semibold text-slate-900">
                      Run #{run.id.slice(-8)}
                    </span>
                    {getPassRateBadge(run.passRate)}
                    <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200 font-medium">
                      Scope v{run.scope?.version || 1}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                    <span className="flex items-center gap-1">
                      <Cpu className="w-3.5 h-3.5 text-slate-400" />
                      Model: <code className="text-slate-700">{run.model}</code>
                    </span>
                    <span className="flex items-center gap-1">
                      <PhoneCall className="w-3.5 h-3.5 text-slate-400" />
                      Calls: <strong className="text-slate-700 font-medium">{run._count?.calls ?? run.calls?.length ?? 0}</strong>
                    </span>
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      {new Date(run.startedAt).toLocaleString()}
                    </span>
                  </div>
                </div>

                <Link
                  href={`/runs/${run.id}`}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium bg-cyan-600 hover:bg-cyan-700 text-white shadow-sm transition self-start md:self-auto"
                >
                  View Report <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
