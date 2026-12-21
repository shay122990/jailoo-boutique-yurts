https://jailoo-boutique-yurts.vercel.app/

TODO

1. create ui indication of successful refund
2. fix minimum stay select on one night
3. if selected dates, make sure to include the link to reminder component
   CONNECT:
   for local listener : stripe listen --events checkout.session.completed --forward-to localhost:3000/api/webhook/stripe
   if supabase is connected to the same project and has a prod link, no need to stripe listen, the webhook is sent and supabase table is updated
