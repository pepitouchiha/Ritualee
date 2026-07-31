import type { StoreConfigDto } from '@ritualee/shared';

import { http } from './http';

/** `GET /api/v1/config`. Se cachea por sesion (FE-3). */
export function fetchStoreConfig(signal?: AbortSignal): Promise<StoreConfigDto> {
  return http.get<StoreConfigDto>('/config', { signal });
}
