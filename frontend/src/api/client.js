export class ApiError extends Error {
  constructor(message, status = 0, errors = null) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.errors = errors || null;
  }
}

async function parseBody(response) {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

async function request(path, { method = "GET", body, signal, headers = {} } = {}) {
  const options = { method, credentials: "same-origin", signal, headers: { ...headers } };

  if (body !== undefined) {
    options.headers["Content-Type"] = "application/json";
    options.body = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(path, options);
  } catch (error) {
    if (error && error.name === "AbortError") throw error;
    throw new ApiError("Could not connect to the server. Please check your connection and try again.");
  }

  const data = await parseBody(response);

  if (!response.ok) {
    const message =
      (data && data.message) || `Request failed (${response.status}). Please try again.`;
    throw new ApiError(message, response.status, data && data.errors);
  }

  return data;
}

export const api = {
  get(path, options = {}) {
    return request(path, { ...options, method: "GET" });
  },
  post(path, body, options = {}) {
    return request(path, { ...options, method: "POST", body });
  },
  patch(path, body, options = {}) {
    return request(path, { ...options, method: "PATCH", body });
  },
  delete(path, options = {}) {
    return request(path, { ...options, method: "DELETE" });
  },
};
