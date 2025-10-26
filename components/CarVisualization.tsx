import React, { useMemo, useState, useLayoutEffect, useRef } from 'react';
import type { PowerDistribution, SystemMetrics, Scenario, SubSystemName, VehicleConfig } from '../types';
import { TimeOfDay, Weather, Region, Terrain } from '../types';
import { SUBSYSTEMS, getBatteryParameters } from '../constants';
import PowerFlowPathVisualizer from './PowerFlowPathVisualizer';
import {
  ZapIcon, ThermometerIcon, CpuIcon, FanIcon, SpeakerIcon, SunIcon, MoonIcon, SunsetIcon,
  CloudIcon, CloudRainIcon, BuildingIcon, HomeIcon, RoadIcon, MountainIcon, MinusIcon,
  TrendingUpIcon, TrendingDownIcon, PowerIcon, BatteryChargingIcon, MotorIcon, HealthIcon,
  ADASIcon, ThermalIcon, LightbulbIcon, RadioIcon, SnowflakeIcon, GearboxIcon, GatewayIcon,
  ClusterIcon, VCUIcon, DCDCIcon, AirBrakeIcon, WindshieldWiperIcon, SeatHeaterIcon,
  SettingsIcon, SirenIcon, WindowMotorIcon
} from './Icons';


interface CarVisualizationProps {
    powerDistribution: PowerDistribution;
    metrics: SystemMetrics;
    scenario: Scenario;
    vehicleConfig: VehicleConfig;
}

const componentIconMap: Record<SubSystemName, React.ReactNode> = {
    inverter: <CpuIcon />,
    tractionMotor: <MotorIcon />,
    dcdcConverter: <DCDCIcon />,
    batteryThermal: <ThermalIcon />,
    onboardCharger: <BatteryChargingIcon />,
    precharge: <ZapIcon />,
    hvacCompressor: <SnowflakeIcon />,
    ptcHeater: <ThermometerIcon />,
    batteryHeater: <ThermometerIcon />,
    gearbox: <GearboxIcon />,
    bms: <CpuIcon />,
    pdu: <PowerIcon />,
    coolantPumps: <FanIcon />,
    coolingFans: <FanIcon />,
    hvacBlower: <FanIcon />,
    vcu: <VCUIcon />,
    bcm: <CpuIcon />,
    gateway: <GatewayIcon />,
    adasController: <ADASIcon />,
    radar: <RadioIcon />,
    cameras: <RadioIcon />,
    infotainment: <RadioIcon />,
    cluster: <ClusterIcon />,
    audio: <SpeakerIcon />,
    ambientLighting: <LightbulbIcon />,
    wipers: <WindshieldWiperIcon />,
    seatHeaters: <SeatHeaterIcon />,
    hvacActuators: <SettingsIcon />,
    lights: <LightbulbIcon />,
    eps: <MotorIcon />,
    absModule: <AirBrakeIcon />,
    suspension: <VCUIcon />,
    mcu: <CpuIcon/>, airbags: <SirenIcon/>, fogLights: <LightbulbIcon/>, daytimeRunningLights: <LightbulbIcon/>, domeLight: <LightbulbIcon/>, windowMotors: <WindowMotorIcon/>, speakers: <SpeakerIcon/>, fuelPump: <ZapIcon/>, starterMotor: <ZapIcon/>, ecu: <CpuIcon/>, headlights: <LightbulbIcon/>, tailLights: <LightbulbIcon/>, brakeLights: <LightbulbIcon/>, powerSteering: <MotorIcon/>,
};


