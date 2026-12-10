import { spotsInProvince, type Province, type Trip } from '@/plugins/trips/shared';
import { tripsInProvince } from '../lib/explorer';

const nf = new Intl.NumberFormat('vi-VN');

export function ProvinceCard({ province, trips }: { province: Province; trips: Trip[] }) {
  const here = tripsInProvince(trips, province.code);
  const done = here.filter((t) => t.status === 'done').length;
  const spots = spotsInProvince(trips, province.code);
  return (
    <div className="flex flex-col gap-1.5 text-sm">
      <h3 className="font-heading text-lg">{province.name}</h3>
      <p className="text-foreground/70">{province.kind}</p>
      {province.areaKm2 != null && <p>Diện tích {nf.format(province.areaKm2)} km²</p>}
      {province.population != null && <p>Dân số {nf.format(province.population)}</p>}
      {province.mergedFrom && <p>Gộp từ: {province.mergedFrom}</p>}
      {province.highlights && <p>{province.highlights}</p>}
      {spots.length > 0 && <p>{spots.join(', ')}</p>}
      <p className="font-heading">
        {done} chuyến đã đi · {here.length - done} dự định
      </p>
    </div>
  );
}
