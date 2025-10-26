import React, { useState, useEffect, useRef } from 'react';
import type { VehicleConfig, Scenario } from '../types';
import { DrivingStyle, SimulationState, EVType, Powertrain, VoltageSystem, TimeOfDay, Weather, Region, EV_SUBTYPES, TrafficDensity, RoadCondition, Terrain, DrivingCycle } from '../types';
import { PlayIcon, PauseIcon, StopIcon, ResetIcon } from './Icons';

interface ControlPanelProps {
  simulationState: SimulationState;
  onStart: () => void;
  onPause: () => void;
  onStop: () => void;
  vehicleConfig: VehicleConfig;
  onVehicleConfigChange: <K extends keyof VehicleConfig>(key: K, value: VehicleConfig[K]) => void;
  scenario: Scenario;
  onScenarioChange: <K extends keyof Scenario>(key: K, value: Scenario[K]) => void;
  drivingStyle: DrivingStyle;
  onDrivingStyleChange: (style: DrivingStyle) => void;
  drivingCycle: DrivingCycle;
  onForcePatternChange: () => void;
}

const ControlButton: React.FC<{ onClick: () => void, disabled?: boolean, children: React.ReactNode, className: string }> = ({ onClick, disabled, children, className }) => (
    <button
        onClick={onClick}
        disabled={disabled}
        className={`w-full px-4 py-3 rounded-lg flex items-center justify-center font-semibold text-white transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-bg-primary disabled:opacity-50 disabled:cursor-not-allowed ${className}`}
    >
        {children}
    </button>
);

