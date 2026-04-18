/**
 * Test script for Agri Weather Service
 * Tests all new API integrations:
 * - Open-Meteo (Weather)
 * - SoilGrids (Soil data)
 * - OpenTopoData (Elevation)
 * - ERA5 (Soil moisture)
 */

const BASE_URL = 'http://localhost:3000';

// Test coordinates (Indonesia)
const TEST_LOCATIONS = [
  { name: 'Kintamani, Bali', lat: -8.1500, lon: 115.3700 },
  { name: 'Malang, Jawa Timur', lat: -8.1333, lon: 112.5667 },
  { name: 'Bandung, Jawa Barat', lat: -7.0253, lon: 107.5307 },
  { name: 'Demak, Jawa Tengah', lat: -6.8944, lon: 110.6386 },
  { name: 'Jakarta', lat: -6.2088, lon: 106.8456 }
];

async function testHealth() {
  console.log('\n🔍 Testing Health Endpoint...');
  try {
    const res = await fetch(`${BASE_URL}/api/health`);
    const data = await res.json();
    console.log('✅ Health:', data);
  } catch (error) {
    console.error('❌ Health failed:', error.message);
  }
}

async function testSoilGrids(lat, lon) {
  console.log(`\n🔍 Testing SoilGrids API [${lat}, ${lon}]...`);
  try {
    const res = await fetch(`${BASE_URL}/api/soilgrids?lat=${lat}&lon=${lon}`);
    const data = await res.json();

    if (data.error) {
      console.log('⚠️ SoilGrids Error:', data.error);
      return null;
    }

    const layers = data?.properties?.layers || [];
    console.log('✅ SoilGrids - Layers found:', layers.length);

    // Extract key values
    const getValue = (name) => {
      const layer = layers.find(l => l.name === name);
      return layer?.depths?.[0]?.values?.mean;
    };

    console.log('   pH:', getValue('phh2o')?.toFixed(2) || 'N/A');
    console.log('   Organic Carbon:', getValue('soc')?.toFixed(2) || 'N/A', 'g/kg');
    console.log('   Clay:', getValue('clay')?.toFixed(1) || 'N/A', '%');
    console.log('   Sand:', getValue('sand')?.toFixed(1) || 'N/A', '%');
    console.log('   Silt:', getValue('silt')?.toFixed(1) || 'N/A', '%');
    console.log('   Nitrogen:', getValue('nitrogen')?.toFixed(2) || 'N/A', 'g/kg');

    return data;
  } catch (error) {
    console.error('❌ SoilGrids failed:', error.message);
    return null;
  }
}

async function testElevation(lat, lon) {
  console.log(`\n🔍 Testing Elevation API [${lat}, ${lon}]...`);
  try {
    const res = await fetch(`${BASE_URL}/api/elevation?lat=${lat}&lon=${lon}`);
    const data = await res.json();

    if (data.error) {
      console.log('⚠️ Elevation Error:', data.error);
      return null;
    }

    const elevation = data?.results?.[0]?.elevation;
    console.log('✅ Elevation:', elevation ? `${elevation.toFixed(1)}m` : 'N/A');

    return data;
  } catch (error) {
    console.error('❌ Elevation failed:', error.message);
    return null;
  }
}

async function testSoilMoisture(lat, lon) {
  console.log(`\n🔍 Testing Soil Moisture API (ERA5) [${lat}, ${lon}]...`);
  try {
    const res = await fetch(`${BASE_URL}/api/soil-moisture?lat=${lat}&lon=${lon}`);
    const data = await res.json();

    if (data.error) {
      console.log('⚠️ Soil Moisture Error:', data.error);
      return null;
    }

    const hourly = data?.hourly || {};
    const surface = hourly.soil_moisture_0_to_10cm || [];
    const shallow = hourly.soil_moisture_10_to_40cm || [];
    const deep = hourly.soil_moisture_40_to_100cm || [];

    console.log('✅ Soil Moisture Data Points:', surface.length);
    if (surface.length > 0) {
      console.log('   Current Surface (0-10cm):', (surface[surface.length - 1] * 100).toFixed(1), '%');
      console.log('   Current Shallow (10-40cm):', (shallow[shallow.length - 1] * 100).toFixed(1), '%');
      console.log('   Current Deep (40-100cm):', (deep[deep.length - 1] * 100).toFixed(1), '%');
    }

    return data;
  } catch (error) {
    console.error('❌ Soil Moisture failed:', error.message);
    return null;
  }
}

