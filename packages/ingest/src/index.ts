import { CHARACTERS } from '@sts2-lens/shared';

async function main() {
  console.log('sts2-lens ingest CLI');
  console.log('Known characters:', CHARACTERS.length);
  console.log('TODO: implement .run parsing and D1 import (Phase 2)');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
