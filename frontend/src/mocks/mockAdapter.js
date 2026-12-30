import axios from 'axios';
import { handlers } from './handlers';
import { getUser } from '../lib/session';

export class MockHttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// Turn '/posts/:id/like' into a regular expression once, at start-up
const routes = handlers.map((h) => {
  const keys = [];
  const source = h.path.replace(/:[A-Za-z_]+/g, (m) => {
    keys.push(m.slice(1));
    return '([^/]+)';
  });
  return { ...h, keys, regex: new RegExp(`^${source}$`) };
});

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function parseBody(data) {
  if (typeof data !== 'string') return data; // FormData or nothing
  try {
    return JSON.parse(data);
  } catch {
    return data;
  }
}

// An axios "adapter" is the function that actually sends a request.
// This one answers from handlers.js when a route matches, otherwise it sends the real request.
export async function mockAdapter(config) {
  const method = (config.method || 'get').toUpperCase();
  const [path, queryString = ''] = (config.url || '').split('?');

  let match = null;
  const route = routes.find((r) => {
    if (r.method !== method) return false;
    match = r.regex.exec(path);
    return match !== null;
  });

  if (!route) {
    const realAdapter = axios.getAdapter(axios.defaults.adapter);
    return realAdapter(config);
  }

  const params = {};
  route.keys.forEach((key, i) => {
    params[key] = decodeURIComponent(match[i + 1]);
  });
  const query = { ...Object.fromEntries(new URLSearchParams(queryString)), ...(config.params || {}) };

  console.info(`[demo data] ${method} ${path}`);
  await sleep(150 + Math.random() * 250); // feel like a real network

  try {
    const data = await route.handler({ params, query, body: parseBody(config.data), user: getUser() });
    return { data, status: 200, statusText: 'OK', headers: {}, config, request: {} };
  } catch (err) {
    const status = err instanceof MockHttpError ? err.status : 500;
    const response = { data: { error: err.message }, status, statusText: String(status), headers: {}, config, request: {} };
    throw new axios.AxiosError(err.message, 'ERR_BAD_REQUEST', config, {}, response);
  }
}
