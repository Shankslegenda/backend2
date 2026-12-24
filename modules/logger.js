import { appendFile, mkdir } from 'node:fs/promises';

const logFolder = new URL('../logs/', import.meta.url);
const logFile = new URL('requests.log', logFolder);

export function logRequest(req, res) {
  const startedAt = Date.now();

  res.on('finish', async () => {
    const elapsed = Date.now() - startedAt;
    const line = `[${new Date(startedAt).toISOString()}] ${req.method} ${req.url} ${res.statusCode} ${elapsed}ms`;
    console.log(line);

    try {
      await mkdir(logFolder, { recursive: true });
      await appendFile(logFile, `${line}\n`);
    } catch (error) {
      console.error('Could not write request log:', error);
    }
  });
}


