import { NextRequest, NextResponse } from "next/server";

const PYTHON_URL = "http://127.0.0.1:8001";

export async function GET(request: NextRequest) {
  const url = request.nextUrl.searchParams.get("url");
  const format = request.nextUrl.searchParams.get("format") || "bestvideo+bestaudio/best";

  if (!url) {
    return NextResponse.json({ error: "Missing url parameter" }, { status: 400 });
  }

  const auth = request.headers.get("Authorization");
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const pythonRes = await fetch(
      `${PYTHON_URL}/api/info?url=${encodeURIComponent(url)}&format=${encodeURIComponent(format)}`,
      { headers: { Authorization: auth } }
    );

    if (pythonRes.status === 401) {
      return NextResponse.json({ error: "Invalid token" }, { status: 401 });
    }

    if (!pythonRes.ok) {
      return NextResponse.json({ error: await pythonRes.text() }, { status: pythonRes.status });
    }

    const data = await pythonRes.json();
    return NextResponse.json(data);
  } catch {
    return NextResponse.json(
      { error: "Python API not running. Start it with: uvicorn api.index:app --port 8001" },
      { status: 503 }
    );
  }
}
