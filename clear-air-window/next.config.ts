import type { NextConfig } from 'next';
import { existsSync, readFileSync } from 'node:fs';

// The recommend Function URL comes from Amplify's generated outputs.
const outputs = existsSync('./amplify_outputs.json')
  ? JSON.parse(readFileSync('./amplify_outputs.json', 'utf8'))
  : {};

const nextConfig: NextConfig = {
  output: 'export',
  env: {
    NEXT_PUBLIC_RECOMMEND_URL: process.env.NEXT_PUBLIC_RECOMMEND_URL ?? outputs.custom?.recommendUrl ?? '',
  },
};

export default nextConfig;
