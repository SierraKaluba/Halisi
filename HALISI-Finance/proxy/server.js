require('dotenv').config();
const express = require('express');

const app = express();
app.use(express.json({ limit: '10mb' }));
const base = (process.env.HALISI_API_BASE_URL || 'https://api.halisi.ai/v1').replace(/\/$/, '');
// Les origines non listées n'obtiennent pas l'accès CORS au proxy.
const allowedOrigins = new Set((process.env.CORS_ORIGINS || 'http://localhost:8081,http://localhost:19006').split(',').map((origin) => origin.trim()).filter(Boolean));

app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (origin && allowedOrigins.has(origin)) res.setHeader('Access-Control-Allow-Origin', origin);
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

app.post(['/biometric-enrollment', '/biometric-verification', '/credit-risk-assessment'], async (req, res) => {
  // La clé est lue côté serveur et n'est jamais renvoyée au client mobile.
  if (!process.env.HALISI_API_KEY) return res.status(503).json({ message: 'Proxy non configuré.' });
  try {
    const upstream = await fetch(`${base}${req.path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Ocp-Apim-Subscription-Key': process.env.HALISI_API_KEY },
      body: JSON.stringify(req.body),
    });
    const payload = await upstream.text();
    res.status(upstream.status).type(upstream.headers.get('content-type') || 'application/json').send(payload);
  } catch {
    res.status(502).json({ message: 'Service HALISI indisponible.' });
  }
});

app.listen(Number(process.env.PORT || 8787), '0.0.0.0', () => {
  console.log(`Proxy HALISI prêt sur le port ${process.env.PORT || 8787}`);
});
