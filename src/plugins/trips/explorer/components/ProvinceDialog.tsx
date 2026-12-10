'use client';

import { useSyncExternalStore } from 'react';
import { Dialog, DialogContent, DialogTitle } from '@/themes/neobrutal/ui/dialog';
import { Sheet, SheetContent, SheetTitle } from '@/themes/neobrutal/ui/sheet';
import type { Province, Trip } from '@/plugins/trips/shared';
import { tripsInProvince } from '../lib/explorer';
import { ProvinceCard } from './ProvinceCard';
import { TripList } from './TripList';

const QUERY = '(min-width: 768px)';
const subscribe = (cb: () => void) => {
  const m = window.matchMedia(QUERY);
  m.addEventListener('change', cb);
  return () => m.removeEventListener('change', cb);
};

export function ProvinceDialog({
  province,
  trips,
  provinces,
  onClose,
}: {
  province: Province | null;
  trips: Trip[];
  provinces: Province[];
  onClose: () => void;
}) {
  const wide = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => true,
  );
  const body = province && (
    <div className="flex max-h-[80dvh] flex-col gap-4 overflow-y-auto">
      <ProvinceCard province={province} trips={trips} />
      <TripList
        trips={tripsInProvince(trips, province.code)}
        provinces={provinces}
        empty="Chưa có chuyến nào ở đây"
      />
    </div>
  );
  const onOpenChange = (open: boolean) => !open && onClose();
  return wide ? (
    <Dialog open={province !== null} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogTitle className="sr-only">{province?.name}</DialogTitle>
        {body}
      </DialogContent>
    </Dialog>
  ) : (
    <Sheet open={province !== null} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="p-4">
        <SheetTitle className="sr-only">{province?.name}</SheetTitle>
        {body}
      </SheetContent>
    </Sheet>
  );
}
