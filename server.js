const express = require('express');
const path    = require('path');
const fs      = require('fs');
const app     = express();
const PORT    = process.env.PORT || 3000;

// Serve the React production build
const buildDir  = path.join(__dirname, 'build');
const publicDir = path.join(__dirname, 'public');
const serveDir  = fs.existsSync(path.join(buildDir, 'index.html')) ? buildDir : publicDir;

console.log('[server] serving from:', serveDir);

app.use(express.static(serveDir));

app.get('*', (_req, res) => {
  res.sendFile(path.join(serveDir, 'index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
  console.log('[EatOver Cafe POS] running on port', PORT);
});
