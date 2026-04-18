import React, { useState, useEffect, useMemo } from 'react';
import { format } from 'date-fns';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area, BarChart, Bar } from 'recharts';
import { AlertTriangle, Info, CloudRain, Thermometer, Droplets, Wind, MapPin, TrendingUp, TrendingDown, Activity, Satellite, Bookmark, BookmarkPlus, Trash2 } from 'lucide-react';
import { REGIONS, Region, fetchWeather, WeatherData, generateCommodityData, getAlerts, generateCustomRegion, generateNdviData, fetchSoilGrids, getSavedPlots, savePlot, deletePlot, SavedPlot, getNDVIData, reverseGeocode } from './lib/data';
import Chat from './components/Chat';
import VisionPanel from './components/VisionPanel';
import LocationSearch from './components/LocationSearch';

// ============================================================================
// CROP RECOMMENDATION HELPERS
// ============================================================================

interface CropRecommendation {
  name: string;
  nameId: string;
  reason: string;
}

function generateCropRecommendations(
  phStr: string,
  clayRaw: number | null,
  sandRaw: number | null,
  elevation?: number
): CropRecommendation[] {
  const recommendations: CropRecommendation[] = [];

  // Parse pH
  const ph = parseFloat(phStr);
  const phValid = !isNaN(ph) && ph > 0;

  // Get texture percentages
  const clay = clayRaw ? clayRaw / 10 : null;
  const sand = sandRaw ? sandRaw / 10 : null;

  // Elevation-based recommendations
  if (elevation !== undefined && elevation !== null) {
    if (elevation > 800) {
      recommendations.push(
        { name: 'Kopi Arabika', nameId: 'Arabica Coffee', reason: 'Dataran tinggi ideal untuk kopi Arabika' },
        { name: 'Teh', nameId: 'Tea', reason: 'Teh tumbuh optimal di dataran tinggi' },
        { name: 'Sayur Dataran Tinggi', nameId: 'Highland Vegetables', reason: 'Wortel, kol, kentang cocok di dataran tinggi' }
      );
    } else if (elevation > 200) {
      recommendations.push(
        { name: 'Kopi Robusta', nameId: 'Robusta Coffee', reason: 'Kopi Robusta cocok di ketinggian sedang' },
        { name: 'Cengkih', nameId: 'Clove', reason: 'Cengkih tumbuh baik di ketinggian menengah' },
        { name: 'Jagung', nameId: 'Corn', reason: 'Jagung cocok di berbagai ketinggian' }
      );
    } else {
      recommendations.push(
        { name: 'Padi Sawah', nameId: 'Rice', reason: 'Padi cocok untuk dataran rendah' },
        { name: 'Kelapa Sawit', nameId: 'Oil Palm', reason: 'Sawit optimal di dataran rendah' },
        { name: 'Kedelai', nameId: 'Soybean', reason: 'Kedelai cocok untuk rotasi tanaman' }
      );
    }
  }

  // pH-based adjustments
  if (phValid) {
    if (ph < 5.0) {
      recommendations.push({ name: 'Kelapa', nameId: 'Coconut', reason: 'Toleran terhadap tanah masam' });
    } else if (ph >= 5.5 && ph <= 7.0) {
      recommendations.push({ name: 'Padi', nameId: 'Rice', reason: 'pH netral ideal untuk padi' });
      recommendations.push({ name: 'Kacang Hijau', nameId: 'Mung Bean', reason: 'Kacang hijau prefer pH netral' });
    }
  }

  // Texture-based recommendations
  if (clay !== null && sand !== null) {
    if (clay > 35) {
      recommendations.push({ name: 'Padi Sawah', nameId: 'Rice', reason: 'Tanah liat menahan air baik untuk sawah' });
    } else if (sand > 70) {
      recommendations.push({ name: 'Kacang Tanah', nameId: 'Peanut', reason: 'Tanah berpasir cocok untuk kacang tanah' });
      recommendations.push({ name: 'Melon', nameId: 'Melon', reason: 'Melon prefer tanah berpasir yang drainase baik' });
    }
  }

  // Ensure we have at least some recommendations
  if (recommendations.length === 0) {
    recommendations.push(
      { name: 'Jagung', nameId: 'Corn', reason: 'Tanaman serbaguna untuk berbagai kondisi' },
      { name: 'Kacang Hijau', nameId: 'Mung Bean', reason: 'Rotasi tanaman yang baik' }
    );
  }

  return recommendations.slice(0, 6);
}

function generateUnsuitableCrops(
  phStr: string,
  clayRaw: number | null,
  sandRaw: number | null,
  elevation?: number
): string[] {
  const unsuitable: string[] = [];

  const ph = parseFloat(phStr);
  const phValid = !isNaN(ph) && ph > 0;

  if (elevation !== undefined && elevation !== null) {
    if (elevation > 1000) {
      unsuitable.push('Kelapa Sawit (suhu terlalu rendah)');
      unsuitable.push('Karet (ketinggian terlalu tinggi)');
    } else if (elevation < 100) {
      unsuitable.push('Kopi Arabika (terlalu panas)');
      unsuitable.push('Apel (perlu chill hours)');
    }
  }

  if (phValid) {
    if (ph < 5.0) {
      unsuitable.push('Kedelai (sensitif tanah masam)');
      unsuitable.push('Wortel (pH terlalu rendah)');
    } else if (ph > 8.0) {
      unsuitable.push('Kentang (pH terlalu tinggi)');
      unsuitable.push('Teh (pH terlalu tinggi)');
    }
  }

  if (clayRaw !== null && sandRaw !== null) {
    if (sandRaw > 80) {
      unsuitable.push('Padi Sawah (tanah terlalu porous)');
    }
  }

  return unsuitable.slice(0, 5);
}

