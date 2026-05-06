import { NextResponse } from "next/server";
import { getTopParts } from "@/lib/queries/inventory";

export function GET() {
  const parts = getTopParts(100);
  return NextResponse.json(parts);
}
