import { notFound, redirect } from "next/navigation";

import { format } from "date-fns";
import { getBooking } from "../../../../_lib/data-service";
import { auth } from "../../../../_lib/auth";
import Link from "next/link";
import { continueBookingPayment } from "../../../../_lib/actions";
import SubmitButton from "../../../_components/SubmitButton";

export const metadata = {
  title: "Reservation details",
};

export default async function Page({ params }) {
  const session = await auth();

  if (!session?.user?.guestId) {
    redirect("/login");
  }

  const { id } = await params;
  const booking = await getBooking(id, session.user.guestId);

  if (!booking) {
    notFound();
  }

  const {
    startDate,
    endDate,
    numNights,
    numGuests,
    totalPrice,
    hasBreakfast,
    observations,
    status,
    isPaid,
    holdExpiresAt,
    yurts,
    experiences,
  } = booking;
  const now = new Date().getTime();

  const holdExpired = holdExpiresAt && new Date(holdExpiresAt).getTime() <= now;
  const isExpired = status === "expired" || (!isPaid && holdExpired);
  const isPending = status === "unconfirmed" && !isPaid && !isExpired;
  const isConfirmed = status === "confirmed" && isPaid;

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-6">
        <Link
          href="/account/reservations"
          className="text-sm text-plum/60 transition-colors hover:text-plum"
        >
          &larr; Back to reservations
        </Link>

        <h1 className="mt-4 text-2xl font-semibold text-accent-400">
          Reservation details
        </h1>
      </div>

      <div className="rounded-xl border border-pink bg-white p-5 sm:p-7">
        <div className="mb-5 flex items-center justify-between gap-3">
          <p className="text-sm text-plum/50">Reservation #{booking.id}</p>

          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
              isConfirmed
                ? "bg-green-100 text-green-700"
                : isExpired
                  ? "bg-red-100 text-red-700"
                  : "bg-amber-100 text-amber-700"
            }`}
          >
            {isExpired ? "Expired" : status}
          </span>
        </div>

        <h2 className="text-xl font-semibold text-plum">{yurts?.name}</h2>

        <div className="my-5 space-y-4 border-y border-pink py-5">
          <div className="flex justify-between gap-4">
            <span className="text-sm text-plum/50">Check-in</span>
            <span className="text-right font-medium text-plum">
              {format(new Date(startDate), "EEE, MMM dd, yyyy")}
            </span>
          </div>

          <div className="flex justify-between gap-4">
            <span className="text-sm text-plum">Check-out</span>
            <span className="text-right font-medium text-plum">
              {format(new Date(endDate), "EEE, MMM dd, yyyy")}
            </span>
          </div>

          <div className="flex justify-between gap-4">
            <span className="text-sm text-plum">Duration</span>
            <span className="font-medium text-plum">{numNights} nights</span>
          </div>

          <div className="flex justify-between gap-4">
            <span className="text-sm text-plum0">Guests</span>
            <span className="font-medium text-plum">
              {numGuests} {numGuests === 1 ? "guest" : "guests"}
            </span>
          </div>

          <div className="flex justify-between gap-4">
            <span className="text-sm text-plum0">Breakfast</span>
            <span className="font-medium text-plum">
              {hasBreakfast ? "Included" : "Not included"}
            </span>
          </div>

          {experiences?.title && (
            <div className="flex justify-between gap-4">
              <span className="text-sm text-plum">Experience</span>
              <span className="text-right font-medium text-plum">
                {experiences.title}
              </span>
            </div>
          )}

          {observations && (
            <div>
              <p className="text-sm text-plum">Additional notes</p>
              <p className="mt-1 text-sm text-plum">{observations}</p>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between">
          <span className="font-semibold text-plum">Total</span>
          <span className="text-2xl font-semibold text-purple">
            ${totalPrice}
          </span>
        </div>

        <div className="mt-6 space-y-3">
          {isPending && (
            <>
              <p className="text-sm text-salmon">
                Your reservation is awaiting payment.
              </p>

              <p className="text-xs text-plum">
                Your dates are temporarily held until{" "}
                {format(new Date(holdExpiresAt), "MMM dd, yyyy 'at' HH:mm")}.
              </p>

              <form action={continueBookingPayment.bind(null, booking.id)}>
                <SubmitButton
                  type="submit"
                  pendingLabel="Redirecting..."
                  className="block w-full rounded-lg bg-teal px-4 py-3 text-center text-sm font-semibold text-white transition-colors hover:bg-aqua"
                >
                  Proceed to payment
                </SubmitButton>
              </form>
            </>
          )}

          {isConfirmed && (
            <p className="rounded-lg bg-green-50 p-3 text-sm text-teal">
              Your reservation is confirmed and payment has been received.
            </p>
          )}

          {isExpired && (
            <div className="space-y-3">
              <p className="rounded-lg bg-red-50 p-3 text-sm text-red">
                Your reservation hold has expired. Your dates are no longer
                reserved.
              </p>

              <Link
                href={`/yurts/${yurts.slug}`}
                className="block rounded-lg bg-teal px-4 py-3 text-center text-sm font-semibold text-white transition-colors hover:bg-aqua"
              >
                Select new dates
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
