async function test() {
  const url = 'https://rest.isric.org';
  const res = await fetch(url);
  console.log(res.status);
}
test();
