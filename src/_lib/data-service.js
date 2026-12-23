import "server-only";
import { eachDayOfInterval } from "date-fns";
import { supabase } from "./supabase";
import { supabaseAdmin } from "./supabaseAdmin";
import { notFound } from "next/navigation";
import countries from "world-countries";

// ========================================
// SHARED HELPERS
// ========================================

function handleDatabaseError(error, message) {
  if (!error) return;

  console.error(message, error);
  throw new Error(message);
}

// ========================================
// YURTS
// ========================================

export async function getYurt(slug) {
  const { data, error } = await supabase
    .from("yurts")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();

  handleDatabaseError(error, "Yurt could not be loaded");

  if (!data) notFound();

  return data;
}

export async function getYurtById(id) {
  const { data, error } = await supabase
    .from("yurts")
    .select("capacity")
    .eq("id", id)
    .maybeSingle();

  handleDatabaseError(error, "Yurt could not be loaded");

  return data;
}

export async function getYurtPrice(id) {
  const { data, error } = await supabase
    .from("yurts")
    .select("price, discount, capacity")
    .eq("id", id)
    .maybeSingle();

  handleDatabaseError(error, "Yurt pricing could not be loaded");

  return data;
}

export async function getYurts() {
  const { data, error } = await supabase
    .from("yurts")
    .select("*")
    .order("name");

  handleDatabaseError(error, "Yurts could not be loaded");

  return data;
}

// ========================================
// GUESTS
// ========================================

export async function getGuest(email) {
  const { data, error } = await supabase
    .from("guests")
    .select("*")
    .eq("email", email)
    .maybeSingle();

  if (error) throw error;

  return data;
}

export async function createGuest(newGuest) {
  const { data, error } = await supabase
    .from("guests")
    .insert([newGuest])
    .select()
    .single();

  handleDatabaseError(error, "Guest could not be created");

  return data;
}

export async function updateGuest(id, updatedFields) {
  const { data, error } = await supabase
    .from("guests")
    .update(updatedFields)
    .eq("id", id)
    .select()
    .single();

  handleDatabaseError(error, "Guest could not be updated");

  return data;
}

// ========================================
// BOOKINGS
// ========================================

export async function getBooking(id, guestId) {
  const { data, error } = await supabaseAdmin
    .from("bookings")
    .select(
      `
      *,
      yurts (
        name,
        slug
      ),
      experiences (
        title
      )
    `,
    )
    .eq("id", id)
    .eq("guestId", guestId)
    .maybeSingle();

  handleDatabaseError(error, "Booking could not be loaded");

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
    .eq("isHidden", false)
    .order("startDate");

  handleDatabaseError(error, "Bookings could not be loaded");

  return data;
}

// ========================================
// BOOKING AVAILABILITY
// ========================================

export async function getBookedDatesByYurtId(yurtId) {
  const today = new Date().toISOString().slice(0, 10);
  const now = Date.now();

  const { data, error } = await supabaseAdmin
    .from("bookings")
    .select("startDate, endDate, status, holdExpiresAt")
    .eq("yurtId", yurtId)
    .gte("endDate", today)
    .in("status", ["confirmed", "unconfirmed"]);

  handleDatabaseError(error, "Bookings could not be loaded");

  // Confirmed bookings and active temporary holds block dates.
  const activeBookings = data.filter((booking) => {
    if (booking.status === "confirmed") return true;

    return (
      booking.holdExpiresAt && new Date(booking.holdExpiresAt).getTime() > now
    );
  });

  // Checkout dates remain available.
  return activeBookings.flatMap((booking) => {
    return eachDayOfInterval({
      start: new Date(`${booking.startDate.slice(0, 10)}T00:00:00`),
      end: new Date(`${booking.endDate.slice(0, 10)}T00:00:00`),
    }).slice(0, -1);
  });
}

// ========================================
// RESERVATION ADJUSTMENTS
// ========================================

export async function getLatestRefundAdjustment(bookingId) {
  const { data, error } = await supabaseAdmin
    .from("reservation_adjustments")
    .select("id, amount, status")
    .eq("bookingId", Number(bookingId))
    .eq("type", "refund")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  handleDatabaseError(error, "Could not fetch refund status");

  return data;
}

// ========================================
// SETTINGS
// ========================================

export async function getYurtSettings() {
  const { data, error } = await supabase
    .from("yurt_settings")
    .select("*")
    .single();

  handleDatabaseError(error, "Yurt settings could not be loaded");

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

// ========================================
// EXPERIENCES
// ========================================

export async function getExperiences() {
  const { data, error } = await supabase
    .from("experiences")
    .select("*")
    .order("id");

  handleDatabaseError(error, "Experiences could not be loaded");

  return data;
}
