https://jailoo-boutique-yurts.vercel.app/

TODO

6. if booking is paid and not in the past just show edit otherwise if booking is in the past, show delete
7. create a separate component for reservation card info (paid, hasBreakfast, upcoming )
8. error message ui fix and style button
9. on yurtID page fix responsiveness on yurt info
10. refacctor ReservationForm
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

CONNECT:
for local listener : stripe listen --events checkout.session.completed --forward-to localhost:3000/api/webhook/stripe
if supabase is connected to the same project and has a prod link, no need to stripe listen, the webhook is sent and supabase table is updated
