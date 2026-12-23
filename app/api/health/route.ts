import { NextResponse } from 'next/server';
import { pendingMigrations } from '@/lib/migrations';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    // DB 연결과 함께, 이 버전에 필요한 마이그레이션이 모두 적용됐는지 확인한다.
    // 하나라도 빠졌으면 503을 줘서 배포 프로그램이 이 버전으로 요청을 넘기지 않게 한다.
    const pending = await pendingMigrations();
    if (pending.length > 0) {
      console.error('적용되지 않은 마이그레이션:', pending.join(', '));
      return NextResponse.json(
        {
          status: 'error',
          timestamp: new Date().toISOString(),
          service: 'gallery',
          database: 'migration-required',
          pending,
        },
        { status: 503 }
      );
    }

    return NextResponse.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      service: 'gallery',
      database: 'connected',
    });
  } catch (error) {
    console.error('Health check failed:', error);

    return NextResponse.json(
      {
        status: 'error',
        timestamp: new Date().toISOString(),
        service: 'gallery',
        database: 'disconnected',
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 503 }
    );
  }
}
