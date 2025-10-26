
import React, { useState, useEffect } from 'react';
import type { VehicleConfig, Scenario } from '../types';
import { EVType, VoltageSystem, TimeOfDay, Weather, Region, EV_SUBTYPES, Terrain, DrivingCycle } from '../types';

interface SetupModalProps {
    isOpen: boolean;
    onClose: () => void;
    onStart: (vehicleConfig: VehicleConfig, scenario: Scenario, virtualDuration: number, actualDuration: number, drivingCycle: DrivingCycle) => void;
    defaultVehicleConfig: VehicleConfig;
    defaultScenario: Scenario;
}

const CustomSelect: React.FC<{label: string, value: string, onChange: (value: any) => void, options: readonly string[]}> = ({label, value, onChange, options}) => (
    <div>
        <label className="block text-sm font-medium text-text-secondary mb-1">{label}</label>
        <select
            value={value}
            onChange={e => onChange(e.target.value)}
            className="w-full bg-gray-900/50 border border-gray-600 rounded-md py-2 px-3 text-text-primary focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
            {options.map(opt => <option key={opt} value={opt}>{opt}</option>)}
        </select>
    </div>
);

const TimeInput: React.FC<{
    label: string;
    seconds: number;
    setSeconds: (value: number) => void;
    format: 'hms' | 'ms';
}> = ({ label, seconds, setSeconds, format }) => {

    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;

    const handleChange = (part: 'h' | 'm' | 's', valStr: string) => {
        let val = parseInt(valStr, 10) || 0;
        let newSeconds = 0;
        const maxVal = part === 'h' ? 99 : 69; // User requested 69 max for m/s
        val = Math.max(0, Math.min(maxVal, val));

        if (part === 'h') newSeconds = val * 3600 + m * 60 + s;
        else if (part === 'm') newSeconds = h * 3600 + val * 60 + s;
        else newSeconds = h * 3600 + m * 60 + val;
        
        setSeconds(newSeconds);
    };
    
    const inputClass = "w-full bg-gray-800/70 border border-gray-600 rounded-md py-2 px-3 text-center text-text-primary focus:outline-none focus:ring-2 focus:ring-indigo-500 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none";

    return (
        <div>
            <label className="block text-sm font-medium text-text-secondary mb-1">{label}</label>
            <div className="flex gap-2 items-center">
                {format === 'hms' && (
                    <>
                        <input type="number" value={String(h).padStart(2, '0')} onChange={e => handleChange('h', e.target.value)} className={inputClass} placeholder="hh" />
                        <span className="font-bold">:</span>
                    </>
                )}
                <input type="number" value={String(m).padStart(2, '0')} onChange={e => handleChange('m', e.target.value)} className={inputClass} placeholder="mm" />
                <span className="font-bold">:</span>
                <input type="number" value={String(s).padStart(2, '0')} onChange={e => handleChange('s', e.target.value)} className={inputClass} placeholder="ss" />
            </div>
        </div>
    );
};


