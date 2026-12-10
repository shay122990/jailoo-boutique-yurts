https://jailoo-boutique-yurts.vercel.app/

TODO

1. user can click on continue payment, if they did not go through stipe flow
2. 30 min grace period for unconfirmed booking, dates are blocked off for other user.
3. if dated are still available renew and hold dates, otherwise gudie to select new dates

4. Update createBooking()

- Create the booking as unconfirmed.
- Add a 30-minute holdExpiresAt.
- Store the Stripe Checkout Session ID.
- Set the cancel_url to return the customer to their existing booking.

2. Implement resumeBookingPayment()

- Verify the customer owns the booking.
- Check whether it's already paid.
- Check whether the existing Stripe session is still open.
- Reuse it or create a new session if appropriate.
- Never create a duplicate booking.

3. Add the Continue Payment button to the account reservations page.

4. Update the Stripe webhook to handle successful payments safely.

5. Update availability checks to respect the 30-minute hold.

## resume action must never insert another booking

CONNECT:
for local listener : stripe listen --events checkout.session.completed --forward-to localhost:3000/api/webhook/stripe
if supabase is connected to the same project and has a prod link, no need to stripe listen, the webhook is sent and supabase table is updated
