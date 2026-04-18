# 🌱 Agri Terminal - API Integration Guide

## Overview

This document describes the integrated weather and soil APIs for the Agri Terminal system.

## 📊 API Endpoints

All endpoints are served from `http://localhost:3000/api/`

| Endpoint | Method | Description | Status |
|----------|--------|-------------|--------|
| `/api/health` | GET | Health check | ✅ Active |
| `/api/soilgrids` | GET | Soil data from SoilGrids | ✅ Active |
| `/api/elevation` | GET | Elevation from OpenTopoData | ✅ Active |
| `/api/soil-moisture` | GET | Soil moisture from ERA5 | ✅ Active |
| `/api/agri-data` | GET | Combined endpoint (all data) | ✅ Active |

---

## 🔌 API Integrations

### 1. Open-Meteo (Weather Data)
- **Endpoint**: `https://api.open-meteo.com/v1/forecast`
- **Cost**: FREE
- **API Key**: Not required
- **Rate Limit**: None stated
- **Data Provided**:
  - Temperature (2m)
  - Relative humidity (2m)
  - Precipitation probability
  - Wind speed (10m)
  - Weather codes
  - Daily forecasts (7 days)

### 2. SoilGrids (Soil Properties)
- **Endpoint**: `https://rest.isric.org/soilgrids/v2.0/properties/query`
- **Cost**: FREE
- **API Key**: Not required
- **Rate Limit**: 60 requests/minute
- **Data Provided**:
  - pH in H2O (`phh2o`)
  - Soil organic carbon (`soc`)
  - Clay content (`clay`)
  - Sand content (`sand`)
  - Silt content (`silt`)
  - Total nitrogen (`nitrogen`)
  - Bulk density (`bdod`)
  - Cation exchange capacity (`cec`)
  - Organic carbon stock (`ocs`)
- **Depths**: 0-5cm, 5-15cm, 15-30cm, 30-60cm, 60-100cm

### 3. OpenTopoData (Elevation)
- **Endpoint**: `https://api.opentopodata.org/v1/aster30m`
- **Cost**: FREE
- **API Key**: Not required
- **Rate Limit**: 100 requests/day
- **Data Provided**:
  - Elevation in meters (ASTER DEM, 30m resolution)

### 4. ERA5 via Open-Meteo (Soil Moisture)
- **Endpoint**: `https://api.open-meteo.com/v1/era5`
- **Cost**: FREE
- **API Key**: Not required
- **Rate Limit**: None stated
- **Data Provided**:
  - Soil moisture 0-10cm (surface)
  - Soil moisture 10-40cm (shallow)
  - Soil moisture 40-100cm (deep)
  - Historical data (7 days back)
  - Forecast data (7 days forward)

---

## 🚀 Usage

### Using the Combined Endpoint (Recommended)

```bash
curl "http://localhost:3000/api/agri-data?lat=-8.1500&lon=115.3700"
```

Response:
```json
{
  "location": { "lat": -8.15, "lon": 115.37 },
  "weather": { ... },
  "soil": { ... },
  "elevation": 1250.5,
  "soilMoisture": { ... },
  "timestamp": "2025-03-24T..."
}
```

### Individual Endpoints

#### Soil Data
```bash
curl "http://localhost:3000/api/soilgrids?lat=-8.1500&lon=115.3700"
```

#### Elevation
```bash
curl "http://localhost:3000/api/elevation?lat=-8.1500&lon=115.3700"
```

#### Soil Moisture
```bash
curl "http://localhost:3000/api/soil-moisture?lat=-8.1500&lon=115.3700"
```

---

## 💻 Client-Side Usage

### Using AgriWeatherService Class

```typescript
import { agriWeatherService } from './lib/data';

// Get complete agricultural data
const data = await agriWeatherService.getCompleteData(-8.1500, 115.3700);

console.log(data.location.elevation);  // Elevation in meters
console.log(data.weather);             // Weather data
console.log(data.soil);                // Soil properties
console.log(data.soilMoisture);        // Soil moisture data
```

### Legacy Functions (Still Available)

```typescript
import { fetchWeather, fetchSoilGrids } from './lib/data';

// Fetch weather only
const weather = await fetchWeather(lat, lon);

// Fetch soil data only
const soil = await fetchSoilGrids(lat, lon);
```

---

## 🧪 Testing

Run the test scripts:

```bash
# Make sure server is running first
npm run dev

# In another terminal, run tests:
npm run test:api        # Test all API integrations
npm run test:soil       # Test SoilGrids only
npm run test:weather    # Test Open-Meteo only
```

### Test File

The test file `test-agri-service.js` tests all endpoints with multiple Indonesian locations:
- Kintamani, Bali
- Malang, Jawa Timur
- Bandung, Jawa Barat
- Demak, Jawa Tengah
- Jakarta

---

## 📁 File Structure

```
argi/
├── server.ts                 # Express server with API proxies
├── src/
│   └── lib/
│       └── data.ts           # AgriWeatherService class & utilities
├── test-agri-service.js      # API integration tests
├── test-soilgrids.js         # SoilGrids tests
└── test-om.js                # Open-Meteo tests
```

---

## 🔄 Data Flow

```
┌─────────────┐
│   Browser   │
└──────┬──────┘
       │
       ▼
┌─────────────────────────────────────────────────────────────┐
│                    React Frontend                          │
│  ┌──────────────────────────────────────────────────────┐  │
│  │              AgriWeatherService                       │  │
│  │  - Caching (30 min)                                   │  │
│  │  - Fallback data                                      │  │
│  │  - Error handling                                     │  │
│  └──────────────────────────────────────────────────────┘  │
└─────────────────────────┬───────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────────┐
│                  Express Proxy Server                       │
│  ┌─────────────┐  ┌─────────────┐  ┌──────────────────┐    │
│  │ /api/soil   │  │ /api/elev   │  │ /api/soil-moist  │    │
│  │   grids     │  │   ation     │  │      ure          │    │
│  └──────┬──────┘  └──────┬──────┘  └────────┬─────────┘    │
└─────────┼──────────────────┼──────────────────┼─────────────┘
          │                  │                  │
    ┌─────▼──────┐    ┌─────▼──────┐    ┌─────▼──────┐
    │ SoilGrids  │    │OpenTopoData│    │ ERA5/OM    │
    │   (ISRIC)  │    │            │    │            │
    └────────────┘    └────────────┘    └────────────┘
```

---

## 🛠️ Troubleshooting

### SoilGrids API Returns 503

The SoilGrids API may be temporarily unavailable. The system will:
1. Log the error
2. Return `null` for soil data
3. Continue with other APIs

### Elevation Not Found

OpenTopoData has a daily rate limit (100 requests). If exceeded:
1. The API returns an error
2. Elevation will be `null`
3. Other data continues to work

### Cache Issues

To clear the AgriWeatherService cache:
```typescript
agriWeatherService.clearCache();
```

---

## 📝 Soil Texture Classification

The system automatically calculates USDA soil texture class from particle size analysis:

| Class | Clay % | Sand % | Silt % |
|-------|--------|--------|--------|
| Clay | >40 | - | - |
| Sand | - | >85 | - |
| Loamy Sand | <15 | >70 | - |
| Loam | <27 | <45 | 20-50 |
| Clay Loam | 27-40 | 20-45 | - |

---

## 🌐 API Status Dashboard

You can check API status at:
- SoilGrids: https://soilgrids.org
- Open-Meteo: https://open-meteo.com
- OpenTopoData: https://www.opentopodata.org

---

## 📄 License

This integration uses free APIs that do not require API keys.
Please respect rate limits and terms of service of each provider.
