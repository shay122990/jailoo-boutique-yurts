https://jailoo-boutique-yurts.vercel.app/

TODO

2. fix select arrow position
3. fix height layout on guest page for signout btn
4. if no reservations, create a better link to yurts page
5. image loading placeholder change

6. if booking is paid and not in the past just show edit otherwise if booking is in the past, show delete
7. create a separate component for reservation card info (paid, hasBreakfast, upcoming )
8. error message ui fix and style button
9. on yurtID page fix responsiveness on yurt info
10. refacctor ReservationForm

CONNECT:
for local listener : stripe listen --events checkout.session.completed --forward-to localhost:3000/api/webhook/stripe
