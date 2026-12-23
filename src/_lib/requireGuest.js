import "server-only";
import { auth } from "./auth";
import { redirect } from "next/navigation";

export async function requireGuest() {
  const session = await auth();

  if (!session?.user?.guestId) {
    redirect("/login");
  }
  // console.log("Session user:", session.user);

  return session.user;
}
