"use client";

import Image from "next/image";
import { useReservation } from "../../../../_context/ReservationContext";
import { differenceInDays } from "date-fns";
import { createBooking } from "../../../../_lib/actions";
import SubmitButton from "../../../_components/SubmitButton";
import { UserCircleIcon } from "@heroicons/react/24/outline";
import FormField from "../../../_components/FormField";
import { formInput } from "../../../_styles/formStyles";
import FormSelect from "../../../_components/FormSelect";
import FormTextarea from "../../../_components/FormTextarea";

function ReservationForm({ yurt, experiences, user, breakfastPrice }) {
  const {
    range,
    hasBreakfast,
    setHasBreakfast,
    numGuests,
    setNumGuests,
    resetReservation,
  } = useReservation();
  const { capacity, price, discount, id } = yurt;

  // format dates using local calendar values
  const formatDate = (date) => {
    if (!date) return null;

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
  };

  const startDate = formatDate(range.from);
  const endDate = formatDate(range.to);

  const numNights =
    range.from && range.to ? differenceInDays(range.to, range.from) : 0;

  const regularPrice = Number(price) || 0;
  const discountPercentage = Number(discount) || 0;

  const discountedPrice = regularPrice * (1 - discountPercentage / 100);

  const yurtPrice = numNights * discountedPrice;

  const bookingData = {
    startDate,
    endDate,
    numNights,
    yurtPrice,
    yurtId: id,
    breakfastPrice,
  };

  const createBookingWithData = createBooking.bind(null, bookingData);

  return (
    <div className="flex h-full min-h-155 flex-col overflow-hidden rounded-2xl border border-plum/15 bg-white shadow-sm">
      {/* Header */}
      <div className="flex min-h-39 flex-col justify-center gap-3 bg-plum px-5 py-5 min-[1000px]:min-h-28 min-[1000px]:flex-row min-[1000px]:items-center min-[1000px]:justify-between min-[1000px]:px-10 min-[1000px]:py-6">
        <div className="flex items-center gap-3">
          <UserCircleIcon
            className="h-6 w-6 shrink-0 text-peach"
            strokeWidth={1.5}
          />

          <div>
            <p className="text-[10px] uppercase tracking-[0.2em] text-peach sm:text-xs sm:tracking-[0.25em]">
              Your reservation
            </p>
            <h3 className="mt-1 text-lg font-medium text-white sm:text-xl">
              Guest details
            </h3>
          </div>
        </div>

        <div className="flex min-w-0 items-center gap-3 border-t border-white/15 pt-3 min-[1000px]:border-0 min-[1000px]:pt-0">
          {user.image ? (
            <Image
              src={user.image}
              alt={user.name || "Guest avatar"}
              width={36}
              height={36}
              className="h-9 w-9 shrink-0 rounded-full object-cover"
            />
          ) : (
            <UserCircleIcon className="h-9 w-9 shrink-0 text-peach" />
          )}

          <span className="truncate text-sm font-medium text-white">
            {user.name}
          </span>
        </div>
      </div>

      {/* Form */}
      <form
        action={async (formData) => {
          try {
            await createBookingWithData(formData);
          } catch (error) {
            resetReservation();
            throw error;
          }
        }}
        className="flex flex-1 flex-col gap-7 p-8 sm:p-10"
      >
        <FormField label="Number of guests" htmlFor="numGuests">
          <FormSelect
            id="numGuests"
            name="numGuests"
            value={numGuests === null ? "" : String(numGuests)}
            onChange={(e) =>
              setNumGuests(
                e.target.value === "" ? null : Number(e.target.value),
              )
            }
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

        <FormField
          label="Include breakfast"
          htmlFor="hasBreakfast"
          hint="Breakfast is charged per guest per night."
        >
          <FormSelect
            name="hasBreakfast"
            id="hasBreakfast"
            className={formInput}
            required
            value={hasBreakfast === null ? "" : String(hasBreakfast)}
            onChange={(e) =>
              setHasBreakfast(
                e.target.value === "" ? null : e.target.value === "true",
              )
            }
          >
            <option value="">Would you like to include breakfast?</option>

            <option value="true">yes</option>
            <option value="false">no</option>
          </FormSelect>
        </FormField>

        <FormField
          label="Experience"
          htmlFor="experienceId"
          hint="Additional experiences are available to book at check
              in with extra charge."
        >
          <FormSelect
            name="experienceId"
            id="experienceId"
            defaultValue=""
            className={formInput}
          >
            <option value="">No experience selected</option>

            {experiences.map((experience) => (
              <option value={experience.id} key={experience.id}>
                {experience.title}
              </option>
            ))}
          </FormSelect>
        </FormField>

        <FormField label="Special requests" htmlFor="observations">
          <FormTextarea
            id="observations"
            name="observations"
            rows={5}
            placeholder="Any pets, allergies, or special requirements?"
            className="resize-y"
          />
        </FormField>

        {/* Bottom */}
        <div className="mt-auto flex flex-col gap-4 border-t border-plum/15 pt-6 sm:flex-row sm:items-center sm:justify-between">
          {!(startDate && endDate) ? (
            <p className="text-sm text-bg/60">Start by selecting your dates.</p>
          ) : (
            <SubmitButton pendingLabel="Reserving...">Reserve</SubmitButton>
          )}
        </div>
      </form>
    </div>
  );
}

export default ReservationForm;
