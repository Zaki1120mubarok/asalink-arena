function getApiBaseUrl() {
  const configuredUrl = import.meta.env.VITE_API_URL;
  if (configuredUrl) return configuredUrl.replace(/\/$/, "");
  return `${window.location.protocol}//${window.location.hostname}:3000/api`;
}

export async function gameApi(path, options = {}) {
  const headers = new Headers(options.headers || {});
  try {
    const storedAuth = JSON.parse(
      sessionStorage.getItem("asalink_arena_auth") ?? "null"
    );
    if (storedAuth?.token) {
      headers.set("Authorization", `Bearer ${storedAuth.token}`);
    }
  } catch {
    // Unauthenticated requests, such as login, do not have a stored token.
  }

  let body = options.body;
  if (body !== undefined) {
    headers.set("Content-Type", "application/json");
    body = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(`${getApiBaseUrl()}${path}`, {
      ...options,
      headers,
      body,
    });
  } catch {
    throw new Error(
      `Server API tidak dapat dihubungi di ${getApiBaseUrl()}. Jalankan backend dengan "cd backend; npm run dev".`
    );
  }
  const payload = await response.json();
  if (!response.ok) {
    throw new Error(payload.pesan || "Permintaan game gagal");
  }
  return payload.data;
}
