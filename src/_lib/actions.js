"use server";
import { revalidatePath } from "next/cache";
import { signIn, signOut } from "./auth";
import { supabase } from "./supabase";
import { getBooking, getYurtPrice, getYurtSettings } from "./data-service";
import { redirect } from "next/navigation";
import { supabaseAdmin } from "./supabaseAdmin";
import { Resend } from "resend";
import stripe from "./stripe";
import { requireGuest } from "./requireGuest";

const resend = new Resend(process.env.RESEND_API_KEY);

export async function signInAction() {
  await signIn("google", { redirectTo: "/account" });
}

export async function signOutAction() {
  await signOut({ redirectTo: "/" });
}
// ========================================
// UPDATE GUEST
// ========================================
export async function updateGuestProfile(formData) {
  const { guestId } = await requireGuest();

  const nationalID = formData.get("nationalID");
  const nationalityValue = formData.get("nationality");

  const nationalIDRegex = /^[a-zA-Z0-9]{6,12}$/;

  if (!nationalIDRegex.test(nationalID ?? "")) {
    throw new Error("Please provide a valid national ID");
  }

  if (!nationalityValue) {
    throw new Error("Please select your nationality");
  }

  const [nationality, countryFlag] = nationalityValue.split("%");

  const updateData = {
    nationality,
    countryFlag,
    nationalID,
  };

  const { error } = await supabase
    .from("guests")
    .update(updateData)
    .eq("id", guestId)
    .select();

  if (error) {
    console.error(error);
    throw new Error("Guest could not be updated");
  }

  revalidatePath("/account/profile");
}

// ========================================
// CONTACT FORM
// ========================================
export async function sendContactEnquiry(prevState, formData) {
  const name = formData.get("name")?.trim();
  const email = formData.get("email")?.trim();
  const enquiry = formData.get("enquiry");
  const arrival = formData.get("arrival");
  const guests = formData.get("guests");
  const message = formData.get("message")?.trim();

  if (!name || !email || !enquiry || !message) {
    return {
      status: "error",
      message: "Please complete all required fields.",
    };
  }

  // validate input values
  const validEnquiries = ["accommodation", "experiences", "booking", "other"];

  const validGuests = ["1", "2", "3", "4", "5+"];

  if (
    name.length > 100 ||
    email.length > 254 ||
    message.length > 5000 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    !validEnquiries.includes(enquiry) ||
    !validGuests.includes(guests)
  ) {
    return {
      status: "error",
      message: "Please check your submitted details.",
    };
  }

  //Send email using Resend
  try {
    const { error } = await resend.emails.send({
      from: "Jailoo <onboarding@resend.dev>",
      to: process.env.CONTACT_EMAIL,
      replyTo: email,
      subject: `New Jailoo enquiry: ${enquiry}`,
      text: `
          Name: ${name}
          Email: ${email}
          Enquiry: ${enquiry}
          Arrival: ${arrival || "Not specified"}
          Guests: ${guests || "Not specified"}

          Message:
          ${message}
      `,
    });

    if (error) {
      console.error("Resend error:", error);

      return {
        status: "error",
        message: "Unable to send your enquiry. Please try again.",
      };
    }

    return {
      status: "success",
      message: "Thank you for reaching out. We'll be in touch soon.",
    };
  } catch (error) {
    console.error("Contact form error:", error);

    return {
      status: "error",
      message: "Something went wrong. Please try again later.",
    };
  }
}

// ========================================
// DELETE RESERVATION
// ========================================
export async function deleteReservation(bookingId) {
  const { guestId } = await requireGuest();

  const { data, error } = await supabaseAdmin
    .from("bookings")
    .update({ isHidden: true })
    .eq("id", bookingId)
    .eq("guestId", guestId)
    .select("id")
    .single();

  if (error || !data) {
    console.error("Could not hide booking:", error);
    throw new Error("Reservation could not be removed");
  }

  revalidatePath("/account/reservations");
}

// ========================================
// SHARED HELPERS
// ========================================

function parsePositiveInteger(value, errorMessage) {
  const parsed = Number(value);

  if (!Number.isSafeInteger(parsed) || parsed < 1) {
    throw new Error(errorMessage);
  }

  return parsed;
}

function parseOptionalPositiveInteger(value, errorMessage) {
  if (value === null || value === undefined || value === "") {
    return null;
  }

  return parsePositiveInteger(value, errorMessage);
}

