const form = document.querySelector('#song-form');
const filter = document.querySelector('#filter-form');
const artist = document.querySelector('#artist-filter');
const search = document.querySelector('#search');
const list = document.querySelector('#playlists');
const libraryStatus = document.querySelector('#library-status');
const message = document.querySelector('#form-message');
const pageInfo = document.querySelector('#page-info');
let page = 1;
let pages = 1;
let editing = null;

async function api(url, options) {
  const response = await fetch(url, options);
  if (response.status === 204) return null;
  const data = await response.json();
  if (!response.ok) throw new Error(data.details?.map(d => d.message).join(' ') || data.message || data.error);
  return data;
}
function button(label, action) {
  const item = document.createElement('button');
  item.type = 'button'; item.textContent = label; item.addEventListener('click', action);
  return item;
}
async function load() {
  libraryStatus.textContent = 'Loading...';
  const query = new URLSearchParams({ page, limit: 5, sort: document.querySelector('#sort').value, order: document.querySelector('#order').value });
  if (artist.value.trim()) query.set('artist', artist.value.trim());
  if (search.value.trim()) query.set('search', search.value.trim());
  try {
    const result = await api(`/api/songs?${query}`);
    pages = result.pagination.totalPages;
    libraryStatus.textContent = result.pagination.totalItems ? `${result.pagination.totalItems} songs found` : 'No songs found.';
    pageInfo.textContent = `Page ${page} of ${Math.max(1, pages)}`;
    list.replaceChildren();
    for (const song of result.data) {
      const card = document.createElement('section'); card.className = 'playlist-card';
      const title = document.createElement('h3'); title.textContent = `${song.title} - ${song.artist}`;
      const details = document.createElement('p'); details.textContent = `${song.album} · ${song.genre} · ${song.durationSec} seconds · ${song.playlist}`;
      card.append(title, details);
      card.append(button('Details', async () => {
        try { const item = await api(`/api/songs/${encodeURIComponent(song.id)}`); alert(`${item.title}\nArtist: ${item.artist}\nAlbum: ${item.album}\nGenre: ${item.genre}\nDuration: ${item.durationSec} seconds\nPlaylist: ${item.playlist}\nFavorite: ${item.favorite ? 'Yes' : 'No'}`); } catch (error) { message.textContent = error.message; }
      }));
      card.append(button('Edit', () => {
        editing = song.id;
        for (const name of ['title', 'artist', 'album', 'genre', 'durationSec', 'playlist']) form.elements[name].value = song[name];
        form.elements.favorite.checked = song.favorite; message.textContent = `Editing ${song.title}`;
      }));
      card.append(button('Delete', async () => {
        if (!confirm(`Delete ${song.title}?`)) return;
        try { await api(`/api/songs/${encodeURIComponent(song.id)}`, { method: 'DELETE' }); message.textContent = 'Song deleted.'; if (page > 1 && result.data.length === 1) page--; await load(); } catch (error) { message.textContent = error.message; }
      }));
      list.append(card);
    }
  } catch (error) { libraryStatus.textContent = `Could not load songs: ${error.message}`; }
}
filter.addEventListener('submit', event => { event.preventDefault(); page = 1; load(); });
document.querySelector('#clear-filter').addEventListener('click', () => { filter.reset(); page = 1; load(); });
document.querySelector('#previous').addEventListener('click', () => { if (page > 1) { page--; load(); } });
document.querySelector('#next').addEventListener('click', () => { if (page < pages) { page++; load(); } });
document.querySelector('#cancel-edit').addEventListener('click', () => { editing = null; form.reset(); message.textContent = ''; });
form.addEventListener('submit', async event => {
  event.preventDefault();
  const fields = new FormData(form);
  const song = { title: fields.get('title'), artist: fields.get('artist'), album: fields.get('album'), genre: fields.get('genre'), durationSec: Number(fields.get('durationSec')), playlist: fields.get('playlist').trim() || 'Unsorted', favorite: fields.has('favorite') };
  message.textContent = 'Saving...';
  try {
    await api(editing ? `/api/songs/${encodeURIComponent(editing)}` : '/api/songs', { method: editing ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(song) });
    editing = null; form.reset(); message.textContent = 'Song saved.'; page = 1; await load();
  } catch (error) { message.textContent = error.message; }
});
load();
