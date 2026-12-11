#!/usr/bin/env node
// Deploys the image shard Workers, then the main Worker. Run after `node worker/build-site.mjs`.
// Needs CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN (Workers Scripts:Edit, Workers Routes / custom domains).
import { execFileSync } from 'node:child_process';
import { readdirSync } from 'node:fs';

const here = new URL('./', import.meta.url).pathname;
const run = (args, cwd) => execFileSync('npx', ['wrangler', ...args], { cwd, stdio: 'inherit' });
for (const k of readdirSync(here + 'shards').sort()) {
  console.log(`\n▶ image shard ${k}`);
  run(['deploy', '--config', 'wrangler.jsonc'], here + 'shards/' + k);
}
console.log('\n▶ main worker');
run(['deploy'], here);
