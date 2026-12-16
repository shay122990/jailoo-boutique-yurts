function ReservationStatus({
  isPaid,
  hasBreakfast,
  pastBooking,
  status,
  isExpired,
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {isPaid ? (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-green-50 px-3 py-1 text-xs font-medium text-green-700">
          <span className="h-1.5 w-1.5 rounded-full bg-green-600" />
          Paid
        </span>
      ) : (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-salmon">
          <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
          Payment pending
        </span>
      )}

      <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-salmon">
        {hasBreakfast ? "Breakfast Included" : null}
      </span>
      <span
        className={`flex h-7 w-fit shrink-0 items-center rounded-md px-3 text-xs font-bold uppercase ${
          pastBooking ? "bg-peach text-plum" : "bg-teal text-white"
        }`}
      >
        {pastBooking ? "Past" : "Upcoming"}
      </span>
      <span
        className={`flex h-7 w-fit shrink-0 items-center rounded-md px-3 text-xs font-bold uppercase ${
          isExpired
            ? "bg-red-100 text-red"
            : status === "unconfirmed"
              ? "bg-peach text-plum"
              : "bg-teal text-white"
        }`}
      >
        {isExpired ? "Expired" : status}
      </span>
    </div>
  );
}

export default ReservationStatus;
