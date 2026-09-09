import { Router } from 'express';

/**
 * Weather proxy for frames (Android 6 often fails Open-Meteo HTTPS trust).
 * GET /api/weather?city=Sydney
 */
export const weatherRouter = Router();

const WMO = {
  0: 'Clear',
  1: 'Fair',
  2: 'Fair',
  3: 'Cloudy',
  45: 'Fog',
  48: 'Fog',
  51: 'Drizzle',
  53: 'Drizzle',
  55: 'Drizzle',
  56: 'Drizzle',
  57: 'Drizzle',
  61: 'Rain',
  63: 'Rain',
  65: 'Rain',
  66: 'Rain',
  67: 'Rain',
  71: 'Snow',
  73: 'Snow',
  75: 'Snow',
  77: 'Snow',
  80: 'Rain',
  81: 'Rain',
  82: 'Rain',
  85: 'Snow',
  86: 'Snow',
  95: 'Storm',
  96: 'Storm',
  99: 'Storm',
};

weatherRouter.get('/', async (req, res) => {
  const city = String(req.query.city || '').trim();
  if (!city) return res.status(400).json({ error: 'city required' });
  try {
    const geoUrl =
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`;
    const geoRes = await fetch(geoUrl);
    if (!geoRes.ok) return res.status(502).json({ error: 'geocode failed' });
    const geo = await geoRes.json();
    const place = geo.results?.[0];
    if (!place) return res.status(404).json({ error: 'city not found' });

    const forecastUrl =
      `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,weather_code&timezone=auto`;
    const forecastRes = await fetch(forecastUrl);
    if (!forecastRes.ok) return res.status(502).json({ error: 'forecast failed' });
    const forecast = await forecastRes.json();
    const temp = forecast.current?.temperature_2m;
    const code = forecast.current?.weather_code ?? 0;
    if (temp == null) return res.status(502).json({ error: 'no temperature' });

    res.json({
      label: place.name || city,
      tempC: Math.round(temp),
      summary: WMO[code] || '—',
    });
  } catch (e) {
    console.error('[weather]', e.message);
    res.status(502).json({ error: e.message || 'weather failed' });
  }
});
