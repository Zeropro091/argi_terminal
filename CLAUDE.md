# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Agri Terminal is a dual-interface agricultural AI application for Indonesian farmers:
1. **Python CLI Application** (root) - Terminal-based chat interface
2. **React/Node.js Web Application** (`argi/`) - Modern dashboard with API proxies

Both interfaces use Google Gemini AI with Indonesian-localized agricultural assistance.

## Development Commands

### Python CLI Application (Root)
```bash
# Install dependencies
pip install -r requirements.txt

# Run the terminal application
python agri_ai.py

# Or use the batch file (Windows)
START_AI_PYTHON.bat

# Test vision functionality
python test_vision.py
python test_vision_cmd.py

# List available AI models
python list_models.py
```

### React Web Application (`argi/`)
```bash
cd argi

# Install dependencies
npm install

# Development server (Express + Vite HMR)
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview

# Type checking
npm run lint

# API integration tests
npm run test:api      # Test all API endpoints
npm run test:soil     # Test SoilGrids API only
npm run test:weather  # Test Open-Meteo API only
```

## Architecture

### Dual Application Structure

The repository contains two independent applications sharing the same domain:

**Python CLI** (`agri_ai.py`):
- Command-loop interface with menu-driven commands
- Direct Gemini API integration via `google-generativeai` SDK
- No web dependencies - suitable for low-resource environments
- Regional presets hardcoded for 5 Indonesian locations

**React Web App** (`argi/`):
- Express server on port 3000 with API proxy layer
- React 19 frontend with TypeScript
- Vite for HMR in development, static serving in production
- Real-time weather/soil data integration with caching

### Shared Core Concepts

Both applications implement:
- **Indonesian agricultural focus** - All prompts and responses in Bahasa Indonesia
- **5 regional presets** - Bali Kintamani, Tabanan, Malang, Bandung, Demak (each with soil data, crop recommendations)
- **Gemini AI integration** - Multiple model support (Gemma 9B/27B, Flash-Lite/Flash/Pro)
- **Context injection** - Weather, soil, NDVI, commodity prices automatically included in AI prompts

### Web Application Architecture (`argi/`)

**Server Layer (`server.ts`)**:
- Proxies external APIs to avoid CORS
- Endpoints: `/api/soilgrids`, `/api/elevation`, `/api/soil-moisture`, `/api/ndvi`, `/api/commodity-prices`
- Parallel data fetching via `/api/agri-data` combined endpoint

**Data Layer (`src/lib/data.ts`)**:
- `AgriWeatherService` - Singleton with 30-min cache
- `REGIONS` array with soil properties for each location
- `SavedPlots` for localStorage-based coordinate bookmarks

**AI Layer (`src/lib/ai.ts`)**:
- `AgriAIService` - Singleton for Gemini API
- Model switching with localStorage persistence
- System prompt focused on Indonesian agriculture

### Key External APIs

- **SoilGrids (ISRIC)** - 10 soil properties at multiple depths (60 req/min limit)
- **Open-Meteo** - Weather, soil moisture, climate data
- **OpenTopoData** - Elevation data (100 req/day limit)
- **MODIS** - NDVI vegetation index
- **Gemini AI** - Chat and vision models

## Environment Variables

**Python CLI** (`.env.py`):
```
GEMINI_API_KEY=your_key_here
```

**Web App** (`argi/.env.local`):
```
GEMINI_API_KEY=your_key_here
APP_URL=http://localhost:3000
```

The web app also stores API key in localStorage (`agri_gemini_key`) for user convenience.

## Key Patterns

### API Proxy Pattern (Web App)
All external API calls go through Express proxy. Client calls `/api/*` endpoints, never external URLs directly. This avoids CORS and enables rate limiting/error handling.

### Data Extraction Helper
SoilGrids returns nested structures. Use the `getSoilValue()` pattern:
```typescript
const getSoilValue = (data: any, layerName: string) => {
  const layer = data.properties.layers.find((l: any) => l.name === layerName);
  return layer?.depths?.[0]?.values?.mean;
};
```

### Regional Data Structure
Both apps use similar region objects with `id`, `name`, `lat`, `lon`, and `soil` properties containing type, pH, organic matter, and crop recommendations.

### Indonesian Localization
Data structures often have dual fields: `name`/`nameId`, `notes`/`notesId`. UI primarily uses Indonesian.

## Common Tasks

### Adding a New Region
Add to `REGIONS` array in `src/lib/data.ts` (web) or `LOCATIONS` in `agri_ai.py` (CLI) with coordinates and soil data.

### Modifying AI System Prompt
- Web: Edit `systemPrompt` in `AgriAIService.chat()` in `src/lib/ai.ts`
- Python: Edit the prompt in `agri_ai.py`

### Adding API Endpoints (Web)
1. Add proxy route in `server.ts`
2. Add fetch function in `src/lib/data.ts`
3. Update `AgriWeatherService` if caching needed
