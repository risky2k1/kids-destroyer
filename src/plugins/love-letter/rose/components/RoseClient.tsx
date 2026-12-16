'use client';

import dynamic from 'next/dynamic';

const RoseCanvas = dynamic(() => import('./RoseCanvas'), { ssr: false });

export function RoseClient() {
  return (
    <div className="fixed inset-0 bg-[#05030a]">
      <RoseCanvas />
    </div>
  );
}