const ActiveLoadsLog: React.FC<{ powerDistribution: PowerDistribution; totalPower: number }> = ({ powerDistribution, totalPower }) => {
    const activeLoads = useMemo(() => {
        return SUBSYSTEMS
            .map(s => ({ name: s.name, power: powerDistribution[s.id] || 0, isConstant: s.isConstant }))
            .filter(s => s.power > 1)
            .sort((a, b) => b.power - a.power)
            .slice(0, 8);
    }, [powerDistribution]);

    let glowClass = 'shadow-[0_0_15px_rgba(74,222,128,0.5)]'; // green
    if (totalPower > 50000) glowClass = 'shadow-[0_0_15px_rgba(239,68,68,0.7)]'; // red
    else if (totalPower > 5000) glowClass = 'shadow-[0_0_15px_rgba(250,204,21,0.6)]'; // yellow

    return (
        <div className={`absolute top-4 left-4 z-30 glass-pane p-3 flex flex-col space-y-1 pointer-events-auto w-48 h-56 transition-all duration-500 ${glowClass}`}>
            <h4 className="text-sm font-bold text-accent-orange text-center border-b border-border-primary pb-1">Active Loads</h4>
            <div className="overflow-y-auto text-xs space-y-1 pr-1">
                {activeLoads.length > 0 ? activeLoads.map(load => (
                    <div key={load.name} className="flex justify-between items-center">
                        <div className="flex items-center gap-1.5 truncate">
                            <div className={`w-1.5 h-1.5 rounded-full ${load.isConstant ? 'bg-sky-400' : 'bg-green-400'}`} title={load.isConstant ? 'Constant Load' : 'Variable Load'} />
                            <span className="text-text-primary truncate">{load.name}</span>
                        </div>
                        <span className="text-text-secondary font-mono flex-shrink-0">{load.power.toFixed(0)}W</span>
                    </div>
                )) : <p className="text-text-secondary italic text-center pt-4">System Idle</p>}
            </div>
        </div>
    );
};


const ScenarioDisplay: React.FC<{ scenario: Scenario }> = ({ scenario }) => {
  const timeIcon = { [TimeOfDay.Day]: <SunIcon />, [TimeOfDay.Dusk]: <SunsetIcon />, [TimeOfDay.Night]: <MoonIcon /> }[scenario.timeOfDay];
  const weatherIcon = { [Weather.Sunny]: <SunIcon className="text-yellow-500" />, [Weather.Cloudy]: <CloudIcon />, [Weather.Rainy]: <CloudRainIcon />, [Weather.Snowy]: <SnowflakeIcon /> }[scenario.weather];
  const regionIcon = { [Region.City]: <BuildingIcon />, [Region.Suburban]: <HomeIcon />, [Region.Highway]: <RoadIcon /> }[scenario.region];
  const terrainIcon = { [Terrain.Smooth]: <MinusIcon />, [Terrain.SemiSmooth]: <RoadIcon />, [Terrain.Rough]: <MountainIcon />, [Terrain.Hilly]: <TrendingUpIcon /> }[scenario.terrain];

  const ScenarioItem: React.FC<{ icon: React.ReactNode; label: string }> = ({ icon, label }) => (
    <div className="flex items-center gap-2 text-sm">
      <div className="w-5 h-5 flex items-center justify-center text-accent-orange">{icon}</div>
      <span className="text-text-primary font-medium">{label}</span>
    </div>
  );

  return (
    <div className="absolute top-4 right-4 z-30 glass-pane p-3 flex flex-col space-y-2 pointer-events-auto">
      <ScenarioItem icon={timeIcon} label={scenario.timeOfDay} />
      <ScenarioItem icon={weatherIcon} label={scenario.weather} />
      <ScenarioItem icon={regionIcon} label={scenario.region} />
      <ScenarioItem icon={terrainIcon} label={scenario.terrain} />
    </div>
  );
};

