import type { WeatherData } from '../types';

export async function fetchWeather(lat: number, lon: number): Promise<WeatherData> {
  const url =
    'https://api.open-meteo.com/v1/forecast?latitude=' + lat + '&longitude=' + lon +
    '&current=temperature_2m,wind_speed_10m,weather_code' +
    '&daily=temperature_2m_max,temperature_2m_min,weather_code' +
    '&forecast_days=4&timezone=America%2FSao_Paulo';
  const resp = await fetch(url, { cache: 'no-store' });
  if (!resp.ok) throw new Error('HTTP ' + resp.status);
  const j = await resp.json();
  return {
    temp: Math.round(j.current.temperature_2m),
    vento: Math.round(j.current.wind_speed_10m),
    codigo: j.current.weather_code,
    max: Math.round(j.daily.temperature_2m_max[0]),
    min: Math.round(j.daily.temperature_2m_min[0]),
    proximos: [1, 2, 3].map((i) => ({
      data: j.daily.time[i],
      max: Math.round(j.daily.temperature_2m_max[i]),
      min: Math.round(j.daily.temperature_2m_min[i]),
      codigo: j.daily.weather_code[i],
    })),
  };
}

export function descreverClima(codigo: number): { texto: string; icone: string } {
  if (codigo === 0) return { texto: 'Céu limpo', icone: '☀️' };
  if (codigo <= 2) return { texto: 'Poucas nuvens', icone: '🌤️' };
  if (codigo === 3) return { texto: 'Nublado', icone: '☁️' };
  if (codigo <= 48) return { texto: 'Neblina', icone: '🌫️' };
  if (codigo <= 57) return { texto: 'Garoa', icone: '🌦️' };
  if (codigo <= 67) return { texto: 'Chuva', icone: '🌧️' };
  if (codigo <= 77) return { texto: 'Neve', icone: '❄️' };
  if (codigo <= 82) return { texto: 'Pancadas de chuva', icone: '🌧️' };
  return { texto: 'Tempestade', icone: '⛈️' };
}
