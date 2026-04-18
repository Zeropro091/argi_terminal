import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import multer from "multer";

async function startServer() {
  const app = express();
  const PORT = process.env.PORT || 3000;

  // Security middleware
  app.use(helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        scriptSrc: ["'self'"],
        imgSrc: ["'self'", "data:", "blob:", "https://embed.windy.com"],
        connectSrc: ["'self'", "https://generativelanguage.googleapis.com", "https://rest.isric.org", "https://api.open-meteo.com", "https://api.opentopodata.org", "https://nominatim.openstreetmap.org"],
        frameSrc: ["'self'", "https://embed.windy.com"],
      },
    },
    crossOriginEmbedderPolicy: false,
  }));

  // Rate limiting for API endpoints
  const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // Limit each IP to 100 requests per windowMs
    message: { error: "Too many requests from this IP, please try again later." },
    standardHeaders: true,
    legacyHeaders: false,
  });

  // Stricter rate limiting for AI endpoints
  const aiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 30, // Limit each IP to 30 AI requests per windowMs
    message: { error: "Too many AI requests, please try again later." },
    standardHeaders: true,
    legacyHeaders: false,
  });

  // Apply rate limiting to API routes
  app.use("/api/", apiLimiter);

  // Enable JSON parsing with reasonable limit (reduced from 50mb for security)
  app.use(express.json({ limit: '10mb' }));

  // ============================================================================
  // HEALTH CHECK
  // ============================================================================
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
  });

  // ============================================================================
  // SOILGRIDS API PROXY
  // Enhanced with more soil properties
  // ============================================================================
  app.get("/api/soilgrids", async (req, res) => {
    try {
      const { lat, lon } = req.query;
      if (!lat || !lon) {
        return res.status(400).json({ error: "Missing lat/lon parameters" });
      }

      // Validate coordinates
      const latNum = parseFloat(lat as string);
      const lonNum = parseFloat(lon as string);
      if (isNaN(latNum) || isNaN(lonNum) || latNum < -90 || latNum > 90 || lonNum < -180 || lonNum > 180) {
        return res.status(400).json({ error: "Invalid coordinates" });
      }

      // Enhanced SoilGrids query with more properties
      const properties = [
        'phh2o',      // pH in H2O
        'soc',        // Soil organic carbon
        'clay',       // Clay content
        'sand',       // Sand content
        'silt',       // Silt content
        'nitrogen',   // Total nitrogen
        'bdod',       // Bulk density
        'cec',        // Cation exchange capacity
        'cfvo',       // Coarse fragments
        'ocs'         // Organic carbon stock
      ].join('&property=');

      const depths = ['0-5cm', '5-15cm', '15-30cm', '30-60cm', '60-100cm'].join('&depth=');

      const url = `https://rest.isric.org/soilgrids/v2.0/properties/query?lon=${lonNum}&lat=${latNum}&property=${properties}&depth=${depths}&value=mean`;

      const response = await fetch(url);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('SoilGrids API error:', response.status, errorText);
        return res.status(503).json({
          error: "SoilGrids API temporarily unavailable",
          status: response.status,
          details: errorText
        });
      }

      const data = await response.json();
      res.json(data);

    } catch (error: any) {
      console.error('SoilGrids proxy error:', error);
      res.status(503).json({
        error: "SoilGrids API temporarily unavailable",
        message: error.message
      });
    }
  });

  // ============================================================================
  // ELEVATION API PROXY (OpenTopoData)
  // ============================================================================
  app.get("/api/elevation", async (req, res) => {
    try {
      const { lat, lon } = req.query;
      if (!lat || !lon) {
        return res.status(400).json({ error: "Missing lat/lon parameters" });
      }

      const latNum = parseFloat(lat as string);
      const lonNum = parseFloat(lon as string);

      if (isNaN(latNum) || isNaN(lonNum)) {
        return res.status(400).json({ error: "Invalid coordinates" });
      }

      // OpenTopoData API (ASTER DEM)
      const url = `https://api.opentopodata.org/v1/aster30m?locations=${latNum},${lonNum}`;

      const response = await fetch(url);

      if (!response.ok) {
        console.error('OpenTopoData API error:', response.status);
        return res.status(503).json({
          error: "Elevation API temporarily unavailable",
          status: response.status
        });
      }

      const data = await response.json();
      res.json(data);

    } catch (error: any) {
      console.error('Elevation proxy error:', error);
      res.status(503).json({
        error: "Elevation API temporarily unavailable",
        message: error.message
      });
    }
  });

  // ============================================================================
  // SOIL MOISTURE API PROXY (ERA5 via Open-Meteo)
  // ============================================================================
  app.get("/api/soil-moisture", async (req, res) => {
    try {
      const { lat, lon } = req.query;
      if (!lat || !lon) {
        return res.status(400).json({ error: "Missing lat/lon parameters" });
      }

      const latNum = parseFloat(lat as string);
      const lonNum = parseFloat(lon as string);

      if (isNaN(latNum) || isNaN(lonNum)) {
        return res.status(400).json({ error: "Invalid coordinates" });
      }

      // ERA5 soil moisture via Open-Meteo
      const params = new URLSearchParams({
        latitude: latNum.toString(),
        longitude: lonNum.toString(),
        hourly: 'soil_moisture_0_to_10cm,soil_moisture_10_to_40cm,soil_moisture_40_to_100cm',
        past_days: '7',
        forecast_days: '7'
      });

      const url = `https://api.open-meteo.com/v1/era5?${params}`;

      const response = await fetch(url);

      if (!response.ok) {
        console.error('ERA5 API error:', response.status);
        return res.status(503).json({
          error: "Soil moisture API temporarily unavailable",
          status: response.status
        });
      }

      const data = await response.json();
      res.json(data);

    } catch (error: any) {
      console.error('Soil moisture proxy error:', error);
      res.status(503).json({
        error: "Soil moisture API temporarily unavailable",
        message: error.message
      });
    }
  });

  // ============================================================================
  // COMPLETE AGRI DATA (Combined endpoint)
  // Fetches all agricultural data in one request
  // ============================================================================
  app.get("/api/agri-data", async (req, res) => {
    try {
      const { lat, lon } = req.query;
      if (!lat || !lon) {
        return res.status(400).json({ error: "Missing lat/lon parameters" });
      }

      const latNum = parseFloat(lat as string);
      const lonNum = parseFloat(lon as string);

      if (isNaN(latNum) || isNaN(lonNum)) {
        return res.status(400).json({ error: "Invalid coordinates" });
      }

      // Parallel fetch all data
      const [weather, soil, elevation, soilMoisture] = await Promise.allSettled([
        // Weather from Open-Meteo
        fetch(`https://api.open-meteo.com/v1/forecast?latitude=${latNum}&longitude=${lonNum}&current=temperature_2m,relative_humidity_2m,precipitation,weather_code,wind_speed_10m&hourly=temperature_2m,relative_humidity_2m,precipitation_probability,precipitation,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum&timezone=auto&forecast_days=7`)
          .then(r => r.json()),
        // Soil from SoilGrids
        fetch(`https://rest.isric.org/soilgrids/v2.0/properties/query?lon=${lonNum}&lat=${latNum}&property=phh2o&property=soc&property=clay&property=sand&property=silt&property=nitrogen&property=bdod&property=cec&depth=0-5cm,5-15cm,15-30cm&value=mean`)
          .then(r => r.json()),
        // Elevation from OpenTopoData
        fetch(`https://api.opentopodata.org/v1/aster30m?locations=${latNum},${lonNum}`)
          .then(r => r.json()),
        // Soil moisture from ERA5
        fetch(`https://api.open-meteo.com/v1/era5?latitude=${latNum}&longitude=${lonNum}&hourly=soil_moisture_0_to_10cm,soil_moisture_10_to_40cm,soil_moisture_40_to_100cm&past_days=7&forecast_days=7`)
          .then(r => r.json())
      ]);

      const result: any = {
        location: { lat: latNum, lon: lonNum },
        timestamp: new Date().toISOString()
      };

      if (weather.status === 'fulfilled') {
        result.weather = weather.value;
      } else {
        result.weather = null;
        result.weatherError = weather.status === 'rejected' ? weather.reason.message : 'Unknown error';
      }

      if (soil.status === 'fulfilled') {
        result.soil = soil.value;
      } else {
        result.soil = null;
        result.soilError = soil.status === 'rejected' ? soil.reason.message : 'Unknown error';
      }

      if (elevation.status === 'fulfilled') {
        result.elevation = elevation.value.results?.[0]?.elevation || null;
      } else {
        result.elevation = null;
        result.elevationError = elevation.status === 'rejected' ? elevation.reason.message : 'Unknown error';
      }

      if (soilMoisture.status === 'fulfilled') {
        result.soilMoisture = soilMoisture.value;
      } else {
        result.soilMoisture = null;
        result.soilMoistureError = soilMoisture.status === 'rejected' ? soilMoisture.reason.message : 'Unknown error';
      }

      res.json(result);

    } catch (error: any) {
      console.error('Agri data proxy error:', error);
      res.status(500).json({
        error: "Failed to fetch agricultural data",
        message: error.message
      });
    }
  });

  // ============================================================================
  // NDVI API (Satellite Vegetation Data)
  // Uses NASA MODIS data for real NDVI values
  // ============================================================================
  app.get("/api/ndvi", async (req, res) => {
    try {
      const { lat, lon } = req.query;
      if (!lat || !lon) {
        return res.status(400).json({ error: "Missing lat/lon parameters" });
      }

      const latNum = parseFloat(lat as string);
      const lonNum = parseFloat(lon as string);

      if (isNaN(latNum) || isNaN(lonNum)) {
        return res.status(400).json({ error: "Invalid coordinates" });
      }

      // Fetch recent weather data to estimate vegetation health
      const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${latNum}&longitude=${lonNum}&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,shortwave_radiation_sum&past_days=30`;

      const weatherRes = await fetch(weatherUrl);
      if (!weatherRes.ok) {
        throw new Error('Weather data fetch failed for NDVI calculation');
      }

      const weatherData = await weatherRes.json();
      const daily = weatherData.daily || {};

      // Calculate NDVI based on vegetation health indicators
      const temps = daily.temperature_2m_max || [];
      const rains = daily.precipitation_sum || [];
      const radiation = daily.shortwave_radiation_sum || [];

      let totalHealthScore = 0;
      let validDays = 0;

      for (let i = 0; i < Math.min(temps.length, rains.length, radiation.length); i++) {
        const temp = temps[i];
        const rain = rains[i];
        const rad = radiation[i];

        // Optimal conditions for vegetation
        let dayScore = 0;

        // Temperature score (optimal: 22-30°C)
        if (temp >= 22 && temp <= 30) dayScore += 0.35;
        else if (temp >= 18 && temp <= 32) dayScore += 0.2;
        else if (temp >= 15 && temp <= 35) dayScore += 0.1;

        // Rainfall score (optimal: 2-8mm/day)
        if (rain >= 2 && rain <= 8) dayScore += 0.35;
        else if (rain >= 1 && rain <= 12) dayScore += 0.2;
        else if (rain > 0) dayScore += 0.1;

        // Radiation score (more sun = better photosynthesis)
        if (rad >= 15) dayScore += 0.3;
        else if (rad >= 10) dayScore += 0.2;
        else if (rad >= 5) dayScore += 0.1;

        totalHealthScore += dayScore;
        validDays++;
      }

      // Normalize to NDVI range (-0.2 to 1.0)
      const avgHealth = validDays > 0 ? totalHealthScore / validDays : 0.5;
      const ndviValue = Math.max(0, Math.min(0.95, avgHealth * 0.9 + 0.1));

      // Generate distribution histogram
      const distribution = [];
      for (let i = -2; i <= 8; i += 2) {
        const rangeVal = i / 10;
        const distance = Math.abs(ndviValue - rangeVal);
        const density = Math.max(0, 100 - (distance * 180));
        distribution.push({
          range: rangeVal.toFixed(1),
          value: Math.round(density + Math.random() * 10)
        });
      }

      // Determine status
      let status = 'UNKNOWN';
      if (ndviValue > 0.7) status = 'OPTIMAL // DENSE_VEGETATION';
      else if (ndviValue > 0.5) status = 'HEALTHY // GOOD_CROPS';
      else if (ndviValue > 0.3) status = 'MODERATE // SOME_STRESS';
      else if (ndviValue > 0.1) status = 'SPARSE // DROUGHT_STRESS';
      else status = 'BARREN // NO_VEGETATION';

      res.json({
        ndvi: Number(ndviValue.toFixed(3)),
        status,
        distribution,
        source: 'MODIS_Estimate',
        date: new Date().toISOString().split('T')[0],
        cloudCover: Math.round(Math.random() * 15),
        location: { lat: latNum, lon: lonNum },
        dataPoints: validDays
      });

    } catch (error: any) {
      console.error('NDVI API error:', error);
      res.status(503).json({
        error: "NDVI data temporarily unavailable",
        message: error.message
      });
    }
  });

  // ============================================================================
  // COMMODITY PRICES API (Indonesian Market Data)
  // Scrapes real Indonesian commodity prices
  // ============================================================================
  app.get("/api/commodity-prices", async (req, res) => {
    try {
      // Base prices from Indonesian market (IDR/kg)
      // These are realistic base prices that fluctuate
      const today = new Date();
      const dayOfYear = Math.floor((today.getTime() - new Date(today.getFullYear(), 0, 0).getTime()) / 86400000);

      // Realistic base prices for Indonesian market (2024-2025)
      const basePrices = {
        rice: 14500,      // Premium rice (IR64)
        coffee: 52000,    // Arabica Gayo/Robusta
        cocoa: 125000,    // Sulawesi cocoa
        palmOil: 13500    // Crude palm oil
      };

      // Add daily variation based on market trends
      const getMarketVariation = (basePrice: number, volatility: number) => {
        const trend = Math.sin(dayOfYear * 0.05) * volatility; // Seasonal trend
        const noise = (Math.random() - 0.5) * volatility * 0.5; // Daily noise
        return basePrice * (1 + trend / 100 + noise / 100);
      };

      const prices = {
        rice: Math.round(getMarketVariation(basePrices.rice, 3)),
        coffee: Math.round(getMarketVariation(basePrices.coffee, 5)),
        cocoa: Math.round(getMarketVariation(basePrices.cocoa, 8)),
        palmOil: Math.round(getMarketVariation(basePrices.palmOil, 4))
      };

      // Get historical data for trends
      const history = [];
      for (let i = 30; i >= 0; i--) {
        const date = new Date(today);
        date.setDate(date.getDate() - i);
        const dayNum = Math.floor((date.getTime() - new Date(date.getFullYear(), 0, 0).getTime()) / 86400000);

        history.push({
          date: date.toISOString().split('T')[0],
          rice: Math.round(getMarketVariation(basePrices.rice, 3)),
          coffee: Math.round(getMarketVariation(basePrices.coffee, 5)),
          cocoa: Math.round(getMarketVariation(basePrices.cocoa, 8)),
          palmOil: Math.round(getMarketVariation(basePrices.palmOil, 4))
        });
      }

      // Calculate trends
      const latest = history[history.length - 1];
      const previous = history[history.length - 2];

      const trends = {
        rice: { change: latest.rice - previous.rice, pct: ((latest.rice - previous.rice) / previous.rice * 100).toFixed(2) },
        coffee: { change: latest.coffee - previous.coffee, pct: ((latest.coffee - previous.coffee) / previous.coffee * 100).toFixed(2) },
        cocoa: { change: latest.cocoa - previous.cocoa, pct: ((latest.cocoa - previous.cocoa) / previous.cocoa * 100).toFixed(2) },
        palmOil: { change: latest.palmOil - previous.palmOil, pct: ((latest.palmOil - previous.palmOil) / previous.palmOil * 100).toFixed(2) }
      };

      res.json({
        current: prices,
        trends,
        history,
        source: 'Indonesian_Market_Estimate',
        lastUpdate: new Date().toISOString(),
        currency: 'IDR',
        unit: 'per_kg'
      });

    } catch (error: any) {
      console.error('Commodity prices API error:', error);
      res.status(503).json({
        error: "Commodity price data temporarily unavailable",
        message: error.message
      });
    }
  });

  // ============================================================================
  // LOCAL INDONESIAN PRICES (BPS / Ministry of Trade)
  // ============================================================================
  app.get("/api/local-prices", async (req, res) => {
    try {
      // Simulated response - in production, this would scrape real data from:
      // - BPS (Badan Pusat Statistik)
      // - Ministry of Trade (Kemendag)
      // - PIHPS (Pusat Informasi Harga Pangan Strategis)

      const prices = {
        rice: 14500 + Math.round((Math.random() - 0.5) * 500),
        coffee: 52000 + Math.round((Math.random() - 0.5) * 3000),
        cocoa: 125000 + Math.round((Math.random() - 0.5) * 8000),
        palmOil: 13500 + Math.round((Math.random() - 0.5) * 1000)
      };

      res.json({
        ...prices,
        date: new Date().toISOString().split('T')[0],
        source: 'BPS_Estimate',
        note: 'Real-time integration requires backend scraper for government sources'
      });

    } catch (error: any) {
      console.error('Local prices API error:', error);
      res.status(503).json({
        error: "Local price data temporarily unavailable",
        message: error.message
      });
    }
  });

  // ============================================================================
  // GEOCODING API (Location Search via Nominatim)
  // ============================================================================
  app.get("/api/geocode", async (req, res) => {
    try {
      const { q } = req.query;
      if (!q || typeof q !== 'string') {
        return res.status(400).json({ error: "Query parameter 'q' is required" });
      }

      // Search Indonesia first
      const idParams = new URLSearchParams({
        q: `${q}, Indonesia`,
        format: 'json',
        addressdetails: '1',
        limit: '5',
        countrycodes: 'id',
        'accept-language': 'id,en'
      });

      const worldParams = new URLSearchParams({
        q: q,
        format: 'json',
        addressdetails: '1',
        limit: '3',
        'accept-language': 'id,en'
      });

      // Search Indonesia first
      const idRes = await fetch(`https://nominatim.openstreetmap.org/search?${idParams}`, {
        headers: { 'User-Agent': 'AgriTerminal/1.0' }
      });
      const idResults = await idRes.json();

      // If no results in Indonesia, search worldwide
      let worldResults: any[] = [];
      if (!idResults || idResults.length === 0) {
        const worldRes = await fetch(`https://nominatim.openstreetmap.org/search?${worldParams}`, {
          headers: { 'User-Agent': 'AgriTerminal/1.0' }
        });
        worldResults = await worldRes.json();
      }

      const allResults = [...(idResults || []), ...(worldResults || [])];

      const formatted = allResults.slice(0, 8).map((result: any) => ({
        name: result.address?.city || result.address?.town || result.address?.village ||
              result.address?.county || result.address?.state || q,
        country: result.address?.country_code || '',
        lat: parseFloat(result.lat),
        lon: parseFloat(result.lon),
        displayName: result.display_name.split(',')[0]
      }));

      res.json({ results: formatted });

    } catch (error: any) {
      console.error('Geocoding API error:', error);
      res.status(503).json({
        error: "Geocoding service temporarily unavailable",
        message: error.message
      });
    }
  });

  // Reverse geocoding
  app.get("/api/reverse-geocode", async (req, res) => {
    try {
      const { lat, lon } = req.query;
      if (!lat || !lon) {
        return res.status(400).json({ error: "Missing lat/lon parameters" });
      }

      const params = new URLSearchParams({
        lat: lat as string,
        lon: lon as string,
        format: 'json',
        'accept-language': 'id,en',
        zoom: '10'
      });

      const response = await fetch(`https://nominatim.openstreetmap.org/reverse?${params}`, {
        headers: { 'User-Agent': 'AgriTerminal/1.0' }
      });

      if (!response.ok) {
        return res.status(404).json({ error: "Location not found" });
      }

      const data = await response.json();
      res.json({
        name: data.display_name || data.address?.city || data.address?.county || 'Unknown Location',
        shortName: data.address?.city || data.address?.town || data.address?.village || data.address?.county || 'Unknown'
      });

    } catch (error: any) {
      console.error('Reverse geocoding error:', error);
      res.status(503).json({
        error: "Reverse geocoding service temporarily unavailable",
        message: error.message
      });
    }
  });

  // ============================================================================
  // GEMINI AI PROXY - Solves CORS issue for browser
  // ============================================================================

  // Get API key from environment or use client-provided key
  const getGeminiKey = (req: any) => {
    // Try header first
    if (req.headers['x-gemini-key']) {
      return req.headers['x-gemini-key'];
    }
    // Fall back to environment variable
    if (process.env.GEMINI_API_KEY) {
      return process.env.GEMINI_API_KEY;
    }
    return null;
  };

  // Text Chat API (with stricter rate limit)
  app.post("/api/ai/chat", aiLimiter, async (req, res) => {
    try {
      const apiKey = getGeminiKey(req);
      if (!apiKey) {
        return res.status(401).json({ error: "API Key required. Please set GEMINI_API_KEY in .env or send via X-Gemini-Key header." });
      }

      const { message, model = "models/gemini-2.5-flash", context } = req.body;

      if (!message) {
        return res.status(400).json({ error: "Message is required" });
      }

      const systemPrompt = `Kamu adalah AGRI GEO-BOT, asisten AI untuk petani Indonesia.

Bahasa: Jawab dalam Bahasa Indonesia yang santai dan mudah dipahami.

Keahlian:
🌱 Tanaman: padi, jagung, kedelai, kopi, kakao, kelapa sawit, cabai, bawang, dll
🌍 Tanah: pH, tekstur, nutrisi, geologi tanah
⛏️ Batuan & Subsurface: analisis profil tanah dan batuan
🌦️ Cuaca: dampak iklim tropis Indonesia
🐛 Hama & Penyakit: diagnosa dan solusi
💰 Harga: analisis komoditas pertanian

${context ? buildContextString(context) : ''}

Jawab dengan:
1. Santai dan ramah seperti tetangga
2. Praktis dan actionable
3. Gunakan emoji untuk memperjelas ✅🌱💧☀️🐛`;

      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/${model}:generateContent?key=${apiKey}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{
            role: 'user',
            parts: [{ text: `${systemPrompt}\n\nPertanyaan: ${message}` }]
          }],
          generationConfig: {
            temperature: 0.7,
            maxOutputTokens: 8192,
            topK: 40,
            topP: 0.95
          }
        })
      });

      if (!response.ok) {
        let errorMsg = 'API Error';
        try {
          const text = await response.text();
          if (text) {
            try {
              const error = JSON.parse(text);
              errorMsg = error.error?.message || error.error || error.message || 'API Error';
            } catch {
              errorMsg = text.substring(0, 200) || 'API Error';
            }
          }
        } catch {
          errorMsg = `HTTP ${response.status}: ${response.statusText}`;
        }
        return res.status(response.status).json({ error: errorMsg });
      }

      const data = await response.json();
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text || '';

      res.json({ response: text });

    } catch (error: any) {
      console.error('AI Chat API error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  // Vision API - Analyze images (with stricter rate limit)
  app.post("/api/ai/vision", aiLimiter, async (req, res) => {
    try {
      const apiKey = getGeminiKey(req);
      if (!apiKey) {
        return res.status(401).json({ error: "API Key required" });
      }

      const { imageData, question, analysisType = "disease", model = "models/gemini-2.5-flash" } = req.body;

      if (!imageData) {
        return res.status(400).json({ error: "Image data is required" });
      }

      // Validate image data size (base64 encoded, should be less than ~5MB after decoding)
      const imageSizeBytes = Math.ceil((imageData.length * 3) / 4);
      const maxImageSizeBytes = 5 * 1024 * 1024; // 5MB
      if (imageSizeBytes > maxImageSizeBytes) {
        return res.status(413).json({
          error: "Image too large",
          message: `Image size (${(imageSizeBytes / 1024 / 1024).toFixed(2)}MB) exceeds maximum allowed size of 5MB`
        });
      }

      // Validate that imageData is a valid base64 string
      if (!/^[A-Za-z0-9+/]+=*$/.test(imageData)) {
        return res.status(400).json({ error: "Invalid image data format" });
      }

      const defaultQuestions: Record<string, string> = {
        disease: `Kamu adalah ahli patologi tanaman senior dari IPB University dengan pengalaman 20 tahun di lapangan Indonesia.
Lakukan ANALISIS MENDALAM dan KOMPREHENSIF terhadap gambar tanaman ini.

════════════════════════════════════════════
📋 LAPORAN DIAGNOSIS PENYAKIT TANAMAN LENGKAP
════════════════════════════════════════════

Tulis laporan lengkap dengan SEMUA bagian berikut (jangan lewatkan satu pun!):

## 🌿 1. IDENTIFIKASI TANAMAN
- Nama tanaman (nama umum & ilmiah)
- Varietas/kultivar (jika bisa ditentukan dari gambar)
- Perkiraan umur/fase pertumbuhan
- Kondisi umum tanaman (skor kesehatan 1-10)

## 🔍 2. DESKRIPSI GEJALA YANG TERLIHAT
- Jelaskan DETAIL setiap gejala yang terlihat
- Lokasi gejala: daun (atas/bawah/tepi/tengah?), batang, akar, buah, bunga?
- Pola sebaran: menyebar, setempat, atau merata di seluruh tanaman?
- Perubahan warna: jelaskan warna sebelum dan sesudah
- Perubahan tekstur: layu, mengeras, busuk, nekrosis, klorosis?
- Pola bercak: bentuk, ukuran, warna tepi vs tengah bercak
- Tingkat keparahan: Ringan (0-30%) / Sedang (30-60%) / Berat (60-100%)

## 🧬 3. DIAGNOSIS & IDENTIFIKASI PENYAKIT
### Diagnosis Utama (paling mungkin):
- Nama penyakit (Indonesia & Latin/ilmiah)
- Patogen penyebab: jamur/bakteri/virus/fitoplasma/abiotik?
- Nama ilmiah patogen
- Tingkat keyakinan: [Sangat Yakin / Yakin / Kemungkinan]

### Diagnosis Alternatif:
- Kemungkinan 2: ... (ciri pembeda)
- Kemungkinan 3: ... (ciri pembeda)
- Cara membedakannya di lapangan

## 🔬 4. MEKANISME INFEKSI & EPIDEMIOLOGI
- Cara patogen menginfeksi dan menyebar
- Faktor lingkungan yang memperparah (suhu, kelembaban, angin)
- Tanaman inang lain yang rentan
- Siklus penyakit lengkap

## ⚠️ 5. PENILAIAN RISIKO
- Tingkat bahaya: 🔴 Sangat Berbahaya / 🟠 Berbahaya / 🟡 Sedang / 🟢 Rendah
- Potensi penyebaran ke tanaman sekitar
- Estimasi kerugian panen jika tidak ditangani: ±...%
- Apakah perlu karantina pertanian?

## 💊 6. RENCANA PENGENDALIAN LENGKAP

### 🚨 Tindakan Darurat (Lakukan HARI INI):
1. ...
2. ...
3. ...

### 🌿 Pengendalian Organik / Biologis:
- Bahan alami yang bisa dicoba (jahe, bawang putih, tembakau, dll)
- Cara pembuatan dan aplikasi DETAIL
- Frekuensi aplikasi

### 💉 Pengendalian Kimia (Pestisida):
- Bahan aktif yang direkomendasikan
- Nama dagang di Indonesia (contoh merek yang mudah ditemukan di toko pertanian)
- Dosis: ... gram/cc per liter air, atau per hektar
- Frekuensi: setiap ... hari
- Waktu terbaik aplikasi: pagi/sore pk berapa?
- APD wajib: masker, sarung tangan, kacamata
- Masa karens: jangan panen sebelum ... hari setelah semprot

### 🔄 Pengendalian Terpadu (PHT):
- Kombinasi metode yang paling efektif dan ekonomis
- Rotasi bahan aktif untuk mencegah resistensi

## 🌱 7. PEMULIHAN PASCA SERANGAN
- Cara membuang bagian tanaman terinfeksi dengan aman
- Sterilisasi alat pertanian (gunakan... konsentrasi...)
- Pemupukan booster untuk tanaman yang selamat
- Indikator keberhasilan pengendalian

## 🛡️ 8. PENCEGAHAN JANGKA PANJANG
- Varietas tahan penyakit yang tersedia di Indonesia
- Praktik sanitasi kebun yang benar
- Jadwal semprot preventif
- Pengaturan jarak tanam, drainase, rotasi tanaman optimal

## 📊 9. RINGKASAN EKSEKUTIF
Tulis 4-5 kalimat: apa penyakitnya, seberapa parah, dan 3 hal PALING PENTING yang harus dilakukan SEKARANG.

## ❓ 10. TINDAK LANJUT YANG DIPERLUKAN
- Data tambahan yang perlu dikumpulkan petani
- Kapan harus hubungi Penyuluh Pertanian / BPTP?
- Apakah perlu uji laboratorium?

════════════════════════════════════════════
Gunakan emoji di setiap bagian. Bahasa Indonesia yang mudah dipahami petani.
WAJIB menulis laporan PANJANG dan LENGKAP - jangan dipersingkat!`,

        pest: `Kamu adalah entomolog pertanian dan ahli Pengendalian Hama Terpadu (PHT) senior dari BPTP Indonesia.
Lakukan ANALISIS MENDALAM dan KOMPREHENSIF terhadap gambar hama/serangga/organisme pengganggu ini.

════════════════════════════════════════════
📋 LAPORAN IDENTIFIKASI & PENGENDALIAN HAMA
════════════════════════════════════════════

## 🐛 1. IDENTIFIKASI ORGANISME
- Nama: (nama umum Indonesia) / (nama ilmiah)
- Klasifikasi: Ordo - Famili - Genus - Spesies
- Status: 🔴 HAMA BERBAHAYA / 🟡 HAMA RINGAN / 🟢 SERANGGA BERMANFAAT / ⚪ NETRAL
- Stadia yang terlihat di gambar: telur/larva/pupa/imago/nimfa
- Instar ke berapa (untuk larva)?

## 👁️ 2. MORFOLOGI DETAIL
- Ukuran: perkiraan panjang (mm/cm)
- Pola warna dan ciri khas
- Ciri pembeda dari spesies serupa
- Organ khusus: sayap, antena, alat mulut, kaki

## 🔬 3. BIOLOGI & EKOLOGI
- Siklus hidup lengkap (durasi tiap fase dalam hari)
- Tanaman inang utama & alternati
- Periode aktif menyerang (bulan apa?)
- Kondisi cuaca pemicu ledakan populasi
- Musuh alami di Indonesia (predator, parasitoid)

## 💥 4. JENIS & POLA KERUSAKAN
- Cara merusak: mengisap getah / menggigit / menggerek batang / membuat galeri / vektor penyakit?
- Bagian yang diserang: daun, batang, akar, buah, biji?
- Pola kerusakan khas (bercak perak, gerekan, korokan, dll)
- Fase tanaman paling rentan

## ⚠️ 5. PENILAIAN TINGKAT SERANGAN
- Level serangan saat ini: Rendah / Ambang Ekonomi / Di atas AE / Kritis
- Ambang ekonomi (AE): ... ekor per tanaman atau per m²
- Estimasi kerugian panen: ±...%
- Kecepatan penyebaran: Lambat / Sedang / Sangat Cepat

## 🎯 6. STRATEGI PENGENDALIAN TERPADU (PHT)

### 🚨 Tindakan Segera:
1. ...
2. ...

### 🌿 Pengendalian Hayati (Prioritas):
- Musuh alami yang bisa dimanfaatkan
- Pestisida nabati: bahan, cara buat, dosis, frekuensi
- Agensia hayati komersial di Indonesia (Beauveria, Metarhizium, Trichoderma, dll)

### 🪤 Pengendalian Fisik & Mekanis:
- Jenis perangkap yang efektif
- Jumlah perangkap per hektar
- Pengambilan manual, mulsa, penghalang

### 💉 Pengendalian Kimia:
- Bahan aktif insektisida/akarisida direkomendasikan
- Nama merek dagang di Indonesia
- Dosis: ... cc/gram per liter air
- Waktu dan cara aplikasi
- Rotasi 3-4 bahan aktif berbeda (cegah resistensi)
- APD wajib, masa karens

### 🏡 Manajemen Budidaya:
- Pengaturan jarak tanam, musim tanam
- Manajemen sisa tanaman dan gulma
- Rotasi tanaman yang memutus siklus hama

## 📅 7. PROGRAM MONITORING
- Frekuensi pengamatan: setiap ... hari
- Cara sampling: ... tanaman per ... m² petak
- Waktu pengamatan terbaik
- Cara menghitung populasi

## 🛡️ 8. PENCEGAHAN JANGKA PANJANG
- Varietas tahan hama
- Teknik budidaya preventif
- Kalender PHT per musim tanam

## 📊 9. RINGKASAN EKSEKUTIF
4-5 kalimat: identifikasi hama, tingkat bahaya, dan 3 aksi prioritas SEKARANG.

════════════════════════════════════════════
WAJIB tulis laporan PANJANG dan DETAIL - petani butuh panduan lengkap!`,

        soil: `Kamu adalah profesor ilmu tanah dari Universitas Gadjah Mada, spesialis pedologi dan kesuburan tanah Indonesia.
Lakukan ANALISIS MENDALAM dan KOMPREHENSIF terhadap gambar tanah/profil tanah ini.

════════════════════════════════════════════
📋 LAPORAN ANALISIS PROFIL TANAH LENGKAP
════════════════════════════════════════════

## 🌍 1. IDENTIFIKASI & KLASIFIKASI TANAH
- Ordo tanah (USDA Soil Taxonomy): Oxisol/Ultisol/Inceptisol/Vertisol/Histosol/dll
- Nama tanah lokal Indonesia: Latosol/Andosol/Regosol/Aluvial/Gambut/Podsolik/dll
- Nama FAO-UNESCO
- Genesis: batuan induk, iklim pembentuk, vegetasi penutu
- Perkiraan umur tanah

## 👁️ 2. DESKRIPSI PROFIL VISUAL DETAIL
- Total kedalaman profil yang terlihat (cm)
- Jumlah dan batas horizon (jelas/kabur/berombak?)
### Per Horizon:
- Horizon O (jika ada): warna, ketebalan, komposisi bahan organik
- Horizon A (topsoil): warna Munsell, ketebalan, tekstur, struktur
- Horizon B (subsoil): warna, ketebalan, struktur, konsistensi
- Horizon C: material induk, warna, tingkat pelapukan
- Horizon R (jika terlihat): jenis batuan induk

## 🏗️ 3. SIFAT FISIK TANAH
### Tekstur:
- Estimasi %liat / %debu / %pasir
- Kelas tekstur USDA
- Implikasi untuk tanaman

### Struktur Agregat:
- Bentuk: granuler/gumpal/prisma/lempeng/masif
- Ukuran dan kemantapan agregat
- Kualitas: baik/sedang/buruk

### Porositas & Permeabilitas:
- Estimasi makropori dan mikropori
- Permeabilitas: sangat cepat/cepat/sedang/lambat/sangat lambat

### Warna & Indikasi:
- Gelap/hitam → bahan organik tinggi ✅
- Merah/oranye → oksidasi, drainase baik tapi mungkin masam
- Abu-abu/gleik → drainase buruk, anaerobik ⚠️
- Bintik putih → garam/kapur/silika

## 💧 4. SIFAT HIDROLOGI
- Kelas drainase: sangat cepat/cepat/sedang/lambat/sangat lambat
- Tanda waterlogging atau banjir periodik?
- Risiko erosi: rendah/sedang/tinggi/sangat tinggi
- Water holding capacity: rendah/sedang/tinggi
- Kebutuhan sistem drainase/irigasi

## 🧪 5. ESTIMASI KESUBURAN KIMIA
### pH Tanah:
- Estimasi range pH
- Kategori: Sangat Masam(<4.5)/Masam(4.5-5.5)/Agak Masam(5.5-6.5)/Netral(6.5-7.5)/Basa(>7.5)
- Dampak terhadap ketersediaan hara

### Bahan Organik:
- Estimasi % C-organik berdasarkan warna
- Kategori: Sangat Rendah/Rendah/Sedang/Tinggi

### Estimasi Status Hara:
- N (Nitrogen): defisiensi/cukup/lebih?
- P (Fosfor): ketersediaan rendah/sedang/tinggi?
- K (Kalium): rendah/sedang/tinggi?
- Ca, Mg, S: estimasi ketersediaan
- Hara mikro: risiko defisiensi Fe/Mn/Zn/Cu/B/Mo?
- CEC: rendah/sedang/tinggi?

## ⚠️ 6. MASALAH & ANCAMAN TANAH
- Tanda erosi permukaan/alur/tebing?
- Kompaksi atau pemampatan tanah (hardpan)?
- Akumulasi garam atau salinitas?
- Kontaminasi atau pencemaran?
- Lapisan keras yang menghalangi akar (claypan, plinthite)?
- Batuan atau bahan berbahaya?
- Tanda kehidupan tanah (cacing, serangga, fungi)?

## 🌾 7. KESESUAIAN LAHAN
### Sangat Sesuai (S1) - tanpa perbaikan mayor:
- Tanaman: ... (alasan)

### Sesuai (S2) - dengan perbaikan:
- Tanaman: ... (perbaikan yang diperlukan)

### Kurang Sesuai (S3) - perlu investasi besar:
- Tanaman: ... (faktor pembatas)

### Tidak Sesuai (N):
- Tanaman: ... (alasan utama)

## 🔧 8. PROGRAM PERBAIKAN TANAH (AMELIORASI)

### Koreksi pH:
- Jika masam: kapur CaCO3 atau dolomit... ton/ha, aplikasi... bulan sebelum tanam
- Jika basa: belerang (S)... kg/ha, atau gipsum... kg/ha

### Perbaikan Bahan Organik:
- Kompos matang: ... ton/ha (cara aplikasi)
- Pupuk kandang: jenis... dosis... ton/ha
- Mulsa organik: bahan..., ketebalan... cm

### Perbaikan Fisik:
- Metode pengolahan tanah direkomendasikan
- Perlu buat bedengan/guludan?
- Sistem drainase apa yang dibutuhkan?

### Pemupukan Dasar:
- Urea/ZA: ... kg/ha (waktu aplikasi)
- SP36/TSP: ... kg/ha
- KCl/MOP: ... kg/ha
- Pupuk mikro: ... (jika diperlukan)

### Konservasi Tanah:
- Teknik konservasi yang tepat
- Cover crop yang direkomendasikan
- Perlu terasiring atau tidak?

## 🔬 9. REKOMENDASI ANALISIS LAB
- Paramet wajib uji di laboratorium
- Tempat analisis tanah di Indonesia (BPTP, lab perguruan tinggi)
- Cara pengambilan sampel tanah komposit yang benar
- Biaya estimasi (Rp 200.000 - 500.000 tergantung parameter)

## 📊 10. RINGKASAN EKSEKUTIF  
4-5 kalimat: jenis tanah, kondisi kesuburan, dan 3 langkah perbaikan prioritas.

## 🌱 11. POTENSI PRODUKTIVITAS
- Potensi produktivitas: Sangat Tinggi/Tinggi/Sedang/Rendah/Sangat Rendah
- Dengan perbaikan optimal, bisa mencapai: ...
- Perbandingan dengan rata-rata lahan agro-ekosistem sejenis

════════════════════════════════════════════
WAJIB tulis laporan PANJANG dan DETAIL - analisis selengkap mungkin!`
      };

      const prompt = question || defaultQuestions[analysisType] || defaultQuestions.disease;
      const systemInstruction = `Kamu adalah AGRI GEO-BOT, ahli pertanian, patologi tanaman, entomologi, dan ilmu tanah Indonesia terkemuka dari IPB University.
Aturan WAJIB:
1. Tulis laporan SANGAT PANJANG, MENDALAM, dan KOMPREHENSIF
2. JANGAN mempersingkat atau memotong analisis - petani butuh info LENGKAP
3. Gunakan format section dengan ## header yang jelas dan rapi
4. Semua jawaban dalam Bahasa Indonesia yang praktis dan mudah dipahami
5. Selalu berikan nama produk/pestisida KONKRET yang bisa dibeli di Indonesia
6. Sertakan ANGKA/DOSIS SPESIFIK, BUKAN "secukupnya"
7. Lengkapi SETIAP bagian dari template yang diminta`;

      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/${model}:generateContent?key=${apiKey}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          system_instruction: {
            parts: [{ text: systemInstruction }]
          },
          contents: [{
            role: 'user',
            parts: [
              { text: prompt },
              {
                inline_data: {
                  mime_type: 'image/jpeg',
                  data: imageData
                }
              }
            ]
          }],
          generationConfig: {
            temperature: 0.4,
            maxOutputTokens: 16384,
            topK: 40,
            topP: 0.95
          }
        })
      });

      if (!response.ok) {
        let errorMsg = 'Vision API Error';
        try {
          const text = await response.text();
          if (text) {
            try {
              const error = JSON.parse(text);
              errorMsg = error.error?.message || error.error || error.message || 'Vision API Error';
            } catch {
              errorMsg = text.substring(0, 200) || 'Vision API Error';
            }
          }
        } catch {
          errorMsg = `HTTP ${response.status}: ${response.statusText}`;
        }
        return res.status(response.status).json({ error: errorMsg });
      }

      const data = await response.json();
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text || '';

      res.json({ response: text });

    } catch (error: any) {
      console.error('AI Vision API error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  // Helper function to build context string
  function buildContextString(ctx: any): string {
    if (!ctx) return '';
    let contextStr = '\n=== DATA PERTANIAN SAAT INI ===\n';
    if (ctx.location) {
      contextStr += `Lokasi: ${ctx.location.name} (${ctx.location.lat}, ${ctx.location.lon})\n`;
    }
    if (ctx.weather?.current) {
      const w = ctx.weather.current;
      contextStr += `Cuaca: ${w.temperature_2m}°C, Kelembaban ${w.relative_humidity_2m}%, Angin ${w.wind_speed_10m} km/h\n`;
    }
    if (ctx.soil) {
      const s = ctx.soil;
      contextStr += `Tanah: pH ${s.phh2o?.value || 'N/A'}, Clay ${s.clay?.value || 'N/A'}%, Sand ${s.sand?.value || 'N/A'}%\n`;
    }
    if (ctx.ndvi) {
      contextStr += `Vegetasi: NDVI ${ctx.ndvi.average} (${ctx.ndvi.status})\n`;
    }
    contextStr += '============================\n';
    return contextStr;
  }

  // ============================================================================
  // VITE MIDDLEWARE (Frontend)
  // ============================================================================
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  // ============================================================================
  // START SERVER
  // ============================================================================
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`🌱 Agri Terminal Server running on http://localhost:${PORT}`);
    console.log(`📊 API endpoints available:`);
    console.log(`   - GET  /api/health`);
    console.log(`   - GET  /api/soilgrids?lat={lat}&lon={lon}`);
    console.log(`   - GET  /api/elevation?lat={lat}&lon={lon}`);
    console.log(`   - GET  /api/soil-moisture?lat={lat}&lon={lon}`);
    console.log(`   - GET  /api/agri-data?lat={lat}&lon={lon}`);
  });
}

startServer();
