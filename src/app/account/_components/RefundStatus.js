"use client";

import { getRefundStatus } from "@/_lib/actions";
import { useEffect, useState } from "react";

function RefundStatus({ bookingId, adjustmentId }) {
  const [adjustment, setAdjustment] = useState(null);

  const isProcessing =
    adjustment?.status === "pending_refund" ||
    adjustment?.status === "processing_refund";

  useEffect(() => {
    if (!adjustmentId) return;

    let cancelled = false;
    let timeout;

    async function checkRefundStatus() {
      try {
        const latest = await getRefundStatus(bookingId, adjustmentId);

        if (cancelled) return;

        setAdjustment(latest);

        const stillProcessing =
          latest?.status === "pending_refund" ||
          latest?.status === "processing_refund";

        if (stillProcessing) {
          timeout = setTimeout(checkRefundStatus, 3000);
        }
      } catch (error) {
        console.error("Could not refresh refund status:", error);
      }
    }

    checkRefundStatus();

    return () => {
      cancelled = true;
      clearTimeout(timeout);
    };
  }, [bookingId, adjustmentId, isProcessing]);

  // Don't display an old refund when there is no current adjustment ID.
  if (!adjustmentId || !adjustment) return null;

  const messages = {
    pending_refund: "Your refund is being initiated.",
    processing_refund:
      "Your refund is processing. It will be returned to your original payment method.",
    completed: "Your refund has been completed.",
    failed: "Your refund could not be processed.",
  };

  return (
    // <div>
    //   <p>{messages[adjustment.status]}</p>
    //   <p>Refund amount: {adjustment.amount}</p>
    // </div>
    <div className="mt-6 rounded-xl border border-pink bg-white p-5 shadow-sm sm:p-6">
      <div className="flex items-start gap-4">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-pink/20">
          {adjustment.status === "completed" ? (
            <span className="text-xl text-green">✓</span>
          ) : (
            <span className="h-3 w-3 animate-pulse rounded-full bg-purple" />
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-semibold text-plum">Refund update</h3>

            <span className="rounded-full bg-pink px-3 py-1 text-xs font-medium capitalize text-plum">
              {adjustment.status.replaceAll("_", " ")}
            </span>
          </div>

          <p className="mt-2 text-sm leading-relaxed text-plum/70">
            {messages[adjustment.status]}
          </p>

          <div className="mt-4 flex items-center justify-between border-t border-pink pt-4">
            <span className="text-sm text-plum/60">Refund amount</span>

            <span className="text-lg font-semibold tabular-nums text-plum">
              ${Number(adjustment.amount).toFixed(2)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default RefundStatus;
