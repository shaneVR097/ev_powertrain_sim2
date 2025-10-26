
// Fix: Add CarType enum for vehicle behavior logic
export enum CarType {
    Sedan = 'Sedan',
    SUV = 'SUV',
    Pickup = 'Pickup',
    Truck = 'Truck',
    Special = 'Special',
}

export enum EVType {
    EScooter = 'E-Scooter',
    ThreeWCargo = '3W-Cargo',
    ThreeWPassenger = '3W-Passenger',
    CompactEV = 'Compact-EV',
    SubCompactEVSUV = 'Sub-compact EV SUV',
    EVHatchback = 'EV Hatchback',
    SubCompactEVSedan = 'Sub-compact EV Sedan',
    LightCommercialEV = 'Light Commercial Vehicle EV',
    HeavyCommercialEV = 'Heavy Commercial Vehicle EV',
}

export const EV_SUBTYPES: Record<EVType, string[]> = {
    [EVType.EScooter]: ['Standard Range', 'Long Range'],
    [EVType.ThreeWCargo]: ['Light Duty', 'Heavy Duty'],
    [EVType.ThreeWPassenger]: ['City', 'Touring'],
    [EVType.CompactEV]: ['Basic', 'Premium'],
    [EVType.SubCompactEVSUV]: ['Standard', 'AWD'],
    [EVType.EVHatchback]: ['City', 'Long Range'],
    [EVType.SubCompactEVSedan]: ['Standard', 'Performance'],
    [EVType.LightCommercialEV]: ['500kg Payload', '1000kg Payload'],
    [EVType.HeavyCommercialEV]: ['Short Haul', 'Long Haul'],
};


export enum Powertrain {
    EV = 'EV',
    // Fix: Expand Powertrain enum for vehicle behavior logic
    ICE = 'ICE',
    Hybrid = 'Hybrid',
    FCEV = 'FCEV',
    CNG = 'CNG',
    LPG = 'LPG',
    FlexFuel = 'FlexFuel',
}

export enum VoltageSystem {
    '48V' = '48V',
    '72V' = '72V',
    '400V' = '400V',
}

export interface VehicleConfig {
    evType: EVType;
    // Fix: Add optional carType for vehicle behavior logic
    carType?: CarType;
    subType: string;
    // Fix: Widen powertrain type to support more than just EV
    powertrain: Powertrain;
    voltageSystem: VoltageSystem;
}

export interface BatteryParameters {
    capacityWh: number;
    nominalVoltage: number;
    internalResistanceOhms: number;
    massKg: number;
    specificHeatCapacity: number; // J/(kg*C)
}

export enum TimeOfDay {
    Day = 'Day',
    Dusk = 'Dusk',
    Night = 'Night',
}

export enum Weather {
    Sunny = 'Sunny',
    Cloudy = 'Cloudy',
    Rainy = 'Rainy',
    Snowy = 'Snowy',
}

export enum Region {
    City = 'City',
    Suburban = 'Suburban',
    Highway = 'Highway',
}

export enum TrafficDensity {
    Light = 'Light',
    Medium = 'Medium',
    Heavy = 'Heavy',
}

export enum RoadCondition {
    Dry = 'Dry',
    Wet = 'Wet',
    Icy = 'Icy',
}

export enum Terrain {
    Smooth = 'Smooth',
    SemiSmooth = 'Semi-smooth',
    Rough = 'Rough',
    Hilly = 'Hilly',
}

export interface Scenario {
    timeOfDay: TimeOfDay;
    weather: Weather;
    region: Region;
    traffic: TrafficDensity;
    roadCondition: RoadCondition;
    outsideTemp: number; // Celsius
    terrain: Terrain;
}

export enum SimulationState {
    Stopped = 'STOPPED',
    Running = 'RUNNING',
    Paused = 'PAUSED',
}

export enum CarAction {
    Idle = 'Idle',
    Accelerating = 'Accelerating',
    Braking = 'Braking',
    Cruising = 'Cruising',
    Turning = 'Turning',
}

