'use client';

import dynamic from 'next/dynamic';

const ForestCanvas = dynamic(() => import('./ForestCanvas'), { ssr: false });

export function ForestClient() {
  return (
    <div className="fixed inset-0 select-none overscroll-none bg-[#080808]">
      <ForestCanvas />
    </div>
  );
}
