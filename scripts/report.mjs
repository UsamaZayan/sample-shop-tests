// Tests both versions of the shop, then writes the client report.
import { rm } from 'node:fs/promises';
import { runTests } from './run-tests.mjs';
import { writeReport } from './write-report.mjs';

// Without this, a run that couldn't start would leave the last results in place.
await rm(new URL('../results/', import.meta.url), { recursive: true, force: true });

console.log('Testing version 1.0. Failures are expected here: this version has the planted bugs.');
runTests('1.0');

console.log('Testing version 1.1. Everything should pass.');
runTests('1.1');

await writeReport();
