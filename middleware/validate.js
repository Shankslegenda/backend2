import { get } from '../services/songService.js';

export async function validateSong(req, res, next) {
  let currentSong = null;
  if (req.method === 'PUT' || req.method === 'PATCH') {
    currentSong = await get(req.params.id);
    if (!currentSong) {
      return res.status(404).json({ error: 'Not Found', message: `Song with ID ${req.params.id} does not exist`, requestId: req.id });
    }
  }

  const song = req.body;
  const details = [];
  if (!song || typeof song !== 'object' || Array.isArray(song)) {
    return res.status(400).json({ error: 'Validation failed', details: [{ field: 'body', message: 'Send a JSON object.' }] });
  }
  const fields = ['title', 'artist', 'album', 'genre', 'durationSec', 'playlist', 'favorite'];
  for (const key of Object.keys(song)) {
    if (!fields.includes(key)) details.push({ field: key, message: 'This field cannot be changed.' });
  }
  // PATCH must leave the whole song valid, not just the submitted fields.
  const result = req.method === 'PATCH' ? { ...currentSong, ...song } : song;
  for (const field of ['title', 'artist', 'album', 'genre']) {
    if (typeof result[field] !== 'string' || !result[field].trim()) {
      details.push({ field, message: 'A non-empty string is required.' });
    }
  }
  if (!Number.isSafeInteger(result.durationSec) || result.durationSec <= 0) {
    details.push({ field: 'durationSec', message: 'Enter a positive whole number.' });
  }
  if ('playlist' in result && (typeof result.playlist !== 'string' || !result.playlist.trim())) details.push({ field: 'playlist', message: 'Enter a playlist name.' });
  if ('favorite' in result && typeof result.favorite !== 'boolean') details.push({ field: 'favorite', message: 'Use true or false.' });
  if (req.method === 'PATCH' && Object.keys(song).length === 0) details.push({ field: 'body', message: 'Provide a field to update.' });
  if (details.length) return res.status(400).json({ error: 'Validation failed', details });
  next();
}
