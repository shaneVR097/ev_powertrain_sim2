import React from 'react';
import type { PowerDistribution, SystemMetrics, SubSystemName } from '../types';
import { SUBSYSTEMS } from '../constants';

interface Position { x: number; y: number; width: number; height: number; }
type ComponentPositions = Record<string, Position>;

interface PowerFlowPathVisualizerProps {
  powerDistribution: PowerDistribution;
  metrics: SystemMetrics;
  componentPositions: ComponentPositions;
}

const AnimatedPath: React.FC<{
  points: {x: number, y: number}[];
  type: 'hv' | 'lv' | 'regen';
  isActive: boolean;
  isReversed?: boolean;
}> = ({ points, type, isActive, isReversed = false }) => {
  if (!isActive || points.length < 2) return null;

  const d = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  
  const strokeColor = {
    hv: '#facc15',     // yellow-400
    regen: '#4ade80',   // green-400
    lv: '#fb923c'       // orange-400
  }[type];

  return (
    <>
      <path d={d} stroke="rgba(209, 213, 219, 1)" strokeWidth="5" fill="none" strokeLinecap="round" />
      <path d={d} stroke={strokeColor} strokeWidth="3" fill="none" strokeLinecap="round" strokeDasharray="10 15" >
        <animate
          attributeName="stroke-dashoffset"
          from={isReversed ? "0" : "25"}
          to={isReversed ? "25" : "0"}
          dur="1.5s"
          repeatCount="indefinite"
        />
      </path>
    </>
  );
};

const getConnectorPoint = (pos: Position, side: 'top' | 'bottom' | 'left' | 'right', offset = 0) => {
    switch(side) {
        case 'top': return { x: pos.x + pos.width / 2 + offset, y: pos.y };
        case 'bottom': return { x: pos.x + pos.width / 2 + offset, y: pos.y + pos.height };
        case 'left': return { x: pos.x, y: pos.y + pos.height / 2 + offset };
        case 'right': return { x: pos.x + pos.width, y: pos.y + pos.height / 2 + offset };
    }
}

