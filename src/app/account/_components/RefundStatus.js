"use client";

import { getRefundStatus } from "@/_lib/actions";
import { useEffect, useState } from "react";

function RefundStatus({ bookingId, initialAdjustment }) {
  const [adjustment, setAdjustment] = useState(initialAdjustment);

  const isProcessing =
    adjustment?.status === "pending_refund" ||
    adjustment?.status === "processing_refund";

  useEffect(() => {
    if (!isProcessing) return;

    let cancelled = false;
    let timeout;

    async function checkRefundStatus() {
      try {
        const latest = await getRefundStatus(bookingId);

        if (!cancelled && latest) {
          setAdjustment(latest);
        }
      } catch (error) {
        console.error("Could not refresh refund status:", error);
      }

      if (!cancelled) {
        timeout = setTimeout(checkRefundStatus, 3000);
      }
    }

    timeout = setTimeout(checkRefundStatus, 3000);

    return () => {
      cancelled = true;
      clearTimeout(timeout);
    };
  }, [bookingId, isProcessing]);

  if (!adjustment) return null;

  const messages = {
    pending_refund: "Your refund is being initiated.",
    processing_refund:
      "Your refund is processing. It will be returned to your original payment method.",
    completed: "Your refund has been completed.",
    failed: "Your refund could not be processed.",
  };

  return (
    <div className="mt-4 w-full rounded-lg border border-pink bg-pink/10 p-4 text-sm text-plum">
      <p className="font-semibold">Refund status</p>

      <p
        className={`mt-1 ${
          adjustment.status === "completed"
            ? "text-green-700"
            : adjustment.status === "failed"
              ? "text-red-600"
              : ""
        }`}
      >
        {messages[adjustment.status] ?? "Refund status unavailable."}
      </p>

      <p className="mt-2 text-plum/60">
        Refund amount: ${Number(adjustment.amount).toFixed(2)}
      </p>
    </div>
  );
}

export default RefundStatus;