const ComponentBox: React.FC<{ name: string; icon: React.ReactNode; power: number; maxPower: number; isConstant: boolean; isRegen?: boolean; large?: boolean }>
  = ({ name, icon, power, maxPower, isConstant, isRegen = false, large = false }) => {
  const powerDisplay = power > 1000 ? `${(power / 1000).toFixed(1)} kW` : `${power.toFixed(0)} W`;
  
  const isActive = power > 1;

  const getGlowClass = (power: number, maxPower: number) => {
    if (!isActive) return '';
    if(isRegen) return 'shadow-[0_0_10px_2px_rgba(74,222,128,0.6)]';
    const ratio = maxPower > 0 ? power / maxPower : 0;
    if (ratio > 0.7) return 'shadow-[0_0_10px_2px_rgba(239,68,68,0.6)]'; // red
    if (ratio > 0.3) return 'shadow-[0_0_10px_2px_rgba(250,204,21,0.5)]'; // yellow
    return 'shadow-[0_0_10px_2px_rgba(74,222,128,0.4)]'; // green
  };

  const glowClass = getGlowClass(power, maxPower);

  const getStatus = () => {
    if (isRegen) return { text: 'Regenerating', color: 'text-green-500' };
    if (isActive) return { text: 'Active', color: 'text-orange-500' };
    return { text: 'Idle', color: 'text-gray-400' };
  };
  const status = getStatus();

  return (
    <div className="relative group">
        {/* Tooltip */}
        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-max max-w-xs p-3 text-xs
                        bg-gray-800 text-white rounded-md shadow-lg pointer-events-none
                        opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50">
            <h6 className="font-bold text-sm mb-1">{name}</h6>
            <div className="space-y-1 text-left">
                <div className="flex justify-between gap-4"><span className="font-semibold text-gray-400">Status:</span> <span className={`${status.color} font-medium`}>{status.text}</span></div>
                <div className="flex justify-between gap-4"><span className="font-semibold text-gray-400">Max Power:</span> <span className="font-mono">{maxPower.toFixed(0)} W</span></div>
                <div className="flex justify-between gap-4"><span className="font-semibold text-gray-400">Efficiency:</span> <span className="font-mono">~95% (Nominal)</span></div>
            </div>
            <div className="absolute left-1/2 -translate-x-1/2 top-full w-0 h-0 border-x-4 border-x-transparent border-t-4 border-t-gray-800"></div>
        </div>
        
        <div className={`rounded-lg border-2 bg-white border-gray-300 flex flex-col items-center justify-center transition-all duration-300 relative text-center ${glowClass} ${large ? 'p-2 w-32 h-20' : 'p-1 w-24 h-14'}`}>
          <div className="absolute top-1 right-1 flex gap-0.5">
              <div className={`w-1.5 h-1.5 rounded-full bg-sky-400 transition-opacity ${isConstant && isActive ? 'opacity-100' : 'opacity-25'}`} title="Constant Load Active" />
              <div className={`w-1.5 h-1.5 rounded-full bg-green-400 transition-opacity ${!isConstant && isActive ? 'opacity-100' : 'opacity-25'}`} title="Variable Load Active" />
          </div>
          <div className={`flex items-center justify-center ${isRegen ? 'text-green-500' : 'text-orange-500'} ${large ? 'w-8 h-8 mb-1' : 'w-5 h-5 mb-0.5'}`}>{icon}</div>
          <p className={`font-bold text-text-primary leading-tight ${large ? 'text-xs' : 'text-[10px]'}`}>{name}</p>
          <p className={`font-mono ${isRegen ? 'text-green-500' : 'text-text-secondary'} ${large ? 'text-[11px]' : 'text-[9px]'}`}>
            {isActive ? powerDisplay : 'Idle'}
          </p>
        </div>
    </div>
  );
};

const CANVAS_WIDTH = 1150;
const CANVAS_HEIGHT = 720;

