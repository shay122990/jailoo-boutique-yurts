https://jailoo-boutique-yurts.vercel.app/

TODO

2. fix select arrow position
3. fix height layout on guest page for signout btn
4. if no reservations, create a better link to yurts page
5. image loading placeholder change

6. dont allow user to delete paid reservation instead rething the model
   unconfirmed Booking created, payment pending Cancel booking
   confirmed Payment receive Request cancellation
   expired Checkout expired No action needed
   cancelled Reservation cancelled View only
   refunded Payment refunded View only
7. create a separate component for reservation card info (paid, hasBreakfast, upcoming )
8. error message ui fix and style button
9. on yurtID page fix responsiveness on yurt info

CONNECT:
for local listener : stripe listen --events checkout.session.completed --forward-to localhost:3000/api/webhook/stripe