const SetupModal: React.FC<SetupModalProps> = ({ isOpen, onClose, onStart, defaultVehicleConfig, defaultScenario }) => {
    const [vehicleConfig, setVehicleConfig] = useState(defaultVehicleConfig);
    const [scenario, setScenario] = useState(defaultScenario);
    const [drivingCycle, setDrivingCycle] = useState<DrivingCycle>(DrivingCycle.Freestyle);
    const [virtualDuration, setVirtualDuration] = useState(180 * 60); // 3 hours
    const [actualDuration, setActualDuration] = useState(3 * 60); // 3 minutes
    
    useEffect(() => {
        if (isOpen) {
            setVehicleConfig(defaultVehicleConfig);
            setScenario(defaultScenario);
            setDrivingCycle(DrivingCycle.Freestyle);
            setVirtualDuration(180 * 60);
            setActualDuration(3 * 60);
        }
    }, [isOpen, defaultVehicleConfig, defaultScenario]);
    
    useEffect(() => {
        const validSubTypes = EV_SUBTYPES[vehicleConfig.evType];
        if (!validSubTypes.includes(vehicleConfig.subType)) {
            setVehicleConfig(vc => ({ ...vc, subType: validSubTypes[0] }));
        }
    }, [vehicleConfig.evType]);

    if (!isOpen) return null;
    
    const handleVehicleChange = <K extends keyof VehicleConfig>(key: K, value: VehicleConfig[K]) => {
        setVehicleConfig(vc => ({ ...vc, [key]: value }));
    }

    const handleScenarioChange = <K extends keyof Scenario>(key: K, value: Scenario[K]) => {
        setScenario(s => ({ ...s, [key]: value }));
    }

    const isReady = actualDuration > 0 && virtualDuration > 0;

    return (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={onClose}>
            <div className="glass-pane p-6 rounded-lg max-w-4xl w-full" onClick={e => e.stopPropagation()}>
                <h2 className="text-3xl font-bold text-white mb-4">Simulation Setup</h2>
                <p className="text-text-secondary mb-6">Configure the vehicle, environment, and timing before starting the simulation.</p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {/* Vehicle Config */}
                    <div className="space-y-4 glass-pane p-4">
                        <h3 className="text-xl font-bold text-accent-blue">Vehicle</h3>
                        <CustomSelect label="EV Type" value={vehicleConfig.evType} onChange={v => handleVehicleChange('evType', v)} options={Object.values(EVType)} />
                        <CustomSelect label="Sub-Type" value={vehicleConfig.subType} onChange={v => handleVehicleChange('subType', v)} options={EV_SUBTYPES[vehicleConfig.evType]} />
                        <CustomSelect label="Voltage System" value={vehicleConfig.voltageSystem} onChange={v => handleVehicleChange('voltageSystem', v)} options={Object.values(VoltageSystem)} />
                    </div>
                    {/* Scenario Config */}
                     <div className="space-y-4 glass-pane p-4">
                        <h3 className="text-xl font-bold text-accent-blue">Environment</h3>
                        <CustomSelect label="Time of Day" value={scenario.timeOfDay} onChange={v => handleScenarioChange('timeOfDay', v)} options={Object.values(TimeOfDay)} />
                        <CustomSelect label="Weather" value={scenario.weather} onChange={v => handleScenarioChange('weather', v)} options={Object.values(Weather)} />
                        <CustomSelect label="Region" value={scenario.region} onChange={v => handleScenarioChange('region', v)} options={Object.values(Region)} />
                        <CustomSelect label="Terrain" value={scenario.terrain} onChange={v => handleScenarioChange('terrain', v)} options={Object.values(Terrain)} />
                    </div>
                     {/* Driving & Time Config */}
                     <div className="space-y-4 glass-pane p-4">
                        <h3 className="text-xl font-bold text-accent-blue">Driving & Time</h3>
                        <CustomSelect label="Driving Cycle" value={drivingCycle} onChange={v => setDrivingCycle(v)} options={Object.values(DrivingCycle)} />
                        <TimeInput label="Virtual Simulation Time" seconds={virtualDuration} setSeconds={setVirtualDuration} format="hms" />
                        <TimeInput label="Actual Run Time" seconds={actualDuration} setSeconds={setActualDuration} format="ms" />
                    </div>
                </div>

                <div className="mt-6 flex justify-end gap-4">
                    <button onClick={onClose} className="py-2 px-6 bg-gray-700 hover:bg-gray-600 rounded-md font-semibold transition-colors">Cancel</button>
                    <button 
                        onClick={() => onStart(vehicleConfig, scenario, virtualDuration, actualDuration, drivingCycle)} 
                        disabled={!isReady}
                        className="py-2 px-6 rounded-md font-semibold transition-colors text-white disabled:opacity-50 disabled:cursor-not-allowed bg-green-600 hover:bg-green-500"
                        title={!isReady ? "Durations must be greater than 0" : ""}
                    >
                        Start Simulation
                    </button>
                </div>
            </div>
        </div>
    );
};

export default SetupModal;