const componentPositions = {
    hvBattery:      { x: 300, y: 20, width: 96, height: 56 },
    bms:            { x: 470, y: 20, width: 96, height: 56 },
    pdu:            { x: 640, y: 20, width: 96, height: 56 },
    inverter:       { x: 50, y: 120, width: 128, height: 80 },
    tractionMotor:  { x: 50, y: 230, width: 128, height: 80 },
    batteryThermal: { x: 250, y: 140, width: 96, height: 56 },
    onboardCharger: { x: 360, y: 140, width: 96, height: 56 },
    precharge:      { x: 250, y: 210, width: 96, height: 56 },
    hvacCompressor: { x: 360, y: 210, width: 96, height: 56 },
    ptcHeater:      { x: 250, y: 280, width: 96, height: 56 },
    batteryHeater:  { x: 360, y: 280, width: 96, height: 56 },
    dcdcConverter:  { x: 570, y: 120, width: 128, height: 80 },
    gearbox:        { x: 520, y: 250, width: 96, height: 56 },
    vcu:            { x: 520, y: 320, width: 96, height: 56 },
    radar:          { x: 520, y: 390, width: 96, height: 56 },
    audio:          { x: 520, y: 460, width: 96, height: 56 },
    hvacActuators:  { x: 520, y: 530, width: 96, height: 56 },
    suspension:     { x: 520, y: 600, width: 96, height: 56 },
    coolantPumps:   { x: 630, y: 250, width: 96, height: 56 },
    bcm:            { x: 630, y: 320, width: 96, height: 56 },
    cameras:        { x: 630, y: 390, width: 96, height: 56 },
    ambientLighting:{ x: 630, y: 460, width: 96, height: 56 },
    lights:         { x: 630, y: 530, width: 96, height: 56 },
    eps:            { x: 630, y: 600, width: 96, height: 56 },
    coolingFans:    { x: 740, y: 250, width: 96, height: 56 },
    gateway:        { x: 740, y: 320, width: 96, height: 56 },
    infotainment:   { x: 740, y: 390, width: 96, height: 56 },
    wipers:         { x: 740, y: 460, width: 96, height: 56 },
    seatHeaters:    { x: 740, y: 530, width: 96, height: 56 },
    absModule:      { x: 740, y: 600, width: 96, height: 56 },
    hvacBlower:     { x: 850, y: 250, width: 96, height: 56 },
    adasController: { x: 850, y: 320, width: 96, height: 56 },
    cluster:        { x: 850, y: 390, width: 96, height: 56 },
};

const StatPill: React.FC<{ icon: React.ReactNode; title: string; value: string; unit: string; colorClass: string; tooltip: string; }> = ({ icon, title, value, unit, colorClass, tooltip }) => (
    <div className="glass-pane p-2 w-48 flex items-center gap-3 pointer-events-auto rounded-full" title={tooltip}>
        <div className={`p-1.5 rounded-full ${colorClass}`}>
            {icon}
        </div>
        <div>
            <p className="text-sm font-bold text-text-primary leading-tight">{value} <span className="text-xs font-normal text-text-secondary">{unit}</span></p>
            <p className="text-xs text-text-secondary leading-tight">{title}</p>
        </div>
    </div>
);

