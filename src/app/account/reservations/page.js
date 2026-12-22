import Link from "next/link";
import { getBookings } from "../../../_lib/data-service";
import ReservationList from "../_components/ReservationList";
import { ArrowRightIcon } from "@heroicons/react/24/solid";
import { requireGuest } from "../../../_lib/requireGuest";

export const metadata = {
  title: "Reservations",
};

export default async function Page() {
  const user = await requireGuest();
  const bookings = await getBookings(user.guestId);

  return (
    <div>
      <h2 className="mb-7 text-2xl font-semibold text-accent-400">
        Your reservations
      </h2>

      {bookings.length === 0 ? (
        <p className="text-lg">
          You have no reservations yet. Check out our{" "}
          <Link
            className="group inline-flex items-center gap-1 font-medium text-teal transition-colors duration-200 hover:text-aqua"
            href="/yurts"
          >
            luxury yurts
            <ArrowRightIcon className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
          </Link>
        </p>
      ) : (
        <ReservationList bookings={bookings} />
      )}
    </div>
  );
}
