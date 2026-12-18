import { updateReservation } from "../../../../../_lib/actions";
import {
  getBooking,
  getExperiences,
  getYurtById,
  getLatestRefundAdjustment,
} from "../../../../../_lib/data-service";
import { auth } from "../../../../../_lib/auth";
import { redirect, notFound } from "next/navigation";
import SubmitButton from "../../../../_components/SubmitButton";
import FormField from "../../../../_components/FormField";
import FormSelect from "../../../../_components/FormSelect";
import { formInput } from "../../../../_styles/formStyles";

async function Page({ params }) {
  const session = await auth();

  if (!session?.user?.guestId) redirect("/login");

  const { bookingId } = await params;

  const booking = await getBooking(bookingId, session.user.guestId);

  if (!booking) notFound();
  const refundAdjustment = await getLatestRefundAdjustment(bookingId);

  const {
    yurtId,
    numGuests,
    experienceId,
    hasBreakfast,
    breakfastPrice,
    numNights,
    isPaid,
  } = booking;

  const { capacity } = await getYurtById(yurtId);
  const experiences = await getExperiences();

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-6">
      <div className="mb-8">
        <p className="mb-2 text-sm font-medium uppercase tracking-widest text-plum/60">
          Manage your stay
        </p>

        <h2 className="text-2xl font-semibold text-plum sm:text-3xl">
          Edit your reservation #{bookingId}
        </h2>

        <p className="mt-2 text-plum/60">
          Update your guest details and choose an experience for your stay.
        </p>
      </div>

      <form
        action={updateReservation}
        className="mx-auto flex w-full flex-col gap-6 rounded-xl border border-pink bg-white p-4 shadow-sm sm:gap-7 sm:p-8 lg:p-10"
      >
        <input type="hidden" value={bookingId} name="bookingId" />

        <FormField label="How many guests?" htmlFor="numGuests">
          <span className="text-purple">
            Changing the number of guests will update the total price if
            breakfast was selected.
          </span>
          <FormSelect
            key={numGuests}
            name="numGuests"
            id="numGuests"
            defaultValue={numGuests}
            required
            className={formInput}
          >
            <option value="">Select number of guests...</option>

            {Array.from({ length: capacity }, (_, i) => i + 1).map((x) => (
              <option value={x} key={x}>
                {x} {x === 1 ? "guest" : "guests"}
              </option>
            ))}
          </FormSelect>
        </FormField>

        <FormField label="Choose your experience" htmlFor="experienceId">
          <span className="text-purple">
            Selecting an experience won&apos;t affect your booking price.
            Additional experiences can be booked and paid for at check-in.
          </span>
          <FormSelect
            key={experienceId}
            name="experienceId"
            id="experienceId"
            defaultValue={experienceId ?? ""}
            className={formInput}
          >
            <option value="">Select an experience...</option>

            {experiences.map((experience) => (
              <option value={experience.id} key={experience.id}>
                {experience.title}
              </option>
            ))}
          </FormSelect>
        </FormField>

        <div className="flex flex-col items-end border-t border-pink pt-5">
          <SubmitButton
            pendingLabel="Updating..."
            numGuests={numGuests}
            breakfastPrice={breakfastPrice}
            numNights={numNights}
            hasBreakfast={hasBreakfast}
            isPaid={isPaid}
          >
            Update Reservation
          </SubmitButton>

          {refundAdjustment && (
            <div className="mt-4 w-full rounded-lg border border-pink bg-pink/10 p-4 text-sm text-plum">
              <p className="font-semibold">Refund status</p>

              {refundAdjustment.status === "pending_refund" && (
                <p className="mt-1">Your refund is being initiated.</p>
              )}

              {refundAdjustment.status === "processing_refund" && (
                <p className="mt-1">
                  Your refund is processing. It will be returned to your
                  original payment method.
                </p>
              )}

              {refundAdjustment.status === "completed" && (
                <p className="mt-1 text-green-700">
                  Your refund has been completed.
                </p>
              )}

              {refundAdjustment.status === "failed" && (
                <p className="mt-1 text-red-600">
                  Your refund could not be processed.
                </p>
              )}

              <p className="mt-2 text-plum/60">
                Refund amount: ${Number(refundAdjustment.amount).toFixed(2)}
              </p>
            </div>
          )}
        </div>
      </form>
    </div>
  );
}

export default Page;
