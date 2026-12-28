import { NextResponse } from 'next/server';
import { getConfiguredProvidersStatus } from '@/lib/llmRouter';

export async function GET() {
  return NextResponse.json({
    providers: getConfiguredProvidersStatus(),
  });
}

