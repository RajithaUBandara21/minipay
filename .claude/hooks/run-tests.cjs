const { execSync } = require('child_process');
process.stdin.resume();
process.stdin.on('end', () => {
  try { execSync('npm test --silent', { stdio: 'pipe' }); process.exit(0); }
  catch (e) {
    console.error('Tests failed after this edit:\n' + (e.stdout || '') + (e.stderr || ''));
    process.exit(2);
  }
});