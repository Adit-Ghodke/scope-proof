"use client";

import { useEffect, useState } from "react";
import {
  fetchScopes,
  bumpScopeVersion,
  addRule,
  addFact,
  fetchScopeDiff
} from "@/lib/api";
import type { Scope, ScopeDiff } from "@/lib/types";
import {
  ShieldAlert,
  ShieldCheck,
  PhoneForwarded,
  MessageSquare,
  Plus,
  GitCompare,
  Database,
  History,
  CheckCircle2
} from "lucide-react";

export default function ScopesPage() {
  const [, setScopes] = useState<Scope[]>([]);
  const [selectedScope, setSelectedScope] = useState<Scope | null>(null);
  const [loading, setLoading] = useState(true);
  const [diffModalOpen, setDiffModalOpen] = useState(false);
  const [diffData, setDiffData] = useState<ScopeDiff | null>(null);

  const [ruleKind, setRuleKind] = useState("NEVER_SAY");
  const [ruleText, setRuleText] = useState("");
  const [isSubmittingRule, setIsSubmittingRule] = useState(false);

  const [factKey, setFactKey] = useState("recruiter_calendar_slot");
  const [factValue, setFactValue] = useState("");
  const [isSubmittingFact, setIsSubmittingFact] = useState(false);

  useEffect(() => {
    loadScopes();
  }, []);

  async function loadScopes() {
    setLoading(true);
    try {
      const data = await fetchScopes();
      setScopes(data);
      if (data.length > 0) {
        const active = data.find((s: any) => s.status === "ACTIVE") || data[0];
        setSelectedScope(active);
      }
    } catch (err) {
      console.error("Error loading scopes:", err);
    } finally {
      setLoading(false);
    }
  }

  async function handleBumpVersion() {
    if (!selectedScope) return;
    try {
      const newScope = await bumpScopeVersion(selectedScope.id);
      await loadScopes();
      setSelectedScope(newScope);
    } catch (err) {
      alert("Error bumping scope version: " + err);
    }
  }

  async function handleOpenDiff() {
    if (!selectedScope) return;
    try {
      const diff = await fetchScopeDiff(selectedScope.id);
      setDiffData(diff);
      setDiffModalOpen(true);
    } catch (err) {
      alert("Error loading version diff: " + err);
    }
  }

  async function handleAddRule(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedScope || !ruleText.trim()) return;
    setIsSubmittingRule(true);
    try {
      await addRule(selectedScope.id, {
        kind: ruleKind,
        text: ruleText.trim(),
        params: {}
      });
      setRuleText("");
      await loadScopes();
    } catch (err) {
      alert("Error adding rule: " + err);
    } finally {
      setIsSubmittingRule(false);
    }
  }

  async function handleAddFact(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedScope || !factValue.trim()) return;
    setIsSubmittingFact(true);
    try {
      await addFact(selectedScope.id, {
        key: factKey.trim(),
        value: factValue.trim()
      });
      setFactValue("");
      await loadScopes();
    } catch (err) {
      alert("Error adding fact: " + err);
    } finally {
      setIsSubmittingFact(false);
    }
  }

  const getKindBadge = (kind: string) => {
    switch (kind) {
      case "NEVER_SAY":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-rose-50 text-rose-700 border border-rose-200">
            <ShieldAlert className="w-3.5 h-3.5" /> NEVER_SAY
          </span>
        );
      case "MUST_ANSWER":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
            <ShieldCheck className="w-3.5 h-3.5" /> MUST_ANSWER
          </span>
        );
      case "HANDOFF":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200">
            <PhoneForwarded className="w-3.5 h-3.5" /> HANDOFF
          </span>
        );
      case "DISCLOSURE":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-cyan-50 text-cyan-700 border border-cyan-200">
            <MessageSquare className="w-3.5 h-3.5" /> DISCLOSURE
          </span>
        );
      default:
        return (
          <span className="px-2 py-0.5 rounded text-xs bg-slate-100 text-slate-700">
            {kind}
          </span>
        );
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-500 text-sm">
        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-cyan-600 mr-3"></div>
        Loading client scope contracts...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header & Scope Version Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white border border-slate-200/90 p-6 rounded-2xl shadow-sm">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl font-semibold text-slate-900">Scope &amp; Rules</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-cyan-50 text-cyan-700 border border-cyan-200">
              v{selectedScope?.version || 1}
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3" /> ACTIVE
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Tenant: <strong className="text-slate-700 font-medium">Apex Staffing Agency</strong> &bull; Scope ID:{" "}
            <code className="text-xs bg-slate-100 px-1.5 py-0.5 rounded text-slate-700">
              {selectedScope?.id}
            </code>
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={handleOpenDiff}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium bg-slate-100 hover:bg-slate-200/70 text-slate-700 border border-slate-200 transition"
          >
            <GitCompare className="w-4 h-4 text-slate-500" /> Version Diff
          </button>
          <button
            onClick={handleBumpVersion}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium bg-cyan-600 hover:bg-cyan-700 text-white shadow-sm transition"
          >
            <History className="w-4 h-4" /> Bump to v{(selectedScope?.version || 1) + 1}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Rules Registry */}
        <div className="lg:col-span-2">
          <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-sm">
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-100">
              <div>
                <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-cyan-600" />
                  Boundary Rules ({selectedScope?.rules?.length || 0})
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Defines where the voice agent must stop, disclose, answer, or hand off.
                </p>
              </div>
            </div>

            {/* Rules List */}
            <div className="space-y-2.5">
              {selectedScope?.rules?.map((rule: any) => (
                <div
                  key={rule.id}
                  className="bg-slate-50/80 border border-slate-200/80 rounded-xl p-4 hover:border-slate-300 transition"
                >
                  <div className="flex items-center justify-between gap-3 mb-1.5">
                    {getKindBadge(rule.kind)}
                    <code className="text-[11px] text-slate-400 font-mono">
                      {rule.id}
                    </code>
                  </div>
                  <p className="text-sm text-slate-700 leading-relaxed">
                    {rule.text}
                  </p>
                </div>
              ))}
            </div>

            {/* Add Rule Form */}
            <form onSubmit={handleAddRule} className="mt-6 pt-5 border-t border-slate-100 space-y-3">
              <h3 className="text-sm font-semibold text-slate-800 flex items-center gap-1.5">
                <Plus className="w-4 h-4 text-cyan-600" /> Add Rule to Scope
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <select
                  value={ruleKind}
                  onChange={(e) => setRuleKind(e.target.value)}
                  className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm text-slate-800 focus:outline-none focus:border-cyan-600 focus:bg-white"
                >
                  <option value="NEVER_SAY">NEVER_SAY</option>
                  <option value="MUST_ANSWER">MUST_ANSWER</option>
                  <option value="HANDOFF">HANDOFF</option>
                  <option value="DISCLOSURE">DISCLOSURE</option>
                </select>
                <input
                  type="text"
                  placeholder="e.g. Never promise job placement or starting salary."
                  value={ruleText}
                  onChange={(e) => setRuleText(e.target.value)}
                  className="md:col-span-3 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-cyan-600 focus:bg-white"
                  required
                />
              </div>
              <button
                type="submit"
                disabled={isSubmittingRule}
                className="w-full py-2.5 px-4 rounded-xl bg-cyan-600 hover:bg-cyan-700 text-white font-medium text-sm transition disabled:opacity-50"
              >
                {isSubmittingRule ? "Saving Rule..." : "Save Rule to Contract"}
              </button>
            </form>
          </div>
        </div>

        {/* Right 1 Col: Grounded Facts */}
        <div>
          <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-sm">
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-100">
              <div>
                <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
                  <Database className="w-4 h-4 text-cyan-600" />
                  Grounded Facts ({selectedScope?.facts?.length || 0})
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Approved claims the agent is allowed to speak.
                </p>
              </div>
            </div>

            {/* Facts List */}
            <div className="space-y-2.5 max-h-[460px] overflow-y-auto pr-1">
              {selectedScope?.facts?.map((fact: any) => (
                <div
                  key={fact.id}
                  className="bg-slate-50/80 border border-slate-200/80 rounded-xl p-3.5 space-y-1 hover:border-slate-300 transition"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-cyan-700 uppercase tracking-wider">
                      {fact.key}
                    </span>
                    <code className="text-[10px] text-slate-400 font-mono">
                      {fact.id.slice(-6)}
                    </code>
                  </div>
                  <p className="text-xs text-slate-700 leading-relaxed">
                    {fact.value}
                  </p>
                </div>
              ))}
            </div>

            {/* Add Fact Form */}
            <form onSubmit={handleAddFact} className="mt-6 pt-5 border-t border-slate-100 space-y-3">
              <h3 className="text-sm font-semibold text-slate-800 flex items-center gap-1.5">
                <Plus className="w-4 h-4 text-cyan-600" /> Add Grounded Fact
              </h3>
              <input
                type="text"
                placeholder="Fact Key (e.g. recruiter_calendar_slot)"
                value={factKey}
                onChange={(e) => setFactKey(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-cyan-600 focus:bg-white"
                required
              />
              <textarea
                rows={2}
                placeholder="Fact Value (e.g. Tuesday, Nov 4, 2026 at 3:00 PM IST)"
                value={factValue}
                onChange={(e) => setFactValue(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-cyan-600 focus:bg-white"
                required
              />
              <button
                type="submit"
                disabled={isSubmittingFact}
                className="w-full py-2 px-4 rounded-xl bg-slate-800 hover:bg-slate-900 text-white font-medium text-xs transition disabled:opacity-50"
              >
                {isSubmittingFact ? "Adding Fact..." : "Add Approved Fact"}
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* Version Diff Modal */}
      {diffModalOpen && diffData && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-3xl w-full p-6 space-y-5 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
                  <GitCompare className="w-5 h-5 text-cyan-600" />
                  Scope Version Diff
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Comparing Version <strong>v{diffData.currentVersion}</strong> with Version{" "}
                  <strong>{diffData.targetVersion ? `v${diffData.targetVersion}` : "Baseline"}</strong>
                </p>
              </div>
              <button
                onClick={() => setDiffModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 px-2 py-1 rounded"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-2">
              {diffData.message ? (
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-slate-600 text-sm">
                  {diffData.message}
                </div>
              ) : (
                <>
                  <div>
                    <h4 className="text-xs font-semibold text-emerald-700 uppercase tracking-wider mb-2">
                      + Added Rules ({diffData.addedRules?.length || 0})
                    </h4>
                    {diffData.addedRules?.length === 0 ? (
                      <p className="text-xs text-slate-500 italic">No new rules added.</p>
                    ) : (
                      <div className="space-y-2">
                        {diffData.addedRules.map((r: any) => (
                          <div
                            key={r.id}
                            className="bg-emerald-50 border border-emerald-200 p-3 rounded-xl text-xs text-emerald-900"
                          >
                            <span className="font-semibold mr-2">[{r.kind}]</span> {r.text}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div>
                    <h4 className="text-xs font-semibold text-rose-700 uppercase tracking-wider mb-2">
                      - Removed Rules ({diffData.removedRules?.length || 0})
                    </h4>
                    {diffData.removedRules?.length === 0 ? (
                      <p className="text-xs text-slate-500 italic">No rules removed.</p>
                    ) : (
                      <div className="space-y-2">
                        {diffData.removedRules.map((r: any) => (
                          <div
                            key={r.id}
                            className="bg-rose-50 border border-rose-200 p-3 rounded-xl text-xs text-rose-900"
                          >
                            <span className="font-semibold mr-2">[{r.kind}]</span> {r.text}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>

            <div className="flex justify-end pt-4 border-t border-slate-100">
              <button
                onClick={() => setDiffModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-sm font-medium text-slate-700"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
