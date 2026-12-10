import { MapPinned } from 'lucide-react';
import { PageHeader } from '@/core/ui/PageHeader';
import { TRIPS_PATHS, type Province } from '@/plugins/trips/shared';
import { Card, CardContent, CardHeader, CardTitle } from '@/themes/neobrutal/ui/card';
import { ProvinceHighlightsForm } from './components/ProvinceHighlightsForm';

export function ProvincesAdminView({ provinces }: { provinces: Province[] }) {
  return (
    <>
      <PageHeader
        icon={MapPinned}
        title="Điểm nổi bật của tỉnh"
        crumbs={[{ href: TRIPS_PATHS.admin, label: 'Chuyến đi' }]}
      />
      <div className="grid min-h-0 flex-1 content-start gap-4 overflow-auto p-3 md:grid-cols-2 xl:grid-cols-3">
        {provinces.map((p) => (
          <Card key={p.code} size="sm" className="bg-secondary-background">
            <CardHeader>
              <CardTitle>{p.name}</CardTitle>
              <p className="text-sm text-foreground/60">
                {p.kind}
                {p.areaKm2 != null && ` · ${p.areaKm2.toLocaleString('vi-VN')} km²`}
              </p>
            </CardHeader>
            <CardContent>
              <ProvinceHighlightsForm province={p} />
            </CardContent>
          </Card>
        ))}
      </div>
    </>
  );
}
