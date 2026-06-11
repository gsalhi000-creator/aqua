// test-api.js
async function test() {
  try {
    const r1 = await fetch('https://backend.abdelouafidev.xyz/api/sensor-history/get-all');
    const d1 = await r1.json();
    console.log('=== sensor-history ===');
    console.log(JSON.stringify(d1).slice(0, 500));

    const r2 = await fetch('https://backend.abdelouafidev.xyz/api/poisson');
    const d2 = await r2.json();
    console.log('=== poisson ===');
    console.log(JSON.stringify(d2).slice(0, 500));

    const r3 = await fetch('https://backend.abdelouafidev.xyz/api/tanks');
    const d3 = await r3.json();
    console.log('=== tanks ===');
    console.log(JSON.stringify(d3).slice(0, 500));

  } catch(e) {
    console.error(e.message);
  }
}
test();