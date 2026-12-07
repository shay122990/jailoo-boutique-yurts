import { ArrowRightIcon } from "@heroicons/react/24/solid";
import Link from "next/link";

export const metadata = {
  title: "Reservation updated",
};

export default function AdjustmentSuccessPage() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-2xl flex-col items-center justify-center px-6 text-center">
      <h1 className="mb-4 text-3xl font-semibold">Reservation updated</h1>

      <p className="mb-8 text-gray-600">
        Your additional payment was successful. Your reservation details are
        being updated.
      </p>

      <Link
        href="/account/reservations"
        className="group inline-flex items-center gap-2 font-medium text-lg text-teal transition-colors duration-200 hover:text-aqua"
      >
        View my reservations
        <ArrowRightIcon className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
      </Link>
    </div>
  );
}
