import { NextRequest, NextResponse } from "next/server";
import { getVinCache, putVinCache } from "@/lib/dynamo";
import { validateVIN } from "@/lib/wmi";
import { decodeVin, isFreshCachedDecode } from "@/lib/vin-decoder";

export async function GET(request: NextRequest, { params }: { params: Promise<{ vin: string }> }) {
  var { vin } = await params;
  vin = vin.replace(/[\s\-]/g, "").toUpperCase();

  var validation = validateVIN(vin);
  if (!validation.valid && vin.length !== 17) {
    return NextResponse.json({ error: validation.error, vin: vin }, { status: 400 });
  }

  var cached = await getVinCache(vin);
  if (isFreshCachedDecode(cached)) {
    return NextResponse.json({ ...cached, source: cached.source || "cache", cached: true, cache_status: "hit" });
  }

  var result = await decodeVin(vin);
  result.cached = false;
  if (cached) {
    result.cache_status = "stale_ignored";
  }

  if (result.make) {
    putVinCache(result).catch(function(e) { console.error("[Cache] write failed:", e); });
  }

  return NextResponse.json(result);
}
