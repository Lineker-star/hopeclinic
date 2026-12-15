'use client';
import dynamic from 'next/dynamic';
import type { MapProps } from './HopeClinicsNetworkMap';

const HopeClinicsNetworkMap = dynamic(() => import('./HopeClinicsNetworkMap'), { ssr: false });

export default function NetworkMapWrapper(props: MapProps) {
  return <HopeClinicsNetworkMap {...props} />;
}
