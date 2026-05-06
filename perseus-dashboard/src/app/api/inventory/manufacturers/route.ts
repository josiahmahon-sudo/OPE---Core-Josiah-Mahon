import { NextResponse } from "next/server";
import { getPartsByManufacturer } from "@/lib/queries/inventory";

export function GET() {
  return NextResponse.json(getPartsByManufacturer());
}
