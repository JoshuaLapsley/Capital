// A minimal test server with no dependencies. Run with: node server.js
// Open http://<server-ip>:3000 on a few devices: the page shows how many are connected, live.

const http = require("node:http");

const PORT = Number(process.env.PORT) || 3000;
const HOST = "0.0.0.0"; // listen on every network interface, so other computers can connect

const viewers = new Set(); // open live connections (Server-Sent Events)

function broadcast() {
  for (const res of viewers) res.write(`data: ${viewers.size}\n\n`);
}

const PAGE = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Capital server</title>
  <style>
    body { font-family: system-ui, sans-serif; background: #f6f4ef; color: #222; display: grid; place-items: center; min-height: 100vh; margin: 0; padding: 16px; box-sizing: border-box; }
    main { text-align: center; }
    .count { font-size: 72px; font-weight: 700; margin: 8px 0; }
    .status { color: #666; }
  </style>
</head>
<body>
  <main>
    <h1>Capital server is running</h1>
    <p class="count" id="count">…</p>
    <p class="status" id="status">Connecting…</p>
  </main>
  <script>
    const count = document.getElementById("count");
    const status = document.getElementById("status");
    const events = new EventSource("/live");
    events.onmessage = (e) => {
      count.textContent = e.data;
      status.textContent = e.data === "1" ? "person connected (just you)" : "people connected";
    };
    events.onerror = () => { status.textContent = "Lost connection, retrying…"; };
  </script>
</body>
</html>`;

const server = http.createServer((req, res) => {
  if (req.url === "/live") {
    // Keep this response open and push the viewer count whenever it changes.
    res.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-cache", Connection: "keep-alive" });
    viewers.add(res);
    broadcast();
    req.on("close", () => {
      viewers.delete(res);
      broadcast();
    });
    return;
  }

  if (req.url === "/health") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ ok: true, viewers: viewers.size, uptimeSeconds: Math.round(process.uptime()) }));
    return;
  }

  if (req.url === "/" || req.url === "/index.html") {
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(PAGE);
    return;
  }

  res.writeHead(404, { "Content-Type": "text/plain" });
  res.end("Not found");
});

server.listen(PORT, HOST, () => {
  console.log(`Capital server running on port ${PORT}`);
  console.log(`  On this machine: http://localhost:${PORT}`);
  console.log(`  From other devices: http://<this machine's IP>:${PORT}  (find the IP with: hostname -I)`);
});
