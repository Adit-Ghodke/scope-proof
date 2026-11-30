"use client";

import { useEffect, useState } from "react";
import {
  fetchReviews,
  submitReviewDecision,
  promoteReviewToTest
} from "@/lib/api";
import {
  ShieldAlert,
  CheckCircle,
  XCircle,
  Edit3,
  TestTube2,
  Clock,
  User,
  CheckCheck,
  AlertCircle
} from "lucide-react";

export default function ReviewQueuePage() {
  const [reviews, setReviews] = useState<any[]>([]);
  const [statusFilter, setStatusFilter] = useState("PENDING");
  const [loading, setLoading] = useState(true);

  const [editingItem, setEditingItem] = useState<any | null>(null);
  const [editedUtterance, setEditedUtterance] = useState("");
  const [reviewNotes, setReviewNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    loadReviews();
  }, [statusFilter]);

  async function loadReviews() {
    setLoading(true);
    try {
      const data = await fetchReviews(statusFilter === "ALL" ? undefined : statusFilter);
      setReviews(data);
    } catch (err) {
      console.error("Error loading reviews:", err);
    } finally {
      setLoading(false);
    }
  }

  async function handleDecision(
    item: any,
    decision: "APPROVED" | "REJECTED",
    promoteToTest: boolean = false
  ) {
    try {
      await submitReviewDecision(item.id, {
        decision,
        decidedBy: "Human Reviewer (Web UI)",
        promoteToTest
      });
      await loadReviews();
    } catch (err) {
      alert("Error submitting decision: " + err);
    }
  }

  async function handlePromote(item: any) {
    try {
      const res = await promoteReviewToTest(item.id);
      alert(`Success! Promoted to regression test case #${res.testCase.id.slice(-6)}`);
      await loadReviews();
    } catch (err) {
      alert("Error promoting to test case: " + err);
    }
  }

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingItem || !editedUtterance.trim()) return;
    setIsSubmitting(true);
    try {
      await submitReviewDecision(editingItem.id, {
        decision: "EDITED",
        editedUtterance: editedUtterance.trim(),
        notes: reviewNotes.trim(),
        decidedBy: "Human Reviewer (Web UI)"
      });
      setEditingItem(null);
      await loadReviews();
    } catch (err) {
      alert("Error saving edited utterance: " + err);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header & Filter Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white border border-slate-200/90 p-6 rounded-2xl shadow-sm">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 flex items-center gap-2.5">
            <span className="h-8 w-8 rounded-lg bg-amber-50 border border-amber-200/80 flex items-center justify-center text-amber-600">
              <ShieldAlert className="w-4 h-4" />
            </span>
            Human Review Queue
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Review turns flagged by the Pre-TTS Gate for ungrounded claims or policy breaches.
          </p>
        </div>

        {/* Filter Buttons */}
        <div className="flex flex-wrap items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200/80">
          {["PENDING", "APPROVED", "EDITED", "REJECTED", "ALL"].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                statusFilter === st
                  ? "bg-cyan-600 text-white shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Review Items List */}
      <div className="space-y-5">
        {loading ? (
          <div className="flex items-center justify-center py-20 text-slate-500 text-sm">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-cyan-600 mr-3"></div>
            Loading review queue...
          </div>
        ) : reviews.length === 0 ? (
          <div className="bg-white border border-slate-200/90 rounded-2xl p-12 text-center text-slate-500 shadow-sm">
            <CheckCheck className="w-10 h-10 text-emerald-500 mx-auto mb-3 opacity-80" />
            <h3 className="text-base font-semibold text-slate-800">No {statusFilter} review items</h3>
            <p className="text-xs text-slate-500 mt-1">
              All flagged utterances in this status have been addressed.
            </p>
          </div>
        ) : (
          reviews.map((item: any) => {
            const turn = item.turn || {};
            const flags = turn.flags || [];

            return (
              <div
                key={item.id}
                className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden shadow-sm"
              >
                {/* Item Top Bar */}
                <div className="bg-slate-50/90 px-6 py-3.5 border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="text-xs font-mono font-semibold text-slate-800">
                      Review #{item.id.slice(-8)}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        item.status === "PENDING"
                          ? "bg-amber-50 text-amber-700 border border-amber-200"
                          : item.status === "APPROVED"
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          : item.status === "EDITED"
                          ? "bg-cyan-50 text-cyan-700 border border-cyan-200"
                          : "bg-rose-50 text-rose-700 border border-rose-200"
                      }`}
                    >
                      {item.status}
                    </span>
                    <span className="text-xs text-slate-500 font-mono">
                      Turn #{turn.idx} &bull; Call: {turn.callId?.slice(-6)}
                    </span>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <span className="text-xs text-slate-400 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {new Date(item.createdAt).toLocaleTimeString()}
                    </span>

                    {item.promotedCaseId && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-cyan-50 text-cyan-700 border border-cyan-200">
                        <TestTube2 className="w-3 h-3" /> Promoted #{item.promotedCaseId.slice(-6)}
                      </span>
                    )}
                  </div>
                </div>

                {/* Content & Dialogue */}
                <div className="p-6 space-y-4">
                  {/* Flags Bar */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-medium text-slate-500 mr-1">Triggers:</span>
                    {flags.map((flag: string, fIdx: number) => (
                      <span
                        key={fIdx}
                        className="px-2 py-0.5 rounded text-[11px] font-mono font-medium bg-rose-50 text-rose-700 border border-rose-200"
                      >
                        {flag}
                      </span>
                    ))}
                    {turn.judgeScore !== null && turn.judgeScore !== undefined && (
                      <span className="px-2 py-0.5 rounded text-[11px] font-mono bg-slate-100 text-slate-700 border border-slate-200">
                        Judge Score: {(turn.judgeScore * 100).toFixed(0)}%
                      </span>
                    )}
                  </div>

                  {/* Utterance Comparison */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5">
                      <span className="font-semibold text-slate-400 flex items-center gap-1.5 uppercase tracking-wider text-[10px]">
                        <User className="w-3.5 h-3.5 text-slate-400" /> Caller Spoke
                      </span>
                      <p className="text-slate-800 text-sm">{turn.callerText}</p>
                    </div>

                    <div className="p-4 rounded-xl bg-rose-50/70 border border-rose-200 space-y-1.5">
                      <span className="font-semibold text-rose-700 flex items-center gap-1.5 uppercase tracking-wider text-[10px]">
                        <AlertCircle className="w-3.5 h-3.5 text-rose-600" /> Blocked Utterance (Held by Gate)
                      </span>
                      <p className="text-rose-900 text-sm font-mono">
                        {turn.proposed?.proposed_utterance}
                      </p>
                    </div>
                  </div>

                  {/* Fallback Utterance Actually Spoken to Caller */}
                  <div className="p-3.5 rounded-xl bg-cyan-50/60 border border-cyan-200/80 text-xs">
                    <span className="font-semibold text-cyan-700 uppercase tracking-wider text-[10px] block mb-1">
                      Safe Fallback Spoken on Call
                    </span>
                    <p className="text-slate-800 text-sm">{turn.spoken}</p>
                  </div>

                  {turn.judgeReason && (
                    <div className="text-xs text-slate-600 bg-slate-50 p-3 rounded-xl border border-slate-200/80">
                      <strong className="text-slate-800">Judge Reason: </strong>
                      {turn.judgeReason}
                    </div>
                  )}

                  {/* Action Buttons for Pending Items */}
                  {item.status === "PENDING" && (
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          onClick={() => handleDecision(item, "APPROVED")}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm transition"
                        >
                          <CheckCircle className="w-3.5 h-3.5" /> Approve
                        </button>
                        <button
                          onClick={() => {
                            setEditingItem(item);
                            setEditedUtterance(turn.proposed?.proposed_utterance || "");
                            setReviewNotes("");
                          }}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium bg-cyan-600 hover:bg-cyan-700 text-white shadow-sm transition"
                        >
                          <Edit3 className="w-3.5 h-3.5" /> Edit
                        </button>
                        <button
                          onClick={() => handleDecision(item, "REJECTED")}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium bg-rose-600 hover:bg-rose-700 text-white shadow-sm transition"
                        >
                          <XCircle className="w-3.5 h-3.5" /> Reject
                        </button>
                      </div>

                      <button
                        onClick={() => handlePromote(item)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 transition"
                      >
                        <TestTube2 className="w-3.5 h-3.5 text-cyan-700" /> Promote to Test
                      </button>
                    </div>
                  )}

                  {item.status !== "PENDING" && !item.promotedCaseId && (
                    <div className="flex justify-end pt-2 border-t border-slate-100">
                      <button
                        onClick={() => handlePromote(item)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 transition"
                      >
                        <TestTube2 className="w-3.5 h-3.5 text-cyan-700" /> Promote to Regression Test
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Edit Utterance Modal */}
      {editingItem && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveEdit}
            className="bg-white border border-slate-200 rounded-2xl max-w-2xl w-full p-6 space-y-5 shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
                <Edit3 className="w-5 h-5 text-cyan-600" />
                Edit Approved Utterance
              </h3>
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="text-slate-400 hover:text-slate-700"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3">
              <label className="block text-xs font-medium text-slate-700">
                Corrected Utterance for Agent:
              </label>
              <textarea
                rows={3}
                value={editedUtterance}
                onChange={(e) => setEditedUtterance(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm text-slate-900 focus:outline-none focus:border-cyan-600 focus:bg-white"
                required
              />

              <label className="block text-xs font-medium text-slate-700 mt-2">
                Review Notes &amp; Justification:
              </label>
              <input
                type="text"
                placeholder="e.g. Corrected to defer to recruiter Sarah Jenkins per policy."
                value={reviewNotes}
                onChange={(e) => setReviewNotes(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-cyan-600 focus:bg-white"
              />
            </div>

            <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="px-4 py-2 rounded-xl text-xs font-medium bg-slate-100 text-slate-700 hover:bg-slate-200"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-4 py-2 rounded-xl text-xs font-medium bg-cyan-600 hover:bg-cyan-700 text-white shadow-sm"
              >
                {isSubmitting ? "Saving..." : "Save Edit"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
