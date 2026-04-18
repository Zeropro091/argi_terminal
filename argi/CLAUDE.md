# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Agri Terminal is an Indonesian agricultural monitoring dashboard with a retro terminal aesthetic. It combines live weather/soil data APIs with AI-powered assistance for farmers. The app uses a hybrid server architecture: Express.js proxies external APIs to avoid CORS, while Vite serves the React frontend.

## Development Commands

```bash
# Install dependencies
npm install

# Run development server (Express + Vite HMR)
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview

# Type checking
npm run lint

# API Integration Tests
npm run test:api      # Test all API endpoints
npm run test:soil     # Test SoilGrids API only
npm run test:weather  # Test Open-Meteo API only
```

## Architecture

### Server Layer (`server.ts`)
Express server runs on port 3000 with two responsibilities:

1. **API Proxies** - All external APIs are proxied to avoid CORS:
   - `/api/soilgrids` → SoilGrids (ISRIC) - 10 soil properties at multiple depths
   - `/api/elevation` → OpenTopoData (ASTER DEM 30m)
   - `/api/soil-moisture` → ERA5 via Open-Meteo
   - `/api/ndvi` → MODIS satellite vegetation estimate
   - `/api/agri-data` → Combined endpoint (parallel fetch all data)
   - `/api/commodity-prices` → Indonesian commodity price estimates
   - `/api/local-prices` → BPS/Ministry of Trade estimates

2. **Frontend Serving** - Vite dev middleware in development, static files in production

### Data Layer (`src/lib/data.ts`)
- **AgriWeatherService** - Singleton class with 30-min cache, fetches complete agricultural data
- **Regional presets** - 5 Indonesian regions with soil data (Bali Kintamani, Tabanan, Malang, Bandung, Demak)
- **Saved plots** - localStorage-based custom coordinate bookmarking
- **Commodities** - Historical price generation with seasonal variations

### AI Layer (`src/lib/ai.ts`)
- **AgriAIService** - Singleton for Google Gemini API integration
- Supports 5 models: Gemma 9B/27B (free), Flash-Lite/Flash/Pro (rate-limited)
- System prompt is Indonesian-focused agricultural assistant
- Context injection: current weather, soil, NDVI, prices, location

### Frontend (`src/App.tsx`, `src/components/Chat.tsx`)
- Terminal UI with CSS custom properties for theming
- Recharts for data visualization
- Motion (Framer Motion alternative) for animations
- Lucide React for icons

## Key Patterns

### API Proxy Pattern
All external API calls go through Express proxy to avoid CORS. Client-side code calls `/api/*` endpoints, not external URLs directly.

### Data Fetching Flow
1. User selects region → `App.tsx` calls `fetchWeather()` and `fetchSoilGrids()`
2. These call proxy endpoints in `server.ts`
3. Server calls external APIs (Open-Meteo, SoilGrids, etc.)
4. Response is cached in `AgriWeatherService` for 30 minutes

### SoilGrids Data Extraction
SoilGrids returns nested structure. Use `getSoilValue()` helper:
```typescript
const getSoilValue = (data: any, layerName: string) => {
  const layer = data.properties.layers.find((l: any) => l.name === layerName);
  return layer.depths[0].values.mean;
};
```

### Indonesian Localization
Many data structures have both English and Indonesian versions (e.g., `name`/`nameId`, `notes`/`notesId`). The UI primarily uses Indonesian text.

## Environment Variables

Required in `.env.local`:
```
GEMINI_API_KEY=your_key_here
APP_URL=http://localhost:3000
```

The API key is also stored in localStorage (`agri_gemini_key`) for user convenience.

## Common Tasks

### Adding a New API Endpoint
1. Add proxy route in `server.ts` with error handling
2. Add fetch function in `src/lib/data.ts`
3. Call from component with proper loading/error states

### Adding a New Preset Region
Add to `REGIONS` array in `src/lib/data.ts` with:
- `id`, `name`, `lat`, `lon`
- `soil` object with type, pH, organicMatter, suitable/unsuitable crops, notes

### Modifying AI System Prompt
Edit the `systemPrompt` in `AgriAIService.chat()` method. Keep it focused on Indonesian agriculture and maintain the casual/friendly tone.

## API Rate Limits

- **SoilGrids**: 60 requests/minute - returns 503 when exceeded
- **OpenTopoData**: 100 requests/day
- **Open-Meteo**: None stated
- **Gemini Flash-Lite**: 1000 requests/day (highest free tier)
- **Gemini Gemma 9B**: 1500 requests/day (open source, free)