function validateGuestCount(numGuests, capacity) {
  const guests = parsePositiveInteger(numGuests, "Invalid number of guests");

  if (guests > capacity) {
    throw new Error("Guest count exceeds yurt capacity");
  }

  return guests;
}

function calculateBreakfastCost(
  breakfastPrice,
  numGuests,
  numNights,
  hasBreakfast = true,
) {
  if (!hasBreakfast) return 0;

  const price = Number(breakfastPrice);

  if (!Number.isFinite(price) || price < 0) {
    throw new Error("Invalid breakfast price");
  }

  return price * numGuests * numNights;
}

function roundMoney(value) {
  return Number(Number(value).toFixed(2));
}

// ========================================
// CREATE BOOKING
// ========================================
// validate booking form
function validateBookingForm(formData, yurt) {
  const breakfastValue = formData.get("hasBreakfast");

  if (!["true", "false"].includes(breakfastValue)) {
    throw new Error("Invalid breakfast selection");
  }

  const numGuests = validateGuestCount(
    formData.get("numGuests"),
    yurt.capacity,
  );

  const experienceId = parseOptionalPositiveInteger(
    formData.get("experienceId"),
    "Invalid experience selection",
  );

  const observations = formData.get("observations");

  return {
    hasBreakfast: breakfastValue === "true",
    numGuests,
    experienceId,
    observations:
      typeof observations === "string" ? observations.slice(0, 1000) : "",
  };
}

// validate booking dates
function validateBookingDates(startDate, endDate) {
  const datePattern = /^\d{4}-\d{2}-\d{2}$/;

  if (
    typeof startDate !== "string" ||
    typeof endDate !== "string" ||
    !datePattern.test(startDate) ||
    !datePattern.test(endDate)
  ) {
    throw new Error("Invalid booking dates");
  }

  const start = new Date(`${startDate}T00:00:00.000Z`);
  const end = new Date(`${endDate}T00:00:00.000Z`);

  // Reject impossible calendar dates, such as February 31.
  if (
    start.toISOString().slice(0, 10) !== startDate ||
    end.toISOString().slice(0, 10) !== endDate ||
    end <= start
  ) {
    throw new Error("Invalid booking dates");
  }

  const numNights = (end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24);

  return { startDate, endDate, numNights };
}

// calculate booking price
function calculateBookingPrice(
  yurt,
  breakfastPrice,
  hasBreakfast,
  numGuests,
  numNights,
) {
  const regularPrice = Number(yurt.price);
  const discount = Number(yurt.discount ?? 0);

  if (
    !Number.isFinite(regularPrice) ||
    regularPrice < 0 ||
    !Number.isFinite(discount) ||
    discount < 0 ||
    discount > 100
  ) {
    throw new Error("Invalid yurt pricing");
  }

  const discountedPrice = regularPrice * (1 - discount / 100);

  const yurtPrice = discountedPrice * numNights;

  const breakfastCost = calculateBreakfastCost(
    breakfastPrice,
    numGuests,
    numNights,
    hasBreakfast,
  );

  return {
    yurtPrice: roundMoney(yurtPrice),
    totalPrice: roundMoney(yurtPrice + breakfastCost),
  };
}

// create booking record
async function createBookingRecord(bookingData) {
  const { data, error } = await supabaseAdmin
    .from("bookings")
    .insert([bookingData])
    .select()
    .single();

  if (error) {
    console.error("Booking creation error:", error);
    throw new Error("Booking could not be created");
  }

  return data;
}

// create stripe checkout session
async function createStripeCheckoutSession(booking, totalPrice, holdExpiresAt) {
  return stripe.checkout.sessions.create({
    mode: "payment",
    expires_at: Math.floor(holdExpiresAt.getTime() / 1000),
    line_items: [
      {
        price_data: {
          currency: "usd",
          product_data: {
            name: "Jailoo Yurt Reservation",
          },
          unit_amount: Math.round(totalPrice * 100),
        },
        quantity: 1,
      },
    ],
    metadata: {
      bookingId: String(booking.id),
    },
    payment_intent_data: {
      metadata: {
        bookingId: String(booking.id),
      },
    },
    success_url: `${process.env.NEXT_PUBLIC_BASE_URL}/yurts/confirmation?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${process.env.NEXT_PUBLIC_BASE_URL}/account/reservations/${booking.id}`,
  });
}