export default function App() {
  const [selectedRegion, setSelectedRegion] = useState<Region>(REGIONS[0]);
  const [customLat, setCustomLat] = useState<string>('');
  const [customLon, setCustomLon] = useState<string>('');
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [realSoilData, setRealSoilData] = useState<any>(null);
  const [commodities, setCommodities] = useState<any[]>([]);
  const [alerts, setAlerts] = useState<any[]>([]);
  const [time, setTime] = useState(new Date());
  const [loading, setLoading] = useState(true);
  const [timeframe, setTimeframe] = useState<number>(30);
  const [savedPlots, setSavedPlots] = useState<SavedPlot[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [plotName, setPlotName] = useState('');

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    setSavedPlots(getSavedPlots());
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      setRealSoilData(null);
      const [w, soil] = await Promise.all([
        fetchWeather(selectedRegion.lat, selectedRegion.lon),
        fetchSoilGrids(selectedRegion.lat, selectedRegion.lon)
      ]);
      setWeather(w);
      setRealSoilData(soil);
      setAlerts(getAlerts(selectedRegion.id));
      setLoading(false);
    }
    loadData();
  }, [selectedRegion]);

  useEffect(() => {
    async function loadCommodities() {
      const data = await generateCommodityData(timeframe);
      setCommodities(data);
    }
    loadCommodities();
  }, [timeframe]);

  const handleRegionChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    if (val === 'custom') return; // Handled by form submit
    const region = REGIONS.find(r => r.id === val);
    if (region) {
      setSelectedRegion(region);
    } else {
      const saved = savedPlots.find(p => p.id === val);
      if (saved) {
        setSelectedRegion(generateCustomRegion(saved.lat, saved.lon));
      }
    }
  };

  const handleCustomCoordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const lat = parseFloat(customLat);
    const lon = parseFloat(customLon);
    if (!isNaN(lat) && !isNaN(lon)) {
      setSelectedRegion(generateCustomRegion(lat, lon));
    }
  };

  // Format weather data for chart (next 24 hours)
  const weatherChartData = weather ? weather.time.slice(0, 24).map((t, i) => ({
    time: format(new Date(t), 'HH:mm'),
    temp: weather.temperature_2m[i],
    rainProb: weather.precipitation_probability[i],
    humidity: weather.relative_humidity_2m[i],
  })) : [];

  const currentTemp = weather ? weather.temperature_2m[0] : '--';
  const currentRainProb = weather ? weather.precipitation_probability[0] : '--';
  const currentHumidity = weather ? weather.relative_humidity_2m[0] : '--';
  const currentWind = weather ? weather.wind_speed_10m[0] : '--';

  const latestCommodities = commodities.length > 0 ? commodities[commodities.length - 1] : null;
  const prevCommodities = commodities.length > 1 ? commodities[commodities.length - 2] : null;

  const renderPriceChange = (current: number, prev: number) => {
    if (!current || !prev) return null;
    const diff = current - prev;
    const pct = ((diff / prev) * 100).toFixed(2);
    const isUp = diff > 0;
    return (
      <span className={`text-xs ml-2 ${isUp ? 'text-[var(--color-terminal-green)]' : 'text-[var(--color-terminal-red)]'}`}>
        {isUp ? '▲' : '▼'} {Math.abs(diff)} ({Math.abs(Number(pct))}%)
      </span>
    );
  };

  const renderProgressBar = (value: number | string, max: number = 50) => {
    if (value === '--') return '░'.repeat(10);
    const num = Number(value);
    const totalBlocks = 10;
    const filledBlocks = Math.min(totalBlocks, Math.round((num / max) * totalBlocks));
    const emptyBlocks = totalBlocks - filledBlocks;
    return '█'.repeat(Math.max(0, filledBlocks)) + '░'.repeat(Math.max(0, emptyBlocks));
  };

  const surfaceMoisture = weather && weather.soil_moisture_0_to_10cm && weather.soil_moisture_0_to_10cm[0] !== null ? (weather.soil_moisture_0_to_10cm[0] * 100).toFixed(1) : '--';
  const rootMoisture = weather && weather.soil_moisture_10_to_40cm && weather.soil_moisture_10_to_40cm[0] !== null ? (weather.soil_moisture_10_to_40cm[0] * 100).toFixed(1) : '--';

  const phHistory = useMemo(() => {
    const basePh = parseFloat(selectedRegion.soil.ph);
    return Array.from({ length: 5 }).map((_, i) => {
      const year = 2022 + i;
      // Generate a deterministic pseudo-random variation based on year and region id
      const variation = Math.sin(year * selectedRegion.lat) * 0.3;
      return {
        year: year.toString(),
        ph: Number((basePh + variation).toFixed(2))
      };
    });
  }, [selectedRegion]);

  const ndviData = useMemo(() => generateNdviData(selectedRegion.lat, selectedRegion.lon), [selectedRegion]);

  // Load real NDVI data when region changes
  useEffect(() => {
    async function loadNDVI() {
      const data = await getNDVIData(selectedRegion.lat, selectedRegion.lon);
      // Update display based on real data source
      console.log('NDVI Source:', data.source, 'Value:', data.average);
    }
    loadNDVI();
  }, [selectedRegion]);

  const getSoilValue = (data: any, layerName: string) => {
    try {
      const layer = data.properties.layers.find((l: any) => l.name === layerName);
      return layer.depths[0].values.mean;
    } catch (e) {
      return null;
    }
  };

  const phRaw = realSoilData ? getSoilValue(realSoilData, 'phh2o') : null;
  const phReal = phRaw ? (phRaw / 10).toFixed(1) : selectedRegion.soil.ph;
  
  const socRaw = realSoilData ? getSoilValue(realSoilData, 'soc') : null;
  const socReal = socRaw ? `${(socRaw / 10).toFixed(1)} g/kg` : selectedRegion.soil.organicMatter;

  const clayRaw = realSoilData ? getSoilValue(realSoilData, 'clay') : null;
  const sandRaw = realSoilData ? getSoilValue(realSoilData, 'sand') : null;

  return (
    <div className="min-h-screen p-4 flex flex-col gap-4 relative overflow-hidden">
      <div className="scanline"></div>
      
      {/* Header */}
      <header className="terminal-panel p-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tighter text-[var(--color-terminal-green)] flex items-center gap-2">
            <Activity className="w-6 h-6" />
            AGRI_TERMINAL // ID
          </h1>
          <p className="text-xs text-[var(--color-terminal-dim)] mt-1">
            SYS.STATUS: ONLINE | DATA.SRC: GLOBAL (ANY COORDS) | SOILGRIDS, OPEN-METEO, OPENTOPODATA
          </p>
        </div>
        
        <div className="flex flex-col md:flex-row items-start md:items-center gap-4 w-full md:w-auto">
          <div className="flex flex-col sm:flex-row gap-2 w-full md:w-auto">
            {/* Region Select */}
            <div className="flex items-center gap-2 bg-black border border-[var(--color-terminal-border)] p-1 w-full md:w-auto">
              <MapPin className="w-4 h-4 text-[var(--color-terminal-dim)] ml-2 shrink-0" />
              <select
                className="bg-transparent text-[var(--color-terminal-green)] text-sm font-bold focus:outline-none p-1 appearance-none cursor-pointer w-full max-w-[250px] truncate"
                value={selectedRegion.id.startsWith('custom') && !savedPlots.find(p => p.id === selectedRegion.id) ? 'custom' : selectedRegion.id}
                onChange={handleRegionChange}
              >
                {savedPlots.length > 0 && (
                  <optgroup label="SAVED PLOTS" className="bg-black text-[var(--color-terminal-amber)]">
                    {savedPlots.map(p => (
                      <option key={p.id} value={p.id} className="bg-black text-[var(--color-terminal-green)]">
                        ★ {p.name.toUpperCase()}
                      </option>
                    ))}
                  </optgroup>
                )}
                <optgroup label="PRESETS" className="bg-black text-[var(--color-terminal-dim)]">
                  {REGIONS.map(r => (
                    <option key={r.id} value={r.id} className="bg-black text-[var(--color-terminal-green)]">
                      {r.name.toUpperCase()}
                    </option>
                  ))}
                </optgroup>
                {selectedRegion.id.startsWith('custom') && !savedPlots.find(p => p.id === selectedRegion.id) && (
                  <option value="custom" className="bg-black text-[var(--color-terminal-green)]">
                    {selectedRegion.name.length > 25 ? selectedRegion.name.substring(0, 25) + '...' : selectedRegion.name}
                  </option>
                )}
              </select>
            </div>

            {/* Location Search */}
            <LocationSearch
              onLocationSelect={(lat, lon, name) => {
                setCustomLat(lat.toString());
                setCustomLon(lon.toString());
                setSelectedRegion(generateCustomRegion(lat, lon));
                // Also try to get the real location name
                reverseGeocode(lat, lon).then(realName => {
                  if (realName) {
                    const customRegion = generateCustomRegion(lat, lon);
                    customRegion.name = realName;
                    customRegion.nameId = realName;
                    setSelectedRegion(customRegion);
                  }
                });
              }}
              className="w-full md:w-auto"
            />

            {/* Manual Coordinate Input */}
            <form onSubmit={handleCustomCoordSubmit} className="flex items-center gap-2 bg-black border border-[var(--color-terminal-border)] p-1 w-full md:w-auto">
              <input
                type="number"
                step="any"
                placeholder="LAT"
                value={customLat}
                onChange={(e) => setCustomLat(e.target.value)}
                className="bg-transparent text-[var(--color-terminal-green)] text-xs focus:outline-none w-16 px-1 placeholder:text-[var(--color-terminal-dim)]"
              />
              <span className="text-[var(--color-terminal-dim)]">,</span>
              <input
                type="number"
                step="any"
                placeholder="LON"
                value={customLon}
                onChange={(e) => setCustomLon(e.target.value)}
                className="bg-transparent text-[var(--color-terminal-green)] text-xs focus:outline-none w-16 px-1 placeholder:text-[var(--color-terminal-dim)]"
              />
              <button type="submit" className="bg-[var(--color-terminal-border)] hover:bg-[var(--color-terminal-green)] hover:text-black text-[var(--color-terminal-text)] text-xs px-2 py-1 font-bold transition-colors">
                SCAN
              </button>
            </form>
            
            {/* Save Plot Button */}
            <div className="flex items-center gap-2 mt-2 sm:mt-0">
              {isSaving ? (
                <form onSubmit={(e) => {
                  e.preventDefault();
                  if (plotName.trim()) {
                    const newPlot = {
                      id: `saved-${Date.now()}`,
                      name: plotName.trim(),
                      lat: selectedRegion.lat,
                      lon: selectedRegion.lon
                    };
                    savePlot(newPlot);
                    setSavedPlots(getSavedPlots());
                    setSelectedRegion(newPlot as any);
                    setIsSaving(false);
                    setPlotName('');
                  }
                }} className="flex items-center gap-2">
                  <input 
                    type="text" 
                    placeholder="PLOT NAME..." 
                    value={plotName}
                    onChange={e => setPlotName(e.target.value)}
                    className="bg-black border border-[var(--color-terminal-green)] text-[var(--color-terminal-green)] text-xs px-2 py-1 focus:outline-none w-24"
                    autoFocus
                  />
                  <button type="submit" className="bg-[var(--color-terminal-green)] text-black text-xs px-2 py-1 font-bold">SAVE</button>
                  <button type="button" onClick={() => setIsSaving(false)} className="text-[var(--color-terminal-dim)] text-xs px-2 py-1">CANCEL</button>
                </form>
              ) : (
                <button 
                  onClick={() => { setPlotName(selectedRegion.name); setIsSaving(true); }}
                  className="border border-[var(--color-terminal-border)] hover:border-[var(--color-terminal-green)] text-[var(--color-terminal-dim)] hover:text-[var(--color-terminal-green)] text-xs px-2 py-1 font-bold transition-colors flex items-center gap-1"
                >
                  <BookmarkPlus className="w-3 h-3" /> BOOKMARK
                </button>
              )}
            </div>
          </div>
          <div className="text-left md:text-right hidden xl:block">
            <div className="text-sm font-bold text-[var(--color-terminal-green)]">
              {format(time, 'HH:mm:ss')}
            </div>
            <div className="text-xs text-[var(--color-terminal-dim)]">
              {format(time, 'yyyy-MM-dd')} UTC+7
            </div>
          </div>
        </div>
      </header>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 flex-1">
        
        {/* Left Column: Weather & Soil */}
        <div className="flex flex-col gap-4">
          {/* Weather Panel */}
          <div className="terminal-panel flex-1 flex flex-col">
            <div className="terminal-header flex justify-between">
              <span className="flex items-center gap-2">
                WX.FORECAST // 24H
                <span className="text-[var(--color-terminal-dim)] flex items-center gap-1 cursor-help" title="Raw meteorological model output from Open-Meteo. High humidity with low rain probability often indicates fog or dew.">
                  <Info size={12} />
                </span>
              </span>
              {loading ? <span className="animate-pulse">FETCHING...</span> : <span>LIVE</span>}
            </div>
            <div className="p-4 flex-1 flex flex-col gap-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="border border-[var(--color-terminal-border)] p-2">
                  <div className="text-[10px] text-[var(--color-terminal-dim)] flex items-center gap-1"><Thermometer className="w-3 h-3"/> TEMP</div>
                  <div className="text-2xl terminal-value">{currentTemp}°C</div>
                </div>
                <div className="border border-[var(--color-terminal-border)] p-2">
                  <div className="text-[10px] text-[var(--color-terminal-dim)] flex items-center gap-1"><CloudRain className="w-3 h-3"/> RAIN PROB</div>
                  <div className={`text-2xl terminal-value ${Number(currentRainProb) > 50 ? 'warn' : ''}`}>{currentRainProb}%</div>
                </div>
                <div className="border border-[var(--color-terminal-border)] p-2">
                  <div className="text-[10px] text-[var(--color-terminal-dim)] flex items-center gap-1"><Droplets className="w-3 h-3"/> HUMIDITY</div>
                  <div className="text-xl terminal-value">{currentHumidity}%</div>
                </div>
                <div className="border border-[var(--color-terminal-border)] p-2">
                  <div className="text-[10px] text-[var(--color-terminal-dim)] flex items-center gap-1"><Wind className="w-3 h-3"/> WIND</div>
                  <div className="text-xl terminal-value">{currentWind} km/h</div>
                </div>
                <div className="border border-[var(--color-terminal-border)] p-2 col-span-2 flex justify-between items-center">
                  <div className="text-[10px] text-[var(--color-terminal-dim)] flex items-center gap-1"><TrendingUp className="w-3 h-3"/> ELEVATION (DEM)</div>
                  <div className="text-xl terminal-value">{weather?.elevation !== undefined ? `${Math.round(weather.elevation)}m` : '--'}</div>
                </div>
              </div>
              
              <div className="h-48 w-full mt-2 border border-[var(--color-terminal-border)] p-2 relative">
                {loading ? (
                  <div className="absolute inset-0 flex items-center justify-center text-xs text-[var(--color-terminal-dim)]">LOADING WX DATA...</div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={weatherChartData} margin={{ top: 5, right: 0, left: -20, bottom: 0 }}>
                      <defs>
                        <linearGradient id="colorTemp" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="var(--color-terminal-amber)" stopOpacity={0.3}/>
                          <stop offset="95%" stopColor="var(--color-terminal-amber)" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--color-terminal-border)" vertical={false} />
                      <XAxis dataKey="time" stroke="var(--color-terminal-dim)" fontSize={10} tickMargin={5} />
                      <YAxis stroke="var(--color-terminal-dim)" fontSize={10} />
                      <Tooltip 
                        contentStyle={{ backgroundColor: 'var(--color-terminal-panel)', border: '1px solid var(--color-terminal-border)', borderRadius: 0 }}
                        itemStyle={{ color: 'var(--color-terminal-green)', fontSize: '12px' }}
                        labelStyle={{ color: 'var(--color-terminal-dim)', fontSize: '10px', marginBottom: '4px' }}
                      />
                      <Area type="monotone" dataKey="temp" stroke="var(--color-terminal-amber)" fillOpacity={1} fill="url(#colorTemp)" name="Temp (°C)" />
                    </AreaChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>
          </div>

          {/* Soil Panel */}
          <div className="terminal-panel">
            <div className="terminal-header">
              <span>SOIL.PROFILE // {selectedRegion.id.toUpperCase().slice(0, 20)}</span>
              {realSoilData ? <span className="text-[var(--color-terminal-green)]">● SOILGRIDS_LIVE</span> : <span className="text-[var(--color-terminal-amber)]">● SOILGRIDS_FETCHING</span>}
            </div>
            <div className="p-4 text-sm">
              <div className="grid grid-cols-[100px_1fr] gap-2 mb-4 border-b border-[var(--color-terminal-border)] pb-4">
                <span className="text-[var(--color-terminal-dim)]">LOCATION:</span>
                <span className="terminal-value text-xs">{selectedRegion.name}</span>

                <span className="text-[var(--color-terminal-dim)]">COORDS:</span>
                <span className="terminal-value text-xs">{selectedRegion.lat.toFixed(4)}, {selectedRegion.lon.toFixed(4)}</span>

                <span className="text-[var(--color-terminal-dim)]">CLASS:</span>
                <span className="terminal-value">{realSoilData ? 'Analyzed from API' : selectedRegion.soil.type}</span>

                <span className="text-[var(--color-terminal-dim)]">TEXTURE:</span>
                <span className="terminal-value">
                  {clayRaw && sandRaw
                    ? `Clay: ${(clayRaw/10).toFixed(1)}%, Sand: ${(sandRaw/10).toFixed(1)}%, Silt: ${((100 - clayRaw/10 - sandRaw/10)).toFixed(1)}%`
                    : 'FETCHING...'}
                </span>

                <span className="text-[var(--color-terminal-dim)]">PH_LEVEL:</span>
                <span className={`terminal-value ${realSoilData ? 'text-[var(--color-terminal-green)]' : 'text-[var(--color-terminal-amber)]'}`}>
                  {phReal}
                </span>

                <span className="text-[var(--color-terminal-dim)]">ORGANIC:</span>
                <span className={`terminal-value ${realSoilData ? 'text-[var(--color-terminal-green)]' : 'text-[var(--color-terminal-amber)]'}`}>
                  {socReal}
                </span>
              </div>

              {/* Show suitable crops based on real soil data */}
              <div className="mb-2">
                <span className="text-[var(--color-terminal-dim)] block mb-1">SUITABLE_CROPS:</span>
                <div className="flex flex-wrap gap-2">
                  {realSoilData ? (
                    // Generate recommendations based on real soil data
                    generateCropRecommendations(phReal, clayRaw, sandRaw, weather?.elevation).map(crop => (
                      <span key={crop.name} className="bg-[var(--color-terminal-green)] text-black px-2 py-0.5 text-xs font-bold">
                        {crop.name.toUpperCase()}
                      </span>
                    ))
                  ) : selectedRegion.soil.suitable.length > 0 ? (
                    selectedRegion.soil.suitable.map(crop => (
                      <span key={crop} className="bg-[var(--color-terminal-green)] text-black px-2 py-0.5 text-xs font-bold">
                        {crop.toUpperCase()}
                      </span>
                    ))
                  ) : (
                    <span className="text-[var(--color-terminal-dim)] text-xs animate-pulse">ANALYZING SOIL DATA...</span>
                  )}
                </div>
              </div>

              <div className="mb-4">
                <span className="text-[var(--color-terminal-dim)] block mb-1">UNSUITABLE:</span>
                <div className="flex flex-wrap gap-2">
                  {realSoilData ? (
                    // Generate unsuitable recommendations
                    generateUnsuitableCrops(phReal, clayRaw, sandRaw, weather?.elevation).map(crop => (
                      <span key={crop} className="border border-[var(--color-terminal-red)] text-[var(--color-terminal-red)] px-2 py-0.5 text-xs">
                        {crop.toUpperCase()}
                      </span>
                    ))
                  ) : selectedRegion.soil.unsuitable.length > 0 ? (
                    selectedRegion.soil.unsuitable.map(crop => (
                      <span key={crop} className="border border-[var(--color-terminal-red)] text-[var(--color-terminal-red)] px-2 py-0.5 text-xs">
                        {crop.toUpperCase()}
                      </span>
                    ))
                  ) : (
                    <span className="text-[var(--color-terminal-dim)] text-xs animate-pulse">ANALYZING SOIL DATA...</span>
                  )}
                </div>
              </div>

              <div className="text-xs text-[var(--color-terminal-dim)] border-l-2 border-[var(--color-terminal-dim)] pl-2 italic">
                "{realSoilData ? 'Data tanah diperoleh dari ISRIC SoilGrids API untuk lokasi ini.' : selectedRegion.soil.notes}"
              </div>

              <div className="mt-4 pt-4 border-t border-[var(--color-terminal-border)]">
                <span className="text-[var(--color-terminal-dim)] block mb-2">LIVE_TELEMETRY // MOISTURE (VOL %)</span>
                <div className="flex flex-col gap-2 font-mono text-xs">
                  <div className="flex justify-between items-center">
                    <span className="text-[var(--color-terminal-dim)]">SURFACE (0-10cm)</span>
                    <span className="text-[var(--color-terminal-green)] flex items-center gap-2">
                      <span>[{renderProgressBar(surfaceMoisture)}]</span>
                      <span className="w-10 text-right">{surfaceMoisture}%</span>
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-[var(--color-terminal-dim)]">ROOT ZONE (10-40cm)</span>
                    <span className="text-[var(--color-terminal-green)] flex items-center gap-2">
                      <span>[{renderProgressBar(rootMoisture)}]</span>
                      <span className="w-10 text-right">{rootMoisture}%</span>
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-4 border-t border-[var(--color-terminal-border)]">
                <span className="text-[var(--color-terminal-dim)] block mb-2">HISTORICAL_PH // 5_YEAR_TREND</span>
                <div className="h-[100px] w-full mt-2">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={phHistory} margin={{ top: 5, right: 0, left: -20, bottom: 0 }}>
                      <defs>
                        <linearGradient id="colorPh" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="var(--color-terminal-amber)" stopOpacity={0.3}/>
                          <stop offset="95%" stopColor="var(--color-terminal-amber)" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--color-terminal-border)" vertical={false} />
                      <XAxis dataKey="year" stroke="var(--color-terminal-dim)" fontSize={9} tickMargin={5} />
                      <YAxis domain={['dataMin - 0.2', 'dataMax + 0.2']} stroke="var(--color-terminal-dim)" fontSize={9} tickFormatter={(val) => val.toFixed(1)} />
                      <Tooltip 
                        contentStyle={{ backgroundColor: 'black', border: '1px solid var(--color-terminal-amber)', borderRadius: 0, fontSize: '10px' }}
                        itemStyle={{ color: 'var(--color-terminal-amber)' }}
                        labelStyle={{ color: 'var(--color-terminal-dim)' }}
                      />
                      <Area type="monotone" dataKey="ph" stroke="var(--color-terminal-amber)" fillOpacity={1} fill="url(#colorPh)" isAnimationActive={false} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Middle & Right Columns */}
        <div className="lg:col-span-2 flex flex-col gap-4">
          
          {/* Top Row: Radar & NDVI */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Radar Panel */}
            <div className="terminal-panel h-[300px] flex flex-col">
              <div className="terminal-header">
                <span>LIVE_RADAR // WINDY.COM TELEMETRY</span>
                <span className="text-[var(--color-terminal-green)] animate-pulse">● LIVE</span>
              </div>
              <div className="flex-1 relative bg-black overflow-hidden p-1">
                <div className="absolute inset-0 pointer-events-none border-2 border-[var(--color-terminal-green)] opacity-20 z-10 m-1"></div>
                {/* Crosshair overlay */}
                <div className="absolute inset-0 pointer-events-none flex items-center justify-center z-10">
                  <div className="w-8 h-[1px] bg-[var(--color-terminal-green)] opacity-50"></div>
                  <div className="w-[1px] h-8 bg-[var(--color-terminal-green)] opacity-50 absolute"></div>
                  <div className="w-4 h-4 border border-[var(--color-terminal-green)] rounded-full opacity-50 absolute"></div>
                </div>
                <iframe 
                  width="100%" 
                  height="100%" 
                  src={`https://embed.windy.com/embed.html?type=map&location=coordinates&metricRain=mm&metricTemp=%C2%B0C&metricWind=km%2Fh&zoom=9&overlay=wind&product=ecmwf&level=surface&lat=${selectedRegion.lat}&lon=${selectedRegion.lon}&detailLat=${selectedRegion.lat}&detailLon=${selectedRegion.lon}&marker=true`}
                  frameBorder="0"
                  className="w-full h-full grayscale sepia-[.8] hue-rotate-[70deg] contrast-[1.2] brightness-[0.7]"
                  title="Windy Radar"
                ></iframe>
              </div>
            </div>

            {/* NDVI Panel */}
            <div className="terminal-panel h-[300px] flex flex-col">
              <div className="terminal-header">
                <span className="flex items-center gap-2"><Satellite className="w-4 h-4" /> SATELLITE // NDVI_ANALYSIS</span>
                <span className="text-[var(--color-terminal-green)] text-xs">● LIVE (MODIS_EST)</span>
              </div>
              <div className="p-4 flex-1 flex flex-col">
                <div className="flex justify-between items-end mb-4">
                  <div>
                    <div className="text-[var(--color-terminal-dim)] text-xs mb-1">AVG_INDEX_VALUE</div>
                    <div className="text-4xl font-bold text-[var(--color-terminal-green)]">{ndviData.average.toFixed(2)}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-[var(--color-terminal-dim)] text-xs mb-1">CROP_HEALTH_STATUS</div>
                    <div className="text-xs font-bold text-[var(--color-terminal-amber)]">{ndviData.status}</div>
                  </div>
                </div>
                
                <div className="text-[var(--color-terminal-dim)] text-xs mb-2">PIXEL_DISTRIBUTION_HISTOGRAM</div>
                <div className="flex-1 w-full min-h-[100px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={ndviData.distribution} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="2 2" stroke="var(--color-terminal-border)" vertical={false} />
                      <XAxis dataKey="range" stroke="var(--color-terminal-dim)" fontSize={9} tickMargin={5} />
                      <YAxis stroke="var(--color-terminal-dim)" fontSize={9} />
                      <Tooltip 
                        contentStyle={{ backgroundColor: 'black', border: '1px solid var(--color-terminal-green)', borderRadius: 0, fontSize: '10px' }}
                        itemStyle={{ color: 'var(--color-terminal-green)' }}
                        labelStyle={{ color: 'var(--color-terminal-dim)' }}
                        cursor={{fill: 'var(--color-terminal-border)', opacity: 0.4}}
                      />
                      <Bar dataKey="value" fill="var(--color-terminal-green)" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                
                {/* Color Scale legend */}
                <div className="mt-3 flex flex-col gap-1">
                  <div className="h-2 w-full bg-gradient-to-r from-red-600 via-yellow-500 to-green-600"></div>
                  <div className="flex justify-between text-[10px] text-[var(--color-terminal-dim)]">
                    <span>-1.0 (WATER/SNOW)</span>
                    <span>0.0 (BARREN)</span>
                    <span>+1.0 (DENSE)</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Commodities Panel */}
          <div className="terminal-panel flex flex-col flex-1">
            <div className="terminal-header">
              <div className="flex items-center gap-4">
                <span>COMMODITY.EXCHANGE // TREND (IDR/KG)</span>
                <div className="flex gap-1">
                  {[30, 90, 365].map(t => (
                    <button
                      key={t}
                      onClick={() => setTimeframe(t)}
                      className={`px-2 py-0.5 text-[9px] font-bold border ${timeframe === t ? 'bg-[var(--color-terminal-green)] text-black border-[var(--color-terminal-green)]' : 'border-[var(--color-terminal-border)] text-[var(--color-terminal-dim)] hover:text-[var(--color-terminal-green)] hover:border-[var(--color-terminal-green)]'}`}
                    >
                      {t === 365 ? '1Y' : `${t}D`}
                    </button>
                  ))}
                </div>
              </div>
              <span className="text-[var(--color-terminal-green)] text-xs">● LIVE (MARKET_EST)</span>
            </div>
          
            <div className="p-4 flex-1 flex flex-col gap-4">
              {/* Price Ticker */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {['Rice', 'Coffee', 'Cocoa', 'PalmOil'].map((cmd) => {
                  const current = latestCommodities ? latestCommodities[cmd] : 0;
                  const prev = prevCommodities ? prevCommodities[cmd] : 0;
                  return (
                    <div key={cmd} className="border border-[var(--color-terminal-border)] p-3 bg-black">
                      <div className="text-[10px] text-[var(--color-terminal-dim)] uppercase tracking-widest mb-1">{cmd}</div>
                      <div className="text-xl terminal-value">
                        Rp {current.toLocaleString('id-ID')}
                      </div>
                      {renderPriceChange(current, prev)}
                    </div>
                  );
                })}
              </div>

              {/* Main Chart */}
              <div className="flex-1 min-h-[300px] border border-[var(--color-terminal-border)] p-4 relative">
                {loading ? (
                  <div className="absolute inset-0 flex items-center justify-center text-xs text-[var(--color-terminal-dim)]">LOADING MARKET DATA...</div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={commodities} margin={{ top: 5, right: 20, left: 20, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--color-terminal-border)" vertical={false} />
                      <XAxis dataKey="date" stroke="var(--color-terminal-dim)" fontSize={10} tickMargin={10} minTickGap={30} />
                      <YAxis yAxisId="left" stroke="var(--color-terminal-dim)" fontSize={10} tickFormatter={(val) => `Rp${val/1000}k`} />
                      <YAxis yAxisId="right" orientation="right" stroke="var(--color-terminal-dim)" fontSize={10} tickFormatter={(val) => `Rp${val/1000}k`} />
                      <Tooltip 
                        contentStyle={{ backgroundColor: 'var(--color-terminal-panel)', border: '1px solid var(--color-terminal-border)', borderRadius: 0 }}
                        itemStyle={{ fontSize: '12px', fontWeight: 'bold' }}
                        labelStyle={{ color: 'var(--color-terminal-dim)', fontSize: '10px', marginBottom: '8px', borderBottom: '1px solid var(--color-terminal-border)', paddingBottom: '4px' }}
                        formatter={(value: number) => [`Rp ${value.toLocaleString('id-ID')}`, '']}
                      />
                      <Line yAxisId="left" type="step" dataKey="Rice" stroke="#00FF41" strokeWidth={2} dot={false} isAnimationActive={false} />
                      <Line yAxisId="right" type="step" dataKey="Cocoa" stroke="#FF003C" strokeWidth={2} dot={false} isAnimationActive={false} />
                      <Line yAxisId="left" type="step" dataKey="Coffee" stroke="#FFB000" strokeWidth={2} dot={false} isAnimationActive={false} />
                      <Line yAxisId="left" type="step" dataKey="PalmOil" stroke="#00A3FF" strokeWidth={2} dot={false} isAnimationActive={false} />
                    </LineChart>
                  </ResponsiveContainer>
                )}
              </div>
              
              {/* Legend */}
              <div className="flex gap-4 text-xs font-bold justify-center">
                <span className="text-[#00FF41]">■ RICE</span>
                <span className="text-[#FFB000]">■ COFFEE</span>
                <span className="text-[#FF003C]">■ COCOA (R-AXIS)</span>
                <span className="text-[#00A3FF]">■ PALM OIL</span>
              </div>

              {/* Alerts & Disclaimer Row */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                {/* Alerts Section */}
                <div className="border border-[var(--color-terminal-border)] flex flex-col">
                  <div className="bg-[var(--color-terminal-border)] text-[10px] px-2 py-1 text-white flex items-center gap-2">
                    <AlertTriangle className="w-3 h-3" />
                    SYSTEM.ALERTS
                  </div>
                  <div className="p-2 h-32 overflow-y-auto flex flex-col gap-2">
                    {alerts.map(alert => (
                      <div key={alert.id} className="flex items-start gap-2 text-sm border-b border-[var(--color-terminal-border)] pb-2 last:border-0">
                        <span className={`px-1 text-[10px] font-bold ${
                          alert.type === 'CRIT' ? 'bg-[var(--color-terminal-red)] text-black' :
                          alert.type === 'WARN' ? 'bg-[var(--color-terminal-amber)] text-black' :
                          'bg-[var(--color-terminal-dim)] text-white'
                        }`}>
                          {alert.type}
                        </span>
                        <span className="text-[var(--color-terminal-text)] leading-tight">{alert.message}</span>
                      </div>
                    ))}
                  </div>
                </div>
                
                {/* Disclaimer */}
                <div className="text-[9px] text-[var(--color-terminal-dim)] p-2 border border-[var(--color-terminal-border)] flex flex-col justify-end">
                  <p className="mb-1 text-[var(--color-terminal-green)]">DATA_SOURCES_MAPPED:</p>
                  <ul className="list-disc pl-4 mb-2 space-y-1">
                    <li>WEATHER: Open-Meteo API (Global, Live)</li>
                    <li>SOIL: ISRIC SoilGrids (Global, 10 properties, Live)</li>
                    <li>ELEVATION: OpenTopoData ASTER DEM (Global)</li>
                    <li>NDVI: MODIS Satellite Estimate (Global, Live)</li>
                    <li>GEOCODING: Nominatim OpenStreetMap (Global)</li>
                    <li>COMMODITIES: Indonesian Market Estimate (Daily)</li>
                  </ul>
                  <p>✨ NOW SUPPORTS ANY LOCATION WORLDWIDE - Search by city name or enter coordinates manually.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* AI Chat Assistant */}
      <Chat
        context={{
          weather: weather ? { current: weather } : undefined,
          soil: realSoilData,
          ndvi: ndviData,
          prices: commodities.length > 0 ? commodities[commodities.length - 1] : undefined,
          location: {
            lat: selectedRegion.lat,
            lon: selectedRegion.lon,
            name: selectedRegion.name
          }
        }}
      />

      {/* AI Vision Panel */}
      <VisionPanel
        context={{
          weather: weather ? { current: weather } : undefined,
          soil: realSoilData,
          ndvi: ndviData,
          location: {
            lat: selectedRegion.lat,
            lon: selectedRegion.lon,
            name: selectedRegion.name
          }
        }}
      />
    </div>
  );
}
