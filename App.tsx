import React, { useState, useEffect, useRef, useCallback } from 'react';
import ControlPanel from './components/ControlPanel';
import CarVisualization from './components/CarVisualization';
import Dashboard from './components/Dashboard';
import SetupModal from './components/SetupModal';
import { AlertTriangleIcon, ClockIcon } from './components/Icons';
import { SimulationState, CarAction, EVType, Powertrain, VoltageSystem, TimeOfDay, Weather, Region, EV_SUBTYPES, DrivingStyle, RoadCondition, TrafficDensity, Terrain, DrivingCycle } from './types';
import type { VehicleConfig, Scenario, CarState, SystemMetrics, PowerDistribution, Alert, HistoryEntry, SubSystemName, SimulationSummary, SimulationSnapshot } from './types';
import { INITIAL_POWER_DISTRIBUTION, SIMULATION_TICK_RATE_MS, SUBSYSTEMS, getBatteryParameters } from './constants';
import { runSimulationTick, forceUpdateScenario } from './services/simulationService';
import { generateReport } from './services/reportService';
import PowerHistoryChart from './components/charts/PowerHistoryChart';
import BatteryHistoryChart from './components/charts/BatteryHistoryChart';
import PowerDrainBreakdownChart from './components/charts/PowerDrainBreakdownChart';

const AlertLog: React.FC<{alerts: Alert[]}> = ({ alerts }) => (
    <div className="flex flex-col gap-4">
        <h3 className="text-xl font-bold text-text-primary px-1 flex items-center"><AlertTriangleIcon className="w-5 h-5 mr-2 text-red-500"/>Active Alerts</h3>
        <div className="glass-pane p-4 h-40 overflow-y-auto space-y-2">
             {alerts.length > 0 ? alerts.map(alert => (
                <div key={alert.id} className="text-sm bg-red-100 border-l-4 border-red-500 p-2 rounded-r-md">
                    <p className="text-red-800 font-semibold">{new Date(alert.timestamp).toLocaleTimeString()}: <span className="font-normal text-red-700">{alert.message}</span></p>
                </div>
            )).reverse() : <p className="text-text-secondary text-center italic mt-4">No active alerts.</p>}
        </div>
    </div>
);

const SummaryModal: React.FC<{ summary: SimulationSummary | null; onClose: () => void }> = ({ summary, onClose }) => {
    if (!summary) return null;
    
    const ConfigDisplay: React.FC<{title: string, data: object}> = ({title, data}) => (
        <div>
            <h4 className="font-bold text-lg text-accent-orange mb-2">{title}</h4>
            <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
            {Object.entries(data).map(([key, value]) => (
                <div key={key} className="flex justify-between border-b border-gray-200 py-0.5">
                    <span className="text-text-secondary capitalize">{key.replace(/([A-Z])/g, ' $1')}:</span>
                    <strong className="text-text-primary">{String(value)}</strong>
                </div>
            ))}
            </div>
        </div>
    )

    return (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={onClose}>
            <div className="glass-pane p-6 rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
                <h2 className="text-3xl font-bold text-text-primary mb-4">Simulation Report</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                    <ConfigDisplay title="Vehicle Configuration" data={summary.vehicleConfig} />
                    <ConfigDisplay title="Environment Snapshot" data={{
                        timeOfDay: summary.scenario.timeOfDay,
                        weather: summary.scenario.weather,
                        region: summary.scenario.region,
                        terrain: summary.scenario.terrain,
                    }}/>
                </div>
                 <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 text-center mb-6">
                    <div className="glass-pane p-3"><p className="text-sm text-text-secondary">Duration</p><p className="text-xl font-bold">{formatTime(summary.duration)}</p></div>
                    <div className="glass-pane p-3"><p className="text-sm text-text-secondary">Avg. Power</p><p className="text-xl font-bold">{summary.avgPowerDraw.toFixed(0)}W</p></div>
                    <div className="glass-pane p-3"><p className="text-sm text-text-secondary">Peak Power</p><p className="text-xl font-bold">{summary.peakPowerDraw.toFixed(0)}W</p></div>
                    <div className="glass-pane p-3"><p className="text-sm text-text-secondary">Final Battery</p><p className="text-xl font-bold">{summary.finalBattery.toFixed(1)}%</p></div>
                    <div className="glass-pane p-3"><p className="text-sm text-text-secondary text-red-500">Overloads</p><p className="text-xl font-bold text-red-500">{summary.overloadEvents}</p></div>
                    <div className="glass-pane p-3"><p className="text-sm text-text-secondary text-orange-500">Temp Warnings</p><p className="text-xl font-bold text-orange-500">{summary.tempWarnings}</p></div>
                </div>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
                   <PowerHistoryChart data={summary.history} events={[]} />
                   <BatteryHistoryChart data={summary.history} events={[]} />
                </div>
                <PowerDrainBreakdownChart powerTotals={summary.powerTotals} />
                <button onClick={onClose} className="mt-6 w-full py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-md font-semibold transition-colors">Close</button>
            </div>
        </div>
    );
};

