import { listMapTrips, listProvinces } from '@/plugins/trips/shared/server';
import { Explorer } from './components/Explorer';

export async function ExplorerView() {
  const [trips, provinces] = await Promise.all([listMapTrips(), listProvinces()]);
  return <Explorer trips={trips} provinces={provinces} />;
}
