
import type { CarState, SystemMetrics, PowerDistribution, Alert, VehicleConfig, Scenario, HistoryEntry, BatteryParameters } from '../types';
import { CarAction, TimeOfDay, Weather, Region, DrivingStyle, TrafficDensity, RoadCondition, Terrain, Powertrain, DrivingCycle } from '../types';
import { SUBSYSTEMS, getBatteryParameters } from '../constants';
import { calculateDemandAndCharge } from './localPowerLogic';
import { checkPowerIntegrityAndShedLoad } from './powerIntegrityService';
import { getTargetSpeed } from './drivingCycles';

export function updateCarState(
    prevState: CarState,
    drivingStyle: DrivingStyle,
    drivingCycle: DrivingCycle,
    elapsedTime: number,
    scenario: Scenario,
): { nextState: CarState, targetSpeed: number } {
    const newState = { ...prevState };

    let targetSpeed = -1; // -1 indicates freestyle mode

    if (drivingCycle !== DrivingCycle.Freestyle) {
        // --- DRIVING CYCLE MODE ---
        targetSpeed = getTargetSpeed(drivingCycle, elapsedTime);
        const speedDiff = targetSpeed - newState.speed;

        if (speedDiff > 2) {
            newState.action = CarAction.Accelerating;
            newState.speed += 5; // Simplified acceleration
        } else if (speedDiff < -2) {
            newState.action = CarAction.Braking;
            newState.speed -= 7; // Simplified braking
        } else {
            newState.action = targetSpeed > 0 ? CarAction.Cruising : CarAction.Idle;
            newState.speed = targetSpeed;
        }
        newState.speed = Math.max(0, newState.speed);

    } else {
        // --- FREESTYLE MODE ---
        let randomFactor = Math.random();
        const baseProbs = {
            [Region.City]: { [CarAction.Accelerating]: 0.3, [CarAction.Braking]: 0.4, [CarAction.Idle]: 0.2, [CarAction.Cruising]: 0.1, [CarAction.Turning]: 0.2 },
            [Region.Suburban]: { [CarAction.Accelerating]: 0.25, [CarAction.Braking]: 0.2, [CarAction.Idle]: 0.1, [CarAction.Cruising]: 0.45, [CarAction.Turning]: 0.15 },
            [Region.Highway]: { [CarAction.Accelerating]: 0.1, [CarAction.Braking]: 0.05, [CarAction.Idle]: 0.05, [CarAction.Cruising]: 0.8, [CarAction.Turning]: 0.05 },
        };
        const styleMultiplier = {
            [DrivingStyle.Eco]: { accel: 0.5, brake: 1, cruise: 1.5, idle: 1.2 },
            [DrivingStyle.Comfort]: { accel: 0.8, brake: 1, cruise: 1.2, idle: 1.1 },
            [DrivingStyle.Normal]: { accel: 1, brake: 1, cruise: 1, idle: 1 },
            [DrivingStyle.Sport]: { accel: 1.5, brake: 1.2, cruise: 0.7, idle: 0.8 },
            [DrivingStyle.Aggressive]: { accel: 2.0, brake: 1.5, cruise: 0.5, idle: 0.5 },
        };
        const multiplier = styleMultiplier[drivingStyle];
        const regionalProbs = baseProbs[scenario.region];
        const modifiedProbs = {
            [CarAction.Accelerating]: regionalProbs[CarAction.Accelerating] * multiplier.accel,
            [CarAction.Braking]: regionalProbs[CarAction.Braking] * multiplier.brake,
            [CarAction.Cruising]: regionalProbs[CarAction.Cruising] * multiplier.cruise,
            [CarAction.Idle]: regionalProbs[CarAction.Idle] * multiplier.idle,
            [CarAction.Turning]: regionalProbs[CarAction.Turning],
        };
        const totalProb = Object.values(modifiedProbs).reduce((a, b) => a + b, 0);
        const normalizedProbs: {[key: string]: number} = {};
        for (const action in modifiedProbs) {
            normalizedProbs[action] = modifiedProbs[action as CarAction] / totalProb;
        }

        let cumulative = 0;
        for (const action in normalizedProbs) {
            cumulative += normalizedProbs[action];
            if (randomFactor <= cumulative) {
                newState.action = action as CarAction;
                break;
            }
        }
        const speedMultiplier = {
            [DrivingStyle.Eco]: 0.7, [DrivingStyle.Comfort]: 0.9, [DrivingStyle.Normal]: 1.0, [DrivingStyle.Sport]: 1.2, [DrivingStyle.Aggressive]: 1.5,
        };
        const speedMod = speedMultiplier[drivingStyle];
        const terrainEffect = scenario.terrain === Terrain.Hilly ? -5 : (scenario.terrain === Terrain.Rough ? -8 : 0);
        switch (newState.action) {
            case CarAction.Accelerating: newState.speed = Math.min(120, newState.speed + 15 * speedMod + terrainEffect); break;
            case CarAction.Braking: newState.speed = Math.max(0, newState.speed - 20 * speedMod); break; // No terrain effect on braking
            case CarAction.Cruising:
            case CarAction.Turning:
                newState.speed += (Math.random() - 0.5) * 5 + terrainEffect;
                const maxSpeed = scenario.region === Region.Highway ? 100 : 60;
                newState.speed = Math.max(20, Math.min(maxSpeed * speedMod, newState.speed));
                break;
            case CarAction.Idle:
                newState.speed = Math.max(0, newState.speed - 10);
                break;
        }
        if (newState.speed < 0) newState.speed = 0;
    }

    return { nextState: newState, targetSpeed };
}