const PowerFlowPathVisualizer: React.FC<PowerFlowPathVisualizerProps> = ({
    powerDistribution,
    metrics,
    componentPositions,
}) => {
    const p = componentPositions;
    const isRegen = metrics.batteryCurrent > 1;
    const totalBatteryFlow = Math.abs(metrics.batteryCurrent * metrics.batteryVoltage);

    const isTractionActive = !isRegen && powerDistribution.tractionMotor > 1;
    const hvAuxIds: SubSystemName[] = ['batteryThermal', 'onboardCharger', 'precharge', 'hvacCompressor', 'ptcHeater', 'batteryHeater'];
    const isHvAuxActive = hvAuxIds.some(id => powerDistribution[id] > 1);
    const isDcDcActive = powerDistribution.dcdcConverter > 1;
    
    const isMainHvBusActive = isTractionActive || isHvAuxActive || isDcDcActive || isRegen;

    const lvTotalLoad = React.useMemo(() => {
        return SUBSYSTEMS.filter(s => s.voltage === 'LV').reduce((sum, s) => sum + (powerDistribution[s.id] || 0), 0);
    }, [powerDistribution]);
    const isLvBusActive = lvTotalLoad > 1;

    const getPowerForSubsystems = (ids: SubSystemName[]) => ids.reduce((sum, id) => sum + (powerDistribution[id] || 0), 0) > 1;

    // --- HV BUS Coordinates ---
    const HV_BUS_Y = 100;
    const pdu_bottom = getConnectorPoint(p.pdu, 'bottom');
    const hv_bus_start_x = getConnectorPoint(p.inverter, 'top').x;
    const hv_bus_end_x = getConnectorPoint(p.dcdcConverter, 'top').x;

    return (
        <svg className="absolute top-0 left-0 w-full h-full pointer-events-none z-0" viewBox="0 0 1150 720">
            {/* A & B: HV Mainline (Battery -> BMS -> PDU) & Regen */}
            <AnimatedPath points={[getConnectorPoint(p.hvBattery, 'right'), getConnectorPoint(p.bms, 'left')]} type={isRegen ? 'regen' : 'hv'} isActive={totalBatteryFlow > 1} isReversed={isRegen} />
            <AnimatedPath points={[getConnectorPoint(p.bms, 'right'), getConnectorPoint(p.pdu, 'left')]} type={isRegen ? 'regen' : 'hv'} isActive={totalBatteryFlow > 1} isReversed={isRegen} />
            
            {/* HV Bus Bar */}
            <AnimatedPath points={[pdu_bottom, { x: pdu_bottom.x, y: HV_BUS_Y }]} type={isRegen ? 'regen' : 'hv'} isActive={isMainHvBusActive} isReversed={isRegen}/>
            <AnimatedPath points={[{ x: hv_bus_start_x, y: HV_BUS_Y }, { x: hv_bus_end_x, y: HV_BUS_Y }]} type={isRegen ? 'regen' : 'hv'} isActive={isMainHvBusActive} isReversed={isRegen} />
            <AnimatedPath points={[{ x: pdu_bottom.x, y: HV_BUS_Y }, { x: hv_bus_end_x, y: HV_BUS_Y }]} type={isRegen ? 'regen' : 'hv'} isActive={isMainHvBusActive} isReversed={isRegen}/>

            {/* HV Bus to Inverter (Traction & Regen Path) */}
            <AnimatedPath points={[{x: hv_bus_start_x, y: HV_BUS_Y}, getConnectorPoint(p.inverter, 'top')]} type={isRegen ? 'regen' : 'hv'} isActive={isTractionActive || isRegen} isReversed={isRegen} />
            <AnimatedPath points={[getConnectorPoint(p.inverter, 'bottom'), getConnectorPoint(p.tractionMotor, 'top')]} type={isRegen ? 'regen' : 'hv'} isActive={isTractionActive || isRegen} isReversed={isRegen}/>

            {/* D: HV Aux Bus */}
            <AnimatedPath points={[{ x: 358, y: HV_BUS_Y }, { x: 358, y: 125 }]} type='hv' isActive={isHvAuxActive} />
            <AnimatedPath points={[{ x: 298, y: 125 }, { x: 408, y: 125 }]} type='hv' isActive={isHvAuxActive} />
            {hvAuxIds.map(id => {
              const comp = p[id];
              return <AnimatedPath key={id} points={[{x: getConnectorPoint(comp, 'top').x, y:125}, getConnectorPoint(comp, 'top')]} type='hv' isActive={powerDistribution[id] > 1} />
            })}

            {/* E: HV to DC/DC */}
            <AnimatedPath points={[{ x: getConnectorPoint(p.dcdcConverter, 'top').x, y: HV_BUS_Y }, getConnectorPoint(p.dcdcConverter, 'top')]} type='hv' isActive={isDcDcActive} />
            
            {/* LV Bus */}
            <AnimatedPath points={[getConnectorPoint(p.dcdcConverter, 'bottom'), {x: getConnectorPoint(p.dcdcConverter, 'bottom').x, y: 230}]} type='lv' isActive={isLvBusActive} />
            <AnimatedPath points={[{x: 568, y: 230}, {x: 898, y: 230}]} type='lv' isActive={isLvBusActive} />

            {/* LV Bus to Columns */}
            {[p.gearbox, p.coolantPumps, p.coolingFans, p.hvacBlower].map((comp) => (
                 <AnimatedPath key={comp.x} points={[{x: getConnectorPoint(comp, 'top').x, y: 230}, getConnectorPoint(comp, 'top')]} type='lv' isActive={getPowerForSubsystems(Object.keys(p).filter(k => p[k].x === comp.x) as SubSystemName[])} />
            ))}

            {/* F: LV Column Distribution */}
            {[
                [p.gearbox, p.vcu, p.radar, p.audio, p.hvacActuators, p.suspension],
                [p.coolantPumps, p.bcm, p.cameras, p.ambientLighting, p.lights, p.eps],
                [p.coolingFans, p.gateway, p.infotainment, p.wipers, p.seatHeaters, p.absModule],
                [p.hvacBlower, p.adasController, p.cluster],
            ].map((col) => (
               col.map((current, j) => {
                    if (j >= col.length - 1 || !current) return null;
                    const next = col[j+1];
                    if(next) {
                        const subIds = Object.keys(p).filter(k => col.slice(j + 1).some(c => p[k] === c)) as SubSystemName[];
                        const isActive = getPowerForSubsystems(subIds);
                        return <AnimatedPath key={`${current.x}-${j}`} points={[getConnectorPoint(current, 'bottom'), getConnectorPoint(next, 'top')]} type='lv' isActive={isActive} />
                    }
                    return null;
               })
            ))}
        </svg>
    );
};

export default PowerFlowPathVisualizer;