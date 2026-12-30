const baseUrl = (process.env.SOILSYNC_BASE_URL || 'http://localhost:5000').replace(/\/+$/, '');

async function checkEndpoint(path, expectedStatuses = [200]) {
  const res = await fetch(`${baseUrl}${path}`);
  if (!expectedStatuses.includes(res.status)) {
    throw new Error(`${path} returned ${res.status} (expected ${expectedStatuses.join('/')})`);
  }
  return { path, status: res.status };
}

const results = [];
results.push(await checkEndpoint('/api/health/live'));
results.push(await checkEndpoint('/api/health/ready'));
results.push(await checkEndpoint('/api/recommendations/capabilities'));
results.push(await checkEndpoint('/api/recommendations/coverage'));
results.push(await checkEndpoint('/api/reports'));

console.log('SoilSync deployment smoke checks passed:');
console.table(results);
