# Agri Terminal

A dual-interface agricultural AI assistant for Indonesian farmers with real-time environmental data and AI-powered recommendations.

![Version](https://img.shields.io/badge/version-2.0-blue)
![License](https://img.shields.io/badge/license-MIT-green)

## Features

- **Dual Interface**: Python CLI for terminal users + React Web Dashboard
- **Real-Time Data**: Weather, soil, elevation from global APIs
- **AI Assistant**: Gemini AI integration for agricultural advice
- **Vision Analysis**: Plant disease and pest detection from images
- **Global Coverage**: Works with any coordinates worldwide
- **Indonesian Localization**: Full Bahasa Indonesia support

## Table of Contents

- [Quick Start](#quick-start)
- [Documentation](#documentation)
- [Project Structure](#project-structure)
- [Installation](#installation)
- [Usage](#usage)
- [Data Sources](#data-sources)
- [Configuration](#configuration)
- [Development](#development)
- [Troubleshooting](#troubleshooting)

---

## Documentation

| Document | Description |
|----------|-------------|
| [README.md](README.md) | This file - Project overview |
| [docs/API_DOCUMENTATION.md](docs/API_DOCUMENTATION.md) | Complete API reference for developers |
| [docs/USER_GUIDE.md](docs/USER_GUIDE.md) | User guide (English & Bahasa Indonesia) |
| [docs/QUICK_REFERENCE.md](docs/QUICK_REFERENCE.md) | Quick reference commands & charts |

---

### Web Application (Recommended)

```bash
cd argi
npm install
npm run dev
```

Open http://localhost:3000

### Python CLI

```bash
pip install -r requirements.txt
python agri_ai.py
```

---

## Project Structure

```
argi_terminal/
├── agri_ai.py              # Python CLI application
├── requirements.txt         # Python dependencies
├── .env.py                 # Python environment variables
│
├── argi/                   # Web application
│   ├── src/
│   │   ├── components/
│   │   │   ├── Chat.tsx          # AI chat interface
│   │   │   ├── VisionPanel.tsx   # Image analysis panel
│   │   │   └── LocationSearch.tsx # Location search component
│   │   ├── lib/
│   │   │   ├── data.ts           # Data services & API integrations
│   │   │   └── ai.ts            # Gemini AI service
│   │   ├── App.tsx             # Main dashboard
│   │   └── main.tsx           # Entry point
│   ├── server.ts              # Express server with API proxies
│   ├── package.json
│   └── vite.config.ts
│
└── README.md                # This file
```

---

## Installation

### Prerequisites

- **Python**: 3.9+
- **Node.js**: 18+
- **Gemini API Key**: Get free at https://makersuite.google.com/app/apikey

### Python CLI Setup

```bash
# Install dependencies
pip install -r requirements.txt

# Set up environment
cp .env.py.example .env.py
# Edit .env.py and add your GEMINI_API_KEY

# Run
python agri_ai.py
```

### Web Application Setup

```bash
cd argi

# Install dependencies
npm install

# Create environment file
echo "GEMINI_API_KEY=your_key_here" > .env.local

# Development server
npm run dev

# Production build
npm run build
npm run preview
```

---

## Usage

### Python CLI Commands

```
# Location presets
loc bali          # Set location to Bali preset
loc malang        # Set location to Malang preset

# Custom locations (with REAL API data)
coords -6.8944 110.6386 Demak
coords -8.15 115.37
coords 3.5 98.6 Medan

# View current location details
myloc

# Chat with AI
chat
advice           # Get daily agricultural advice
diagnose         # Diagnose plant problems
weather          # Weather analysis
soil             # Soil analysis
price            # Commodity price analysis

# Vision analysis
vision photo.jpg              # Analyze plant disease
pest insect.jpg               # Identify pest
soil-img soil.jpg             # Analyze soil from image

# Settings
models           # List available AI models
model flash      # Switch AI model
help             # Show menu
exit             # Quit
```

### Web Application

#### Location Selection

1. **Preset Locations**: Use dropdown to select predefined Indonesian regions
2. **Location Search**: Type city/village name to search worldwide
3. **Manual Coordinates**: Enter lat/lon directly
4. **GPS Button**: Use your current location

#### Dashboard Panels

- **Weather Forecast**: 24-hour temperature, rain probability, humidity, wind
- **Soil Profile**: Real-time data from SoilGrids API (pH, texture, organic matter)
- **Live Radar**: Windy.com embedded weather radar
- **NDVI Analysis**: Vegetation health estimate
- **Commodity Exchange**: Indonesian commodity price trends
- **AI Chat**: Ask questions about farming, crops, diseases
- **Vision Panel**: Upload images for disease/pest detection

---

- [Usage](#usage)
- [Data Sources](#data-sources)
- [Configuration](#configuration)

### Real Data (Live APIs)

| Data | API | Coverage | Rate Limits |
|------|-----|----------|-------------|
| Weather | Open-Meteo | Global | None stated |
| Soil | ISRIC SoilGrids | Global | 60 req/min |
| Elevation | OpenTopoData (ASTER DEM) | Global | 100 req/day |
| Soil Moisture | ERA5 (via Open-Meteo) | Global | None stated |
| Geocoding | Nominatim (OpenStreetMap) | Global | 1 req/sec |

### Simulated Data

| Data | Method | Notes |
|------|--------|-------|
| NDVI | Calculated from weather | Vegetation health estimate, NOT satellite |
| Commodity Prices | Base + random variation | Indonesian market estimates |

---

## API Reference

### Web Application Endpoints

#### Data Endpoints

```bash
GET /api/health                    # Health check
GET /api/agri-data?lat={lat}&lon={lon}    # Combined agricultural data
GET /api/soilgrids?lat={lat}&lon={lon}     # Soil data (SoilGrids)
GET /api/elevation?lat={lat}&lon={lon}     # Elevation data
GET /api/soil-moisture?lat={lat}&lon={lon}  # Soil moisture (ERA5)
GET /api/ndvi?lat={lat}&lon={lon}           # Vegetation estimate
GET /api/geocode?q={query}                # Location search
GET /api/reverse-geocode?lat={lat}&lon={lon} # Location name from coords
GET /api/commodity-prices                 # Price estimates
GET /api/local-prices                      # Indonesian price estimates
```

#### AI Endpoints

```bash
POST /api/ai/chat          # Text chat with Gemini AI
POST /api/ai/vision        # Image analysis with Gemini Vision
```

### Python CLI API Classes

#### AgriDataAPI

```python
from agri_ai import AgriDataAPI

api = AgriDataAPI()

# Fetch real data
weather = api.fetch_weather(lat=-6.9, lon=110.6)
soil = api.fetch_soil(lat=-6.9, lon=110.6)
elevation = api.fetch_elevation(lat=-6.9, lon=110.6)

# Parse soil data
parsed = api.parse_soil_data(soil_data)
print(parsed['ph'], parsed['texture'])
```

---

## Configuration

### Python Environment (.env.py)

```bash
GEMINI_API_KEY=your_api_key_here
```

### Web Environment (.env.local)

```bash
GEMINI_API_KEY=your_api_key_here
APP_URL=http://localhost:3000
```

### Available AI Models

| Model | Name | Vision | Request Limit |
|-------|------|--------|---------------|
| gemma-4b | Gemma 4B | No | High |
| gemma-12b | Gemma 12B | No | High |
| gemma-27b | Gemma 27B | Yes | Medium |
| flash-lite | Flash Lite | No | High |
| flash | Flash | Yes | Medium |
| pro | Pro | Yes | Low |

---

## Development

### Adding New API Endpoints

1. Add proxy route in `argi/server.ts`:
```typescript
app.get("/api/my-endpoint", async (req, res) => {
  // Fetch from external API
  const data = await fetchExternalAPI();
  res.json(data);
});
```

2. Add fetch function in `argi/src/lib/data.ts`:
```typescript
export async function fetchMyData(lat: number, lon: number) {
  const res = await fetch(`/api/my-endpoint?lat=${lat}&lon=${lon}`);
  return await res.json();
}
```

### Adding New Preset Regions

Edit `REGIONS` array in `argi/src/lib/data.ts`:

```typescript
{
  id: 'my-region',
  name: 'My Region',
  nameId: 'Wilayah Saya',
  lat: -7.5,
  lon: 110.0,
  soil: {
    type: 'Andosol',
    typeId: 'Andosol',
    ph: '5.5 - 6.5',
    organicMatter: 'High',
    suitable: ['Rice', 'Corn'],
    suitableId: ['Padi', 'Jagung'],
    unsuitable: [],
    unsuitableId: [],
    notes: 'My region description',
    notesId: 'Deskripsi wilayah saya'
  }
}
```

### Modifying AI System Prompt

Edit `SYSTEM_INSTRUCTION` in `agri_ai.py` or the prompt in `argi/server.ts` (AI Chat endpoint).

---

## Troubleshooting

### Python CLI Issues

**Problem**: `GEMINI_API_KEY tidak ditemukan`
- **Solution**: Create `.env.py` file with your API key

**Problem**: SoilGrids API returns 503
- **Solution**: Rate limit exceeded (60 req/min). Wait a few minutes

**Problem**: `ModuleNotFoundError: No module named 'requests'`
- **Solution**: Run `pip install -r requirements.txt`

### Web Application Issues

**Problem**: `CORS error` when fetching data
- **Solution**: Data must go through Express proxy (`/api/*` endpoints)

**Problem**: Soil data shows "FETCHING..."
- **Solution**: SoilGrids API is being called. Wait for response or check browser console for errors

**Problem**: GPS location not working
- **Solution**: Browser requires HTTPS or localhost for geolocation. Ensure location permissions are granted.

### API Rate Limits

| API | Limit | Workaround |
|-----|-------|------------|
| SoilGrids | 60 req/min | Cache results for 30 min |
| OpenTopoData | 100 req/day | Use sparingly |
| Nominatim | 1 req/sec | Already proxied |

---

## Data Flow Diagrams

### Web Application Data Flow

```
User Input (Coordinates/Location Name)
         ↓
    Geocoding API (Nominatim)
         ↓
    Parallel Fetch:
    ├─→ Open-Meteo (Weather)
    ├─→ SoilGrids (Soil Properties)
    ├─→ OpenTopoData (Elevation)
    └─→ ERA5 (Soil Moisture)
         ↓
    Data Aggregation & Display
         ↓
    AI Context Injection
         ↓
    User Query → Gemini AI → Response
```

### Python CLI Data Flow

```
User Command (coords lat lon)
         ↓
    AgriDataAPI.fetch_soil()
    AgriDataAPI.fetch_weather()
    AgriDataAPI.fetch_elevation()
         ↓
    Parse & Display Results
         ↓
    Update Context for AI Chat
```

---

## License

MIT License - See LICENSE file for details

## Credits

- **Weather Data**: Open-Meteo (https://open-meteo.com)
- **Soil Data**: ISRIC SoilGrids (https://soilgrids.org)
- **Elevation**: OpenTopoData with ASTER DEM
- **Geocoding**: Nominatim (OpenStreetMap)
- **AI**: Google Gemini API
- **Radar**: Windy.com Embed
