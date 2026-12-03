import { CONFIG } from '../config';
import { fetchWeather } from '../lib/weather';
import { usePolled } from '../lib/resource';

export function useWeather(lat = CONFIG.latitude, lon = CONFIG.longitude) {
  return usePolled(`clima:${lat},${lon}`, () => fetchWeather(lat, lon), CONFIG.atualizarClimaMin * 60000);
}
