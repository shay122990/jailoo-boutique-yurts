import { NextResponse } from "next/server";
import stripe from "../../../../_lib/stripe";
import { supabaseAdmin } from "../../../../_lib/supabaseAdmin";

// Stripe signature verification.
// Stripe webhook event claiming to prevent duplicate processing.
// Duplicate event detection and handling.
// Successful payment verification and booking confirmation.
// Booking, session, amount and currency validation.
// Failed payment attempt logging without cancelling the booking.
// Expired Checkout Session handling.
// Stripe event processing confirmation.
// Webhook processing error handling and failed event recording.

export async function POST(request) {
  console.log("STRIPE WEBHOOK ROUTE HIT");

  // verify stripe signature
  const body = await request.text();
  const signature = request.headers.get("stripe-signature");

  let event;

  try {
    event = stripe.webhooks.constructEvent(
      body,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET,
    );
  } catch (error) {
    console.error("Webhook signature verification failed:", error.message);

    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  // claim stripe event to prevent duplicate processing
  const { data: claimed, error: claimError } = await supabaseAdmin.rpc(
    "claim_stripe_event",
    {
      p_event_id: event.id,
      p_event_type: event.type,
    },
  );

  if (claimError) {
    console.error("Could not claim Stripe event:", claimError);

    return NextResponse.json(
      { error: "Could not claim event" },
      { status: 500 },
    );
  }

  // check whether the event has already been processed
  if (!claimed) {
    const { data: existingEvent, error: lookupError } = await supabaseAdmin
      .from("stripe_webhook_events")
      .select("status")
      .eq("event_id", event.id)
      .maybeSingle();

    if (lookupError) {
      console.error("Could not check event status:", lookupError);

      return NextResponse.json(
        { error: "Could not check event status" },
        { status: 500 },
      );
    }

    if (existingEvent?.status === "processed") {
      return NextResponse.json({ received: true });
    }

    return NextResponse.json(
      { error: "Event is already being processed" },
      { status: 500 },
    );
  }

  try {
    // handle successful checkout payments
    if (event.type === "checkout.session.completed") {
      const checkoutSession = event.data.object;

      if (checkoutSession.payment_status === "paid") {
        // handle successful reservation adjustment payments
        if (checkoutSession.metadata?.type === "reservation_adjustment") {
          const adjustmentId = checkoutSession.metadata.adjustmentId;
          const bookingId = checkoutSession.metadata.bookingId;

          if (!adjustmentId || !bookingId) {
            throw new Error("Missing adjustment or booking ID");
          }

          // retrieve the matching adjustment
          const { data: adjustment, error: adjustmentError } =
            await supabaseAdmin
              .from("reservation_adjustments")
              .select("*")
              .eq("id", adjustmentId)
              .maybeSingle();

          if (adjustmentError) {
            throw new Error(
              `Adjustment lookup failed: ${adjustmentError.message}`,
            );
          }

          if (!adjustment) {
            throw new Error("Adjustment not found");
          }

          // validate adjustment and checkout session
          const sameCompletedPayment =
            adjustment.status === "completed" &&
            adjustment.stripePaymentIntentId === checkoutSession.payment_intent;

          if (
            String(adjustment.bookingId) !== String(bookingId) ||
            (!sameCompletedPayment &&
              adjustment.status !== "pending_payment") ||
            adjustment.stripeCheckoutSessionId !== checkoutSession.id
          ) {
            throw new Error("Adjustment or Checkout Session validation failed");
          }

          // validate adjustment payment amount and currency
          if (
            checkoutSession.amount_total !==
              Math.round(Number(adjustment.amount) * 100) ||
            checkoutSession.currency !== "usd"
          ) {
            throw new Error("Adjustment payment amount or currency mismatch");
          }

          // atomically update booking and complete adjustment
          const { error: completionError } = await supabaseAdmin.rpc(
            "complete_reservation_adjustment",
            {
              p_adjustment_id: adjustmentId,
              p_booking_id: bookingId,
              p_payment_intent_id: checkoutSession.payment_intent,
            },
          );

          if (completionError) {
            throw new Error(
              `Reservation adjustment completion failed: ${completionError.message}`,
            );
          }
        } else {
          const bookingId = checkoutSession.metadata?.bookingId;

          if (!bookingId) {
            throw new Error("Missing booking ID");
          }

          // retrieve the corresponding booking
          const { data: booking, error: bookingError } = await supabaseAdmin
            .from("bookings")
            .select("id, totalPrice, stripeSessionId, isPaid")
            .eq("id", bookingId)
            .maybeSingle();

          if (bookingError) {
            throw new Error(`Booking lookup failed: ${bookingError.message}`);
          }

          if (!booking) {
            throw new Error("Booking not found");
          }

          // validate booking, session, payment amount and currency
          if (booking.stripeSessionId !== checkoutSession.id) {
            throw new Error("Stripe session does not match booking");
          }

          const expectedAmount = Math.round(Number(booking.totalPrice) * 100);

          if (
            checkoutSession.amount_total !== expectedAmount ||
            checkoutSession.currency !== "usd"
          ) {
            throw new Error("Payment amount or currency mismatch");
          }

          // confirm booking only if it has not already been paid
          if (!booking.isPaid) {
            const { error: updateError } = await supabaseAdmin
              .from("bookings")
              .update({
                isPaid: true,
                status: "confirmed",
                stripePaymentIntentId: checkoutSession.payment_intent,
              })
              .eq("id", bookingId)
              .eq("isPaid", false);

            if (updateError) {
              throw new Error(
                `Booking payment update failed: ${updateError.message}`,
              );
            }
          }
        }
      }
    }

    // handle updated stripe refunds
    if (event.type === "refund.created" || event.type === "refund.updated") {
      const refund = event.data.object;

      // ignore refunds that were not created by this reservation flow
      if (refund.metadata?.type === "reservation_adjustment") {
        const adjustmentId = refund.metadata.adjustmentId;
        const bookingId = refund.metadata.bookingId;

        if (!adjustmentId || !bookingId) {
          throw new Error("Missing refund adjustment or booking ID");
        }

        // retrieve the matching adjustment
        const { data: adjustment, error: adjustmentError } = await supabaseAdmin
          .from("reservation_adjustments")
          .select("*")
          .eq("id", adjustmentId)
          .maybeSingle();

        if (adjustmentError) {
          throw new Error(
            `Refund adjustment lookup failed: ${adjustmentError.message}`,
          );
        }

        if (!adjustment) {
          throw new Error("Refund adjustment not found");
        }

        // retrieve the original booking payment
        const { data: booking, error: bookingError } = await supabaseAdmin
          .from("bookings")
          .select("id, stripePaymentIntentId")
          .eq("id", bookingId)
          .maybeSingle();

        if (bookingError) {
          throw new Error(
            `Refund booking lookup failed: ${bookingError.message}`,
          );
        }

        if (!booking) {
          throw new Error("Refund booking not found");
        }

        // validate refund, adjustment and original payment
        if (
          adjustment.type !== "refund" ||
          String(adjustment.bookingId) !== String(bookingId) ||
          String(refund.amount) !==
            String(Math.round(Number(adjustment.amount) * 100)) ||
          refund.payment_intent !== booking.stripePaymentIntentId
        ) {
          throw new Error("Refund validation failed");
        }

        if (
          adjustment.stripeRefundId &&
          adjustment.stripeRefundId !== refund.id
        ) {
          throw new Error("Stripe refund ID mismatch");
        }

        // handle a successful refund
        if (refund.status === "succeeded") {
          if (adjustment.status !== "completed") {
            if (
              !["pending_refund", "processing_refund"].includes(
                adjustment.status,
              )
            ) {
              throw new Error("Refund adjustment is not pending");
            }

            // save the refund ID before completing the booking update
            const { error: refundUpdateError } = await supabaseAdmin
              .from("reservation_adjustments")
              .update({
                stripeRefundId: refund.id,
                status: "processing_refund",
              })
              .eq("id", adjustmentId)
              .in("status", ["pending_refund", "processing_refund"]);

            if (refundUpdateError) {
              throw new Error(
                `Could not update refund adjustment: ${refundUpdateError.message}`,
              );
            }
          }

          // atomically update booking and complete adjustment
          const { error: completionError } = await supabaseAdmin.rpc(
            "complete_reservation_refund",
            {
              p_adjustment_id: adjustmentId,
              p_stripe_refund_id: refund.id,
            },
          );

          if (completionError) {
            throw new Error(
              `Reservation refund completion failed: ${completionError.message}`,
            );
          }
        }

        // keep pending refunds in processing state
        else if (refund.status === "pending") {
          if (
            !["pending_refund", "processing_refund"].includes(adjustment.status)
          ) {
            throw new Error("Refund adjustment is not pending");
          }

          const { error: pendingUpdateError } = await supabaseAdmin
            .from("reservation_adjustments")
            .update({
              stripeRefundId: refund.id,
              status: "processing_refund",
            })
            .eq("id", adjustmentId)
            .in("status", ["pending_refund", "processing_refund"]);

          if (pendingUpdateError) {
            throw new Error(
              `Could not update pending refund: ${pendingUpdateError.message}`,
            );
          }
        }

        // mark unsuccessful refunds as failed
        else if (["failed", "canceled"].includes(refund.status)) {
          if (
            !["pending_refund", "processing_refund"].includes(adjustment.status)
          ) {
            throw new Error("Refund adjustment is not pending");
          }

          const { error: failedRefundError } = await supabaseAdmin
            .from("reservation_adjustments")
            .update({
              stripeRefundId: refund.id,
              status: "failed",
            })
            .eq("id", adjustmentId)
            .in("status", ["pending_refund", "processing_refund"]);

          if (failedRefundError) {
            throw new Error(
              `Could not mark refund as failed: ${failedRefundError.message}`,
            );
          }
        } else {
          throw new Error(`Unhandled Stripe refund status: ${refund.status}`);
        }
      }
    }

    // log failed payment attempts without cancelling the booking
    if (event.type === "payment_intent.payment_failed") {
      const paymentIntent = event.data.object;

      console.log("Payment attempt failed:", {
        bookingId: paymentIntent.metadata?.bookingId,
        adjustmentId: paymentIntent.metadata?.adjustmentId,
        reason: paymentIntent.last_payment_error?.message,
      });
    }

    // handle expired checkout sessions
    if (event.type === "checkout.session.expired") {
      const checkoutSession = event.data.object;
      const bookingId = checkoutSession.metadata?.bookingId;

      if (!bookingId) {
        throw new Error("Missing booking ID");
      }

      // mark expired reservation adjustments as failed
      if (checkoutSession.metadata?.type === "reservation_adjustment") {
        const adjustmentId = checkoutSession.metadata.adjustmentId;

        if (!adjustmentId) {
          throw new Error("Missing adjustment ID");
        }

        const { error: expireAdjustmentError } = await supabaseAdmin
          .from("reservation_adjustments")
          .update({ status: "failed" })
          .eq("id", adjustmentId)
          .eq("bookingId", bookingId)
          .eq("stripeCheckoutSessionId", checkoutSession.id)
          .eq("status", "pending_payment");

        if (expireAdjustmentError) {
          throw new Error(
            `Adjustment expiration failed: ${expireAdjustmentError.message}`,
          );
        }
      } else {
        // expire original unpaid bookings
        const { error: expireError } = await supabaseAdmin
          .from("bookings")
          .update({ status: "expired" })
          .eq("id", bookingId)
          .eq("stripeSessionId", checkoutSession.id)
          .eq("isPaid", false);

        if (expireError) {
          throw new Error(`Booking expiration failed: ${expireError.message}`);
        }
      }
    }

    // mark stripe event as successfully processed
    const { error: processedError } = await supabaseAdmin.rpc(
      "mark_stripe_event_processed",
      {
        p_event_id: event.id,
      },
    );

    if (processedError) {
      throw new Error(
        `Could not mark Stripe event as processed: ${processedError.message}`,
      );
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    // record webhook processing errors
    console.error("Stripe webhook processing failed:", error);

    const { error: failedError } = await supabaseAdmin
      .from("stripe_webhook_events")
      .update({ status: "failed" })
      .eq("event_id", event.id);

    if (failedError) {
      console.error("Could not mark Stripe event as failed:", failedError);
    }

    return NextResponse.json(
      { error: "Webhook processing failed" },
      { status: 500 },
    );
  }
}
