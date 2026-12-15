let d = '';
process.stdin.on('data', c => d += c).on('end', () => {
  const f = (JSON.parse(d).tool_input || {}).file_path || '';
  const name = require('path').basename(f);
  if (name === '.env' || name.startsWith('.env.')) {
    console.error('Blocked: .env files are protected');
    process.exit(2);
  }
  process.exit(0);
});