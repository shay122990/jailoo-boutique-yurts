import { eachDayOfInterval } from "date-fns";
import { supabase } from "./supabase";
import { supabaseAdmin } from "./supabaseAdmin";
import { notFound } from "next/navigation";
import countries from "world-countries";

/////////////
// GET

export async function getYurt(slug) {
  const { data, error } = await supabase
    .from("yurts")
    .select("*")
    .eq("slug", slug)
    .single();

  if (error) {
    console.error("Error fetching yurt:", error);
    notFound();
  }

  return data;
}

export async function getYurtById(id) {
  const { data, error } = await supabase
    .from("yurts")
    .select("capacity")
    .eq("id", id)
    .single();

  if (error) {
    console.error("Error fetching yurt:", error);
    throw new Error("Yurt could not be loaded");
  }

  return data;
}

export async function getYurtPrice(id) {
  const { data, error } = await supabase
    .from("yurts")
    .select("price, discount")
    .eq("id", id)
    .single();

  if (error) {
    console.error(error);
  }

  return data;
}

export async function getYurts() {
  const { data, error } = await supabase
    .from("yurts")
    .select("*")
    .order("name");

  if (error) {
    console.error("Could not fetch yurts:", error.message);
    throw new Error("Yurts could not be loaded");
  }

  return data;
}
// Guests are uniquely identified by their email address
export async function getGuest(email) {
  const { data, error } = await supabase
    .from("guests")
    .select("*")
    .eq("email", email)
    .maybeSingle(); // in possibility that this is the first ever created guest

  if (error) throw error;
  // No error here! We handle the possibility of no guest in the sign in callback
  return data;
}

export async function getBooking(id, guestId) {
  const { data, error } = await supabaseAdmin
    .from("bookings")
    .select(
      `
      *,
      yurts (
        name, slug
      ),
      experiences (
        title
      )
    `,
    )
    .eq("id", id)
    .eq("guestId", guestId)
    .maybeSingle();

  if (error) {
    console.error("Error fetching booking:", error);
    throw new Error("Booking could not get loaded");
  }

  return data;
}

export async function getBookings(guestId) {
  const { data, error } = await supabaseAdmin
    .from("bookings")
    .select(
      `
        *,
        yurts (
          name,
          image,
          image_blur
        ),
        experiences (
          id,
          title
        )
      `,
    )
    .eq("guestId", guestId)
    .order("startDate")
    .eq("isHidden", false);

  if (error) {
    console.error("Error fetching bookings:", error);
    throw new Error("Bookings could not get loaded");
  }

  return data;
}

export async function getLatestRefundAdjustment(bookingId) {
  const { data, error } = await supabaseAdmin
    .from("reservation_adjustments")
    .select("id, amount, status")
    .eq("bookingId", Number(bookingId))
    .eq("type", "refund")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    console.error("Refund adjustment fetch error:", error);
    throw new Error("Could not fetch refund status");
  }

  return data;
}

export async function getBookedDatesByYurtId(yurtId) {
  const today = new Date().toISOString().split("T")[0];
  const now = Date.now();

  const { data, error } = await supabaseAdmin
    .from("bookings")
    .select("startDate, endDate, status, holdExpiresAt")
    .eq("yurtId", yurtId)
    .gte("endDate", today)
    .in("status", ["confirmed", "unconfirmed"]);

  if (error) {
    console.error("Error fetching booked dates:", error);
    throw new Error("Bookings could not get loaded");
  }

  // Keep confirmed bookings and unexpired temporary holds.
  const activeBookings = data.filter((booking) => {
    if (booking.status === "confirmed") return true;

    return (
      booking.holdExpiresAt && new Date(booking.holdExpiresAt).getTime() > now
    );
  });

  // Generate booked dates, excluding checkout dates.
  const bookedDates = activeBookings
    .map((booking) =>
      eachDayOfInterval({
        start: new Date(`${booking.startDate.slice(0, 10)}T00:00:00`),
        end: new Date(`${booking.endDate.slice(0, 10)}T00:00:00`),
      }).slice(0, -1),
    )
    .flat();

  return bookedDates;
}

export async function getYurtSettings() {
  const { data, error } = await supabase
    .from("yurt_settings")
    .select("*")
    .single();

  if (error) {
    console.error("Could not fetch yurt settings:", error);
    throw new Error("Yurt settings could not be loaded");
  }

  return data;
}

export async function getCountries() {
  return countries
    .map((country) => ({
      name: country.name.common,
      flag: country.flag,
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

/////////////
// CREATE

export async function createGuest(newGuest) {
  const { data, error } = await supabase.from("guests").insert([newGuest]);

  if (error) {
    console.error(error);
    throw new Error("Guest could not be created");
  }

  return data;
}

export async function createBooking(newBooking) {
  const { data, error } = await supabase
    .from("bookings")
    .insert([newBooking])
    // So that the newly created object gets returned!
    .select()
    .single();

  if (error) {
    console.error(error);
    throw new Error("Booking could not be created");
  }

  return data;
}

/////////////
// UPDATE

// The updatedFields is an object which should ONLY contain the updated data
export async function updateGuest(id, updatedFields) {
  const { data, error } = await supabase
    .from("guests")
    .update(updatedFields)
    .eq("id", id)
    .select()
    .single();

  if (error) {
    console.error(error);
    throw new Error("Guest could not be updated");
  }
  return data;
}

// GET EXPERIENCES
export async function getExperiences() {
  const { data, error } = await supabase
    .from("experiences")
    .select("*")
    .order("id");

  if (error) {
    console.error("Could not fetch experiences:", error.message);
    throw new Error("Experiences could not be loaded");
  }

  return data;
}