const formatTime = (seconds: number) => {
    const totalSeconds = Math.floor(seconds);
    const hours = Math.floor(totalSeconds / 3600);
    const mins = Math.floor((totalSeconds % 3600) / 60);
    const secs = totalSeconds % 60;
    if (hours > 0) {
      return `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
};


const SimulationHeader: React.FC<{
    elapsedTime: number;
    duration: number;
    simulationState: SimulationState;
}> = ({ elapsedTime, duration, simulationState }) => {
    const progress = duration > 0 ? (elapsedTime / duration) * 100 : 0;
    
    let progressBarColor = 'bg-gray-200';
    let progressFillColor = 'bg-gray-400';
    if (simulationState === SimulationState.Running) {
        progressFillColor = 'bg-gradient-to-r from-orange-500 to-red-500';
    } else if (simulationState === SimulationState.Paused) {
        progressFillColor = 'bg-yellow-500';
    }

    return (
        <header className="mb-4">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-2">
                <div>
                    <h1 className="text-3xl font-black text-text-primary tracking-tight">Intelligent Simulator for Electric Vehicle Powertrain with Regen and Auxiliary Systems</h1>
                    <p className="mt-1 text-lg text-text-secondary">High-Fidelity EV Electrical Architecture Simulation.</p>
                </div>
                <div className="flex flex-col items-end gap-2 mt-2 sm:mt-0">
                    <div className="flex gap-4 glass-pane p-2 px-4 text-sm font-semibold">
                        <div className="flex items-center gap-2" title="Virtual Simulation Time"><ClockIcon className="w-4 h-4 text-accent-orange" /><span>{formatTime(elapsedTime)} / {formatTime(duration)}</span></div>
                    </div>
                </div>
            </div>
            <div className={`w-full ${progressBarColor} rounded-full h-1.5 mt-2`}>
                <div className={`h-1.5 rounded-full ${progressFillColor} transition-all duration-500`} style={{ width: `${progress}%` }}></div>
            </div>
        </header>
    );
};


const App: React.FC = () => {
    const [simulationState, setSimulationState] = useState<SimulationState>(SimulationState.Stopped);
    const [drivingStyle, setDrivingStyle] = useState<DrivingStyle>(DrivingStyle.Normal);
    const [drivingCycle, setDrivingCycle] = useState<DrivingCycle>(DrivingCycle.Freestyle);
    const [isSetupModalOpen, setIsSetupModalOpen] = useState(false);
    
    const getDefaultVehicleConfig = (): VehicleConfig => ({
        evType: EVType.CompactEV,
        subType: EV_SUBTYPES[EVType.CompactEV][0],
        powertrain: Powertrain.EV,
        voltageSystem: VoltageSystem['400V'],
    });

    const getDefaultScenario = (): Scenario => ({
        timeOfDay: TimeOfDay.Day,
        weather: Weather.Sunny,
        region: Region.City,
        traffic: TrafficDensity.Medium,
        roadCondition: RoadCondition.Dry,
        outsideTemp: 22,
        terrain: Terrain.Smooth,
    });
    
    const getDefaultCarState = (): CarState => ({
        speed: 0,
        action: CarAction.Idle,
        hvacOn: false,
        lightsOn: false,
        wipersOn: false,
        seatHeatersOn: false,
        isIgnitionCycle: true,
    });

    const getDefaultSystemMetrics = (config: VehicleConfig): SystemMetrics => {
        const batteryParams = getBatteryParameters(config);
        return {
            batteryCharge: 100,
            batterySoh: 100,
            batteryVoltage: batteryParams.nominalVoltage,
            batteryCurrent: 0,
            systemTemp: 25,
            totalPowerDraw: 0,
            availablePower: batteryParams.capacityWh > 10000 ? 50000 : 15000,
            thermalLoadPercent: 0,
            regenEfficiencyPercent: 0,
        };
    };

    const [vehicleConfig, setVehicleConfig] = useState<VehicleConfig>(getDefaultVehicleConfig());
    const [scenario, setScenario] = useState<Scenario>(getDefaultScenario());
    const [carState, setCarState] = useState<CarState>(getDefaultCarState());
    const [systemMetrics, setSystemMetrics] = useState<SystemMetrics>(getDefaultSystemMetrics(vehicleConfig));
    const [powerDistribution, setPowerDistribution] = useState<PowerDistribution>(INITIAL_POWER_DISTRIBUTION);
    const [alerts, setAlerts] = useState<Alert[]>([]);
    const [history, setHistory] = useState<HistoryEntry[]>([]);
    const [summary, setSummary] = useState<SimulationSummary | null>(null);
    const [powerTotals, setPowerTotals] = useState<Record<SubSystemName, number>>({} as Record<SubSystemName, number>);
    const [patternChangeEvents, setPatternChangeEvents] = useState<number[]>([]);
    
    const [virtualDuration, setVirtualDuration] = useState(300);
    const [actualDuration, setActualDuration] = useState(300);
    const [virtualElapsedTime, setVirtualElapsedTime] = useState(0);
    const [actualElapsedTime, setActualElapsedTime] = useState(0);

    const [snapshots, setSnapshots] = useState<SimulationSnapshot[]>([]);
    const [isGeneratingReport, setIsGeneratingReport] = useState(false);

    const simulationIntervalRef = useRef<number | null>(null);
    const alertCountRef = useRef({ overload: 0, temp: 0 });
    const initialConfigRef = useRef({ vehicle: getDefaultVehicleConfig(), scenario: getDefaultScenario()});
    
    const snapshotIntervals = useRef([0.2, 0.4, 0.6, 0.8, 1.0]);
    const snapshotsTaken = useRef<number[]>([]);
    
    const handleStop = useCallback(async (isNaturalCompletion = false) => {
        if (simulationState === SimulationState.Stopped) return;

        setSimulationState(SimulationState.Stopped);
        const finalVirtualElapsedTime = virtualElapsedTime;
        
        if (finalVirtualElapsedTime > 0) {
            setIsGeneratingReport(true);
            const avgPowerDraw = history.length > 0 ? history.reduce((sum, h) => sum + h.totalPowerDraw, 0) / history.length : 0;
            const peakPowerDraw = history.length > 0 ? Math.max(...history.map(h => h.totalPowerDraw)) : 0;
            
            const summaryData: SimulationSummary = {
                duration: Math.round(finalVirtualElapsedTime),
                avgPowerDraw,
                peakPowerDraw,
                finalBattery: systemMetrics.batteryCharge,
                overloadEvents: alertCountRef.current.overload,
                tempWarnings: alertCountRef.current.temp,
                vehicleConfig: initialConfigRef.current.vehicle,
                scenario: initialConfigRef.current.scenario,
                history: [...history],
                powerTotals,
            };

            const finalSnapshots = [...snapshots];
            if (!isNaturalCompletion && snapshotsTaken.current.slice(-1)[0] !== 1.0) {
                 finalSnapshots.push({ elapsedTime: Math.round(finalVirtualElapsedTime), carState, systemMetrics, scenario });
            }
            
            setSummary(summaryData);
            setIsGeneratingReport(false);
        }
        
        resetState(vehicleConfig);
    }, [simulationState, virtualElapsedTime, history, systemMetrics, powerTotals, snapshots, carState, scenario, vehicleConfig]);

    const tick = useCallback(async () => {
        const timeRatio = virtualDuration > 0 && actualDuration > 0 ? virtualDuration / actualDuration : 1;
        const deltaActualSeconds = SIMULATION_TICK_RATE_MS / 1000;
        const deltaVirtualSeconds = deltaActualSeconds * timeRatio;

        const newVirtualElapsedTime = virtualElapsedTime + deltaVirtualSeconds;
        const newActualElapsedTime = actualElapsedTime + deltaActualSeconds;
        
        const { nextCarState, nextSystemMetrics, nextPowerDistribution, newAlerts, nextScenario, targetSpeed } = runSimulationTick(vehicleConfig, carState, systemMetrics, scenario, drivingStyle, drivingCycle, newVirtualElapsedTime, alerts, deltaVirtualSeconds);
        
        setCarState(nextCarState);
        setSystemMetrics(nextSystemMetrics);
        setPowerDistribution(nextPowerDistribution);
        setScenario(nextScenario);

        setPowerTotals(prevTotals => {
            const newTotals = {...prevTotals};
            for (const key in nextPowerDistribution) {
                const subSystem = key as SubSystemName;
                newTotals[subSystem] = (newTotals[subSystem] || 0) + nextPowerDistribution[subSystem] * (deltaVirtualSeconds / 3600); // Watt-hours
            }
            return newTotals;
        });

        if (newAlerts.length > 0) {
            setAlerts(prev => [...newAlerts, ...prev].slice(0, 10));
            newAlerts.forEach(alert => {
                if (alert.message.includes('OVERLOAD') || alert.message.includes('breach')) alertCountRef.current.overload++;
                if (alert.message.includes('Temperature')) alertCountRef.current.temp++;
            });
        }

        setHistory(prev => [...prev.slice(-300), {
            timestamp: Date.now(),
            totalPowerDraw: nextSystemMetrics.totalPowerDraw,
            batteryCharge: nextSystemMetrics.batteryCharge,
            speed: nextCarState.speed,
            targetSpeed: targetSpeed
        }]);

        const progress = newActualElapsedTime / actualDuration;
        const nextSnapshotMark = snapshotIntervals.current.find(mark => progress >= mark && !snapshotsTaken.current.includes(mark));

        if (nextSnapshotMark) {
            snapshotsTaken.current.push(nextSnapshotMark);
            setSnapshots(prev => [...prev, { elapsedTime: Math.round(newVirtualElapsedTime), carState: nextCarState, systemMetrics: nextSystemMetrics, scenario: nextScenario }]);
        }

        setVirtualElapsedTime(newVirtualElapsedTime);
        setActualElapsedTime(newActualElapsedTime);

        if (newActualElapsedTime >= actualDuration) {
            handleStop(true);
        }
    }, [vehicleConfig, carState, systemMetrics, scenario, drivingStyle, drivingCycle, alerts, virtualElapsedTime, actualElapsedTime, virtualDuration, actualDuration, handleStop]);

    useEffect(() => {
        if (simulationState === SimulationState.Running) {
            simulationIntervalRef.current = window.setInterval(tick, SIMULATION_TICK_RATE_MS);
        } else {
            if (simulationIntervalRef.current) clearInterval(simulationIntervalRef.current);
        }
        return () => {
            if (simulationIntervalRef.current) clearInterval(simulationIntervalRef.current);
        };
    }, [simulationState, tick]);
    
    const resetState = (newConfig: VehicleConfig) => {
        setCarState(getDefaultCarState());
        setSystemMetrics(getDefaultSystemMetrics(newConfig));
        setPowerDistribution(INITIAL_POWER_DISTRIBUTION);
        setAlerts([]);
        setHistory([]);
        setScenario(getDefaultScenario());
        setDrivingStyle(DrivingStyle.Normal);
        alertCountRef.current = { overload: 0, temp: 0 };
        setPowerTotals({} as Record<SubSystemName, number>);
        setPatternChangeEvents([]);
        setVirtualElapsedTime(0);
        setActualElapsedTime(0);
        setSnapshots([]);
        snapshotsTaken.current = [];
    }

    const handleStartRequest = () => {
        if (simulationState === SimulationState.Stopped) {
            setIsSetupModalOpen(true);
        } else {
             setSimulationState(SimulationState.Running);
        }
    };
    
    const handleFinalStart = ( newVehicleConfig: VehicleConfig, newScenario: Scenario, vDuration: number, aDuration: number, newDrivingCycle: DrivingCycle) => {
        setVehicleConfig(newVehicleConfig);
        setScenario(newScenario);
        setVirtualDuration(vDuration);
        setActualDuration(aDuration);
        setDrivingCycle(newDrivingCycle);
        resetState(newVehicleConfig);
        initialConfigRef.current = { vehicle: newVehicleConfig, scenario: newScenario };
        setSimulationState(SimulationState.Running);
        setIsSetupModalOpen(false);
    };

    const handlePause = () => setSimulationState(SimulationState.Paused);

    const handleForcePatternChange = () => {
        if (simulationState !== SimulationState.Running || drivingCycle !== DrivingCycle.Freestyle) return;
        setScenario(forceUpdateScenario());
        setPatternChangeEvents(prev => [...prev, Date.now()]);
    };
    
    const handleVehicleConfigChange = <K extends keyof VehicleConfig>(key: K, value: VehicleConfig[K]) => {
      const newConfig = {...vehicleConfig, [key]: value};
      if (key === 'evType') {
        newConfig.subType = EV_SUBTYPES[value as EVType][0];
        // Auto-select a reasonable voltage system for the type
        if([EVType.CompactEV, EVType.SubCompactEVSedan, EVType.SubCompactEVSUV, EVType.EVHatchback, EVType.LightCommercialEV, EVType.HeavyCommercialEV].includes(value as EVType)) {
          newConfig.voltageSystem = VoltageSystem['400V'];
        }
        else if (value === EVType.EScooter) newConfig.voltageSystem = VoltageSystem['72V'];
        else newConfig.voltageSystem = VoltageSystem['48V'];
      }
      setVehicleConfig(newConfig);
      resetState(newConfig);
    }
    
     const handleScenarioChange = <K extends keyof Scenario>(key: K, value: Scenario[K]) => {
      setScenario(prevState => ({...prevState, [key]: value}));
    }
    
    return (
        <div className="h-screen bg-bg-primary text-text-primary font-sans flex flex-col">
            {isGeneratingReport && (
                <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center">
                    <div className="text-center">
                        <p className="text-xl font-bold">Generating Report...</p>
                        <p className="text-text-secondary">Please wait, this may take a moment.</p>
                    </div>
                </div>
            )}
            <SummaryModal summary={summary} onClose={() => setSummary(null)} />
            <SetupModal 
                isOpen={isSetupModalOpen}
                onClose={() => setIsSetupModalOpen(false)}
                onStart={handleFinalStart}
                defaultVehicleConfig={getDefaultVehicleConfig()}
                defaultScenario={getDefaultScenario()}
            />
            <div className="flex-none px-4 sm:px-6 lg:px-8 pt-4">
                <SimulationHeader
                    elapsedTime={virtualElapsedTime}
                    duration={virtualDuration}
                    simulationState={simulationState}
                />
            </div>
            <main className="flex-grow min-h-0 px-4 sm:px-6 lg:px-8 pb-4 flex flex-col gap-6">
                <div className="flex-grow min-h-0 flex flex-col lg:flex-row gap-6">
                    <div className="lg:w-2/3 h-full">
                         <CarVisualization
                            powerDistribution={powerDistribution}
                            metrics={systemMetrics}
                            scenario={scenario}
                            vehicleConfig={vehicleConfig}
                         />
                    </div>
                    <div className="lg:w-1/3 h-full flex flex-col gap-6 overflow-y-auto pr-2">
                       <ControlPanel
                          simulationState={simulationState}
                          onStart={handleStartRequest}
                          onPause={handlePause}
                          onStop={() => handleStop(false)}
                          vehicleConfig={vehicleConfig}
                          onVehicleConfigChange={handleVehicleConfigChange}
                          scenario={scenario}
                          onScenarioChange={handleScenarioChange}
                          drivingCycle={drivingCycle}
                          drivingStyle={drivingStyle}
                          onDrivingStyleChange={setDrivingStyle}
                          onForcePatternChange={handleForcePatternChange}
                       />
                       <AlertLog alerts={alerts} />
                    </div>
                </div>
                <div className="flex-none">
                    <Dashboard metrics={systemMetrics} history={history} powerDistribution={powerDistribution} patternChangeEvents={patternChangeEvents} />
                </div>
            </main>
        </div>
    );
};

export default App;