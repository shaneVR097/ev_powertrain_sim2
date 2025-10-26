
import { DrivingCycle } from '../types';

// Data points are [time_in_seconds, speed_in_kmh]
const IDC_DATA: [number, number][] = [
    [0, 0], [10, 16], [22, 16], [42, 32], [53, 32], [69, 50], [80, 50], [87, 0],
    [109, 0], [120, 20], [130, 20], [145, 40], [155, 40], [165, 60], [175, 60], [180, 0]
];

const WLTC_CLASS1_DATA: [number, number][] = [
    [0, 0.0], [15, 6.7], [32, 16.4], [43, 22.3], [53, 22.3], [64, 11.8], [77, 24.3],
    [92, 24.5], [102, 0.0], [143, 0.0], [158, 24.5], [174, 43.1], [194, 43.8],
    [204, 30.6], [214, 30.2], [233, 44.5], [243, 0.0], [273, 0.0], [284, 9.8],
    [297, 30.9], [308, 41.5], [318, 40.5], [328, 25.1], [339, 23.2], [354, 35.1],
    [368, 48.3], [378, 49.3], [389, 44.1], [403, 20.3], [413, 0.0], [443, 0.0]
];


const CYCLES: Record<DrivingCycle, [number, number][] | null> = {
    [DrivingCycle.Freestyle]: null,
    [DrivingCycle.IDC]: IDC_DATA,
    [DrivingCycle.WLTC_Class1]: WLTC_CLASS1_DATA,
};

export function getTargetSpeed(cycle: DrivingCycle, elapsedTime: number): number {
    const cycleData = CYCLES[cycle];
    if (!cycleData) return 0;

    const cycleDuration = cycleData[cycleData.length - 1][0];
    const timeInCycle = elapsedTime % cycleDuration;

    for (let i = 0; i < cycleData.length - 1; i++) {
        const [time1, speed1] = cycleData[i];
        const [time2, speed2] = cycleData[i + 1];

        if (timeInCycle >= time1 && timeInCycle <= time2) {
            // Linear interpolation
            const timeRatio = (timeInCycle - time1) / (time2 - time1);
            return speed1 + timeRatio * (speed2 - speed1);
        }
    }

    return 0; // Default case
}