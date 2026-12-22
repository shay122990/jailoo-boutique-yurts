"use client";
import { createContext, useContext, useState } from "react";

const ReservationContext = createContext();

const initialState = { from: null, to: null };

function ReservationProvider({ children }) {
  const [range, setRange] = useState(initialState);
  const [hasBreakfast, setHasBreakfast] = useState(null);
  const [numGuests, setNumGuests] = useState(null);
  const resetRange = () => setRange(initialState); // for date selector btn
  const [previousYurt, setPreviousYurt] = useState(null);

  const resetReservation = function () {
    setRange(initialState);
    setHasBreakfast(null);
    setNumGuests(null);
  };

  return (
    <ReservationContext.Provider
      value={{
        range,
        setRange,
        hasBreakfast,
        setHasBreakfast,
        numGuests,
        setNumGuests,
        resetReservation,
        resetRange,
        previousYurt,
        setPreviousYurt,
      }}
    >
      {children}
    </ReservationContext.Provider>
  );
}

function useReservation() {
  const context = useContext(ReservationContext);
  if (context === undefined)
    throw new Error("context was used outside provider");
  return context;
}

export { ReservationProvider, useReservation };
