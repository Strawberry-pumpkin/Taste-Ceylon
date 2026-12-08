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

  const policyEligible = refunds.filter((r) => r.meetsPolicy);
  const policyEligibleIds = policyEligible.map((r) => r.id);
  const policyTotalDollars = (
    policyEligible.reduce((sum, r) => sum + r.amountCents, 0) / 100
  ).toFixed(2);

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
      <div>
        <h1 className="text-h1 text-ink desk:text-h1-desk">Refunds</h1>
        <p className="mt-1 text-base text-mute">
          We check each request against the refund policy, so you only decide the unclear ones.
        </p>
      </div>

      {policyEligibleIds.length > 0 ? (
        <section className="shadow-card flex flex-col gap-4 rounded-r2 bg-leaf p-5 text-on-dark desk:flex-row desk:items-center desk:justify-between">
          <div>
            <h2 className="text-h2 text-on-dark">
              {policyEligibleIds.length} refund{policyEligibleIds.length === 1 ? "" : "s"} meet the policy
            </h2>
            <p className="mt-0.5 text-sm text-on-dark-mute tabular-nums">
              Approve them together, ${policyTotalDollars} in total.
            </p>
          </div>
          <button
            type="button"
            disabled={batchBusy}
            onClick={handleApproveAll}
            className="inline-flex h-11 shrink-0 items-center justify-center rounded-btn bg-cinnamon px-5 text-sm font-semibold text-on-dark transition-opacity hover:opacity-90 disabled:opacity-60"
          >
            {batchBusy ? "Approving…" : `Approve all ${policyEligibleIds.length}`}
          </button>
        </section>
      ) : null}

      {refunds.length === 0 ? (
        <div className="shadow-card rounded-r2 border border-line bg-card p-6 text-center">
          <p className="text-h2 text-ink">No pending refund requests</p>
          <p className="mt-1 text-sm text-mute">Requests from learners appear here for review.</p>
        </div>
      ) : (
        <ul className="shadow-card divide-y divide-line rounded-r2 border border-line bg-card">
          {refunds.map((req) => {
            const busy = busyId === req.id || batchBusy;
            const amount = formatMoney(Math.round(req.amountCents / 100));
            return (
              <li
                key={req.id}
                className="flex flex-col gap-3 p-4 desk:flex-row desk:items-center desk:justify-between desk:p-5"
              >
                <div className="min-w-0">
                  <h2 className="text-base font-semibold text-ink">
                    {req.learnerName} · <span className="tabular-nums">{amount}</span>
                  </h2>
                  <p className="mt-0.5 text-sm text-mute">
                    {req.classTitle} · {req.reason}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <span
                    className={`inline-flex h-7 items-center rounded-tag px-2.5 text-cap font-semibold ${
                      req.meetsPolicy
                        ? "bg-sand text-leaf-done"
                        : "bg-amber-tint text-amber"
                    }`}
                  >
                    {req.meetsPolicy ? "✓ Eligible" : "⚠ Not eligible: inside 24 h"}
                  </span>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleApproveOne(req)}
                    className="inline-flex h-10 items-center justify-center rounded-btn bg-leaf px-4 text-sm font-semibold text-on-dark hover:bg-leaf-deep disabled:opacity-60"
                  >
                    {busy ? "Saving…" : req.meetsPolicy ? "Refund" : "Refund anyway"}
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setDeclineTarget(req)}
                    className="inline-flex h-10 items-center justify-center rounded-btn border border-line bg-card px-4 text-sm font-semibold text-ink hover:bg-chip disabled:opacity-60"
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
