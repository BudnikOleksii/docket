import type { ObjectValuesUnion } from '@docket/core/src/primitives/utility-types/object-values-union';

export const RISKY_KIND = {
  AgentRules: 'AGENT_RULES',
  DatabaseMigration: 'DATABASE_MIGRATION',
} as const;

export type RiskyKind = ObjectValuesUnion<typeof RISKY_KIND>;
