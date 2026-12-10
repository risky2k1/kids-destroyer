'use client';

import { useState, useTransition, type FormEvent } from 'react';
import { initialActionState } from '@/core/actions';
import type { Province, Spot } from '@/plugins/trips/shared';
import { VnMap, provinceAt } from '@/plugins/trips/shared/map';
import { Button } from '@/themes/neobrutal/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/themes/neobrutal/ui/dialog';
import { Input } from '@/themes/neobrutal/ui/input';
import { Label } from '@/themes/neobrutal/ui/label';
import { NativeSelect } from '@/themes/neobrutal/ui/native-select';
import { toast } from '@/themes/neobrutal/ui/toast';
import { createSpot, resolveMapsLink } from '../actions';
import { provinceViewBox } from '../lib/zoom';

type Coords = { lat: number; lng: number };
const round = (v: number) => Math.round(v * 1e6) / 1e6;

export function SpotCreator({
  provinces,
  onCreated,
}: {
  provinces: Province[];
  onCreated: (spot: Spot) => void;
}) {
  const [open, setOpen] = useState(false);
  const [mapsUrl, setMapsUrl] = useState('');
  const [coords, setCoords] = useState<Coords | null>(null);
  const [province, setProvince] = useState('');
  const [zoom, setZoom] = useState<string | null>(null); // viewBox while zoomed to a province
  const [resolving, startResolve] = useTransition();
  const [saving, startSave] = useTransition();

  function handleOpenChange(next: boolean) {
    if (next) {
      setMapsUrl('');
      setCoords(null);
      setProvince('');
      setZoom(null);
    }
    setOpen(next);
  }

  function place(lat: number, lng: number) {
    setCoords({ lat: round(lat), lng: round(lng) });
    setProvince(provinceAt(lat, lng) ?? '');
  }

  // Country view is too coarse to pick a spot: the first click zooms to the province, the next places.
  function clickMap(lat: number, lng: number) {
    const vb = zoom ? null : provinceViewBox(lat, lng);
    if (vb) setZoom(vb);
    else place(lat, lng);
  }

  function lookup() {
    startResolve(async () => {
      const res = await resolveMapsLink(mapsUrl);
      if (res.ok) {
        // A bare "lat, lng" is not a link: drop it so the https-only mapsUrl field still submits.
        if (!/^\s*https?:/i.test(mapsUrl)) setMapsUrl('');
        place(res.lat, res.lng);
        setZoom(provinceViewBox(res.lat, res.lng));
      } else toast.add({ title: res.error, type: 'error' });
    });
  }

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startSave(async () => {
      const res = await createSpot(initialActionState, fd);
      if (res.spot) {
        onCreated(res.spot);
        setOpen(false);
        toast.add({ title: 'Đã tạo điểm', type: 'success' });
      } else if (res.error) toast.add({ title: res.error, type: 'error' });
    });
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger render={<Button type="button" className="h-11" />}>Tạo điểm mới</DialogTrigger>
      <DialogContent className="max-h-[80dvh] overflow-y-auto p-4 sm:max-w-md sm:p-6">
        <DialogHeader>
          <DialogTitle>Tạo điểm mới</DialogTitle>
        </DialogHeader>
        <form onSubmit={onSubmit} className="flex flex-col gap-3">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="spot-name">Tên điểm</Label>
            <Input id="spot-name" name="name" maxLength={100} required className="h-11" />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="spot-maps">Link Google Maps</Label>
            <div className="flex gap-2">
              <Input
                id="spot-maps"
                name="mapsUrl"
                type="url"
                inputMode="url"
                placeholder="https://maps.app.goo.gl/…"
                value={mapsUrl}
                onChange={(e) => setMapsUrl(e.target.value)}
                className="h-11"
              />
              <Button
                type="button"
                variant="neutral"
                className="h-11 shrink-0"
                disabled={resolving || mapsUrl.trim() === ''}
                onClick={lookup}
              >
                {resolving ? 'Đang lấy…' : 'Lấy toạ độ'}
              </Button>
            </div>
          </div>
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm text-foreground/70">
              {zoom
                ? 'Bấm lên bản đồ để đặt vị trí:'
                : 'Hoặc bấm vào một tỉnh trên bản đồ để phóng to:'}
            </p>
            {zoom && (
              <Button
                type="button"
                variant="neutral"
                className="h-11 shrink-0"
                onClick={() => setZoom(null)}
              >
                Toàn quốc
              </Button>
            )}
          </div>
          <VnMap
            pins={coords ? [{ ...coords, label: '•', title: 'Vị trí đã chọn' }] : []}
            viewBox={zoom ?? undefined}
            onMapClick={clickMap}
            className={zoom ? 'w-full' : 'mx-auto w-full max-w-60'}
          />
          <input type="hidden" name="lat" value={coords?.lat ?? ''} />
          <input type="hidden" name="lng" value={coords?.lng ?? ''} />
          {coords && (
            <p className="text-sm">
              Toạ độ: {coords.lat}, {coords.lng}
            </p>
          )}
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="spot-province">Tỉnh</Label>
            <NativeSelect
              id="spot-province"
              name="provinceCode"
              value={province}
              onChange={(e) => setProvince(e.target.value)}
              className="h-11"
            >
              <option value="">— Chọn tỉnh —</option>
              {provinces.map((p) => (
                <option key={p.code} value={p.code}>
                  {p.name}
                </option>
              ))}
            </NativeSelect>
            {coords && province === '' && (
              <p className="text-sm text-danger-ink">Không nhận ra tỉnh, hãy chọn</p>
            )}
          </div>
          <Button type="submit" disabled={saving} className="h-11">
            {saving ? 'Đang lưu…' : 'Lưu điểm'}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
