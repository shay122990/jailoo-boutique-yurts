"use client";
import { XMarkIcon } from "@heroicons/react/24/solid";
import { format } from "date-fns";
import { useReservation } from "../../../_context/ReservationContext";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";

function ReservationReminder() {
  const pathname = usePathname();
  const { range, resetRange, previousYurt, setPreviousYurt } = useReservation();

  useEffect(() => {
    if (pathname.startsWith("/yurts/") && pathname !== "/yurts") {
      setPreviousYurt(pathname);
    }
  }, [pathname, setPreviousYurt]);

  if (!range.from || !range.to || pathname.startsWith("/yurts/")) {
    return null;
  }

  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 py-5 px-8 rounded-full bg-plum text-white font-semibold shadow-xl shadow-slate-900 flex gap-8 items-center">
      <div>
        <p>
          Don&apos;t forget to reserve your dates
          <br />
          from {format(new Date(range.from), "MMM dd yyyy")} to{" "}
          {format(new Date(range.to), "MMM dd yyyy")}
        </p>

        {previousYurt && (
          <Link
            href={previousYurt}
            className="mt-2 inline-block underline underline-offset-4 hover:text-pink"
          >
            Return to viewed yurt
          </Link>
        )}
      </div>

      <button
        onClick={resetRange}
        className="rounded-full p-1 hover:bg-accent-600 transition-all"
      >
        <XMarkIcon className="h-5 w-5" />
      </button>
    </div>
  );
}

export default ReservationReminder;