export function updateScenario(prevScenario: Scenario): Scenario {
    const newScenario = { ...prevScenario };
    const random = Math.random();

    if (random < 0.1) {
        const regions = Object.values(Region);
        newScenario.region = regions[Math.floor(Math.random() * regions.length)];
    } else if (random < 0.25) {
        const terrains = Object.values(Terrain);
        newScenario.terrain = terrains[Math.floor(Math.random() * terrains.length)];
    }

    return newScenario;
}

export function forceUpdateScenario(): Scenario {
    const times = Object.values(TimeOfDay);
    const weathers = Object.values(Weather);
    const regions = Object.values(Region);
    const traffic = Object.values(TrafficDensity);
    const terrains = Object.values(Terrain);

    const newWeather = weathers[Math.floor(Math.random() * weathers.length)];
    const roadCondition = newWeather === Weather.Rainy ? RoadCondition.Wet : newWeather === Weather.Snowy ? RoadCondition.Icy : RoadCondition.Dry;
    let outsideTemp = 22;
    switch(newWeather) {
        case Weather.Sunny: outsideTemp = 28; break;
        case Weather.Cloudy: outsideTemp = 18; break;
        case Weather.Rainy: outsideTemp = 12; break;
        case Weather.Snowy: outsideTemp = -2; break;
    }

    return {
        timeOfDay: times[Math.floor(Math.random() * times.length)],
        weather: newWeather,
        region: regions[Math.floor(Math.random() * regions.length)],
        traffic: traffic[Math.floor(Math.random() * traffic.length)],
        roadCondition,
        outsideTemp,
        terrain: terrains[Math.floor(Math.random() * terrains.length)],
    }
}

interface DegradationResult {
    newSoH: number;
    socDrain: number; 
}

const BASE_SOH_DEGRADATION_PER_TICK = 0.000005; 
const BASE_SOC_DRAIN_PER_TICK = 0.0001; 

function calculateDegradation(
    metrics: SystemMetrics,
    config: VehicleConfig,
    batteryParams: BatteryParameters,
): DegradationResult {
    let sohDegradation = BASE_SOH_DEGRADATION_PER_TICK;
    let socDrain = BASE_SOC_DRAIN_PER_TICK;

    const ahCapacity = batteryParams.capacityWh / batteryParams.nominalVoltage;
    if (ahCapacity > 0) {
        const cRate = Math.abs(metrics.batteryCurrent) / ahCapacity;
        if (cRate > 2) sohDegradation *= 2.0;
        else if (cRate > 1) sohDegradation *= 1.4;
    }

    if (metrics.systemTemp > 70) {
        sohDegradation *= 2.5;
        socDrain *= 2;
    } else if (metrics.systemTemp > 50) {
        sohDegradation *= 1.5;
    } else if (metrics.systemTemp < 5) {
        sohDegradation *= 1.2;
    }

    if (metrics.batteryCharge < 20) sohDegradation *= 1.8;
    else if (metrics.batteryCharge > 95) sohDegradation *= 1.2;
    
    const newSoH = Math.max(0, metrics.batterySoh - sohDegradation);

    return { newSoH, socDrain: -socDrain };
}


