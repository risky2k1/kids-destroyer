'use client';

import dynamic from 'next/dynamic';

const XmasTreeCanvas = dynamic(() => import('./XmasTreeCanvas'), { ssr: false });

export function XmasTreeClient() {
  return (
    <div className="fixed inset-0 bg-[#04070d]">
      <XmasTreeCanvas />
    </div>
  );
}
