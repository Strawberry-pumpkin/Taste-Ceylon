"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { approvePolicyRefundsAction, decideRefundAction } from "@/lib/actions/admin";
import type { AdminRefundRequest } from "@/lib/admin/types";
import { formatMoney } from "@/lib/format";
import { useAdminFeedback } from "./AdminShell";
import { ConfirmDialog } from "./ConfirmDialog";

export function RefundsSection({ refunds }: { refunds: AdminRefundRequest[] }) {
  const router = useRouter();
  const { triggerUndo, showNotice } = useAdminFeedback();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [batchBusy, setBatchBusy] = useState(false);
  const [declineTarget, setDeclineTarget] = useState<AdminRefundRequest | null>(null);

  const policyEligibleIds = refunds.filter((r) => r.meetsPolicy).map((r) => r.id);

  async function handleApproveOne(req: AdminRefundRequest) {
    setBusyId(req.id);
    const reason = req.meetsPolicy
      ? "Approved within 24-hour refund policy."
      : "Approved by support exception.";
    const res = await decideRefundAction({
      id: req.id,
      decision: "approve",
      reason,
    });
    setBusyId(null);
    if (!res.ok) {
      showNotice(res.error ?? "Could not approve refund.");
      return;
    }
    triggerUndo({
      kind: "refund",
      targetId: req.id,
      decision: "approve",
      reason,
      label: `Refunded ${formatMoney(Math.round(req.amountCents / 100))} to ${req.learnerName}`,
    });
    router.refresh();
  }

  async function handleApproveAll() {
    if (!policyEligibleIds.length) return;
    setBatchBusy(true);
    const res = await approvePolicyRefundsAction(policyEligibleIds);
    setBatchBusy(false);
    if (!res.ok) {
      showNotice(res.error ?? "Could not approve refunds.");
      return;
    }
    showNotice(`Approved ${res.count} policy-eligible refund${res.count === 1 ? "" : "s"}.`);
    router.refresh();
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 desk:flex-row desk:items-end desk:justify-between">
        <div>
          <h1 className="text-h1 text-ink desk:text-h1-desk">Refunds</h1>
          <p className="mt-1 text-base text-mute">
            Free cancellation applies 24 hours or more before class start.
          </p>
        </div>

        {policyEligibleIds.length > 0 ? (
          <button
            type="button"
            disabled={batchBusy}
            onClick={handleApproveAll}
            className="inline-flex h-12 shrink-0 items-center justify-center rounded-btn bg-leaf px-5 text-base font-semibold text-on-dark transition-colors hover:bg-leaf-deep disabled:opacity-60"
          >
            {batchBusy
              ? "Approving…"
              : `Approve all within policy (${policyEligibleIds.length})`}
          </button>
        ) : null}
      </div>

      {refunds.length === 0 ? (
        <div className="shadow-card rounded-r2 border border-line bg-card p-6 text-center">
          <p className="text-h2 text-ink">No pending refund requests</p>
          <p className="mt-1 text-sm text-mute">Requests from learners appear here for review.</p>
        </div>
      ) : (
        <ul className="space-y-3">
          {refunds.map((req) => {
            const busy = busyId === req.id || batchBusy;
            const amount = formatMoney(Math.round(req.amountCents / 100));
            return (
              <li
                key={req.id}
                className="shadow-card rounded-r2 border border-line bg-card p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex h-7 items-center rounded-tag px-2.5 text-cap font-semibold ${
                        req.meetsPolicy
                          ? "bg-sand text-leaf-done"
                          : "bg-amber-tint text-amber"
                      }`}
                    >
                      {req.meetsPolicy ? "Within 24h policy" : "Outside policy"}
                    </span>
                    <span className="text-cap text-mute">{req.learnerMaskedEmail}</span>
                  </div>
                  <span className="text-h2 tabular-nums text-ink">{amount}</span>
                </div>

                <h2 className="mt-2 text-base font-semibold text-ink">
                  {req.learnerName} · {req.classTitle}
                </h2>
                <p className="mt-1 text-sm text-mute">Reason: {req.reason}</p>

                <div className="mt-4 flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleApproveOne(req)}
                    className="inline-flex h-11 items-center justify-center rounded-btn bg-leaf px-4 text-sm font-semibold text-on-dark hover:bg-leaf-deep disabled:opacity-60"
                  >
                    {busy ? "Saving…" : `Approve ${amount}`}
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setDeclineTarget(req)}
                    className="inline-flex h-11 items-center justify-center rounded-btn border border-line bg-card px-4 text-sm font-semibold text-ink hover:bg-chip disabled:opacity-60"
                  >
                    Decline
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <ConfirmDialog
        open={Boolean(declineTarget)}
        title={`Decline refund for ${declineTarget?.learnerName ?? ""}?`}
        description="The learner will keep their booking status and receive your explanation."
        confirmLabel="Decline refund"
        initialReason="Cancelled inside the 24-hour non-refundable window."
        onCancel={() => setDeclineTarget(null)}
        onConfirm={async (reason) => {
          if (!declineTarget) return;
          const target = declineTarget;
          setDeclineTarget(null);
          setBusyId(target.id);
          const res = await decideRefundAction({
            id: target.id,
            decision: "decline",
            reason,
          });
          setBusyId(null);
          if (!res.ok) {
            showNotice(res.error ?? "Could not decline refund.");
            return;
          }
          showNotice(`Declined refund request for ${target.learnerName}.`);
          router.refresh();
        }}
      />
    </div>
  );
}