const CustomSelect: React.FC<{label: string, value: string, onChange: (value: any) => void, disabled: boolean, options: readonly string[]}> = ({label, value, onChange, disabled, options}) => {
    const [isOpen, setIsOpen] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    return (
        <div className="relative" ref={containerRef}>
            <label className="block text-sm font-medium text-text-secondary mb-1">{label}</label>
            <button
                onClick={() => !disabled && setIsOpen(!isOpen)}
                disabled={disabled}
                className="w-full bg-gray-100 border border-gray-300 rounded-md py-2 px-3 text-left text-text-primary focus:outline-none focus:ring-2 focus:ring-orange-500 disabled:opacity-50 flex justify-between items-center"
            >
                {value}
                <svg className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
            </button>
            {isOpen && (
                <div className="absolute z-10 top-full mt-1 w-full glass-pane p-1 max-h-40 overflow-y-auto">
                    {options.map(opt => (
                        <div
                            key={opt}
                            onClick={() => { onChange(opt); setIsOpen(false); }}
                            className="px-3 py-1.5 text-sm text-text-primary rounded-md hover:bg-orange-500 hover:text-white cursor-pointer"
                        >
                            {opt}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

const DrivingStyleJoystick: React.FC<{ onChange: (style: DrivingStyle) => void }> = ({ onChange }) => {
    const [pos, setPos] = useState({ x: 50, y: 50 });
    const padRef = useRef<HTMLDivElement>(null);

    const handleInteraction = (clientX: number, clientY: number) => {
        if (!padRef.current) return;
        const rect = padRef.current.getBoundingClientRect();
        const size = rect.width;
        const half = size / 2;
        let x = clientX - rect.left;
        let y = clientY - rect.top;

        const dx = x - half;
        const dy = y - half;
        const dist = Math.sqrt(dx*dx + dy*dy);
        
        if (dist > half) {
            x = half + (dx/dist) * half;
            y = half + (dy/dist) * half;
        }
        
        setPos({ x: (x / size) * 100, y: (y / size) * 100 });

        const styleValue = 1 - (y / size); // 0 at bottom, 1 at top
        let style: DrivingStyle;
        if (styleValue > 0.8) style = DrivingStyle.Aggressive;
        else if (styleValue > 0.6) style = DrivingStyle.Sport;
        else if (styleValue > 0.4) style = DrivingStyle.Normal;
        else if (styleValue > 0.2) style = DrivingStyle.Comfort;
        else style = DrivingStyle.Eco;
        onChange(style);
    };

    const handleMouseDown = (e: React.MouseEvent) => {
        const onMouseMove = (moveEvent: MouseEvent) => handleInteraction(moveEvent.clientX, moveEvent.clientY);
        const onMouseUp = () => {
            document.removeEventListener('mousemove', onMouseMove);
            document.removeEventListener('mouseup', onMouseUp);
        };
        document.addEventListener('mousemove', onMouseMove);
        document.addEventListener('mouseup', onMouseUp);
        handleInteraction(e.clientX, e.clientY);
    };

    return (
        <div className="flex flex-col items-center">
            <div
                ref={padRef}
                className="w-32 h-32 rounded-full cursor-pointer relative bg-gradient-to-t from-green-400 via-yellow-400 to-red-500"
                onMouseDown={handleMouseDown}
            >
                <div 
                    className="absolute w-6 h-6 rounded-full bg-white/80 border-2 border-black/50 shadow-lg -translate-x-1/2 -translate-y-1/2"
                    style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
                />
            </div>
            <div className="text-center mt-2">
                <p className="text-xs text-text-secondary">Driving Style</p>
                <p className="font-bold text-sm text-accent-orange">{Object.values(DrivingStyle)[Math.floor((1 - pos.y/100) * 4.99)]}</p>
            </div>
        </div>
    );
};


const ControlPanel: React.FC<ControlPanelProps> = (props) => {
    const {
      simulationState, onStart, onPause, onStop,
      vehicleConfig, onVehicleConfigChange,
      scenario, onScenarioChange,
      drivingStyle, onDrivingStyleChange,
      drivingCycle,
      onForcePatternChange
    } = props;
    const isRunning = simulationState === SimulationState.Running;
    const isStopped = simulationState === SimulationState.Stopped;
    const isFreestyle = drivingCycle === DrivingCycle.Freestyle;

    useEffect(() => {
        const validSubTypes = EV_SUBTYPES[vehicleConfig.evType];
        if (!validSubTypes.includes(vehicleConfig.subType)) {
            onVehicleConfigChange('subType', validSubTypes[0]);
        }
    }, [vehicleConfig.evType]);

  return (
    <div className="glass-pane p-4 flex flex-col h-full">
      <h2 className="text-xl font-bold text-text-primary mb-4 px-1">Controls</h2>
      <div className="flex-grow overflow-y-auto pr-2 grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Column 1: Simulation */}
        <div className="flex flex-col space-y-4">
            <h3 className="text-lg font-bold text-text-primary border-b border-border-primary pb-1">Simulation</h3>
            <ControlButton onClick={onStart} disabled={isRunning} className="bg-green-600 hover:bg-green-500 focus:ring-green-500"><PlayIcon className="h-5 w-5 mr-2" /> Start</ControlButton>
            <ControlButton onClick={onPause} disabled={!isRunning} className="bg-yellow-500 hover:bg-yellow-600 focus:ring-yellow-500"><PauseIcon className="h-5 w-5 mr-2" /> Pause</ControlButton>
            <ControlButton onClick={onStop} disabled={isStopped} className="bg-red-600 hover:bg-red-500 focus:ring-red-500"><StopIcon className="h-5 w-5 mr-2" /> Stop</ControlButton>
        </div>

        {/* Column 2: Vehicle */}
        <div className="flex flex-col space-y-3">
             <h3 className="text-lg font-bold text-text-primary border-b border-border-primary pb-1">Vehicle</h3>
             <CustomSelect label="EV Type" value={vehicleConfig.evType} onChange={(v) => onVehicleConfigChange('evType', v as EVType)} disabled={!isStopped} options={Object.values(EVType)} />
             <CustomSelect label="Sub-Type" value={vehicleConfig.subType} onChange={(v) => onVehicleConfigChange('subType', v)} disabled={!isStopped} options={EV_SUBTYPES[vehicleConfig.evType]} />
             <CustomSelect label="Voltage" value={vehicleConfig.voltageSystem} onChange={(v) => onVehicleConfigChange('voltageSystem', v as VoltageSystem)} disabled={!isStopped} options={Object.values(VoltageSystem)} />
        </div>

        {/* Column 3: Driving Profile */}
        <div className="flex flex-col space-y-3">
             <h3 className="text-lg font-bold text-text-primary border-b border-border-primary pb-1">Driving Profile</h3>
             <div className="bg-gray-100 border border-gray-300 rounded-md py-2 px-3">
                <label className="block text-sm font-medium text-text-secondary mb-1">Active Driving Cycle</label>
                <p className="text-text-primary font-semibold">{drivingCycle}</p>
             </div>
             
            {isFreestyle ? (
                <div className="flex-grow flex flex-col items-center justify-center space-y-4 pt-4 border-t border-border-primary">
                   <DrivingStyleJoystick onChange={onDrivingStyleChange} />
                   <button onClick={onForcePatternChange} className="w-full text-sm py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-md font-semibold transition-colors">Change Scenario</button>
                </div>
            ) : (
                <div className="flex-grow flex flex-col items-center justify-center p-4 bg-gray-100 rounded-md text-center">
                    <p className="text-sm font-semibold text-text-primary">Standard Driving Cycle Selected</p>
                    <p className="text-xs text-text-secondary mt-1">Vehicle will follow the predefined speed profile. Freestyle controls are disabled.</p>
                </div>
            )}
        </div>

      </div>
    </div>
  );
};

export default ControlPanel;