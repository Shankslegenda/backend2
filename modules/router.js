import { readFile } from 'node:fs/promises';
import { create, getAll, getById } from './storage.js';

const publicFiles = {
  '/': ['index.html', 'text/html'],
  '/style.css': ['style.css', 'text/css'],
  '/app.js': ['app.js', 'text/javascript'],
};

function sendJson(res, status, data, headers = {}) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', ...headers });
  res.end(JSON.stringify(data));
}

function methodNotAllowed(res, allowedMethods) {
  sendJson(res, 405, { error: 'Method Not Allowed' }, { Allow: allowedMethods });
}

function validateSong(song) {
  if (!song || typeof song !== 'object' || Array.isArray(song)) {
    return 'Send a JSON object with the song details.';
  }

  for (const field of ['title', 'artist', 'album', 'genre', 'playlist']) {
    if (field === 'playlist' && song[field] === undefined) continue;
    if (typeof song[field] !== 'string' || !song[field].trim()) {
      return `${fiweld} must be a non-empty string.`;
    }
  }

  if (!Number.isSafeInteger(song.durationSec) || song.durationSec <= 0) {
    return 'durationSec must be a positive whole number of seconds.';
  }

  if (song.favorite !== undefined && typeof song.favorite !== 'boolean') {
    return 'favorite must be true or false.';
  }
}

async function addSong(req, res) {
  req.setEncoding('utf8');
  let body = '';
  for await (const chunk of req) body += chunk;

  let song;
  try {
    song = JSON.parse(body);
  } catch {
    return sendJson(res, 400, { error: 'Request body must be valid JSON.' });
  }

  const validationError = validateSong(song);
  if (validationError) return sendJson(res, 400, { error: validationError });

  const savedSong = await create({
    title: song.title.trim(),
    artist: song.artist.trim(),
    album: song.album.trim(),
    durationSec: song.durationSec,
    genre: song.genre.trim(),
    playlist: song.playlist?.trim() ?? 'Unsorted',
    favorite: song.favorite ?? false,
  });
  sendJson(res, 201, savedSong);
}

export async function handleRequest(req, res) {
  try {
    const { pathname, searchParams } = new URL(req.url, 'http://localhost');

    if (req.method === 'GET' && Object.hasOwn(publicFiles, pathname)) {
      const [fileName, contentType] = publicFiles[pathname];
      const file = await readFile(new URL(`../public/${fileName}`, import.meta.url));
      res.writeHead(200, { 'Content-Type': `${contentType}; charset=utf-8` });
      return res.end(file);
    }

    if (pathname === '/api/songs') {
      if (req.method === 'GET') {
        const songs = await getAll();
        const artist = searchParams.get('artist');
        let matches = songs;
        if (artist !== null) {
          matches = songs.filter((song) =>
            song.artist.toLowerCase() === artist.trim().toLowerCase(),
          );
        }
        return sendJson(res, 200, matches);
      }
      if (req.method === 'POST') return await addSong(req, res);
      return methodNotAllowed(res, 'GET, POST');
    }

    const parts = pathname.split('/');
    if (parts.length === 4 && parts.slice(0, 3).join('/') === '/api/songs' && parts[3]) {
      if (req.method !== 'GET') return methodNotAllowed(res, 'GET');

      const id = parts[3];
      const song = await getById(id);
      if (!song) return sendJson(res, 404, { error: `Song with id ${id} not found.` });
      return sendJson(res, 200, song);
    }

    if (pathname.startsWith('/api')) {
      return sendJson(res, 404, { error: 'API route not found.' });
    }

    res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end('<!doctype html><html lang="en"><title>Not Found</title><h1>Not Found</h1><a href="/">Back to playlists</a></html>');
  } catch (error) {
    console.error(error);
    sendJson(res, 500, { error: 'Internal Server Error' });
  }
}
