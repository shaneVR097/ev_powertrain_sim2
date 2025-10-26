
import type { SubSystemConfig, PowerDistribution, VehicleConfig, BatteryParameters } from './types';
import { EVType } from './types';

// Exhaustive list based on user-provided EV architecture
export const SUBSYSTEMS: SubSystemConfig[] = [
    // === HIGH VOLTAGE (HV) COMPONENTS ===

    // Drivetrain & Propulsion
    { id: 'inverter', name: 'Inverter/MCU', category: 'Drivetrain', voltage: 'HV', priority: 5, basePower: 50, maxPower: 500, isConstant: true },
    { id: 'tractionMotor', name: 'Traction Motor', category: 'Drivetrain', voltage: 'HV', priority: 5, basePower: 0, maxPower: 250000, isConstant: false },
    { id: 'dcdcConverter', name: 'DC/DC Converter', category: 'Drivetrain', voltage: 'HV', priority: 4, basePower: 0, maxPower: 3000, isConstant: false },
    
    // Energy Storage & Battery Management
    { id: 'batteryThermal', name: 'Battery Cooling', category: 'BatterySystem', voltage: 'HV', priority: 4, basePower: 0, maxPower: 2500, isConstant: false },
    { id: 'onboardCharger', name: 'Onboard Charger', category: 'BatterySystem', voltage: 'HV', priority: 1, basePower: 0, maxPower: 11000, isConstant: false },
    { id: 'precharge', name: 'Pre-charge/Fuses', category: 'BatterySystem', voltage: 'HV', priority: 5, basePower: 10, maxPower: 10, isConstant: true },
    
    // Thermal Management & HVAC
    { id: 'hvacCompressor', name: 'A/C Compressor', category: 'Thermal', voltage: 'HV', priority: 1, basePower: 0, maxPower: 5000, isConstant: false },
    { id: 'ptcHeater', name: 'PTC Heater', category: 'Thermal', voltage: 'HV', priority: 1, basePower: 0, maxPower: 7000, isConstant: false },
    { id: 'batteryHeater', name: 'Battery Heater', category: 'Thermal', voltage: 'HV', priority: 3, basePower: 0, maxPower: 1500, isConstant: false },


    // === LOW VOLTAGE (LV) COMPONENTS (supplied by DC/DC) ===
    
    // Drivetrain
    { id: 'gearbox', name: 'Gearbox/E-Axle', category: 'Drivetrain', voltage: 'LV', priority: 3, basePower: 20, maxPower: 100, isConstant: false },
    
    // Energy Storage & Battery Management
    { id: 'bms', name: 'BMS', category: 'BatterySystem', voltage: 'LV', priority: 5, basePower: 20, maxPower: 50, isConstant: true },
    { id: 'pdu', name: 'PDU/Contactors', category: 'BatterySystem', voltage: 'LV', priority: 5, basePower: 15, maxPower: 50, isConstant: true },

    // Thermal Management & HVAC
    { id: 'coolantPumps', name: 'Coolant Pumps', category: 'Thermal', voltage: 'LV', priority: 3, basePower: 0, maxPower: 300, isConstant: false },
    { id: 'coolingFans', name: 'Cooling Fans', category: 'Thermal', voltage: 'LV', priority: 3, basePower: 0, maxPower: 400, isConstant: false },
    { id: 'hvacBlower', name: 'HVAC Blower', category: 'Thermal', voltage: 'LV', priority: 2, basePower: 0, maxPower: 300, isConstant: false },

    // Vehicle Control & Computing
    { id: 'vcu', name: 'VCU', category: 'Control', voltage: 'LV', priority: 5, basePower: 25, maxPower: 50, isConstant: true },
    { id: 'bcm', name: 'Body Control', category: 'Control', voltage: 'LV', priority: 4, basePower: 15, maxPower: 30, isConstant: true },
    { id: 'gateway', name: 'Gateway ECU', category: 'Control', voltage: 'LV', priority: 5, basePower: 10, maxPower: 20, isConstant: true },

    
    // ADAS
    { id: 'adasController', name: 'ADAS Controller', category: 'ADAS', voltage: 'LV', priority: 3, basePower: 20, maxPower: 250, isConstant: true },
    { id: 'radar', name: 'Radar/Lidar', category: 'ADAS', voltage: 'LV', priority: 3, basePower: 5, maxPower: 40, isConstant: true },
    { id: 'cameras', name: 'Cameras', category: 'ADAS', voltage: 'LV', priority: 3, basePower: 5, maxPower: 20, isConstant: true },


    // Infotainment & HMI
    { id: 'infotainment', name: 'Infotainment', category: 'Infotainment', voltage: 'LV', priority: 2, basePower: 30, maxPower: 100, isConstant: true },
    { id: 'cluster', name: 'Instrument Cluster', category: 'Infotainment', voltage: 'LV', priority: 4, basePower: 20, maxPower: 50, isConstant: true },
    { id: 'audio', name: 'Audio System', category: 'Infotainment', voltage: 'LV', priority: 1, basePower: 10, maxPower: 400, isConstant: false },
    { id: 'ambientLighting', name: 'Ambient Lighting', category: 'Infotainment', voltage: 'LV', priority: 1, basePower: 0, maxPower: 30, isConstant: false },
    
    // Body & Comfort
    { id: 'wipers', name: 'Wipers', category: 'Body', voltage: 'LV', priority: 3, basePower: 0, maxPower: 150, isConstant: false },
    { id: 'seatHeaters', name: 'Seat Heaters', category: 'Body', voltage: 'LV', priority: 1, basePower: 0, maxPower: 200, isConstant: false },
    { id: 'hvacActuators', name: 'HVAC Actuators', category: 'Body', voltage: 'LV', priority: 2, basePower: 0, maxPower: 50, isConstant: false },
    

    // Lighting
    { id: 'lights', name: 'Exterior Lights', category: 'Lighting', voltage: 'LV', priority: 3, basePower: 0, maxPower: 180, isConstant: false },
    
    // Chassis
    { id: 'eps', name: 'Pwr Steering', category: 'Chassis', voltage: 'LV', priority: 4, basePower: 20, maxPower: 800, isConstant: false },
    { id: 'absModule', name: 'ABS/Brake ECU', category: 'Chassis', voltage: 'LV', priority: 5, basePower: 15, maxPower: 200, isConstant: true },
    { id: 'suspension', name: 'Suspension ECU', category: 'Chassis', voltage: 'LV', priority: 3, basePower: 10, maxPower: 50, isConstant: true },
];

