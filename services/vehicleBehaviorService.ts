import type { VehicleConfig } from '../types';
import { behaviors, defaults } from '../vehicle';
import type { VehiclePowerCalculator } from '../vehicle/behaviorTypes';

export function getVehiclePowerCalculator(config: VehicleConfig): VehiclePowerCalculator {
    const { carType, subType, powertrain } = config;

    // Fix: Add a guard to ensure carType exists before using it to access behaviors.
    if (carType) {
        const carBehavior = behaviors[carType];
        if (carBehavior) {
            const subTypeBehavior = carBehavior[subType];
            if (subTypeBehavior) {
                const powertrainBehavior = subTypeBehavior[powertrain];
                if (powertrainBehavior) {
                    return powertrainBehavior;
                }
            }
        }
    }

    // Fallback to default for the powertrain
    return defaults[powertrain];
}