// save stripe session id
async function saveStripeSessionId(bookingId, stripeSessionId, guestId) {
  const { error } = await supabaseAdmin
    .from("bookings")
    .update({ stripeSessionId })
    .eq("id", bookingId)
    .eq("guestId", guestId);

  if (error) {
    console.error("Stripe session update error:", error);
    throw new Error("Could not update booking with Stripe session");
  }
}

export async function continueBookingPayment(bookingId) {
  const { guestId } = await requireGuest();

  if (!Number.isInteger(Number(bookingId)) || Number(bookingId) < 1) {
    throw new Error("Invalid booking ID");
  }

  const booking = await getBooking(Number(bookingId), guestId);

  if (!booking) {
    throw new Error("Reservation not found");
  }

  if (booking.isPaid || booking.status === "confirmed") {
    throw new Error("This reservation has already been paid");
  }

  if (booking.status !== "unconfirmed") {
    throw new Error("This reservation is no longer active");
  }

  const holdExpiresAt = new Date(booking.holdExpiresAt);

  if (
    !booking.holdExpiresAt ||
    Number.isNaN(holdExpiresAt.getTime()) ||
    holdExpiresAt <= new Date()
  ) {
    const { error } = await supabaseAdmin
      .from("bookings")
      .update({ status: "expired" })
      .eq("id", booking.id)
      .eq("guestId", guestId);

    if (error) {
      console.error(error);
      throw new Error("Could not update reservation status");
    }

    revalidatePath(`/account/reservations/${booking.id}`);
    redirect(`/account/reservations/${booking.id}`);
  }
  // check for an existing stripe checkout sesh
  if (booking.stripeSessionId) {
    const session = await stripe.checkout.sessions.retrieve(
      booking.stripeSessionId,
    );

    if (session.status === "open" && session.url) {
      redirect(session.url);
    }
    if (session.status === "complete") {
      throw new Error(
        "This checkout has already been completed. Please wait for payment confirmation.",
      );
    }
  }
  // extend the reservation hold by 31 minutes
  const newHoldExpiresAt = new Date(Date.now() + 31 * 60 * 1000);

  const { error } = await supabaseAdmin
    .from("bookings")
    .update({
      holdExpiresAt: newHoldExpiresAt.toISOString(),
    })
    .eq("id", booking.id)
    .eq("guestId", guestId);

  if (error) {
    console.error(error);
    throw new Error("Could not extend reservation hold");
  }

  // create new stripe sesh
  const session = await createStripeCheckoutSession(
    booking,
    booking.totalPrice,
    newHoldExpiresAt,
  );

  // save the stripe checkout session ID to the existing booking
  await saveStripeSessionId(booking.id, session.id, guestId);

  // redirect customer to stripe checkout
  if (!session.url) {
    throw new Error("Could not generate Stripe Checkout URL");
  }

  redirect(session.url);
}

// check booking availability
async function checkBookingAvailability(yurtId, startDate, endDate) {
  const { data: overlappingBookings, error } = await supabaseAdmin
    .from("bookings")
    .select("id, status, holdExpiresAt")
    .eq("yurtId", yurtId)
    .lt("startDate", endDate)
    .gt("endDate", startDate)
    .in("status", ["unconfirmed", "confirmed"]);

  if (error) {
    console.error("Availability check error:", error);
    throw new Error("Could not check booking availability");
  }

  for (const booking of overlappingBookings) {
    // confirmed bookings are unavailable
    if (booking.status === "confirmed") {
      throw new Error(
        "These dates are no longer available. Please choose different dates.",
      );
    }

    // check whether temporary hold has expired
    const holdExpired =
      !booking.holdExpiresAt ||
      new Date(booking.holdExpiresAt).getTime() <= Date.now();

    if (holdExpired) {
      const { error: expireError } = await supabaseAdmin
        .from("bookings")
        .update({ status: "expired" })
        .eq("id", booking.id)
        .eq("status", "unconfirmed");

      if (expireError) {
        throw new Error("Could not release expired booking dates");
      }

      continue;
    }

    // active temporary holds block availability
    throw new Error(
      "These dates are temporarily unavailable. Please try again later.",
    );
  }
}

