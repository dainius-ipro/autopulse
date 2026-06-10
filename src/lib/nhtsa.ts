// NHTSA vPIC API client - free, no API key needed.
// DecodeVinValues returns a wide flat object; this client keeps the useful
// decoded fields and also exposes all non-empty official values in nhtsa_extra.
var NHTSA_BASE = "https://vpic.nhtsa.dot.gov/api/vehicles";

export interface NHTSAResult {
  make: string | null;
  make_id: string | null;
  model: string | null;
  model_id: string | null;
  year: number | null;
  trim: string | null;
  trim2: string | null;
  body: string | null;
  engine: string | null;
  displacement: string | null;
  displacement_cc: string | null;
  displacement_ci: string | null;
  cylinders: string | null;
  fuel: string | null;
  fuel_secondary: string | null;
  transmission: string | null;
  transmission_speeds: string | null;
  drive: string | null;
  doors: string | null;
  plant_country: string | null;
  plant_city: string | null;
  plant_state: string | null;
  plant_company: string | null;
  manufacturer: string | null;
  manufacturer_id: string | null;
  vehicle_type: string | null;
  gvwr: string | null;
  gvwr_to: string | null;
  error_code: string | null;
  error_text: string | null;
  additional_error_text: string | null;
  suggested_vin: string | null;
  possible_values: string | null;
  horsepower: string | null;
  engine_kw: string | null;
  engine_configuration: string | null;
  engine_manufacturer: string | null;
  valve_train: string | null;
  series: string | null;
  series2: string | null;
  steering: string | null;
  tpms: string | null;
  seat_belts: string | null;
  seats: string | null;
  seat_rows: string | null;
  airbags_front: string | null;
  airbags_side: string | null;
  airbags_curtain: string | null;
  airbags_knee: string | null;
  abs: string | null;
  esc: string | null;
  traction_control: string | null;
  turbo: string | null;
  wheels: string | null;
  wheel_size_front: string | null;
  wheel_size_rear: string | null;
  wheelbase_short: string | null;
  wheelbase_long: string | null;
  curb_weight_lb: string | null;
  vehicle_descriptor: string | null;
  raw_fields: number;
  raw: Record<string, string>;
  nhtsa_extra: Record<string, string>;
  source: "nhtsa" | "nhtsa_partial";
}