async function testAgriDataComplete(lat, lon) {
  console.log(`\n🔍 Testing Complete Agri Data Endpoint [${lat}, ${lon}]...`);
  try {
    const res = await fetch(`${BASE_URL}/api/agri-data?lat=${lat}&lon=${lon}`);
    const data = await res.json();

    console.log('✅ Complete Agri Data Response:');

    if (data.weather) {
      const current = data.weather.current;
      console.log('   Weather:');
      console.log('      Temperature:', current?.temperature_2m, '°C');
      console.log('      Humidity:', current?.relative_humidity_2m, '%');
      console.log('      Wind Speed:', current?.wind_speed_10m, 'km/h');
      console.log('      Weather Code:', current?.weather_code);
    }

    if (data.elevation !== null) {
      console.log('   Elevation:', data.elevation.toFixed(1), 'm');
    }

    if (data.soil) {
      const layers = data.soil?.properties?.layers || [];
      const getValue = (name) => layers.find(l => l.name === name)?.depths?.[0]?.values?.mean;

      console.log('   Soil:');
      console.log('      pH:', getValue('phh2o')?.toFixed(2) || 'N/A');
      console.log('      Organic Carbon:', getValue('soc')?.toFixed(2) || 'N/A', 'g/kg');
      console.log('      Clay:', getValue('clay')?.toFixed(1) || 'N/A', '%');
      console.log('      Sand:', getValue('sand')?.toFixed(1) || 'N/A', '%');
    }

    if (data.soilMoisture) {
      const hourly = data.soilMoisture?.hourly || {};
      const surface = hourly.soil_moisture_0_to_10cm || [];
      console.log('   Soil Moisture (Surface):', surface.length > 0 ? (surface[surface.length - 1] * 100).toFixed(1) + '%' : 'N/A');
    }

    if (data.weatherError) console.log('⚠️ Weather Error:', data.weatherError);
    if (data.soilError) console.log('⚠️ Soil Error:', data.soilError);
    if (data.elevationError) console.log('⚠️ Elevation Error:', data.elevationError);
    if (data.soilMoistureError) console.log('⚠️ Soil Moisture Error:', data.soilMoistureError);

    return data;
  } catch (error) {
    console.error('❌ Complete Agri Data failed:', error.message);
    return null;
  }
}

async function runAllTests() {
  console.log('╔════════════════════════════════════════════════════════════╗');
  console.log('║     AGRI WEATHER SERVICE - API INTEGRATION TEST           ║');
  console.log('╚════════════════════════════════════════════════════════════╝');

  await testHealth();

  // Test each location
  for (const location of TEST_LOCATIONS) {
    console.log(`\n${'='.repeat(60)}`);
    console.log(`Testing: ${location.name}`);
    console.log(`Coordinates: [${location.lat}, ${location.lon}]`);
    console.log('='.repeat(60));

    await testSoilGrids(location.lat, location.lon);
    await testElevation(location.lat, location.lon);
    await testSoilMoisture(location.lat, location.lon);
  }

  // Test complete endpoint with one location
  console.log(`\n${'='.repeat(60)}`);
  console.log(`Testing Complete Endpoint`);
  console.log('='.repeat(60));
  await testAgriDataComplete(-8.1500, 115.3700);

  console.log(`\n${'='.repeat(60)}`);
  console.log('✅ All tests completed!');
  console.log('='.repeat(60));
}

// Run tests
runAllTests().catch(console.error);
