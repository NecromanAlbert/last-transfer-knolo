import { readFileSync } from 'node:fs';
import { compare } from './lib/audit.mjs';

const args = process.argv.slice(2);
if (args.length !== 3) {
  console.error('Usage: node compare.mjs OLD.json NEW.json CONTRACT.json');
  process.exitCode = 2;
} else {
  try {
    const report = compare(...args.map(path => JSON.parse(readFileSync(path, 'utf8'))));
    console.log(JSON.stringify(report,null,2));
    if (report.summary.stranded > 0) process.exitCode = 1;
  } catch (error) {
    console.error(error.message);
    process.exitCode = 2;
  }
}
