import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { RING, buildRingSources } from './langs.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));

export function buildRing(outDir, order) {
  const dir = outDir || path.join(here, 'steps');
  fs.mkdirSync(dir, { recursive: true });
  const built = buildRingSources(order);
  for (const step of built.steps) {
    step.path = path.join(dir, step.file);
    fs.writeFileSync(step.path, step.source, 'utf8');
  }
  return { dir: dir, table: built.table, steps: built.steps };
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isMain) {
  const built = buildRing();
  console.log('built closed ring: ' + built.steps.length + ' sources in ' + built.dir + ' (shared table ' + built.table.length + ' bytes)');
  built.steps.forEach(function (s, i) {
    const next = built.steps[(i + 1) % built.steps.length];
    console.log('  ' + s.file.padEnd(24) + String(Buffer.byteLength(s.source, 'utf8')).padStart(6) + ' bytes  ' + s.year + '  ' + s.name.padEnd(12) + '  ->  ' + next.file);
  });
}
