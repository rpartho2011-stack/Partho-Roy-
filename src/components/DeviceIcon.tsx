import { Globe, Laptop, Monitor, Smartphone, TabletSmartphone, Tv } from 'lucide-react';
import { DeviceKey } from '../types/app';

interface DeviceIconProps {
  device: DeviceKey;
  className?: string;
}

export function DeviceIcon({ device, className = 'w-4 h-4' }: DeviceIconProps) {
  switch (device) {
    case 'android':
      return <Smartphone className={className} aria-hidden="true" />;
    case 'ios':
      return <TabletSmartphone className={className} aria-hidden="true" />;
    case 'macos':
      return <Laptop className={className} aria-hidden="true" />;
    case 'windows':
      return <Monitor className={className} aria-hidden="true" />;
    case 'tv':
      return <Tv className={className} aria-hidden="true" />;
    case 'web':
    default:
      return <Globe className={className} aria-hidden="true" />;
  }
}
