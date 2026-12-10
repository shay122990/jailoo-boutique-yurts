"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

function ReservationAvailabilityRefresh() {
  const router = useRouter();

  useEffect(() => {
    // refresh availability when customer returns to the tab
    function handleVisibilityChange() {
      if (document.visibilityState === "visible") {
        router.refresh();
      }
    }

    // periodically refresh while the page is visible
    const interval = setInterval(() => {
      if (document.visibilityState === "visible") {
        router.refresh();
      }
    }, 60_000);

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      clearInterval(interval);
    };
  }, [router]);

  return null;
}

export default ReservationAvailabilityRefresh;
