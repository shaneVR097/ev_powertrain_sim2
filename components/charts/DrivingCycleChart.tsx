import React from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import type { HistoryEntry } from '../../types';

interface ChartProps {
  data: HistoryEntry[];
}

const DrivingCycleChart: React.FC<ChartProps> = ({ data }) => {
    const formattedData = data.map(entry => ({
        ...entry,
        time: new Date(entry.timestamp).toLocaleTimeString(),
    }));

    const showTarget = data.some(d => d.targetSpeed !== -1);

  return (
    <div className="glass-pane p-4 h-48 w-full">
      <h3 className="text-md font-semibold text-text-primary mb-4">Speed Profile (km/h)</h3>
      <ResponsiveContainer>
        <LineChart data={formattedData} margin={{ top: 5, right: 20, left: -10, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border-primary)" />
          <XAxis dataKey="time" stroke="var(--text-secondary)" fontSize={12} tick={{ fill: 'var(--text-secondary)' }} />
          <YAxis fontSize={12} tick={{ fill: 'var(--text-secondary)' }} />
          <Tooltip
            contentStyle={{ backgroundColor: 'rgba(255, 255, 255, 0.8)', border: '1px solid var(--border-primary)', borderRadius: '0.5rem' }} 
            labelStyle={{ color: 'var(--text-primary)' }}
          />
          <Legend wrapperStyle={{fontSize: "12px"}}/>
          {showTarget && <Line type="monotone" dataKey="targetSpeed" name="Target" stroke="#f97316" strokeWidth={2} dot={false} strokeDasharray="5 5"/>}
          <Line type="monotone" dataKey="speed" name="Actual" stroke="#ef4444" strokeWidth={2} dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};

export default DrivingCycleChart;