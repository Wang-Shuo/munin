import YAML from 'yaml';
import source from '../data/updates.yaml?raw';
import { dayOf, isoOfDay } from './dates';
import { LANGS, type Text } from '../i18n';

interface Update {
  id: string;
  date: string;
  path?: string;
  title: Text;
  teaser?: Text;
  body: Text;
}

export const updates: Update[] = YAML.parse(source);
const ids = new Set<string>();
if (!updates.length) throw new Error('updates.yaml: missing editorial updates');
for (const [i, note] of updates.entries()) {
  if (!/^[a-z0-9-]+$/.test(note.id) || ids.has(note.id) ||
    isoOfDay(dayOf(note.date)) !== note.date || (i && note.date > updates[i - 1].date) ||
    (note.path && !/^\/(?!\/|en\/)/.test(note.path)) ||
    LANGS.some(lang => !note.title?.[lang]?.trim() || !note.body?.[lang]?.trim() || (note.teaser && !note.teaser[lang]?.trim()))) {
    throw new Error(`updates.yaml: check update ${note.id}`);
  }
  ids.add(note.id);
}
export const updatePath = (note: Update) => note.path ?? `/about/#update-${note.id}`;
