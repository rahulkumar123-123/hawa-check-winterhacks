// Builds public/dev-mock.json from the recorded replay fixture so the UI can
// be previewed locally without the deployed API.
import { readFileSync, writeFileSync } from 'node:fs';
import { buildResponse } from '../amplify/functions/shared/response';

const f = JSON.parse(readFileSync('fixtures/smog-day.json', 'utf8'));
writeFileSync('public/dev-mock.json', JSON.stringify(buildResponse(f, new Date(f.fetchedAt), { mode: 'replay', note: f.note })));
console.log('wrote public/dev-mock.json from fixtures/smog-day.json');
