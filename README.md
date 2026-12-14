https://jailoo-boutique-yurts.vercel.app/

TODO
!!! user exists payment flow
add ui for confirm and proceed with payment flow

1. create auth user check function to use in different actions

## resume action must never insert another booking

CONNECT:
for local listener : stripe listen --events checkout.session.completed --forward-to localhost:3000/api/webhook/stripe
if supabase is connected to the same project and has a prod link, no need to stripe listen, the webhook is sent and supabase table is updated
