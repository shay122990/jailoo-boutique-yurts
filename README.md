https://jailoo-boutique-yurts.vercel.app/

TODO

11. if user updates numGuests the price should reflect if they chose breakfast
    Guest changes
12. Calculate the new breakfast total

    Compare the original guest count with the new guest count.

13. Calculate the difference
    - Increase: collect additional payment.
    - Decrease: initiate a refund.
    - No change: no payment action.
14. Confirm the financial adjustment

    For an increase, send the guest through Stripe Checkout to pay the difference.

    For a decrease, refund the difference through Stripe.

15. Update the booking

    Only update the confirmed guest count and financial records once the relevant payment/refund operation succeeds.

16. show more feedback when updating user profile

17. update payment error or edit reservation, if payment is pending, so user can go through payment again and new status should be updated
    cancel_url: `${baseUrl}/yurts/payment-failed?bookingId=${bookingId}`,

CONNECT:
for local listener : stripe listen --events checkout.session.completed --forward-to localhost:3000/api/webhook/stripe
if supabase is connected to the same project and has a prod link, no need to stripe listen, the webhook is sent and supabase table is updated
