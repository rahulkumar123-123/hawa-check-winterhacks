import { defineFunction } from '@aws-amplify/backend';

export const recommend = defineFunction({
  name: 'recommend',
  entry: './handler.ts',
  timeoutSeconds: 15,
  memoryMB: 256,
  runtime: 20,
});
