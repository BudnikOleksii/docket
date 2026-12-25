import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { z } from 'zod';

const REPOSITORY_ROOT = resolve(process.cwd(), '../..');
const LIVE_PROFILE = 'live';
const NODE_IMAGE_PATTERN = /^FROM node:(?<version>[\d.]+)/gmu;

const textListSchema = z.array(z.string()).default([]);
const serviceSchema = z.object({
  profiles: textListSchema,
  ports: textListSchema,
  environment: z.record(z.string(), z.string()).default({}),
  network_mode: z.string().optional(),
});
const composeSchema = z.object({ services: z.record(z.string(), serviceSchema) });

const readRootFile = (path: string): string => readFileSync(resolve(REPOSITORY_ROOT, path), 'utf8');

const { services } = composeSchema.parse(parse(readRootFile('docker/docker-compose.yml')));

describe('docker-compose.yml', () => {
  it('publishes only the live API of the live services, on the loopback', () => {
    const liveEntryList = Object.entries(services)
      .filter(([, { profiles }]) => profiles.includes(LIVE_PROFILE))
      .map(([name, { ports, network_mode: networkMode }]) => ({ name, ports, networkMode }));

    expect(liveEntryList).toEqual([
      { name: 'live-postgres', ports: [], networkMode: undefined },
      { name: 'live', ports: ['127.0.0.1:4100:4100'], networkMode: undefined },
    ]);
  });

  it('publishes every port on the loopback', () => {
    const portList = Object.values(services).flatMap(({ ports }) => ports);

    expect(portList.filter((port) => !port.startsWith('127.0.0.1:'))).toEqual([]);
  });

  it('starts only the development database without the profile', () => {
    const defaultEntryList = Object.entries(services).filter(
      ([, { profiles }]) => profiles.length === 0,
    );

    expect(defaultEntryList.map(([name]) => name)).toEqual(['postgres']);
  });

  it('has no token in the file', () => {
    expect(Object.keys(services['live']?.environment ?? {}).toSorted()).toEqual([
      'DATABASE_URL',
      'DOCKET_GITHUB',
      'DOCKET_LISTEN_HOST',
    ]);
  });
});

describe('Dockerfile', () => {
  it('has the version of Node of .nvmrc in every stage', () => {
    const versionList = [...readRootFile('docker/Dockerfile').matchAll(NODE_IMAGE_PATTERN)].map(
      (match) => match.groups?.['version'],
    );

    expect(new Set(versionList)).toEqual(new Set([readRootFile('.nvmrc').trim()]));
  });
});
