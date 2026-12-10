import { listProvinces, listTrips } from '@/plugins/trips/shared/server';
import { Explorer } from './components/Explorer';

export async function ExplorerView() {
  const [trips, provinces] = await Promise.all([listTrips(), listProvinces()]);
  return <Explorer trips={trips} provinces={provinces} />;
}
