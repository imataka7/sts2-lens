import { spawnSync } from 'node:child_process';
import { readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { normalizeRun, parseRunFile } from './parse';
import { toSql } from './sql';

type Opts = {
  dir: string;
  steamId: string;
  remote: boolean;
};

function parseArgs(argv: string[]): Opts {
  let dir = '/home/cuda2/prog/sts2-lens/history';
  let steamId = '76561198043108171';
  let remote = false;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--dir' && argv[i + 1]) {
      const next = argv[++i];
      if (next) dir = next;
    } else if (a === '--steam-id' && argv[i + 1]) {
      const next = argv[++i];
      if (next) steamId = next;
    } else if (a === '--remote') {
      remote = true;
    }
  }
  return { dir, steamId, remote };
}

async function main() {
  const { dir, steamId, remote } = parseArgs(process.argv.slice(2));
  const files = readdirSync(dir)
    .filter((f) => f.endsWith('.run'))
    .map((f) => join(dir, f));

  console.log(`Found ${files.length} .run files in ${dir}`);
  console.log(`SteamID: ${steamId}, target: ${remote ? 'REMOTE D1' : 'local D1'}`);

  const parts: string[] = [];
  let ok = 0;
  let bad = 0;
  const badDetails: string[] = [];
  for (const f of files) {
    try {
      const { run } = parseRunFile(f);
      const normalized = normalizeRun(run, steamId);
      parts.push(toSql(normalized));
      ok++;
    } catch (err) {
      bad++;
      badDetails.push(`${f}: ${(err as Error).message}`);
    }
  }

  console.log(`Parsed: ${ok} OK / ${bad} failed`);
  if (bad > 0) {
    console.log('--- first 3 failures ---');
    for (const d of badDetails.slice(0, 3)) console.log(d);
  }
  if (ok === 0) {
    console.error('No files parsed successfully, aborting');
    process.exit(1);
  }

  const tmpFile = join(tmpdir(), `sts2-lens-ingest-${Date.now()}.sql`);
  writeFileSync(tmpFile, parts.join('\n\n'));
  const { size } = await Bun.file(tmpFile).stat();
  console.log(`Wrote SQL to ${tmpFile} (${(size / 1024).toFixed(1)} KiB)`);

  const wranglerArgs = [
    'x',
    'wrangler',
    'd1',
    'execute',
    'DB',
    remote ? '--remote' : '--local',
    `--file=${tmpFile}`,
  ];
  console.log(`Running: bun ${wranglerArgs.join(' ')}`);
  const result = spawnSync('bun', wranglerArgs, {
    stdio: 'inherit',
    cwd: '/home/cuda2/prog/sts2-lens/packages/server',
  });
  process.exit(result.status ?? 1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