var FIELD_MAP: Record<string, string> = {
  ABS: "abs",
  AdaptiveCruiseControl: "adaptive_cruise_control",
  AdaptiveDrivingBeam: "adaptive_driving_beam",
  AdaptiveHeadlights: "adaptive_headlights",
  AdditionalErrorText: "additional_error_text",
  AirBagLocCurtain: "airbags_curtain",
  AirBagLocFront: "airbags_front",
  AirBagLocKnee: "airbags_knee",
  AirBagLocSeatCushion: "airbags_seat_cushion",
  AirBagLocSide: "airbags_side",
  AutoReverseSystem: "auto_reverse_system",
  AxleConfiguration: "axle_configuration",
  Axles: "axles",
  BasePrice: "base_price",
  BatteryA: "battery_a",
  BatteryKWh: "battery_kwh",
  BatteryType: "battery_type",
  BatteryV: "battery_v",
  BedLengthIN: "bed_length_in",
  BlindSpotMon: "blind_spot_monitoring",
  BodyCabType: "cab_type",
  BodyClass: "body",
  BrakeSystemDesc: "brake_system_desc",
  BrakeSystemType: "brake_system",
  CIB: "crash_imminent_braking",
  ChargerLevel: "charger_level",
  ChargerPowerKW: "charger_power_kw",
  CoolingType: "cooling_type",
  CurbWeightLB: "curb_weight_lb",
  DaytimeRunningLight: "daytime_running_light",
  DestinationMarket: "destination_market",
  DisplacementCC: "displacement_cc",
  DisplacementCI: "displacement_ci",
  DisplacementL: "displacement",
  Doors: "doors",
  DriveType: "drive",
  DynamicBrakeSupport: "dynamic_brake_support",
  EDR: "event_data_recorder",
  ESC: "esc",
  EVDriveUnit: "ev_drive_unit",
  ElectrificationLevel: "electrification_level",
  EngineConfiguration: "engine_configuration",
  EngineCylinders: "cylinders",
  EngineHP: "horsepower",
  EngineKW: "engine_kw",
  EngineManufacturer: "engine_manufacturer",
  EngineModel: "engine",
  ErrorCode: "error_code",
  ErrorText: "error_text",
  ForwardCollisionWarning: "forward_collision_warning",
  FuelInjectionType: "fuel_injection",
  FuelTypePrimary: "fuel",
  FuelTypeSecondary: "fuel_secondary",
  GCWR: "gcwr",
  GCWR_to: "gcwr_to",
  GVWR: "gvwr",
  GVWR_to: "gvwr_to",
  LaneDepartureWarning: "lane_departure_warning",
  LaneKeepSystem: "lane_keep_assist",
  Make: "make",
  MakeID: "make_id",
  Manufacturer: "manufacturer",
  ManufacturerId: "manufacturer_id",
  Model: "model",
  ModelID: "model_id",
  ModelYear: "year",
  Note: "note",
  OtherEngineInfo: "other_engine_info",
  OtherRestraintSystemInfo: "other_restraint_info",
  ParkAssist: "park_assist",
  PedestrianAutomaticEmergencyBraking: "pedestrian_aeb",
  PlantCity: "plant_city",
  PlantCompanyName: "plant_company",
  PlantCountry: "plant_country",
  PlantState: "plant_state",
  PossibleValues: "possible_values",
  Pretensioner: "pretensioner",
  RearCrossTrafficAlert: "rear_cross_traffic_alert",
  RearVisibilitySystem: "rear_visibility_system",
  SAEAutomationLevel: "sae_automation_level",
  SeatBeltsAll: "seat_belts",
  SeatRows: "seat_rows",
  Seats: "seats",
  Series: "series",
  Series2: "series2",
  SteeringLocation: "steering",
  SuggestedVIN: "suggested_vin",
  TPMS: "tpms",
  TopSpeedMPH: "top_speed_mph",
  TrackWidth: "track_width",
  TractionControl: "traction_control",
  TransmissionSpeeds: "transmission_speeds",
  TransmissionStyle: "transmission",
  Trim: "trim",
  Trim2: "trim2",
  Turbo: "turbo",
  VIN: "vin",
  ValveTrainDesign: "valve_train",
  VehicleDescriptor: "vehicle_descriptor",
  VehicleType: "vehicle_type",
  WheelBaseLong: "wheelbase_long",
  WheelBaseShort: "wheelbase_short",
  WheelBaseType: "wheelbase_type",
  WheelSizeFront: "wheel_size_front",
  WheelSizeRear: "wheel_size_rear",
  Wheels: "wheels",
  Windows: "windows",
};

var NUMBER_FIELDS: Record<string, boolean> = {
  year: true,
};

function cleanValue(value: unknown, keepNotApplicable?: boolean): string | null {
  if (value === null || value === undefined) return null;
  var text = String(value).trim();
  if (!text) return null;
  if (!keepNotApplicable && text === "Not Applicable") return null;
  return text;
}

function parseMappedValue(key: string, value: string): string | number {
  if (NUMBER_FIELDS[key]) {
    var n = parseInt(value, 10);
    return Number.isFinite(n) ? n : value;
  }
  return value;
}

function isUsefulRawField(key: string, value: unknown): string | null {
  var text = cleanValue(value, false);
  if (!text) return null;
  if (key.endsWith("_to") && !text) return null;
  return text;
}

export function isCleanNHTSAError(errorCode: string | null | undefined): boolean {
  return errorCode === "0";
}

export async function decodeVIN_NHTSA(vin: string): Promise<NHTSAResult | null> {
  try {
    var url = NHTSA_BASE + "/DecodeVinValues/" + vin + "?format=json";
    var res = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) return null;

    var data = await res.json();
    if (!data.Results || data.Results.length === 0) return null;

    var r = data.Results[0];
    var result: any = { raw: {}, nhtsa_extra: {} };

    for (var nhtsaKey in FIELD_MAP) {
      var ourKey = FIELD_MAP[nhtsaKey];
      var cleaned = cleanValue(r[nhtsaKey], false);
      result[ourKey] = cleaned ? parseMappedValue(ourKey, cleaned) : null;
    }

    for (var key in r) {
      var useful = isUsefulRawField(key, r[key]);
      if (!useful) continue;

      result.raw[key] = useful;
      var mappedKey = FIELD_MAP[key] || key;
      result.nhtsa_extra[mappedKey] = useful;
    }

    result.raw_fields = Object.keys(result.raw).length;
    result.source = isCleanNHTSAError(result.error_code) ? "nhtsa" : "nhtsa_partial";

    if (result.make || result.model || result.year || result.raw_fields > 0) {
      return result as NHTSAResult;
    }
    return null;
  } catch (e) {
    console.error("NHTSA API error:", e);
    return null;
  }
}
