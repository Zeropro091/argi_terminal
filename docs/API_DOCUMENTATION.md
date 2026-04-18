# API Documentation

Complete API reference for Agri Terminal's web application and Python CLI.

## Table of Contents

- [Server Endpoints](#server-endpoints)
- [Data Services](#data-services)
- [Python API](#python-api)
- [Error Handling](#error-handling)
- [Rate Limiting](#rate-limiting)

---

## Server Endpoints

All endpoints are proxied through Express.js server running on port 3000.

### Health Check

```http
GET /api/health
```

**Response:**
```json
{
  "status": "ok",
  "timestamp": "2025-03-25T10:30:00.000Z"
}
```

---

### Weather Data

**Fetch current weather and forecast from Open-Meteo:**

```http
GET /api/weather?lat={lat}&lon={lon}
```

Or use the combined endpoint:
```http
GET /api/agri-data?lat={lat}&lon={lon}
```

**Query Parameters:**
| Parameter | Type | Required | Range |
|-----------|------|----------|-------|
| lat | float | Yes | -90 to 90 |
| lon | float | Yes | -180 to 180 |

**Response:**
```json
{
  "location": { "lat": -6.8944, "lon": 110.6386 },
  "weather": {
    "current": {
      "temperature_2m": 28.5,
      "relative_humidity_2m": 75,
      "precipitation": 0,
      "weather_code": 0,
      "wind_speed_10m": 12
    },
    "hourly": {
      "time": ["2025-03-25T00:00", ...],
      "temperature_2m": [28.5, ...],
      "relative_humidity_2m": [75, ...],
      "precipitation_probability": [10, ...]
    },
    "daily": {
      "weather_code": [0, ...],
      "temperature_2m_max": [32, ...],
      "temperature_2m_min": [24, ...],
      "precipitation_sum": [0, ...]
    }
  }
}
```

---

### Soil Data (SoilGrids)

**Fetch soil properties from ISRIC SoilGrids:**

```http
GET /api/soilgrids?lat={lat}&lon={lon}
```

**Response:**
```json
{
  "type": "FeatureCollection",
  "properties": {
    "layers": [
      {
        "name": "phh2o",
        "depths": [
          {
            "label": "0-5cm",
            "values": {
              "mean": 6.2
            }
          }
        ]
      },
      {
        "name": "soc",
        "depths": [
          {
            "label": "0-5cm",
            "values": {
              "mean": 25.5
            }
          }
        ]
      },
      {
        "name": "clay",
        "depths": [
          {
            "label": "0-5cm",
            "values": {
              "mean": 28.5
            }
          }
        ]
      }
    ]
  }
}
```

**Available Soil Properties:**
| Property | Unit | Description |
|----------|------|-------------|
| phh2o | pH | Soil pH in water |
| soc | g/kg | Soil organic carbon |
| clay | % | Clay content |
| sand | % | Sand content |
| silt | % | Silt content |
| nitrogen | g/kg | Total nitrogen |
| bdod | cg/cm³ | Bulk density |
| cec | cmol/kg | Cation exchange capacity |

---

### Elevation Data

**Fetch elevation from ASTER DEM:**

```http
GET /api/elevation?lat={lat}&lon={lon}
```

**Response:**
```json
{
  "results": [
    {
      "elevation": 125,
      "latitude": -6.8944,
      "longitude": 110.6386,
      "location": {"lat": -6.8944, "lon": 110.6386}
    }
  ]
}
```

---

### Soil Moisture

**Fetch soil moisture from ERA5:**

```http
GET /api/soil-moisture?lat={lat}&lon={lon}
```

**Response:**
```json
{
  "hourly": {
    "time": ["2025-03-25T00:00", ...],
    "soil_moisture_0_to_10cm": [0.25, ...],
    "soil_moisture_10_to_40cm": [0.30, ...],
    "soil_moisture_40_to_100cm": [0.35, ...]
  }
}
```

---

### Combined Agricultural Data

**Fetch all data in one request:**

```http
GET /api/agri-data?lat={lat}&lon={lon}
```

**Response:**
```json
{
  "location": { "lat": -6.8944, "lon": 110.6386, "elevation": 125 },
  "weather": { /* Open-Meteo data */ },
  "soil": { /* SoilGrids data */ },
  "soilMoisture": { /* ERA5 data */ },
  "elevation": 125,
  "timestamp": "2025-03-25T10:30:00.000Z"
}
```

---

### Geocoding (Location Search)

**Search for locations by name:**

```http
GET /api/geocode?q={query}
```

**Query Parameters:**
| Parameter | Type | Required | Example |
|-----------|------|----------|---------|
| q | string | Yes | "Jakarta", "Kintamani", "Demak" |

**Response:**
```json
{
  "results": [
    {
      "name": "Demak",
      "country": "ID",
      "lat": -6.8944,
      "lon": 110.6386,
      "displayName": "Demak"
    }
  ]
}
```

---

### Reverse Geocoding

**Get location name from coordinates:**

```http
GET /api/reverse-geocode?lat={lat}&lon={lon}
```

**Response:**
```json
{
  "name": "Demak Regency, Central Java, Indonesia",
  "shortName": "Demak"
}
```

---

### NDVI (Vegetation Estimate)

**Fetch vegetation health estimate:**

```http
GET /api/ndvi?lat={lat}&lon={lon}
```

**Response:**
```json
{
  "ndvi": 0.65,
  "status": "HEALTHY // GOOD_CROPS",
  "distribution": [
    { "range": "-0.2", "value": 10 },
    { "range": "0.0", "value": 25 },
    { "range": "0.2", "value": 45 },
    { "range": "0.4", "value": 60 },
    { "range": "0.6", "value": 40 },
    { "range": "0.8", "value": 15 }
  ],
  "source": "MODIS_Estimate",
  "date": "2025-03-25",
  "cloudCover": 5,
  "dataPoints": 30
}
```

**Note:** This is calculated from weather data, NOT real satellite imagery.

---

### Commodity Prices

**Fetch Indonesian commodity price estimates:**

```http
GET /api/commodity-prices
```

**Response:**
```json
{
  "current": {
    "rice": 14500,
    "coffee": 52000,
    "cocoa": 125000,
    "palmOil": 13500
  },
  "trends": {
    "rice": { "change": 150, "pct": "1.05" },
    "coffee": { "change": -500, "pct": "-0.95" }
  },
  "history": [
    { "date": "2025-02-23", "Rice": 14350, "Coffee": 52500, ... },
    ...
  ],
  "source": "Indonesian_Market_Estimate",
  "lastUpdate": "2025-03-25T00:00:00.000Z",
  "currency": "IDR",
  "unit": "per_kg"
}
```

**Note:** Prices are estimates with realistic base values and variations.

---

### AI Chat

**Send chat message to Gemini AI:**

```http
POST /api/ai/chat
Content-Type: application/json
X-Gemini-Key: your_api_key

{
  "message": "Kapan waktu terbaik tanam padi?",
  "model": "models/gemini-2.5-flash",
  "context": {
    "location": {
      "name": "Demak",
      "lat": -6.8944,
      "lon": 110.6386
    },
    "weather": { /* weather data */ },
    "soil": { /* soil data */ },
    "ndvi": { /* ndvi data */ }
  }
}
```

**Response:**
```json
{
  "response": "Waktu terbaik menanam padi di Demak adalah..."
}
```

---

### AI Vision

**Analyze image with Gemini Vision:**

```http
POST /api/ai/vision
Content-Type: application/json
X-Gemini-Key: your_api_key

{
  "imageData": "base64_encoded_image_string",
  "question": "Analisis penyakit tanaman ini",
  "analysisType": "disease",
  "model": "models/gemini-2.5-flash"
}
```

**Analysis Types:**
- `disease` - Plant disease detection
- `pest` - Pest identification
- `soil` - Soil analysis from image

**Response:**
```json
{
  "response": "## DIAGNOSIS PENYAKIT TANAMAN..."
}
```

---

## Data Services

### TypeScript/JavaScript

#### AgriWeatherService

Main service class for fetching agricultural data with caching.

```typescript
import { agriWeatherService } from './lib/data';

// Fetch complete data for a location
const data = await agriWeatherService.getCompleteData(lat, lon);

console.log(data.location);
console.log(data.weather);
console.log(data.soil);
console.log(data.soilMoisture);
```

#### Location Search

```typescript
import { searchLocation, reverseGeocode } from './lib/data';

// Search for location
const results = await searchLocation('Jakarta');

// Get location name from coordinates
const locationName = await reverseGeocode(-6.2088, 106.8456);
```

#### Saved Plots (Bookmarks)

```typescript
import { getSavedPlots, savePlot, deletePlot } from './lib/data';

// Get saved plots
const plots = getSavedPlots();

// Save a plot
savePlot({
  id: 'plot-1',
  name: 'Kebun Saya',
  lat: -6.9,
  lon: 110.6
});

// Delete a plot
deletePlot('plot-1');
```

---

### Python API

#### AgriDataAPI Class

```python
from agri_ai import AgriDataAPI

api = AgriDataAPI()

# Fetch weather data
weather = api.fetch_weather(lat=-6.8944, lon=110.6386)
print(f"Temperature: {weather['current']['temperature_2m']}°C")

# Fetch soil data
soil = api.fetch_soil(lat=-6.8944, lon=110.6386)
parsed = api.parse_soil_data(soil)
print(f"pH: {parsed['ph']}")
print(f"Texture: {parsed['texture']}")

# Fetch elevation
elevation = api.fetch_elevation(lat=-6.8944, lon=110.6386)
print(f"Elevation: {elevation}m")
```

#### Setting Custom Location

```python
terminal = AgriAITerminal()

# Set with name
terminal.set_custom_location(-6.8944, 110.6386, "Demak")

# Set without name
terminal.set_custom_location(-8.15, 115.37)
```

---

## Error Handling

### Standard Error Response Format

```json
{
  "error": "Error message",
  "message": "Detailed error message",
  "status": 503
}
```

### Common HTTP Status Codes

| Code | Meaning |
|------|---------|
| 200 | Success |
| 400 | Bad Request (invalid parameters) |
| 401 | Unauthorized (missing API key) |
| 503 | Service Unavailable (API rate limit) |

### Client-Side Error Handling

```typescript
try {
  const response = await fetch(`/api/soilgrids?lat=${lat}&lon=${lon}`);

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || 'API Error');
  }

  const data = await response.json();
  return data;

} catch (error) {
  console.error('Failed to fetch soil data:', error);
  // Handle error - show fallback data, retry, etc.
}
```

---

## Rate Limiting

### Server-Side Limits

| Endpoint Type | Limit | Window |
|---------------|-------|--------|
| General API | 100 requests | 15 minutes |
| AI Chat/Vision | 30 requests | 15 minutes |

### API Provider Limits

| API | Limit | Notes |
|-----|-------|-------|
| SoilGrids | 60 req/min | Returns 503 when exceeded |
| OpenTopoData | 100 req/day | Plan accordingly |
| Nominatim | 1 req/sec | Already proxied |
| Open-Meteo | None stated | No limit |
| Gemini Flash-Lite | 1000 req/day | Free tier |
| Gemini Gemma | 1500 req/day | Free tier |

### Caching Strategy

The `AgriWeatherService` implements 30-minute caching:

```typescript
private readonly cacheTimeout = 30 * 60 * 1000; // 30 minutes
```

Cached data is automatically used when the same coordinates are requested within the timeout period.

---

## TypeScript Types

### Region Interface

```typescript
interface Region {
  id: string;
  name: string;
  nameId?: string;
  lat: number;
  lon: number;
  soil: {
    type: string;
    typeId?: string;
    ph: string;
    organicMatter: string;
    suitable: string[];
    suitableId?: string[];
    unsuitable: string[];
    unsuitableId?: string[];
    notes: string;
    notesId?: string;
  };
}
```

### Weather Data Interface

```typescript
interface WeatherData {
  time: string[];
  temperature_2m: number[];
  relative_humidity_2m: number[];
  precipitation_probability: number[];
  wind_speed_10m: number[];
  soil_moisture_0_to_10cm: number[];
  soil_moisture_10_to_40cm: number[];
  elevation?: number;
}
```

### Soil Data Interface

```typescript
interface SoilData {
  phh2o?: { value: number; unit: string };
  soc?: { value: number; unit: string };
  clay?: { value: number; unit: string };
  sand?: { value: number; unit: string };
  silt?: { value: number; unit: string };
  nitrogen?: { value: number; unit: string };
  bdod?: { value: number; unit: string };
  cec?: { value: number; unit: string };
  textureClass?: string;
  organicCarbon?: number;
}
```

---

## Security Considerations

### API Key Storage

- **Never commit API keys** to version control
- Use environment variables (`.env.local`, `.env.py`)
- Web app stores key in localStorage for user convenience
- Python CLI loads from `.env.py`

### CORS Configuration

The server uses Helmet.js with CSP configured to allow:
- OpenStreetMap/Nominatim
- Open-Meteo
- SoilGrids/ISRIC
- OpenTopoData
- Gemini API
- Windy.com (radar embed)

### Rate Limiting

Express-rate-limit is configured to prevent abuse:
- General endpoints: 100 requests per 15 minutes
- AI endpoints: 30 requests per 15 minutes

---

## Testing API Endpoints

### Using curl

```bash
# Health check
curl http://localhost:3000/api/health

# Fetch soil data
curl "http://localhost:3000/api/soilgrids?lat=-6.8944&lon=110.6386"

# Search location
curl "http://localhost:3000/api/geocode?q=Jakarta"

# AI chat (requires API key)
curl -X POST http://localhost:3000/api/ai/chat \
  -H "Content-Type: application/json" \
  -H "X-Gemini-Key: your_key" \
  -d '{"message": "Hello"}'
```

### Using Browser DevTools

```javascript
// Fetch soil data
fetch('/api/soilgrids?lat=-6.8944&lon=110.6386')
  .then(r => r.json())
  .then(data => console.log(data));

// Search location
fetch('/api/geocode?q=Demak')
  .then(r => r.json())
  .then(data => console.log(data.results));
```

---

## Support

For issues or questions:
1. Check the [Troubleshooting](../README.md#troubleshooting) section
2. Review API rate limits
3. Check browser console/network tab for errors
4. Verify API keys are correctly configured
