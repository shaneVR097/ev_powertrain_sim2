import React, { useMemo } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import type { PowerDistribution, SubSystemCategory } from '../../types';
import { SUBSYSTEMS } from '../../constants';

interface ChartProps {
  powerDistribution: PowerDistribution;
}

const COLORS: Record<SubSystemCategory, string> = {
    'Drivetrain': '#ef4444',     // red-500
    'BatterySystem': '#f97316', // orange-500
    'Thermal': '#dc2626',      // red-600
    'Control': '#f59e0b',      // amber-500
    'ADAS': '#ea580c',          // orange-600
    'Infotainment': '#eab308',   // yellow-500
    'Body': '#d97706',          // amber-600
    'Chassis': '#b91c1c',       // red-700
    'Lighting': '#fcd34d',      // amber-300
};

const PowerDistributionPieChart: React.FC<ChartProps> = ({ powerDistribution }) => {
    const data = useMemo(() => {
        const categoryTotals: Record<string, number> = {};
        for (const system of SUBSYSTEMS) {
            if (!categoryTotals[system.category]) {
                categoryTotals[system.category] = 0;
            }
            categoryTotals[system.category] += powerDistribution[system.id] || 0;
        }

        return Object.entries(categoryTotals)
            .map(([name, value]) => ({ name, value }))
            .filter(entry => entry.value > 1); // Only show categories with significant draw
    }, [powerDistribution]);

    const totalPower = data.reduce((sum, entry) => sum + entry.value, 0);

    if (totalPower < 1) {
        return (
            <div className="glass-pane p-4 h-48 w-full flex items-center justify-center">
                <p className="text-text-secondary italic">No significant power draw</p>
            </div>
        )
    }

  return (
    <div className="glass-pane p-4 h-48 w-full">
      <h3 className="text-md font-semibold text-text-primary mb-4">Power Distribution by Category</h3>
      <ResponsiveContainer>
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            labelLine={false}
            outerRadius={60}
            innerRadius={30}
            fill="#8884d8"
            dataKey="value"
            nameKey="name"
          >
            {data.map((entry) => (
              <Cell key={`cell-${entry.name}`} fill={COLORS[entry.name as SubSystemCategory] || '#A0AEC0'} />
            ))}
          </Pie>
          <Tooltip
            contentStyle={{ backgroundColor: 'rgba(255, 255, 255, 0.8)', border: '1px solid var(--border-primary)', borderRadius: '0.5rem' }} 
            labelStyle={{ color: 'var(--text-primary)' }}
            formatter={(value: number) => `${value.toFixed(0)}W`}
          />
           <Legend wrapperStyle={{fontSize: "12px"}}/>
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
};

export default PowerDistributionPieChart;