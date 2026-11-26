import { redirect } from "next/navigation";
import { getMember, homeFor } from "@/lib/auth";

// Every view depends on the signed-in user, so render per request.
export const instant = false;

export default async function Home() {
  const { member } = await getMember();
  redirect(homeFor(member.role));
}
