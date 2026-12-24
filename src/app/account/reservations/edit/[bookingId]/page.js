import { updateReservation } from "@/_lib/actions";
import { getBooking, getExperiences, getYurtById } from "@/_lib/data-service";
import { notFound } from "next/navigation";
import { requireGuest } from "@/_lib/requireGuest";
import FormField from "@/app/_components/FormField";
import FormSelect from "@/app/_components/FormSelect";
import SubmitButton from "@/app/_components/SubmitButton";
import RefundStatus from "@/app/account/_components/RefundStatus";
import { formInput } from "@/app/_styles/formStyles";

async function Page({ params, searchParams }) {
  const user = await requireGuest();

  const { bookingId } = await params;
  const { refundId } = await searchParams;

  const booking = await getBooking(bookingId, user.guestId);

  if (!booking) notFound();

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
    <div className="mx-auto w-full max-w-4xl">
      <div className="rounded-xl border border-pink bg-white p-4 shadow-sm sm:p-8 lg:p-10">
        <form
          action={updateReservation}
          className="flex w-full flex-col gap-6 sm:gap-7"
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
          </div>
        </form>

        {refundId && (
          <div className="mt-6 border-t border-pink pt-6">
            <RefundStatus bookingId={bookingId} adjustmentId={refundId} />
          </div>
        )}
      </div>
    </div>
  );
}

export default Page;
