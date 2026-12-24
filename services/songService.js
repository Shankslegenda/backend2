import * as repository from '../repositories/songRepository.js';

export async function list(query) {
  const allowed = ['artist', 'search', 'sort', 'order', 'page', 'limit'];
  for (const key of Object.keys(query)) {
    if (!allowed.includes(key) || typeof query[key] !== 'string') throw { status: 400, message: `Invalid query: ${key}` };
  }
  const sort = query.sort ?? 'title';
  const order = query.order ?? 'asc';
  const page = Number(query.page ?? 1);
  const limit = Number(query.limit ?? 10);
  if (!['title', 'artist', 'durationSec'].includes(sort) || !['asc', 'desc'].includes(order) || !/^\d+$/.test(query.page ?? '1') || !/^\d+$/.test(query.limit ?? '10') || !Number.isSafeInteger(page) || page < 1 || !Number.isSafeInteger(limit) || limit < 1 || limit > 100 || (query.artist !== undefined && !query.artist.trim()) || (query.search !== undefined && !query.search.trim())) throw { status: 400, message: 'Invalid query parameters.' };
  let songs = await repository.getAll();
  if (query.artist) songs = songs.filter(s => s.artist.toLowerCase() === query.artist.trim().toLowerCase());
  if (query.search) songs = songs.filter(s => [s.title, s.artist, s.album].some(v => v.toLowerCase().includes(query.search.trim().toLowerCase())));
  songs.sort((a, b) => (typeof a[sort] === 'number' ? a[sort] - b[sort] : a[sort].localeCompare(b[sort])) * (order === 'desc' ? -1 : 1));
  const totalItems = songs.length;
  return { data: songs.slice((page - 1) * limit, page * limit), pagination: { page, limit, totalItems, totalPages: Math.ceil(totalItems / limit) } };
}
export const get = repository.getById;
export const remove = repository.remove;
export async function create(song) {
  const songs = await repository.getAll();
  if (songs.some(s => s.title.toLowerCase() === song.title.trim().toLowerCase() && s.artist.toLowerCase() === song.artist.trim().toLowerCase())) throw { status: 409, message: 'This artist and song already exist.' };
  return repository.create({ ...song, title: song.title.trim(), artist: song.artist.trim(), album: song.album.trim(), genre: song.genre.trim(), playlist: song.playlist?.trim() ?? 'Unsorted', favorite: song.favorite ?? false });
}
export async function update(id, changes, replace) {
  const current = await repository.getById(id);
  if (!current) return null;
  return repository.update(id, replace ? { ...changes, playlist: changes.playlist ?? 'Unsorted', favorite: changes.favorite ?? false } : changes);
}
