import { readdir } from 'node:fs/promises';
import path from 'node:path';

import { prisma } from '@/lib/prisma';

let required: Promise<string[]> | undefined;

// 이 버전의 코드가 기대하는 마이그레이션. 실행 중에는 바뀌지 않으므로 한 번만 읽는다.
function requiredMigrations() {
  required ??= readdir(path.join(process.cwd(), 'prisma', 'migrations'), {
    withFileTypes: true,
  }).then((entries) => entries.filter((e) => e.isDirectory()).map((e) => e.name).sort());
  return required;
}

/**
 * 이 버전에 필요하지만 DB에 아직 적용되지 않은 마이그레이션 이름.
 * DB에 더 새로운 마이그레이션이 있는 것은 괜찮다. 배포하는 동안에는 옛 버전도 함께 돌기 때문이다.
 */
export async function pendingMigrations(): Promise<string[]> {
  const [names, applied] = await Promise.all([
    requiredMigrations(),
    prisma.$queryRaw<{ migration_name: string }[]>`
      SELECT migration_name FROM _prisma_migrations
      WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL`,
  ]);
  const done = new Set(applied.map((row) => row.migration_name));
  return names.filter((name) => !done.has(name));
}
