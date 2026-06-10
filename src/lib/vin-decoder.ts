import { decodeWMI, validateVIN } from "./wmi";
import { manufacturerDecode } from "./manufacturer-decoders";
import { decodeVIN_NHTSA, isCleanNHTSAError } from "./nhtsa";
import { enrichFromRDW } from "./rdw-enrich";

export var DECODER_VERSION = "2026-06-10.1";

function hasValue(value: unknown): boolean {
  return value !== null && value !== undefined && value !== "";
}

function mergeResults(base: Record<string, any>, overlay: Record<string, any>, overwrite?: boolean): Record<string, any> {
  for (var key in overlay) {
    if (!hasValue(overlay[key])) continue;
    if (overwrite || !hasValue(base[key])) {
      base[key] = overlay[key];
    }
  }
  return base;
}

function addSource(sources: string[], source: string) {
  if (!sources.includes(source)) sources.push(source);
}

function firstNonEmpty(values: Array<string | null | undefined>): string | null {
  for (var i = 0; i < values.length; i++) {
    if (hasValue(values[i])) return values[i] || null;
  }
  return null;
}

function calculateConfidence(result: Record<string, any>): number {
  var fields = [
    "make", "model", "year", "trim", "body", "engine", "displacement",
    "cylinders", "fuel", "transmission", "drive", "doors", "plant_country",
    "plant_city", "manufacturer", "vehicle_type", "series", "gvwr",
    "horsepower", "seat_belts",
  ];

  var filled = 0;
  for (var i = 0; i < fields.length; i++) {
    if (hasValue(result[fields[i]])) filled++;
  }

  var confidence = Math.round((filled / fields.length) * 100);
  if (result.nhtsa_error_code && !isCleanNHTSAError(result.nhtsa_error_code)) {
    confidence = Math.min(confidence, 70);
  }
  if (!result.model) {
    confidence = Math.min(confidence, result.make ? 55 : 25);
  }
  return confidence;
}

export function isFreshCachedDecode(cached: Record<string, any> | null | undefined): boolean {
  return Boolean(cached && cached.decoder_version === DECODER_VERSION && cached.vin && cached.make);
}

