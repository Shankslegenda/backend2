import { randomUUID } from 'node:crypto';
import { link, mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';

const dataFolder = new URL('../data/', import.meta.url);
const dataFile = new URL('songs.json', dataFolder);

async function createEmptyFile() {
  await mkdir(dataFolder, { recursive: true });
  const tempFile = new URL(`${randomUUID()}.tmp`, dataFolder);

  try {
    await writeFile(tempFile, '[]\n');
    await link(tempFile, dataFile);
  } catch (error) {
    if (error.code !== 'EEXIST') {
      throw error;
    }
  } finally {
    await rm(tempFile, { force: true });
  }
}

export async function getAll() {
  let contents;
  try {
    contents = await readFile(dataFile, 'utf8');
  } catch (error) {
    if (error.code !== 'ENOENT') {
      throw error;
    }

    await createEmptyFile();
    contents = await readFile(dataFile, 'utf8');
  }

  const songs = JSON.parse(contents);
  if (!Array.isArray(songs)) {
    throw new Error('songs.json must contain an array.');
  }
  return songs;
}

export async function getById(id) {
  const songs = await getAll();
  return songs.find((song) => song.id === id);
}

let lastWrite = Promise.resolve();

export async function create(data) {
  const save = lastWrite.then(async () => {
    const songs = await getAll();
    const song = { ...data, id: randomUUID() };
    songs.push(song);

    const tempFile = new URL(`${song.id}.tmp`, dataFolder);
    try {
      await writeFile(tempFile, `${JSON.stringify(songs, null, 2)}\n`);
      await rename(tempFile, dataFile);
    } finally {
      await rm(tempFile, { force: true });
    }
    return song;
  });
  lastWrite = save.catch(() => {});
  return save;
}
