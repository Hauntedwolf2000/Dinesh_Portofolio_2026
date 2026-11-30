import { NextResponse } from "next/server";

export async function POST() {
  const res = NextResponse.json({ message: "Logged out" });
  res.cookies.delete("admin_token");
  res.cookies.delete("otp_pending");
  return res;
}
