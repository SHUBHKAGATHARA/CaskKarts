import { type NextRequest, NextResponse } from "next/server";

/**
 * Catch-all proxy: forwards every /api/* request to the NestJS backend.
 * This avoids CORS entirely — the browser only ever talks to Next.js.
 */

const BACKEND = process.env.BACKEND_URL ?? "http://localhost:3000";

// Strip the /api prefix that Next.js routing adds, then forward the rest
async function proxy(req: NextRequest, segments: string[]) {
  const backendPath = segments.join("/");
  const search = req.nextUrl.search ?? "";
  const url = `${BACKEND}/${backendPath}${search}`;

  // Forward all headers EXCEPT the ones Next.js adds that would break the request
  const forwardHeaders = new Headers();
  req.headers.forEach((value, key) => {
    const lower = key.toLowerCase();
    if (lower === "host" || lower === "connection") return;
    forwardHeaders.set(key, value);
  });

  let body: BodyInit | undefined;
  const contentType = req.headers.get("content-type") ?? "";

  if (req.method !== "GET" && req.method !== "HEAD") {
    if (contentType.includes("multipart/form-data")) {
      // For file uploads: pass FormData straight through
      // We must NOT set Content-Type ourselves — the browser sets the boundary
      forwardHeaders.delete("content-type");
      body = await req.blob();
    } else {
      body = await req.text();
    }
  }

  let backendRes: Response;
  try {
    backendRes = await fetch(url, {
      method: req.method,
      headers: forwardHeaders,
      body,
      // @ts-expect-error — Node 18 fetch doesn't have this in types yet
      duplex: "half",
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Backend unreachable";
    return NextResponse.json(
      { success: false, message: `Backend error: ${message}`, data: null },
      { status: 502 }
    );
  }

  // Forward the backend response back to the browser
  const responseHeaders = new Headers();
  backendRes.headers.forEach((value, key) => {
    const lower = key.toLowerCase();
    if (lower === "transfer-encoding" || lower === "connection") return;
    responseHeaders.set(key, value);
  });

  const responseBody = await backendRes.arrayBuffer();
  return new NextResponse(responseBody, {
    status: backendRes.status,
    headers: responseHeaders,
  });
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const { path } = await params;
  return proxy(req, path);
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const { path } = await params;
  return proxy(req, path);
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const { path } = await params;
  return proxy(req, path);
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const { path } = await params;
  return proxy(req, path);
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const { path } = await params;
  return proxy(req, path);
}
