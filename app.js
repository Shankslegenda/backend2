import express from 'express';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { logRequest } from './modules/logger.js';
import songRoutes from './routes/songRoutes.js';
const app = express();
app.use((req, res, next) => { req.id = randomUUID(); logRequest(req, res); next(); });
app.use(express.json());
app.get('/', (req, res) => res.sendFile(fileURLToPath(new URL('./public/index.html', import.meta.url))));
app.use(express.static(fileURLToPath(new URL('./public/', import.meta.url))));
app.use('/api/songs', songRoutes);
app.use((req, res) => {
  if (req.path.startsWith('/api')) return res.status(404).json({ error: 'Not Found', message: 'API route not found.', requestId: req.id });
  res.status(404).send('<h1>Not Found</h1>');
});
app.use((error, req, res, next) => {
  const status = error.status || 500;
  if (status >= 500) console.error(error);
  res.status(status).json({ error: status === 500 ? 'Internal Server Error' : status === 409 ? 'Conflict' : 'Bad Request', message: status === 500 ? 'An unexpected error occurred.' : (error.type === 'entity.parse.failed' ? 'Invalid JSON.' : error.message), requestId: req.id });
});
export default app;
