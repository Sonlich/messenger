export function corsOrigin(): string[] | false {
  const raw = process.env.CORS_ORIGIN?.trim();
  return raw ? raw.split(',').map((o) => o.trim()) : false;
}
