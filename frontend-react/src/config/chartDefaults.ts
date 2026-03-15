import { Chart, defaults } from 'chart.js';

export function applyGovChartTheme() {
  defaults.color = '#8FA3C8';
  defaults.borderColor = 'rgba(42,64,128,0.5)';
  defaults.backgroundColor = 'rgba(24,95,165,0.15)';

  defaults.font = {
    family: "'Segoe UI', Arial, sans-serif",
    size: 11,
  };

  defaults.plugins.tooltip = {
    backgroundColor: '#16213E',
    borderColor: '#2A4080',
    borderWidth: 1,
    titleColor: '#E8EDF5',
    bodyColor: '#8FA3C8',
    padding: 10,
    cornerRadius: 6,
    displayColors: true,
    boxWidth: 10,
    boxHeight: 10,
  } as any;

  defaults.plugins.legend = {
    display: false,
  } as any;
}

export const aqiBackgroundPlugin = {
  id: 'aqiBackground',
  beforeDraw(chart: Chart) {
    const { ctx, chartArea, scales } = chart;
    if (!chartArea) return;
    const { left, right, top, bottom } = chartArea;
    const yScale = scales['y'];
    if (!yScale) return;

    const bands = [
      { min: 0, max: 50, color: 'rgba(0,176,80,0.07)' },
      { min: 50, max: 100, color: 'rgba(255,192,0,0.07)' },
      { min: 100, max: 150, color: 'rgba(255,102,0,0.07)' },
      { min: 150, max: 200, color: 'rgba(255,0,0,0.07)' },
      { min: 200, max: 500, color: 'rgba(123,0,0,0.1)' },
    ];

    bands.forEach(({ min, max, color }) => {
      const yTop = yScale.getPixelForValue(max);
      const yBottom = yScale.getPixelForValue(min);
      if (yBottom < top || yTop > bottom) return;
      ctx.fillStyle = color;
      ctx.fillRect(left, Math.max(yTop, top), right - left, Math.min(yBottom, bottom) - Math.max(yTop, top));
    });
  },
};
