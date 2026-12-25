export const TRIPS_PATHS = {
  admin: '/admin/trips',
  new: '/admin/trips/new',
  edit: (id: string) => `/admin/trips/${id}`,
  provinces: '/admin/trips/provinces',
  public: '/chuyen-di',
  story: '/chuyen-hai-dua',
  trip: (id: string) => `/chuyen-di/${id}`,
} as const;
