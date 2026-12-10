"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

function ReservationAvailabilityRefresh() {
  const router = useRouter();

  useEffect(() => {
    const interval = setInterval(() => {
      if (document.visibilityState === "visible") {
        router.refresh();
      }
    }, 60_000);

    return () => clearInterval(interval);
  }, [router]);

  return null;
}

export default ReservationAvailabilityRefresh;