export function updateSystemMetrics(
    prevMetrics: SystemMetrics,
    powerDistribution: PowerDistribution,
    chargeEffect: number, 
    vehicleConfig: VehicleConfig,
    scenario: Scenario,
    newMetricsData: { thermalLoadPercent: number, regenEfficiencyPercent: number },
    deltaVirtualSeconds: number
): SystemMetrics {
    const newMetrics = { ...prevMetrics, ...newMetricsData };

    const totalPowerDraw = Object.values(powerDistribution).reduce((sum, val) => sum + val, 0);
    newMetrics.totalPowerDraw = totalPowerDraw;

    const batteryParams = getBatteryParameters(vehicleConfig);
    const { newSoH, socDrain } = calculateDegradation(newMetrics, vehicleConfig, batteryParams);
    newMetrics.batterySoh = newSoH;

    const netBatteryPower = chargeEffect - totalPowerDraw;
    const V_prev = newMetrics.batteryVoltage || batteryParams.nominalVoltage;
    newMetrics.batteryCurrent = -netBatteryPower / V_prev;

    const tempFactor = 1 + Math.max(0, (25 - newMetrics.systemTemp) / 50);
    const sohFactor = 1 + (100 - newMetrics.batterySoh) / 100;
    const internalResistance = batteryParams.internalResistanceOhms * tempFactor * sohFactor;

    const powerLossWatts = (newMetrics.batteryCurrent ** 2) * internalResistance;
    const tempDiff = newMetrics.systemTemp - scenario.outsideTemp;
    const coolingEffectWatts = tempDiff > 0 ? tempDiff * 5 : 0;
    const netHeatingWatts = powerLossWatts - coolingEffectWatts;
    
    const thermalMass = batteryParams.massKg * batteryParams.specificHeatCapacity;
    const tempChange = (netHeatingWatts * deltaVirtualSeconds) / thermalMass;
    newMetrics.systemTemp = Math.max(-10, Math.min(90, newMetrics.systemTemp + tempChange));

    const voltageSag = newMetrics.batteryCurrent * internalResistance;
    const openCircuitVoltage = batteryParams.nominalVoltage * (0.90 + (prevMetrics.batteryCharge / 666));
    newMetrics.batteryVoltage = openCircuitVoltage - voltageSag;

    const energyChangeWh = netBatteryPower * deltaVirtualSeconds / 3600;
    const effectiveCapacityWh = batteryParams.capacityWh * (newMetrics.batterySoh / 100);
    if (effectiveCapacityWh > 0) {
      const socChange = (energyChangeWh / effectiveCapacityWh) * 100;
      newMetrics.batteryCharge = Math.max(0, Math.min(100, prevMetrics.batteryCharge + socChange + socDrain));
    }
    
    const socPowerFactor = newMetrics.batteryCharge < 10 ? newMetrics.batteryCharge / 10 : 1;
    const tempPowerFactor = newMetrics.systemTemp < 0 ? 0.4 : 1;
    const sohPowerFactor = newMetrics.batterySoh / 100;
    
    const ahCapacity = effectiveCapacityWh / batteryParams.nominalVoltage;
    const maxDischargeCurrent = ahCapacity > 0 ? ahCapacity * 4 : 0; // 4C max discharge
    const maxPowerFromBattery = newMetrics.batteryVoltage * maxDischargeCurrent;
    newMetrics.availablePower = maxPowerFromBattery * socPowerFactor * tempPowerFactor * sohPowerFactor;

    return newMetrics;
}