const CarVisualization: React.FC<CarVisualizationProps> = ({ powerDistribution, metrics, scenario, vehicleConfig }) => {
    const subsystemMap = useMemo(() => Object.fromEntries(SUBSYSTEMS.map(s => [s.id, s])), []);
    const isRegen = metrics.batteryCurrent > 0;
    
    const containerRef = useRef<HTMLDivElement>(null);
    const [scale, setScale] = useState(1);

    useLayoutEffect(() => {
        const calculateScale = () => {
            if (containerRef.current) {
                const { width, height } = containerRef.current.getBoundingClientRect();
                const scaleX = width / (CANVAS_WIDTH + 200); // Add padding for stats
                const scaleY = height / (CANVAS_HEIGHT + 40);
                setScale(Math.min(scaleX, scaleY, 1)); // Cap scale at 1
            }
        };

        calculateScale();
        const resizeObserver = new ResizeObserver(calculateScale);
        if (containerRef.current) {
            resizeObserver.observe(containerRef.current);
        }
        return () => resizeObserver.disconnect();
    }, []);

    const getSubsystem = (id: SubSystemName) => ({
        ...subsystemMap[id],
        power: powerDistribution[id] || 0,
        icon: componentIconMap[id]
    });

    const componentsToRender = Object.keys(componentPositions) as (keyof typeof componentPositions)[];

    const batteryParams = getBatteryParameters(vehicleConfig);
    const totalCapacityKWh = (batteryParams.capacityWh * (metrics.batterySoh / 100)) / 1000;
    const availableCapacityKWh = totalCapacityKWh * (metrics.batteryCharge / 100);
  
  return (
    <div ref={containerRef} className="w-full h-full glass-pane p-2 relative shadow-inner flex items-center justify-center overflow-hidden">
        
        {/* Fixed UI overlays */}
        <ActiveLoadsLog powerDistribution={powerDistribution} totalPower={metrics.totalPowerDraw} />
        <ScenarioDisplay scenario={scenario} />

        {/* Left Stat Stack */}
        <div className="absolute top-1/2 -translate-y-1/2 left-4 z-30 flex flex-col gap-3">
          <StatPill icon={<PowerIcon className="h-5 w-5 text-white" />} title="Total Power" value={metrics.totalPowerDraw.toFixed(0)} unit="W" colorClass="bg-orange-500" tooltip="Total combined power draw of all subsystems." />
          <StatPill icon={<BatteryChargingIcon className="h-5 w-5 text-white" />} title="Capacity" value={`${availableCapacityKWh.toFixed(1)} / ${totalCapacityKWh.toFixed(1)}`} unit="kWh" colorClass="bg-yellow-600" tooltip="Available vs. Total Battery Capacity (kWh)." />
          <StatPill icon={<BatteryChargingIcon className="h-5 w-5 text-white" />} title="SoC" value={metrics.batteryCharge.toFixed(1)} unit="%" colorClass="bg-yellow-500" tooltip="State of Charge: Remaining battery energy as a percentage." />
          <StatPill icon={<HealthIcon className="h-5 w-5 text-white" />} title="SoH" value={metrics.batterySoh.toFixed(2)} unit="%" colorClass="bg-red-600" tooltip="State of Health: Battery's condition relative to new, affecting capacity and performance." />
        </div>

        {/* Right Stat Stack */}
        <div className="absolute top-1/2 -translate-y-1/2 right-4 z-30 flex flex-col gap-3">
           <StatPill icon={<ZapIcon className="h-5 w-5 text-white" />} title="Voltage" value={metrics.batteryVoltage.toFixed(1)} unit="V" colorClass="bg-yellow-400" tooltip="Current electrical potential of the battery." />
          <StatPill icon={<ZapIcon className="h-5 w-5 text-white" />} title="Current" value={metrics.batteryCurrent.toFixed(1)} unit="A" colorClass="bg-orange-400" tooltip="Flow of electrical charge. Negative is discharging, positive is charging (regen)." />
          <StatPill icon={<ThermometerIcon className="h-5 w-5 text-white" />} title="Sys Temp" value={metrics.systemTemp.toFixed(1)} unit="°C" colorClass="bg-red-500" tooltip="Internal temperature of the battery system." />
          <StatPill icon={<ThermalIcon className="h-5 w-5 text-white" />} title="Thermal Load" value={metrics.thermalLoadPercent.toFixed(0)} unit="%" colorClass="bg-rose-500" tooltip="Percentage of maximum thermal system (heating/cooling) power currently being used." />
          <StatPill icon={<BatteryChargingIcon className="h-5 w-5 text-white" />} title="Regen Eff" value={metrics.regenEfficiencyPercent.toFixed(0)} unit="%" colorClass="bg-amber-500" tooltip="Efficiency of converting kinetic energy back into stored charge via regenerative braking." />
        </div>

      <div
        style={{
          width: CANVAS_WIDTH,
          height: CANVAS_HEIGHT,
          transform: `scale(${scale})`,
          transformOrigin: 'center center',
        }}
        className="relative flex-shrink-0"
      >
        <PowerFlowPathVisualizer 
          powerDistribution={powerDistribution}
          metrics={metrics}
          componentPositions={componentPositions}
        />
        
        {componentsToRender.map(id => {
            const pos = componentPositions[id as keyof typeof componentPositions];
            const isLarge = ['inverter', 'tractionMotor', 'dcdcConverter'].includes(id);
            const sub = id === 'hvBattery' 
                ? { name: 'HV Battery', icon: <BatteryChargingIcon />, power: Math.abs(metrics.batteryCurrent * metrics.batteryVoltage), maxPower: 50000, isConstant: false, isRegen: isRegen }
                : getSubsystem(id as SubSystemName);

            if (!sub || !pos) return null;

            return (
                <div key={id} style={{ position: 'absolute', left: pos.x, top: pos.y }}>
                    <ComponentBox {...sub} large={isLarge} />
                </div>
            );
        })}
      </div>
    </div>
  );
};

export default CarVisualization;