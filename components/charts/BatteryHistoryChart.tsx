import React from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';
import type { HistoryEntry } from '../../types';

interface ChartProps {
  data: HistoryEntry[];
  events: number[];
}

const BatteryHistoryChart: React.FC<ChartProps> = ({ data, events }) => {
    const formattedData = data.map(entry => ({
        ...entry,
        time: new Date(entry.timestamp).toLocaleTimeString(),
    }));

    const minCharge = Math.min(...data.map(d => d.batteryCharge));
    const yDomain: [number, number] = minCharge > 80 ? [80, 100] : [0, 100];

  return (
    <div className="glass-pane p-4 h-48 w-full">
      <h3 className="text-md font-semibold text-text-primary mb-4">Battery Charge (%)</h3>
      <ResponsiveContainer>
        <AreaChart data={formattedData} margin={{ top: 5, right: 20, left: -10, bottom: 5 }}>
          <defs>
            <linearGradient id="colorBattery" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#f97316" stopOpacity={0.8}/>
              <stop offset="95%" stopColor="#f97316" stopOpacity={0}/>
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border-primary)" />
          <XAxis dataKey="time" stroke="var(--text-secondary)" fontSize={12} tick={{ fill: 'var(--text-secondary)' }} />
          <YAxis stroke="#f97316" fontSize={12} domain={yDomain} tick={{ fill: 'var(--text-secondary)' }} />
          <Tooltip
            contentStyle={{ backgroundColor: 'rgba(255, 255, 255, 0.8)', border: '1px solid var(--border-primary)', borderRadius: '0.5rem' }} 
            labelStyle={{ color: 'var(--text-primary)' }}
            itemStyle={{ color: '#f97316' }}
          />
          <Area type="monotone" dataKey="batteryCharge" name="Battery" stroke="#f97316" fill="url(#colorBattery)" strokeWidth={2} dot={false} />
          {events.map(ts => {
            const timeStr = new Date(ts).toLocaleTimeString();
            return <ReferenceLine key={ts} x={timeStr} stroke="rgba(168, 85, 247, 0.7)" strokeDasharray="4 4" />;
          })}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
};

export default BatteryHistoryChart;