import { forward } from '@propina/bff-contract';

type RouteContext = { params: Promise<{ path: string[] }> };

async function relay(request: Request, { params }: RouteContext): Promise<Response> {
  const baseUrl = process.env.BFF_INTERNAL_URL;
  if (!baseUrl) {
    return Response.json(
      { error: { code: 'INTERNAL_ERROR', message: 'BFF_INTERNAL_URL is not set' } },
      { status: 500 },
    );
  }
  const { path } = await params;
  return forward(request, { baseUrl, segments: path });
}

export const GET = relay;
export const POST = relay;
export const PATCH = relay;
export const PUT = relay;
export const DELETE = relay;
