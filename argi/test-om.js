async function test() {
  const res = await fetch("https://api.open-meteo.com/v1/forecast?latitude=-7.9666&longitude=112.6326&hourly=soil_moisture_0_to_10cm,soil_moisture_10_to_40cm&timezone=Asia%2FJakarta&forecast_days=1");
  const data = await res.json();
  console.log(JSON.stringify(data.hourly, null, 2));
}
test();