// CREATE BOOKING
export async function createBooking(bookingData, formData) {
  const { guestId } = await requireGuest();

  const yurtId = parsePositiveInteger(bookingData.yurtId, "Invalid yurt ID");

  const yurt = await getYurtPrice(yurtId);

  if (!yurt) {
    throw new Error("Yurt not found");
  }

  const settings = await getYurtSettings();
  const breakfastPrice = Number(settings?.breakfastPrice);

  if (!Number.isFinite(breakfastPrice) || breakfastPrice < 0) {
    throw new Error("Invalid breakfast price");
  }

  const { hasBreakfast, numGuests, experienceId, observations } =
    validateBookingForm(formData, yurt);

  const { startDate, endDate, numNights } = validateBookingDates(
    bookingData.startDate,
    bookingData.endDate,
  );

  await checkBookingAvailability(yurtId, startDate, endDate);

  // calculate prices on the server
  const { yurtPrice, totalPrice } = calculateBookingPrice(
    yurt,
    breakfastPrice,
    hasBreakfast,
    numGuests,
    numNights,
  );

  //temp bookign hold
  const holdExpiresAt = new Date(Date.now() + 31 * 60 * 1000);

  const newBooking = {
    startDate,
    endDate,
    numNights,
    yurtId,
    guestId,
    numGuests,
    experienceId,
    observations,
    yurtPrice,
    totalPrice,
    isPaid: false,
    hasBreakfast,
    status: "unconfirmed",
    breakfastPrice,
    holdExpiresAt: holdExpiresAt.toISOString(),
  };

  const booking = await createBookingRecord(newBooking);

  revalidatePath(`/yurts/${yurtId}`);

  redirect(`/account/reservations/${booking.id}`);
}

// ========================================
// UPDATE RESERVATION
// ========================================

function refreshReservationPaths(bookingId) {
  revalidatePath("/account/reservations");
  revalidatePath(`/account/reservations/${bookingId}`);
  revalidatePath(`/account/reservations/edit/${bookingId}`);
}

function calculateBreakfastDifference(booking, newNumGuests) {
  if (booking.hasBreakfast && booking.breakfastPrice == null) {
    throw new Error("Breakfast price is missing from this reservation");
  }

  const oldBreakfastCost = calculateBreakfastCost(
    booking.breakfastPrice,
    booking.numGuests,
    booking.numNights,
    booking.hasBreakfast,
  );

  const newBreakfastCost = calculateBreakfastCost(
    booking.breakfastPrice,
    newNumGuests,
    booking.numNights,
    booking.hasBreakfast,
  );

  return roundMoney(newBreakfastCost - oldBreakfastCost);
}