export enum DrivingStyle {
    Eco = 'Eco',
    Comfort = 'Comfort',
    Normal = 'Normal',
    Sport = 'Sport',
    Aggressive = 'Aggressive',
}

export enum DrivingCycle {
    Freestyle = 'Freestyle',
    IDC = 'IDC (Indian Driving Cycle)',
    WLTC_Class1 = 'WLTC (Class 1)',
}

export interface CarState {
    speed: number;
    action: CarAction;
    hvacOn: boolean;
    lightsOn: boolean;
    wipersOn: boolean;
    seatHeatersOn: boolean;
    isIgnitionCycle: boolean;
}

export interface SystemMetrics {
    batteryCharge: number; // Percentage (SoC)
    batterySoh: number; // Percentage (State of Health)
    batteryVoltage: number; // Volts
    batteryCurrent: number; // Amperes
    systemTemp: number; // Celsius
    totalPowerDraw: number; // Watts
    availablePower: number; // Watts
    thermalLoadPercent: number;
    regenEfficiencyPercent: number;
}

// Updated based on exhaustive EV component list
export type SubSystemName =
  // Drivetrain & Propulsion
  | 'tractionMotor' | 'inverter' | 'dcdcConverter' | 'gearbox'
  // Energy Storage & Battery Management
  | 'bms' | 'batteryThermal' | 'pdu' | 'precharge' | 'onboardCharger'
  // Thermal Management & HVAC
  | 'hvacCompressor' | 'ptcHeater' | 'coolantPumps' | 'coolingFans' | 'hvacBlower' | 'batteryHeater'
  // Vehicle Control & Computing
  | 'vcu' | 'bcm' | 'gateway'
  // ADAS
  | 'adasController' | 'radar' | 'cameras'
  // Infotainment & HMI
  | 'infotainment' | 'cluster' | 'audio' | 'ambientLighting'
  // Auxiliary & Body Electrical
  | 'wipers' | 'seatHeaters' | 'hvacActuators'
  // Lighting
  | 'lights'
  // Chassis
  | 'eps' | 'absModule' | 'suspension'
  // Legacy/Unused
  | 'mcu' | 'airbags' | 'fogLights' | 'daytimeRunningLights'
  | 'domeLight' | 'windowMotors' | 'speakers'
  | 'fuelPump' | 'starterMotor' | 'ecu'
  | 'headlights' | 'tailLights' | 'brakeLights' | 'powerSteering';


export type PowerDistribution = Record<SubSystemName, number>;

export interface Alert {
    id: string;
    subsystem: SubSystemName | 'system';
    message: string;
    timestamp: number;
}

export interface HistoryEntry {
    timestamp: number;
    totalPowerDraw: number;
    batteryCharge: number;
    speed: number;
    targetSpeed: number;
}

// Updated categories based on exhaustive EV component list
export type SubSystemCategory =
  | 'Drivetrain'
  | 'BatterySystem'
  | 'Thermal'
  | 'Control'
  | 'ADAS'
  | 'Infotainment'
  | 'Body'
  | 'Chassis'
  | 'Lighting';

export interface SubSystemConfig {
    id: SubSystemName;
    name: string;
    category: SubSystemCategory;
    voltage: 'HV' | 'LV';
    priority: number;
    basePower: number;
    maxPower: number;
    isConstant: boolean;
}

export interface SimulationSnapshot {
    elapsedTime: number; // in seconds
    carState: CarState;
    systemMetrics: SystemMetrics;
    scenario: Scenario;
}

export interface SimulationSummary {
    duration: number; // seconds
    avgPowerDraw: number;
    peakPowerDraw: number;
    overloadEvents: number;
    tempWarnings: number;
    finalBattery: number;
    vehicleConfig: VehicleConfig;
    scenario: Scenario;
    history: HistoryEntry[];
    powerTotals: Record<SubSystemName, number>;
}