export const INITIAL_POWER_DISTRIBUTION: PowerDistribution = SUBSYSTEMS.reduce((acc, system) => {
    acc[system.id] = 0;
    return acc;
}, {} as PowerDistribution);


export const SIMULATION_TICK_RATE_MS = 1000;

// --- EV-Specific Battery Parameters ---

const BASE_BATTERY_PARAMETERS: Record<EVType, BatteryParameters> = {
    [EVType.EScooter]:            { capacityWh: 3000,  nominalVoltage: 72,  internalResistanceOhms: 0.1,   massKg: 18, specificHeatCapacity: 950 },
    [EVType.ThreeWCargo]:         { capacityWh: 8000,  nominalVoltage: 72,  internalResistanceOhms: 0.08,  massKg: 60, specificHeatCapacity: 900 },
    [EVType.ThreeWPassenger]:     { capacityWh: 7000,  nominalVoltage: 48,  internalResistanceOhms: 0.09,  massKg: 55, specificHeatCapacity: 900 },
    [EVType.CompactEV]:           { capacityWh: 40000, nominalVoltage: 400, internalResistanceOhms: 0.05,  massKg: 250, specificHeatCapacity: 900 },
    [EVType.SubCompactEVSUV]:     { capacityWh: 50000, nominalVoltage: 400, internalResistanceOhms: 0.045, massKg: 300, specificHeatCapacity: 900 },
    [EVType.EVHatchback]:         { capacityWh: 45000, nominalVoltage: 400, internalResistanceOhms: 0.05,  massKg: 270, specificHeatCapacity: 900 },
    [EVType.SubCompactEVSedan]:   { capacityWh: 42000, nominalVoltage: 400, internalResistanceOhms: 0.052, massKg: 260, specificHeatCapacity: 900 },
    [EVType.LightCommercialEV]:   { capacityWh: 80000, nominalVoltage: 400, internalResistanceOhms: 0.04,  massKg: 450, specificHeatCapacity: 880 },
    [EVType.HeavyCommercialEV]:   { capacityWh: 200000,nominalVoltage: 400, internalResistanceOhms: 0.03,  massKg: 1000, specificHeatCapacity: 880 },
};

export function getBatteryParameters(config: VehicleConfig): BatteryParameters {
    const baseParams = BASE_BATTERY_PARAMETERS[config.evType];
    
    // Adjust for sub-type if needed
    if (config.evType === EVType.EScooter && config.subType === 'Long Range') {
        return { ...baseParams, capacityWh: 4500, massKg: 25 };
    }
    if (config.evType === EVType.ThreeWCargo && config.subType === 'Heavy Duty') {
        return { ...baseParams, capacityWh: 10000, massKg: 75 };
    }
     if (config.evType === EVType.CompactEV && config.subType === 'Premium') {
        return { ...baseParams, capacityWh: 60000, massKg: 350 };
    }

    // Override voltage system if manually selected
    if (config.voltageSystem) {
        return { ...baseParams, nominalVoltage: parseInt(config.voltageSystem) };
    }

    return baseParams;
}
