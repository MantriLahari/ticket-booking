const API = 'http://localhost:5000';

const post = (path, body, token) =>
  fetch(API + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(body || {}),
  });

async function main() {
  console.log('Creating 500 test users (takes a little while)...');
  const run = Date.now();
  const tokens = [];
  for (let i = 0; i < 500; i++) {
    const user = { name: 'Load', email: `load${run}_${i}@example.com`, password: 'test123' };
    await post('/register', user);
    const login = await (await post('/login', user)).json();
    tokens.push(login.token);
  }

  const seats = await (await fetch(API + '/shows/1/seats')).json();
  const seat = seats.find((s) => s.status === 'available');
  if (!seat) return console.log('No free seat in show 1');

  console.log(`500 users trying to hold ${seat.seat_no} at once...`);
  const results = await Promise.all(
    tokens.map(async (token) => {
      const start = performance.now();
      const res = await post(`/seats/${seat.id}/hold`, {}, token);
      return { status: res.status, ms: performance.now() - start };
    })
  );

  const times = results.map((r) => r.ms).sort((a, b) => a - b);
  console.log('Got the seat:', results.filter((r) => r.status === 200).length);
  console.log('Rejected:', results.filter((r) => r.status === 409).length);
  console.log('Other errors:', results.filter((r) => r.status !== 200 && r.status !== 409).length);
  console.log('p95 response time (ms):', Math.round(times[Math.floor(times.length * 0.95)]));
}

main();
