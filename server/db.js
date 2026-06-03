import fs from 'fs/promises';
import path from 'path';

const file = path.join(process.cwd(), 'data', 'db.json');

async function init() {
  const folder = path.dirname(file);
  try {
    await fs.mkdir(folder, { recursive: true });
  } catch (e) {}

  try {
    await fs.access(file);
  } catch {
    await fs.writeFile(file, '[]', 'utf-8');
  }
}

export async function getUrls() {
  await init();
  try {
    const raw = await fs.readFile(file, 'utf-8');
    return JSON.parse(raw);
  } catch (err) {
    return [];
  }
}

export async function saveUrls(list) {
  await init();
  try {
    const temp = `${file}.tmp`;
    await fs.writeFile(temp, JSON.stringify(list, null, 2), 'utf-8');
    await fs.rename(temp, file);
  } catch (err) {
    console.error('db save error:', err);
  }
}

export async function getUrlByCode(code) {
  const list = await getUrls();
  return list.find(item => item.code === code) || null;
}

export async function addUrl(newItem) {
  const list = await getUrls();
  const rest = list.filter(item => item.code !== newItem.code);
  rest.unshift(newItem);
  await saveUrls(rest);
}

export async function recordClick(code, clickLog) {
  const list = await getUrls();
  const idx = list.findIndex(item => item.code === code);
  if (idx === -1) return null;

  const item = list[idx];
  item.clicks = (item.clicks || 0) + 1;
  item.clicksData = item.clicksData || [];
  item.clicksData.push(clickLog);

  await saveUrls(list);
  return item;
}

export async function deleteUrl(code) {
  const list = await getUrls();
  const filtered = list.filter(item => item.code !== code);
  if (filtered.length === list.length) {
    return false;
  }
  await saveUrls(filtered);
  return true;
}

