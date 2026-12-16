import express, { type Request, type Response } from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

app.use(express.json());

interface UiTicket {
  id: string;
  title: string;
  comment: string;
  type: string;
  priority: string;
  status: string;
  element: unknown;
  route: string;
  device: unknown;
  createdAt: string;
  updatedAt?: string;
}

const TICKETS_FILE = path.join(__dirname, 'tickets.json');
let tickets: UiTicket[] = [];

try {
  if (fs.existsSync(TICKETS_FILE)) {
    const data = fs.readFileSync(TICKETS_FILE, 'utf8');
    tickets = JSON.parse(data) as UiTicket[];
  }
} catch {
  tickets = [];
}

const saveTickets = () => {
  try {
    fs.writeFileSync(TICKETS_FILE, JSON.stringify(tickets, null, 2));
  } catch (err) {
    console.error('Error saving tickets:', err);
  }
};

// API routes for UI Review Tickets
app.get('/api/tickets', (_req: Request, res: Response) => {
  res.json({ success: true, count: tickets.length, tickets });
});

app.post('/api/tickets', (req: Request, res: Response) => {
  const body = req.body as Partial<UiTicket>;
  const ticket: UiTicket = {
    id: `ticket-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    title: body.title || 'UI Review Ticket',
    comment: body.comment || '',
    type: body.type || 'bug',
    priority: body.priority || 'medium',
    status: 'open',
    element: body.element || null,
    route: body.route || req.headers.referer || '/',
    device: body.device || null,
    createdAt: new Date().toISOString(),
  };

  tickets.unshift(ticket);
  saveTickets();
  res.status(201).json({ success: true, message: 'Ticket created successfully', ticket });
});

app.patch('/api/tickets/:id', (req: Request, res: Response) => {
  const index = tickets.findIndex((t) => t.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({ success: false, error: 'Ticket not found' });
  }
  tickets[index] = {
    ...tickets[index],
    ...(req.body as Partial<UiTicket>),
    updatedAt: new Date().toISOString(),
  };
  saveTickets();
  return res.json({ success: true, ticket: tickets[index] });
});

app.delete('/api/tickets/:id', (req: Request, res: Response) => {
  tickets = tickets.filter((t) => t.id !== req.params.id);
  saveTickets();
  res.json({ success: true, message: 'Ticket deleted' });
});

// Redirect legacy ZKX Wallet paths to root SPA
app.get(/^\/(start(\.html)?|onboard(\/.*)?|dashboard(\/.*)?)$/, (_req: Request, res: Response) => {
  res.redirect(302, '/');
});

// PWA Service Worker & Manifest headers
app.get('/sw.js', (_req: Request, res: Response) => {
  res.setHeader('Service-Worker-Allowed', '/');
  res.setHeader('Content-Type', 'application/javascript');
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.sendFile(path.join(__dirname, 'sw.js'));
});

app.get('/manifest.json', (_req: Request, res: Response) => {
  res.setHeader('Content-Type', 'application/manifest+json');
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.sendFile(path.join(__dirname, 'manifest.json'));
});

app.get('/registerSW.js', (_req: Request, res: Response) => {
  res.setHeader('Content-Type', 'application/javascript');
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.sendFile(path.join(__dirname, 'registerSW.js'));
});

// Serve root PWA icons cleanly
for (const iconFile of [
  '/logo.png',
  '/apple-touch-icon.png',
  '/pwa-192x192.png',
  '/pwa-512x512.png',
  '/pwa-maskable-512x512.png',
]) {
  app.get(iconFile, (_req: Request, res: Response) => {
    res.sendFile(path.join(__dirname, iconFile.slice(1)));
  });
}

async function startServer() {
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir));
    app.use((_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`NovaWallet server running at http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start NovaWallet server:', err);
  process.exit(1);
});
