import React, { useState, useEffect, useRef } from 'react';
import { MapPin, Search, X, Loader2, Globe } from 'lucide-react';

interface GeocodingResult {
  name: string;
  country: string;
  lat: number;
  lon: number;
  displayName: string;
}

interface LocationSearchProps {
  onLocationSelect: (lat: number, lon: number, name: string) => void;
  className?: string;
}

export default function LocationSearch({ onLocationSelect, className = '' }: LocationSearchProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<GeocodingResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      if (query.length >= 3) {
        performSearch(query);
      } else {
        setResults([]);
        setShowResults(false);
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [query]);

  // Close results when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        resultsRef.current && !resultsRef.current.contains(e.target as Node) &&
        inputRef.current && !inputRef.current.contains(e.target as Node)
      ) {
        setShowResults(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const performSearch = async (searchQuery: string) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/geocode?q=${encodeURIComponent(searchQuery)}`);
      if (!res.ok) throw new Error('Search failed');
      const data = await res.json();
      setResults(data.results || []);
      setShowResults(true);
    } catch (error) {
      console.error('Search error:', error);
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSelect = (result: GeocodingResult) => {
    setQuery(result.displayName);
    setShowResults(false);
    onLocationSelect(result.lat, result.lon, result.displayName);
  };

  const handleClear = () => {
    setQuery('');
    setResults([]);
    setShowResults(false);
    inputRef.current?.focus();
  };

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      alert('Geolocation tidak didukung oleh browser ini.');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        try {
          // Get location name via reverse geocoding
          const res = await fetch(`/api/reverse-geocode?lat=${latitude}&lon=${longitude}`);
          if (res.ok) {
            const data = await res.json();
            setQuery(data.shortName || 'Lokasi Saat Ini');
            onLocationSelect(latitude, longitude, data.shortName || 'Lokasi Saat Ini');
          } else {
            setQuery('Lokasi Saat Ini');
            onLocationSelect(latitude, longitude, 'Lokasi Saat Ini');
          }
        } catch {
          setQuery('Lokasi Saat Ini');
          onLocationSelect(latitude, longitude, 'Lokasi Saat Ini');
        }
        setShowResults(false);
      },
      (error) => {
        console.error('Geolocation error:', error);
        alert('Gagal mendapatkan lokasi. Pastikan GPS aktif dan izinkan akses lokasi.');
      }
    );
  };

  return (
    <div className={`relative ${className}`}>
      <div className="flex items-center gap-2 bg-black border border-[var(--color-terminal-border)] p-1">
        <Search className="w-4 h-4 text-[var(--color-terminal-dim)] ml-2 shrink-0" />
        <input
          ref={inputRef}
          type="text"
          placeholder="Cari lokasi (kota, kecamatan, desa)..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => results.length > 0 && setShowResults(true)}
          className="bg-transparent text-[var(--color-terminal-green)] text-sm focus:outline-none flex-1 min-w-[150px] placeholder:text-[var(--color-terminal-dim)]"
        />
        {query && (
          <button
            onClick={handleClear}
            className="text-[var(--color-terminal-dim)] hover:text-[var(--color-terminal-red)] p-1"
          >
            <X className="w-4 h-4" />
          </button>
        )}
        <button
          onClick={handleUseCurrentLocation}
          className="border border-[var(--color-terminal-border)] hover:border-[var(--color-terminal-green)] text-[var(--color-terminal-dim)] hover:text-[var(--color-terminal-green)] text-xs px-2 py-1 font-bold transition-colors flex items-center gap-1"
          title="Gunakan GPS"
        >
          <Globe className="w-3 h-3" />
          GPS
        </button>
      </div>

      {/* Search Results Dropdown */}
      {showResults && (loading || results.length > 0) && (
        <div
          ref={resultsRef}
          className="absolute top-full left-0 right-0 mt-1 bg-black border border-[var(--color-terminal-border)] z-50 max-h-[300px] overflow-y-auto"
        >
          {loading ? (
            <div className="p-4 text-center text-[var(--color-terminal-dim)] text-sm flex items-center justify-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin" />
              Mencari lokasi...
            </div>
          ) : results.length > 0 ? (
            results.map((result, idx) => (
              <button
                key={idx}
                onClick={() => handleSelect(result)}
                className="w-full text-left p-3 hover:bg-[var(--color-terminal-border)] transition-colors border-b border-[var(--color-terminal-border)] last:border-0"
              >
                <div className="flex items-start gap-2">
                  <MapPin className="w-4 h-4 text-[var(--color-terminal-green)] mt-0.5 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="text-[var(--color-terminal-green)] text-sm font-bold truncate">
                      {result.displayName}
                    </div>
                    <div className="text-[var(--color-terminal-dim)] text-xs">
                      {result.lat.toFixed(4)}, {result.lon.toFixed(4)}
                      {result.country && ` • ${result.country.toUpperCase()}`}
                    </div>
                  </div>
                </div>
              </button>
            ))
          ) : query.length >= 3 ? (
            <div className="p-4 text-center text-[var(--color-terminal-dim)] text-sm">
              Tidak ditemukan lokasi dengan nama "{query}"
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
