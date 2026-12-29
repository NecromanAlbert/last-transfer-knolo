import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';

if (process.argv.length !== 3) {
  console.error('Usage: node mount.mjs NEW_DIRECTORY');
  process.exit(2);
}
const out = resolve(process.argv[2]);
const root = fileURLToPath(new URL('./proof/',import.meta.url));
const read = (...parts) => JSON.parse(readFileSync(join(root,...parts),'utf8'));
const write = (file, data) => writeFileSync(join(out,file),JSON.stringify(data,null,2) + '\n',{flag:'wx'});
const pins = read('pins.json');
mkdirSync(out,{mode:0o700});
mkdirSync(join(out,'audit'),{mode:0o700});
const mounts = ['old','new'].map(id => {
  const name = id + '.policy.json';
  write(name,read(id,'route.bundle.json').policy);
  return {id, path:join(root,id,'manual.v5'), ...pins[id], policyPath:join(out,name),
    agents:['inspector'],principal:'box:reader'};
});
write('mounts.json',{agentId:'inspector',auditDir:join(out,'audit'),mounts});
console.log(join(out,'mounts.json'));
