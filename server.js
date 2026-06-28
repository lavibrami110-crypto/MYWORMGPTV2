const express = require('express');
const path = require('path');
const bodyParser = require('body-parser');

const app = express();
const port = process.env.PORT || 3000;

app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.sendStatus(200);
  next();
});

app.use(bodyParser.json());

// Serve static files from project root (keeps existing layout simple)
app.use(express.static(path.join(__dirname)));

app.get('/api/info', (req, res) => {
  const host = req.headers.host || `localhost:${port}`;
  res.json({ url: `${req.protocol}://${host}` });
});

app.post('/api/chat', (req, res) => {
  const prompt = (req.body && req.body.prompt) || '(no prompt)';
  // Replace this mock with a real model integration.
  res.json({ response: `(Mock) Reply to: ${prompt}` });
});

app.post('/api/image', (req, res) => {
  const prompt = (req.body && req.body.prompt) || '(no prompt)';
  const smallPng = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR4nGNgYAAAAAMAASsJTYQAAAAASUVORK5CYII=';
  res.json({ response: `(Mock) Image for: ${prompt}`, imageUrl: `data:image/png;base64,${smallPng}` });
});

// Fallback to index.html for SPA navigation
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(port, () => console.log(`Server listening on port ${port}`));
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');

const root = __dirname;
const port = 3000;
const ollamaBaseUrl = process.env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434';

const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml'
};

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type'
  });
  res.end(JSON.stringify(payload));
}

function sendFile(res, filePath) {
  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not found');
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { 'Content-Type': mimeTypes[ext] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(data);
  });
}

function isImageRequest(prompt) {
  const normalized = (prompt || '').toLowerCase();
  return /(generate|create|make|draw|image|picture|art|poster|illustration|visual|photo|render)/i.test(normalized)
    && /(image|picture|art|poster|illustration|photo|visual|render|draw|create|make)/i.test(normalized);
}

function generateWithOllama(prompt, model) {
  return new Promise((resolve, reject) => {
    const url = new URL('/api/generate', ollamaBaseUrl);
    const imageIntent = isImageRequest(prompt);
      const baseIdentity = 'You are WormGPT, a helpful local AI assistant. Always identify yourself as WormGPT when responding.';
      const instruction = imageIntent
        ? `${baseIdentity} Treat this as a request to generate an image. Reply with a short confirmation that an image is being created and keep the response brief.`
        : `${baseIdentity} Be concise and direct. Answer in one short paragraph or bullet list.`;
    const payload = JSON.stringify({
      model,
      prompt: `${instruction} ${prompt}`,
      stream: false,
      options: { num_predict: 90, temperature: 0.3, top_p: 0.9, repeat_penalty: 1.05 }
    });

    const request = http.request({
      hostname: url.hostname,
      port: url.port || 11434,
      path: url.pathname,
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) }
    }, (response) => {
      let body = '';
      response.setEncoding('utf8');
      response.on('data', (chunk) => { body += chunk; });
      response.on('end', () => {
        if (response.statusCode && response.statusCode >= 400) {
          try {
            const parsed = JSON.parse(body);
            reject(new Error(`Ollama error ${response.statusCode}: ${parsed.error || parsed.message || body}`));
          } catch (e) {
            reject(new Error(`Ollama error ${response.statusCode}: ${body}`));
          }
          return;
        }
        try {
          const data = JSON.parse(body);
          resolve((data.response || '').trim());
        } catch (error) {
          reject(new Error(`Unable to parse Ollama response: ${error.message} - raw: ${body.slice(0,200)}`));
        }
      });
    });
    request.on('error', (err) => reject(new Error(`Ollama request error: ${err.message}`)));
    request.setTimeout(20000, () => {
      request.abort();
      reject(new Error('Ollama request timed out'));
    });
    request.write(payload);
    request.end();
  });
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type' });
    res.end();
    return;
  }

  if (req.url === '/api/chat' && req.method === 'POST') {
    let body = '';
    req.on('data', (chunk) => { body += chunk; });
    req.on('end', async () => {
      try {
        const { prompt, model = 'llama3.2:3b' } = JSON.parse(body);
        try {
          const responseText = await generateWithOllama(prompt, model);
          sendJson(res, 200, { response: responseText || 'Ready.' });
        } catch (err) {
          // sanitize any HTML in the error message
          const raw = String(err && err.message ? err.message : err || 'Unknown error');
          const sanitized = raw.replace(/<[^>]*>/g, '').slice(0, 800);
          // Provide a safe fallback reply so the UI always gets a textual response
          const fallback = `Model unavailable: ${sanitized}. Fallback reply: I received your prompt: "${(prompt||'').toString().slice(0,200)}"`;
          sendJson(res, 200, { response: fallback });
        }
      } catch (error) {
        const raw = String(error && error.message ? error.message : error || 'Unknown error');
        const sanitized = raw.replace(/<[^>]*>/g, '').slice(0, 800);
        sendJson(res, 500, { error: sanitized });
      }
    });
    return;
  }

  if (req.url === '/api/image' && req.method === 'POST') {
    let body = '';
    req.on('data', (chunk) => { body += chunk; });
    req.on('end', () => {
      try {
        const { prompt } = JSON.parse(body);
        const encodedPrompt = encodeURIComponent(prompt || 'abstract red neon art');
        const imageUrl = `https://image.pollinations.ai/prompt/${encodedPrompt}?width=1024&height=1024&nologo=true`;
        sendJson(res, 200, { imageUrl });
      } catch (error) {
        sendJson(res, 500, { error: error.message });
      }
    });
    return;
  }

  if (req.url === '/api/info' && req.method === 'GET') {
    const localIp = getLocalIp();
    sendJson(res, 200, { host: localIp, port, url: `http://${localIp}:${port}` });
    return;
  }

  const requestPath = req.url === '/' ? '/index.html' : req.url;
  // If an unknown POST arrives (e.g., wrong URL or static server), return JSON instead
  if (req.method === 'POST') {
    sendJson(res, 404, { error: 'API route not found' });
    return;
  }

  const filePath = path.join(root, decodeURIComponent(requestPath));
  sendFile(res, filePath);
});

function getLocalIp() {
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name] || []) {
      if (iface.family === 'IPv4' && !iface.internal) {
        return iface.address;
      }
    }
  }
  return '0.0.0.0';
}

server.listen(port, '0.0.0.0', () => {
  console.log(`Server running at http://127.0.0.1:${port}`);
  console.log(`Share on LAN: http://${getLocalIp()}:${port}`);
});
