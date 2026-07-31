import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";

export async function POST(request: NextRequest) {
  const password = process.env.ACCESS_PASSWORD;
  if (!password) {
    return new NextResponse("No password configured", { status: 500 });
  }

  let body: { password?: string };
  try {
    body = await request.json();
  } catch {
    return new NextResponse("Invalid JSON", { status: 400 });
  }

  if (body.password !== password) {
    return new NextResponse("Invalid password", { status: 401 });
  }

  const randomPart = crypto.randomBytes(32).toString("hex");
  const signature = crypto
    .createHmac("sha256", password)
    .update(randomPart)
    .digest("hex");
  const token = `${randomPart}.${signature}`;

  return NextResponse.json({ token });
}