export async function updateReservation(formData) {
  const { guestId } = await requireGuest();

  const bookingId = parsePositiveInteger(
    formData.get("bookingId"),
    "Invalid booking ID",
  );

  const numGuests = parsePositiveInteger(
    formData.get("numGuests"),
    "Invalid guest count",
  );

  const experienceId = parseOptionalPositiveInteger(
    formData.get("experienceId"),
    "Invalid experience",
  );

  // get the booking
  const booking = await getBooking(bookingId, guestId);

  if (!booking) {
    throw new Error("Reservation not found");
  }

  // validate guest capacity
  const yurt = await getYurtPrice(booking.yurtId);

  if (!yurt || numGuests > yurt.capacity) {
    throw new Error("Invalid number of guests");
  }

  // prevent editing expired or inactive unpaid reservations
  if (!booking.isPaid && booking.status !== "unconfirmed") {
    throw new Error("This reservation can no longer be edited");
  }

  // get breakfast price difference
  const difference = calculateBreakfastDifference(booking, numGuests);

  // --------------------------------------------------
  // UNPAID RESERVATION
  // --------------------------------------------------

  if (!booking.isPaid) {
    const newTotalPrice = roundMoney(Number(booking.totalPrice) + difference);

    // expire existing stripe checkout sesh  if one exists
    if (booking.stripeSessionId) {
      const existingSession = await stripe.checkout.sessions.retrieve(
        booking.stripeSessionId,
      );

      if (existingSession.status === "open") {
        await stripe.checkout.sessions.expire(existingSession.id);
      }

      if (existingSession.status === "complete") {
        throw new Error(
          existingSession.payment_status === "paid"
            ? "Payment has already been received. Please wait for confirmation."
            : "Checkout has already been completed. Please try again later.",
        );
      }
    }

    const { error } = await supabaseAdmin
      .from("bookings")
      .update({
        numGuests,
        experienceId,
        totalPrice: newTotalPrice,
        stripeSessionId: null,
      })
      .eq("id", bookingId)
      .eq("guestId", guestId)
      .eq("status", "unconfirmed");

    if (error) {
      console.error(error);
      throw new Error("Could not update reservation");
    }

    refreshReservationPaths(bookingId);

    // No refund was created, so don't include a refundId.
    redirect(`/account/reservations/edit/${bookingId}`);
  }

  // --------------------------------------------------
  // CHECK FOR EXISTING PENDING ADJUSTMENTS
  // --------------------------------------------------

  const { data: pendingAdjustment, error: pendingError } = await supabaseAdmin
    .from("reservation_adjustments")
    .select("id, status, stripeCheckoutSessionId")
    .eq("bookingId", bookingId)
    .in("status", ["pending_payment", "pending_refund", "processing_refund"])
    .maybeSingle();

  if (pendingError) {
    throw new Error("Could not check pending reservation adjustments");
  }

  if (pendingAdjustment) {
    // refunds must finish before another edit
    if (pendingAdjustment.status !== "pending_payment") {
      throw new Error(
        "A refund is still being processed. Please try again later.",
      );
    }

    if (!pendingAdjustment.stripeCheckoutSessionId) {
      throw new Error(
        "Your previous payment attempt needs to be checked. Please contact support.",
      );
    }

    // get existing  checkout session
    const existingSession = await stripe.checkout.sessions.retrieve(
      pendingAdjustment.stripeCheckoutSessionId,
    );

    if (existingSession.status === "open") {
      redirect(existingSession.url);
    }

    if (existingSession.status === "expired") {
      const { error } = await supabaseAdmin
        .from("reservation_adjustments")
        .update({ status: "failed" })
        .eq("id", pendingAdjustment.id)
        .eq("status", "pending_payment");

      if (error) {
        throw new Error("Could not reset the previous payment attempt");
      }
    }

    if (existingSession.status === "complete") {
      throw new Error(
        existingSession.payment_status === "paid"
          ? "Your payment was received. Your reservation is being updated."
          : "Your payment is being processed. Please try again later.",
      );
    }
  }

  // --------------------------------------------------
  // ADDITIONAL PAYMENT
  // --------------------------------------------------

  if (difference > 0) {
    const { data: adjustment, error: adjustmentError } = await supabaseAdmin
      .from("reservation_adjustments")
      .insert({
        bookingId,
        oldNumGuests: booking.numGuests,
        newNumGuests: numGuests,
        oldExperienceId: booking.experienceId,
        newExperienceId: experienceId,
        amount: difference,
        type: "charge",
        status: "pending_payment",
      })
      .select()
      .single();

    if (adjustmentError) {
      console.error(adjustmentError);
      throw new Error("Could not create payment adjustment");
    }

    // create stripe checkout sesh
    const checkoutSession = await stripe.checkout.sessions.create({
      mode: "payment",
      line_items: [
        {
          price_data: {
            currency: "usd",
            product_data: {
              name: "Reservation adjustment – additional breakfast",
            },
            unit_amount: Math.round(difference * 100),
          },
          quantity: 1,
        },
      ],
      metadata: {
        type: "reservation_adjustment",
        adjustmentId: String(adjustment.id),
        bookingId: String(bookingId),
      },
      payment_intent_data: {
        metadata: {
          type: "reservation_adjustment",
          adjustmentId: String(adjustment.id),
          bookingId: String(bookingId),
        },
      },
      success_url: `${process.env.NEXT_PUBLIC_BASE_URL}/account/reservations/adjustment-success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.NEXT_PUBLIC_BASE_URL}/account/reservations/edit/${bookingId}`,
    });

    // save stripe session ID
    const { error: sessionUpdateError } = await supabaseAdmin
      .from("reservation_adjustments")
      .update({
        stripeCheckoutSessionId: checkoutSession.id,
      })
      .eq("id", adjustment.id);

    if (sessionUpdateError) {
      console.error(sessionUpdateError);
      throw new Error("Could not save Stripe checkout session");
    }

    redirect(checkoutSession.url);
  }

  // --------------------------------------------------
  // REFUND
  // --------------------------------------------------
  else if (difference < 0) {
    if (!booking.stripePaymentIntentId) {
      throw new Error("Original payment intent is missing");
    }

    const refundAmount = Math.abs(difference);

    // create refund adjustment
    const { data: adjustment, error: adjustmentError } = await supabaseAdmin
      .from("reservation_adjustments")
      .insert({
        bookingId,
        oldNumGuests: booking.numGuests,
        newNumGuests: numGuests,
        oldExperienceId: booking.experienceId,
        newExperienceId: experienceId,
        amount: refundAmount,
        type: "refund",
        status: "pending_refund",
      })
      .select()
      .single();

    if (adjustmentError) {
      console.error(adjustmentError);
      throw new Error("Could not create refund adjustment");
    }

    // request refund through Stripe
    let refund;

    try {
      refund = await stripe.refunds.create(
        {
          payment_intent: booking.stripePaymentIntentId,
          amount: Math.round(refundAmount * 100),
          metadata: {
            type: "reservation_adjustment",
            adjustmentId: String(adjustment.id),
            bookingId: String(bookingId),
          },
        },
        {
          idempotencyKey: `reservation-refund-${adjustment.id}`,
        },
      );
    } catch (error) {
      console.error("Stripe refund creation failed:", error);

      await supabaseAdmin
        .from("reservation_adjustments")
        .update({ status: "failed" })
        .eq("id", adjustment.id)
        .eq("status", "pending_refund");

      throw new Error("Could not process reservation refund");
    }

    // save Stripe refund ID and mark it as processing
    const { error: refundUpdateError } = await supabaseAdmin
      .from("reservation_adjustments")
      .update({
        stripeRefundId: refund.id,
        status: "processing_refund",
      })
      .eq("id", adjustment.id)
      .in("status", ["pending_refund", "processing_refund"]);

    if (refundUpdateError) {
      console.error("Could not save Stripe refund:", refundUpdateError);
      throw new Error("Refund created but its details could not be saved");
    }

    // handle the status returned directly by Stripe
    if (refund.status === "succeeded") {
      const { error: completionError } = await supabaseAdmin.rpc(
        "complete_reservation_refund",
        {
          p_adjustment_id: adjustment.id,
          p_stripe_refund_id: refund.id,
        },
      );

      if (completionError) {
        console.error("Refund completion failed:", completionError);
        throw new Error(
          "Refund succeeded, but the reservation update could not be completed",
        );
      }
    } else if (refund.status === "pending") {
      console.log("Refund is still processing:", refund.id);
    } else if (["failed", "canceled"].includes(refund.status)) {
      const { error } = await supabaseAdmin
        .from("reservation_adjustments")
        .update({ status: "failed" })
        .eq("id", adjustment.id)
        .eq("status", "processing_refund");

      if (error) {
        throw new Error("Could not update failed refund status");
      }

      throw new Error("Stripe could not complete the refund");
    } else {
      console.error("Unexpected Stripe refund status:", refund.status);
      throw new Error(`Unexpected refund status: ${refund.status}`);
    }

    refreshReservationPaths(bookingId);

    // this is the only branch that redirects with a refund ID.
    redirect(
      `/account/reservations/edit/${bookingId}?refundId=${adjustment.id}`,
    );
  }

  // --------------------------------------------------
  // NO PRICE DIFFERENCE
  // --------------------------------------------------
  else {
    const { error } = await supabaseAdmin
      .from("bookings")
      .update({
        numGuests,
        experienceId,
      })
      .eq("id", bookingId)
      .eq("guestId", guestId);

    if (error) {
      throw new Error("Could not update reservation");
    }

    refreshReservationPaths(bookingId);

    // Clear any previous refundId from the URL.
    redirect(`/account/reservations/edit/${bookingId}`);
  }
}

export async function getRefundStatus(bookingId, adjustmentId) {
  const { guestId } = await requireGuest();

  const booking = await getBooking(Number(bookingId), guestId);

  if (!booking) {
    throw new Error("Reservation not found.");
  }

  const { data, error } = await supabaseAdmin
    .from("reservation_adjustments")
    .select("id, amount, status")
    .eq("id", Number(adjustmentId))
    .eq("bookingId", Number(bookingId))
    .eq("type", "refund")
    .maybeSingle();

  if (error) {
    console.error("Refund status error:", error);
    throw new Error("Could not retrieve refund status.");
  }

  return data;
}
