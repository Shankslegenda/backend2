import * as songs from '../services/songService.js';
const missing = (req, res) => res.status(404).json({ error: 'Not Found', message: `Song with ID ${req.params.id} does not exist`, requestId: req.id });
export async function list(req, res) { res.json(await songs.list(req.query)); }
export async function get(req, res) { const song = await songs.get(req.params.id); if (!song) return missing(req, res); res.json(song); }
export async function create(req, res) { res.status(201).json(await songs.create(req.body)); }
export async function update(req, res) { const song = await songs.update(req.params.id, req.body, req.method === 'PUT'); if (!song) return missing(req, res); res.json(song); }
export async function remove(req, res) { if (!await songs.remove(req.params.id)) return missing(req, res); res.status(204).end(); }
