import { env } from '../config/env.js';

const WEATHER_CODES = {
  0: 'Clear sky',
  1: 'Mainly clear',
  2: 'Partly cloudy',
  3: 'Overcast',
  45: 'Fog',
  48: 'Freezing fog',
  51: 'Light drizzle',
  53: 'Drizzle',
  55: 'Heavy drizzle',
  61: 'Light rain',
  63: 'Rain',
  65: 'Heavy rain',
  71: 'Light snow',
  73: 'Snow',
  75: 'Heavy snow',
  80: 'Rain showers',
  81: 'Heavy showers',
  82: 'Violent showers',
  85: 'Snow showers',
  86: 'Heavy snow showers',
  95: 'Thunderstorm',
  96: 'Thunderstorm with hail',
  99: 'Severe thunderstorm',
};

const describeCode = (code) => {
  if (WEATHER_CODES[code]) return WEATHER_CODES[code];
  const value = Number(code);
  if (!Number.isFinite(value)) return 'Mixed conditions';
  if (value >= 80) return 'Showers';
  if (value >= 60) return 'Rain';
  if (value >= 50) return 'Drizzle';
  if (value >= 45) return 'Fog';
  return 'Mixed conditions';
};

const demoWeather = (lat, lng) => {
  const now = new Date();
  const month = now.getUTCMonth();
  const warm = lat < 35 && lng < 40;
  const base = warm ? 26 : 15;
  const seasonal = Math.cos(((month - 6) / 12) * Math.PI * 2) * 7;
  const temp = Math.round(base + seasonal);
  return {
    source: 'demo',
    notice:
      'Live weather is unavailable right now. This clearly labelled demonstration forecast keeps the planner usable and will be replaced automatically when the weather service responds.',
    current: {
      temperature: temp,
      apparentTemperature: temp - 1,
      weatherCode: 2,
      description: 'Partly cloudy (demonstration)',
      windSpeed: 9,
      precipitationProbability: 15,
    },
    daily: Array.from({ length: 5 }).map((_, i) => {
      const date = new Date(Date.now() + i * 86400000);
      return {
        date: date.toISOString().slice(0, 10),
        max: temp + 3 + i,
        min: temp - 5 + i,
        weatherCode: i === 2 ? 61 : 2,
        description: i === 2 ? 'Light rain (demonstration)' : 'Partly cloudy (demonstration)',
        precipitationProbability: i === 2 ? 60 : 15,
      };
    }),
  };
};

export const getWeather = async (lat, lng) => {
  if (!Number.isFinite(Number(lat)) || !Number.isFinite(Number(lng))) {
    const err = new Error('Latitude and longitude are required.');
    err.statusCode = 422;
    throw err;
  }
  if (!env.externalApisEnabled) return demoWeather(Number(lat), Number(lng));

  try {
    const params = new URLSearchParams({
      latitude: String(lat),
      longitude: String(lng),
      current:
        'temperature_2m,apparent_temperature,weather_code,wind_speed_10m,precipitation_probability',
      daily:
        'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max',
      forecast_days: '7',
      timezone: 'auto',
    });
    const response = await fetch(`${env.openMeteoUrl}?${params.toString()}`, {
      signal: AbortSignal.timeout(7000),
      headers: { 'User-Agent': 'VoyagerWellnessTravel/1.0 (university project)' },
    });
    if (!response.ok) throw new Error(`Weather service responded ${response.status}`);
    const data = await response.json();
    return {
      source: 'open-meteo',
      latitude: data.latitude,
      longitude: data.longitude,
      timezone: data.timezone,
      current: {
        temperature: data.current?.temperature_2m,
        apparentTemperature: data.current?.apparent_temperature,
        weatherCode: data.current?.weather_code,
        description: describeCode(data.current?.weather_code),
        windSpeed: data.current?.wind_speed_10m,
        precipitationProbability: data.current?.precipitation_probability,
      },
      daily: (data.daily?.time || []).map((date, i) => ({
        date,
        max: data.daily.temperature_2m_max?.[i],
        min: data.daily.temperature_2m_min?.[i],
        weatherCode: data.daily.weather_code?.[i],
        description: describeCode(data.daily.weather_code?.[i]),
        precipitationProbability: data.daily.precipitation_probability_max?.[i],
        windSpeed: data.daily.wind_speed_10m_max?.[i],
      })),
    };
  } catch (error) {
    // eslint-disable-next-line no-console
    console.warn('[weather] fallback used:', error.message);
    return demoWeather(Number(lat), Number(lng));
  }
};

export const getForecastForDate = async (lat, lng, date) => {
  const weather = await getWeather(lat, lng);
  const day =
    weather.daily.find((d) => d.date === new Date(date).toISOString().slice(0, 10)) ||
    weather.daily[0] ||
    null;
  return { weather, day };
};