export async function decodeVin(vin: string): Promise<Record<string, any>> {
  vin = vin.replace(/[\s\-]/g, "").toUpperCase();

  var validation = validateVIN(vin);
  var sources: string[] = [];
  var result: Record<string, any> = { vin: vin };

  var wmiResult = decodeWMI(vin);
  mergeResults(result, {
    wmi: wmiResult.wmi,
    matched_wmi: wmiResult.matched_wmi,
    make: wmiResult.make,
    country: wmiResult.country,
    vehicle_category: wmiResult.type,
    year: wmiResult.year,
  });
  if (wmiResult.make) addSource(sources, "wmi");
  else if (wmiResult.country) addSource(sources, "country_prefix");

  var nhtsa = await decodeVIN_NHTSA(vin);
  if (nhtsa) {
    mergeResults(result, {
      make: nhtsa.make,
      make_id: nhtsa.make_id,
      model: nhtsa.model,
      model_id: nhtsa.model_id,
      year: nhtsa.year,
      trim: firstNonEmpty([nhtsa.trim, nhtsa.trim2]),
      body: nhtsa.body,
      engine: nhtsa.engine,
      displacement: nhtsa.displacement ? nhtsa.displacement + "L" : null,
      displacement_cc: nhtsa.displacement_cc,
      displacement_ci: nhtsa.displacement_ci,
      cylinders: nhtsa.cylinders,
      fuel: nhtsa.fuel,
      fuel_secondary: nhtsa.fuel_secondary,
      transmission: nhtsa.transmission,
      transmission_speeds: nhtsa.transmission_speeds,
      drive: nhtsa.drive,
      doors: nhtsa.doors,
      plant_country: nhtsa.plant_country,
      plant_city: nhtsa.plant_city,
      plant_state: nhtsa.plant_state,
      plant_company: nhtsa.plant_company,
      manufacturer: nhtsa.manufacturer,
      manufacturer_id: nhtsa.manufacturer_id,
      vehicle_type: nhtsa.vehicle_type,
      horsepower: nhtsa.horsepower,
      engine_kw: nhtsa.engine_kw,
      engine_configuration: nhtsa.engine_configuration,
      engine_manufacturer: nhtsa.engine_manufacturer,
      valve_train: nhtsa.valve_train,
      series: firstNonEmpty([nhtsa.series, nhtsa.series2]),
      gvwr: nhtsa.gvwr,
      gvwr_to: nhtsa.gvwr_to,
      steering: nhtsa.steering,
      tpms: nhtsa.tpms,
      seat_belts: nhtsa.seat_belts,
      seats: nhtsa.seats,
      seat_rows: nhtsa.seat_rows,
      airbags_front: nhtsa.airbags_front,
      airbags_side: nhtsa.airbags_side,
      airbags_curtain: nhtsa.airbags_curtain,
      airbags_knee: nhtsa.airbags_knee,
      abs: nhtsa.abs,
      esc: nhtsa.esc,
      traction_control: nhtsa.traction_control,
      turbo: nhtsa.turbo,
      wheels: nhtsa.wheels,
      wheel_size_front: nhtsa.wheel_size_front,
      wheel_size_rear: nhtsa.wheel_size_rear,
      wheelbase_short: nhtsa.wheelbase_short,
      wheelbase_long: nhtsa.wheelbase_long,
      curb_weight_lb: nhtsa.curb_weight_lb,
      vehicle_descriptor: nhtsa.vehicle_descriptor,
    }, true);

    result.raw_fields = nhtsa.raw_fields || 0;
    result.nhtsa_error_code = nhtsa.error_code;
    result.nhtsa_error_text = nhtsa.error_text;
    result.nhtsa_additional_error_text = nhtsa.additional_error_text;
    result.suggested_vin = nhtsa.suggested_vin;
    result.possible_values = nhtsa.possible_values;
    result.nhtsa_extra = nhtsa.nhtsa_extra;
    addSource(sources, isCleanNHTSAError(nhtsa.error_code) ? "nhtsa" : "nhtsa_partial");
  }

  var mfrDecode = manufacturerDecode(vin);
  if (mfrDecode) {
    mergeResults(result, {
      model: mfrDecode.model,
      body: mfrDecode.body,
      engine: mfrDecode.engine,
      year: mfrDecode.year,
      plant_city: mfrDecode.plant,
      series: mfrDecode.series,
      transmission: mfrDecode.transmission,
    });
    if (mfrDecode.extra) {
      for (var ek in mfrDecode.extra) {
        if (!hasValue(result[ek])) result[ek] = mfrDecode.extra[ek];
      }
    }
    addSource(sources, "manufacturer_decode");
  }

  if (process.env.ENABLE_RDW_ENRICH === "true" && (!result.displacement || !result.fuel || !result.engine_power_hp)) {
    var rdw = await enrichFromRDW(vin);
    if (rdw) {
      mergeResults(result, {
        model: rdw.model,
        variant: rdw.variant,
        version: rdw.version,
        body: rdw.body,
        fuel: rdw.fuel,
        displacement: rdw.engine_displacement ? rdw.engine_displacement + "cc" : null,
        engine_power_kw: rdw.engine_power_kw,
        engine_power_hp: rdw.engine_power_hp,
        weight_kg: rdw.weight_kg,
        seats: rdw.seats,
        type_approval: rdw.type_approval,
      });
      if (rdw.year && !result.year) result.year = rdw.year;
      addSource(sources, "rdw_nl");
    }
  }

  result.source = sources.join(" + ");
  result.sources_used = sources.length;
  result.decoded_at = new Date().toISOString();
  result.validation = validation;
  result.decoder_version = DECODER_VERSION;
  result.confidence = calculateConfidence(result);

  return result;
}
