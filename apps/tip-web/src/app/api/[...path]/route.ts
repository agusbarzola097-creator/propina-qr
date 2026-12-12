import { forward } from '@propina/bff-contract';

interface RouteContext {
  params: Promise<{ path: string[] }>;
}

const PUBLIC_PREFIX = 'tip';

function error(status: number, code: string): Response {
  return Response.json({ error: { code, message: code } }, { status });
}

async function relay(request: Request, { params }: RouteContext): Promise<Response> {
  const { path } = await params;
  // This origin only serves the customer page, so only the bff's public routes go through.
  if (path[0] !== PUBLIC_PREFIX) return error(404, 'NOT_FOUND');
  // Read per request: the bff's address is a runtime setting, not a build-time one.
  const baseUrl = process.env.BFF_INTERNAL_URL;
  if (!baseUrl) return error(500, 'INTERNAL_ERROR');
  return forward(request, { baseUrl, segments: path });
}

export { relay as GET, relay as POST };
