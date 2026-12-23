const SENSITIVE_KEY = /secret|token|authorization|password|cookie/i;

// Returns a copy of `value` with sensitive fields masked, so secrets never reach logs.
export function redact(value, depth = 0) {
  if (value === null || typeof value !== 'object' || depth > 6) return value;
  if (Array.isArray(value)) return value.map((v) => redact(v, depth + 1));
  const out = {};
  for (const [key, val] of Object.entries(value)) {
    out[key] = SENSITIVE_KEY.test(key) ? '[REDACTED]' : redact(val, depth + 1);
  }
  return out;
}

function write(level, message, meta) {
  const line = { time: new Date().toISOString(), level, message };
  if (meta !== undefined) line.meta = redact(meta);
  const text = JSON.stringify(line);
  if (level === 'error') console.error(text);
  else console.log(text);
}

export const logger = {
  info: (message, meta) => write('info', message, meta),
  warn: (message, meta) => write('warn', message, meta),
  error: (message, meta) => write('error', message, meta),
};
