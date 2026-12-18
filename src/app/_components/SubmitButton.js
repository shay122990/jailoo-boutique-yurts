"use client";

import { useFormStatus } from "react-dom";

function SubmitButton({
  children,
  pendingLabel = "Submitting...",
  numGuests,
  breakfastPrice,
  numNights,
  hasBreakfast,
  isPaid,
}) {
  const { pending, data } = useFormStatus();

  let label = pendingLabel;

  // only calculate a reservation-specific label when these props are supplied.
  if (pending && data && numGuests !== undefined && hasBreakfast && isPaid) {
    const newNumGuests = Number(data.get("numGuests"));

    const priceDifference =
      (newNumGuests - numGuests) * Number(breakfastPrice) * Number(numNights);

    label = priceDifference > 0 ? "Redirecting to payment..." : "Updating...";
  }

  return (
    <button
      type="submit"
      disabled={pending}
      className="w-full bg-aqua border-plum px-7 py-3 font-semibold text-white transition-colors hover:bg-teal focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
    >
      {pending ? label : children}
    </button>
  );
}

export default SubmitButton;
