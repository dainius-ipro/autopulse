import { NextRequest, NextResponse } from "next/server";
import { getVinCache, putVinCache } from "@/lib/dynamo";
import { validateVIN } from "@/lib/wmi";
import { decodeVin, isFreshCachedDecode } from "@/lib/vin-decoder";

async function decodeWithCache(vin: string): Promise<Record<string, any>> {
  vin = vin.replace(/[\s\-]/g, "").toUpperCase();
  var validation = validateVIN(vin);

  if (!validation.valid && vin.length !== 17) {
    return { vin: vin, error: validation.error, validation: validation };
  }

  var cached = await getVinCache(vin);
  if (isFreshCachedDecode(cached)) {
    return { ...cached, source: cached.source || "cache", cached: true, cache_status: "hit" };
  }

  var result = await decodeVin(vin);
  result.cached = false;
  if (cached) result.cache_status = "stale_ignored";

  if (result.make) {
    putVinCache(result).catch(function() {});
  }

  return result;
}

async function decodeInBatches(vins: string[], concurrency: number): Promise<Record<string, any>[]> {
  var results: Record<string, any>[] = [];
  var index = 0;

  async function worker() {
    while (index < vins.length) {
      var current = index;
      index++;
      results[current] = await decodeWithCache(vins[current]);
    }
  }

  var workers = [];
  var count = Math.min(concurrency, vins.length);
  for (var i = 0; i < count; i++) {
    workers.push(worker());
  }
  await Promise.all(workers);
  return results;
}

export async function POST(request: NextRequest) {
  try {
    var body = await request.json();
    var vins: string[] = body.vins || [];

    if (!Array.isArray(vins) || vins.length === 0) {
      return NextResponse.json({ error: "Provide { vins: [\"VIN1\", \"VIN2\", ...] }" }, { status: 400 });
    }
    if (vins.length > 50) {
      return NextResponse.json({ error: "Maximum 50 VINs per batch" }, { status: 400 });
    }

    var results = await decodeInBatches(vins, 5);

    return NextResponse.json({
      count: results.length,
      cached: results.filter(function(r) { return r.cached; }).length,
      decoded: results.filter(function(r) { return !r.cached && !r.error; }).length,
      failed: results.filter(function(r) { return r.error; }).length,
      results: results,
    });
  } catch (e) {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }
}
