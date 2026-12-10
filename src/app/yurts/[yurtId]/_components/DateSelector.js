"use client";

import {
  differenceInDays,
  isPast,
  isSameDay,
  isAfter,
  isBefore,
} from "date-fns";
import { DayPicker } from "react-day-picker";
import "react-day-picker/dist/style.css";
import { useReservation } from "../../../../_context/ReservationContext";
import { CalendarDaysIcon } from "@heroicons/react/24/outline";

function isAlreadyBooked(range, datesArr) {
  if (!range.from || !range.to) return false;

  return datesArr.some((date) => {
    const isOnOrAfterStart =
      isSameDay(date, range.from) || isAfter(date, range.from);

    const isBeforeEnd = isBefore(date, range.to);

    return isOnOrAfterStart && isBeforeEnd;
  });
}

function DateSelector({ settings, yurt, bookedDates, breakfastPrice }) {
  const { range, setRange, resetRange, hasBreakfast, numGuests } =
    useReservation();

  const displayRange = isAlreadyBooked(range, bookedDates) ? {} : range;

  const { minBookingLength, maxBookingLength } = settings;

  const regularPrice = Number(yurt.price) || 0;
  const discount = Number(yurt.discount) || 0;

  const discountedPrice = regularPrice * (1 - discount / 100);

  const numNights =
    displayRange.from && displayRange.to
      ? differenceInDays(displayRange.to, displayRange.from)
      : 0;

  const yurtPrice = numNights > 0 ? numNights * discountedPrice : 0;

  const breakfastCost =
    hasBreakfast === true && numGuests !== null && numNights > 0
      ? Number(breakfastPrice) * numGuests * numNights
      : 0;

  const totalPrice = yurtPrice + breakfastCost;

  // Whether all selections needed for the price are complete
  const canCalculateBreakfast =
    hasBreakfast !== null && (!hasBreakfast || numGuests !== null);

  return (
    <div className="flex h-full min-h-155 flex-col overflow-hidden rounded-2xl border border-plum/15 bg-white shadow-sm">
      {/* Header */}
      <div className="flex min-h-39 flex-col justify-center gap-3 bg-plum px-5 py-5 min-[1000px]:min-h-28 min-[1000px]:flex-row min-[1000px]:items-center min-[1000px]:justify-between min-[1000px]:px-10 min-[1000px]:py-6">
        <div className="flex items-center gap-3">
          <CalendarDaysIcon
            className="h-6 w-6 shrink-0 text-peach"
            strokeWidth={1.5}
          />

          <div>
            <p className="text-[10px] uppercase tracking-[0.2em] text-peach sm:text-xs sm:tracking-[0.25em]">
              Plan your stay
            </p>
            <h3 className="mt-1 text-lg font-medium text-white sm:text-xl">
              Select your dates
            </h3>
          </div>
        </div>

        <div className="border-t border-white/15 pt-3 min-[1000px]:border-0 min-[1000px]:pt-0">
          <span className="inline-flex items-center rounded-md bg-white/10 px-3 py-2 text-xs font-medium text-peach sm:text-sm">
            Minimum stay: {minBookingLength} nights
          </span>
        </div>
      </div>

      {/* Calendar */}
      <div className="flex flex-1 items-center justify-center bg-white px-3 py-6 sm:px-5">
        <DayPicker
          className="reservation-calendar"
          mode="range"
          min={minBookingLength + 1}
          max={maxBookingLength}
          fromMonth={new Date()}
          fromDate={new Date()}
          toYear={new Date().getFullYear() + 5}
          captionLayout="dropdown"
          numberOfMonths={2}
          hideNavigation
          onSelect={setRange}
          selected={displayRange}
          disabled={(curDate) => {
            if (isPast(curDate)) return true;

            const isBooked = bookedDates.some((date) =>
              isSameDay(date, curDate),
            );

            if (!range.from) return isBooked;

            // Find the first booked date after the selected check-in.
            const nextBookedDate = bookedDates
              .filter((date) => isAfter(date, range.from))
              .sort((a, b) => a.getTime() - b.getTime())[0];

            // Allow only that date as a checkout date.
            const isCheckoutBoundary =
              nextBookedDate && isSameDay(curDate, nextBookedDate);

            return isBooked && !isCheckoutBoundary;
          }}
        />
      </div>

      {/* Pricing */}
      <div className="mt-auto flex min-h-22 flex-col gap-4 border-t border-plum/15 bg-pink/30 px-5 py-5 sm:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <p className="flex items-baseline gap-2">
              {discount > 0 ? (
                <>
                  <span className="text-2xl font-semibold text-plum">
                    ${discountedPrice.toFixed(2)}
                  </span>

                  <span className="text-sm text-purple/60 line-through">
                    ${regularPrice.toFixed(2)}
                  </span>
                </>
              ) : (
                <span className="text-2xl font-semibold text-plum">
                  ${regularPrice.toFixed(2)}
                </span>
              )}

              <span className="text-sm text-bg/60">/night</span>
            </p>

            {numNights > 0 && (
              <span className="rounded-md bg-peach/30 px-3 py-2 text-sm font-semibold text-plum">
                × {numNights} nights
              </span>
            )}
          </div>

          {(range.from || range.to) && (
            <button
              type="button"
              onClick={resetRange}
              className="shrink-0 rounded-lg border border-purple/40 px-4 py-2 text-sm font-medium text-purple transition-colors hover:bg-purple hover:text-white"
            >
              Clear
            </button>
          )}
        </div>

        {numNights > 0 && (
          <div className="space-y-2 border-t border-plum/15 pt-4">
            <div className="flex justify-between text-sm">
              <span className="text-bg/70">
                Accommodation ({numNights} nights)
              </span>
              <span className="font-medium text-plum">
                ${yurtPrice.toFixed(2)}
              </span>
            </div>

            {hasBreakfast === true && numGuests !== null && (
              <div className="flex justify-between text-sm">
                <span className="text-bg/70">
                  Breakfast ({numGuests} guests × {numNights} nights)
                </span>
                <span className="font-medium text-plum">
                  ${breakfastCost.toFixed(2)}
                </span>
              </div>
            )}

            {hasBreakfast === null && (
              <p className="text-xs text-bg/60">
                Select your breakfast preference to see your final total.
              </p>
            )}

            {hasBreakfast === true && numGuests === null && (
              <p className="text-xs text-bg/60">
                Select the number of guests to calculate breakfast.
              </p>
            )}

            <div className="flex items-center justify-between border-t border-plum/15 pt-3">
              <span className="text-sm font-semibold uppercase tracking-wider text-plum">
                Total
              </span>

              <span className="text-2xl font-semibold text-plum">
                {canCalculateBreakfast ? `$${totalPrice.toFixed(2)}` : "—"}
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default DateSelector;
