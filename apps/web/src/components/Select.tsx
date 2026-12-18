import type { SelectHTMLAttributes } from 'react';
import { ui } from '../ui';
import { ChevronDownIcon } from './icons';

// A native <select> in the CampusShare style, with its own arrow.
export default function Select({ className = '', children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className={`relative ${className}`}>
      <select {...rest} className={`${ui.inputBase} min-h-11 cursor-pointer appearance-none rounded-2xl py-2.5 pr-11 pl-4 text-base`}>
        {children}
      </select>
      <ChevronDownIcon className="pointer-events-none absolute top-1/2 right-4 h-5 w-5 -translate-y-1/2" />
    </div>
  );
}
