import { QualityClass } from '../engine/types';

export function getQualityColor(cls: QualityClass): string {
  switch (cls) {
    case 'Excellent':
      return '#10E5A5';
    case 'Good':
      return '#38BDF8';
    case 'Moderate':
      return '#FFB020';
    case 'Poor':
      return '#FF8A3D';
    case 'Critical':
      return '#FF5C77';
  }
}

export function getQualityTextClass(cls: QualityClass): string {
  switch (cls) {
    case 'Excellent':
      return 'text-[#10E5A5]';
    case 'Good':
      return 'text-[#38BDF8]';
    case 'Moderate':
      return 'text-[#FFB020]';
    case 'Poor':
      return 'text-[#FF8A3D]';
    case 'Critical':
      return 'text-[#FF5C77]';
  }
}

export function getSeverityStyle(severity: 'normal' | 'warning' | 'critical'): {
  text: string;
  label: string;
  bar: string;
} {
  if (severity === 'critical') {
    return { text: 'text-[#FF5C77]', label: 'Critical', bar: '#FF5C77' };
  }
  if (severity === 'warning') {
    return { text: 'text-[#FFB020]', label: 'Caution', bar: '#FFB020' };
  }
  return { text: 'text-[#10E5A5]', label: 'Nominal', bar: '#10E5A5' };
}