export function checkForAlerts(
    systemMetrics: SystemMetrics,
    prevAlerts: Alert[],
): Alert[] {
    const alerts: Alert[] = [];
    const now = Date.now();
    
    const hasRecentAlert = (type: string) => prevAlerts.some(a => a.id.startsWith(type) && (now - a.timestamp) < 10000);

    if (systemMetrics.totalPowerDraw > systemMetrics.availablePower * 0.9 && systemMetrics.totalPowerDraw <= systemMetrics.availablePower) {
        if (!hasRecentAlert('sys-overload')) {
            alerts.push({ id: `sys-overload-${now}`, subsystem: 'system', message: `High Load: ${systemMetrics.totalPowerDraw.toFixed(0)}W draw nearing capacity.`, timestamp: now });
        }
    }
    
    if (systemMetrics.systemTemp > 80) {
         if (!hasRecentAlert('sys-temp')) {
            alerts.push({ id: `sys-temp-${now}`, subsystem: 'system', message: `High Temperature: ${systemMetrics.systemTemp.toFixed(1)}°C.`, timestamp: now });
        }
    }
    
    if (systemMetrics.batteryCharge < 15) {
         if (!hasRecentAlert('sys-battery')) {
            alerts.push({ id: `sys-battery-${now}`, subsystem: 'system', message: `Low Battery: ${systemMetrics.batteryCharge.toFixed(1)}%.`, timestamp: now });
        }
    }

    if (systemMetrics.batterySoh < 90) {
         if (!hasRecentAlert('sys-soh')) {
            alerts.push({ id: `sys-soh-${now}`, subsystem: 'system', message: `Battery Health Alert: SoH at ${systemMetrics.batterySoh.toFixed(1)}%. Performance degraded.`, timestamp: now });
        }
    }

    return alerts;
}

export function runSimulationTick(
    vehicleConfig: VehicleConfig,
    carState: CarState,
    systemMetrics: SystemMetrics,
    scenario: Scenario,
    drivingStyle: DrivingStyle,
    drivingCycle: DrivingCycle,
    virtualElapsedTime: number,
    prevAlerts: Alert[],
    deltaVirtualSeconds: number,
): {
    nextCarState: CarState;
    nextSystemMetrics: SystemMetrics;
    nextPowerDistribution: PowerDistribution;
    newAlerts: Alert[];
    nextScenario: Scenario;
    targetSpeed: number;
} {
    const nextScenario = drivingCycle === DrivingCycle.Freestyle ? updateScenario(scenario) : scenario;
    const { nextState: carStateAfterUpdate, targetSpeed } = updateCarState(carState, drivingStyle, drivingCycle, virtualElapsedTime, nextScenario);
    let nextCarState = carStateAfterUpdate;

    nextCarState.lightsOn = nextScenario.timeOfDay !== TimeOfDay.Day || nextScenario.weather === Weather.Rainy || nextScenario.weather === Weather.Snowy;
    nextCarState.wipersOn = nextScenario.weather === Weather.Rainy || nextScenario.weather === Weather.Snowy;
    nextCarState.seatHeatersOn = nextScenario.outsideTemp < 5;
    
    const { demand, chargeEffect, ...newMetricsData } = calculateDemandAndCharge(vehicleConfig, nextCarState, systemMetrics, nextScenario, SUBSYSTEMS);
    
    if (nextCarState.isIgnitionCycle) {
        nextCarState = {...nextCarState, isIgnitionCycle: false};
    }

    const { finalDistribution, integrityAlerts } = checkPowerIntegrityAndShedLoad(demand, systemMetrics, SUBSYSTEMS);
    const nextSystemMetrics = updateSystemMetrics(systemMetrics, finalDistribution, chargeEffect, vehicleConfig, nextScenario, newMetricsData, deltaVirtualSeconds);
    
    const systemAlerts = checkForAlerts(nextSystemMetrics, prevAlerts);
    const newAlerts = [...integrityAlerts, ...systemAlerts];
    
    return {
        nextCarState,
        nextSystemMetrics,
        nextPowerDistribution: finalDistribution,
        newAlerts,
        nextScenario,
        targetSpeed
    };
}
