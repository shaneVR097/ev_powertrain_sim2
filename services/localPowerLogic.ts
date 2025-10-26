
import type { VehicleConfig, CarState, SystemMetrics, Scenario, SubSystemConfig, PowerDistribution, SubSystemName } from '../types';
import { CarAction, RoadCondition, Terrain, TimeOfDay, Weather, EVType, Region, TrafficDensity } from '../types';

interface PowerMetrics {
    demand: PowerDistribution;
    chargeEffect: number;
    thermalLoadPercent: number;
    regenEfficiencyPercent: number;
}

export function calculateDemandAndCharge(
    vehicleConfig: VehicleConfig,
    carState: CarState,
    systemMetrics: SystemMetrics,
    scenario: Scenario,
    subsystems: SubSystemConfig[]
): PowerMetrics {
    
    const demand = subsystems.reduce((acc, system) => {
        acc[system.id] = system.isConstant ? system.basePower : 0;
        return acc;
    }, {} as PowerDistribution);
    
    const findSub = (id: SubSystemName) => subsystems.find(s => s.id === id)!;
    const maxTractionPower = findSub('tractionMotor').maxPower;

    // --- High-Voltage (HV) Demand ---
    const terrainModifier = {
      [Terrain.Smooth]: 1.0,
      [Terrain.SemiSmooth]: 1.2,
      [Terrain.Rough]: 1.8,
      [Terrain.Hilly]: 2.5,
    }[scenario.terrain];
    const speedModifier = 1 + (carState.speed / 100);

    let tractionPower = 0;
    switch (carState.action) {
        case CarAction.Accelerating:
            let baseAccelPower = 8000;
            switch(vehicleConfig.evType) {
                case EVType.EScooter: baseAccelPower = 3000; break;
                case EVType.CompactEV:
                case EVType.SubCompactEVSedan:
                case EVType.EVHatchback:
                case EVType.SubCompactEVSUV: baseAccelPower = 150000; break;
                case EVType.LightCommercialEV: baseAccelPower = 120000; break;
                case EVType.HeavyCommercialEV: baseAccelPower = 200000; break;
            }
            tractionPower = baseAccelPower * terrainModifier;
            break;
        case CarAction.Cruising:
            let baseCruisePower = 1000;
            switch(vehicleConfig.evType) {
                case EVType.EScooter: baseCruisePower = 400; break;
                case EVType.CompactEV:
                case EVType.SubCompactEVSedan:
                case EVType.EVHatchback:
                case EVType.SubCompactEVSUV: baseCruisePower = 15000; break;
                case EVType.LightCommercialEV: baseCruisePower = 25000; break;
                case EVType.HeavyCommercialEV: baseCruisePower = 40000; break;
            }
            tractionPower = baseCruisePower * speedModifier * terrainModifier;
            break;
    }
    demand.tractionMotor = Math.min(maxTractionPower, tractionPower);
    demand.inverter += demand.tractionMotor * 0.05; // Inverter overhead

    if (carState.hvacOn) {
        const tempDifference = Math.abs(scenario.outsideTemp - 21);
        if (scenario.outsideTemp > 24) { // Cooling
            demand.hvacCompressor = Math.min(findSub('hvacCompressor').maxPower, tempDifference * 80);
        } else if (scenario.outsideTemp < 10) { // Heating
            demand.ptcHeater = Math.min(findSub('ptcHeater').maxPower, tempDifference * 100);
        }
    }

    // Battery Thermal Management
    const isUnderHeavyLoad = Math.abs(systemMetrics.batteryCurrent) > ((getBatteryCapacity(vehicleConfig) / systemMetrics.batteryVoltage) * 1.5); // Greater than 1.5C rate
    if (systemMetrics.systemTemp > 45 || isUnderHeavyLoad) {
        demand.batteryThermal += Math.min(findSub('batteryThermal').maxPower, (systemMetrics.systemTemp - 40) * 50);
    } else if (systemMetrics.systemTemp < 5) {
        demand.batteryHeater = findSub('batteryHeater').maxPower;
    }


    // --- Low-Voltage (LV) Demand ---
    if (carState.action === CarAction.Braking) {
        let absMultiplier = scenario.roadCondition === RoadCondition.Icy ? 1.5 : scenario.roadCondition === RoadCondition.Wet ? 1.2 : 1;
        demand.absModule += 100 * absMultiplier;
    }
    if (carState.action === CarAction.Turning) {
        demand.eps += 400 * (carState.speed < 30 ? 1 : 0.5);
    }
    demand.gearbox += carState.speed > 10 ? findSub('gearbox').maxPower : findSub('gearbox').basePower;

    if (carState.lightsOn) {
        demand.lights = 130; // Aggregated lights
        demand.cluster += 20;
        demand.ambientLighting = findSub('ambientLighting').maxPower;
    }

    if (carState.hvacOn) {
        const tempDifference = Math.abs(scenario.outsideTemp - 21);
        demand.hvacBlower = Math.min(findSub('hvacBlower').maxPower, 50 + tempDifference * 15);
        demand.hvacActuators = findSub('hvacActuators').maxPower;
    }
    if(carState.seatHeatersOn) {
        demand.seatHeaters = findSub('seatHeaters').maxPower;
    }
    if(carState.wipersOn) {
        demand.wipers = 100;
    }

    // ADAS power based on scenario
    if (scenario.region === Region.Highway || scenario.traffic === TrafficDensity.Heavy) {
        demand.adasController = findSub('adasController').maxPower;
        demand.radar = findSub('radar').maxPower;
        demand.cameras = findSub('cameras').maxPower;
    }
    
    demand.audio += 15; // Base audio system power
    
    // Other thermal loads (LV)
    if (demand.tractionMotor > 50000 || systemMetrics.systemTemp > 60) {
        demand.coolantPumps = findSub('coolantPumps').maxPower;
        demand.coolingFans = findSub('coolingFans').maxPower;
    } else if (demand.tractionMotor > 10000) {
        demand.coolantPumps += 100;
        demand.coolingFans += 150;
    }

    // --- DC-DC Converter Load ---
    const totalLVLoad = subsystems.reduce((sum, sub) => {
        return sub.voltage === 'LV' ? sum + (demand[sub.id] || 0) : sum;
    }, 0);

    // Assume 90% efficiency
    demand.dcdcConverter = totalLVLoad / 0.9;

    // --- Regenerative Braking ---
    let regenPower = 0;
    const isRegen = carState.action === CarAction.Braking || (scenario.terrain === Terrain.Hilly && carState.speed > 5);
    if (isRegen) {
        let maxRegen = 8000;
         switch(vehicleConfig.evType) {
            case EVType.CompactEV:
            case EVType.SubCompactEVSedan:
            case EVType.EVHatchback:
            case EVType.SubCompactEVSUV: maxRegen = 60000; break;
            case EVType.LightCommercialEV: maxRegen = 70000; break;
            case EVType.HeavyCommercialEV: maxRegen = 90000; break;
        }
        
        let baseRegen = maxRegen * (carState.speed / 120);
        if (carState.action === CarAction.Braking) baseRegen *= 1.5;
        if (scenario.terrain === Terrain.Hilly) baseRegen *= 1.2;
        regenPower = Math.min(maxRegen, baseRegen);
    }
    
    // --- New Metrics Calculation ---
    // 1. Thermal Load
    const thermalSubs = subsystems.filter(s => s.category === 'Thermal');
    const currentThermalPower = thermalSubs.reduce((sum, s) => sum + (demand[s.id] || 0), 0);
    const maxThermalPower = thermalSubs.reduce((sum, s) => sum + s.maxPower, 0);
    const thermalLoadPercent = maxThermalPower > 0 ? (currentThermalPower / maxThermalPower) * 100 : 0;
    
    // 2. Regen Efficiency
    let regenEfficiencyPercent = 0;
    if (regenPower > 0) {
        let baseEfficiency = 0.85; // 85%
        if (systemMetrics.batteryCharge > 95) baseEfficiency *= 0.1; // Drastically reduce efficiency when full
        else if (systemMetrics.batteryCharge > 90) baseEfficiency *= 0.5;
        if (systemMetrics.systemTemp > 50) baseEfficiency *= 0.9; // High temp reduces efficiency
        if (systemMetrics.systemTemp < 0) baseEfficiency *= 0.7; // Cold temp reduces efficiency
        regenEfficiencyPercent = baseEfficiency * 100;
    }
    
    const chargeEffect = regenPower * (regenEfficiencyPercent / 100);

    return { demand, chargeEffect, thermalLoadPercent, regenEfficiencyPercent };
}

// Helper to get capacity for C-rate calculation
function getBatteryCapacity(vehicleConfig: VehicleConfig): number {
    if (vehicleConfig.evType === EVType.EScooter && vehicleConfig.subType === 'Long Range') return 4500;
    if (vehicleConfig.evType === EVType.ThreeWCargo && vehicleConfig.subType === 'Heavy Duty') return 10000;
    if (vehicleConfig.evType === EVType.CompactEV && vehicleConfig.subType === 'Premium') return 60000;
    
    const capacities: Record<EVType, number> = {
        [EVType.EScooter]: 3000,
        [EVType.ThreeWCargo]: 8000,
        [EVType.ThreeWPassenger]: 7000,
        [EVType.CompactEV]: 40000,
        [EVType.SubCompactEVSUV]: 50000,
        [EVType.EVHatchback]: 45000,
        [EVType.SubCompactEVSedan]: 42000,
        [EVType.LightCommercialEV]: 80000,
        [EVType.HeavyCommercialEV]: 200000,
    };
    return capacities[vehicleConfig.evType];
}
