export function shouldSeedOnStartup(): boolean {
  const raw = process.env.SEED_ON_STARTUP;
  if (raw === undefined || raw === '') {
    return process.env.NODE_ENV !== 'test';
  }
  return raw === 'true' || raw === '1';
}

export function getPort(): number {
  const raw = process.env.PORT;
  if (raw === undefined || raw === '') {
    return 3000;
  }

  const port = Number.parseInt(raw, 10);
  if (Number.isNaN(port) || port < 1 || port > 65535) {
    throw new Error(`Invalid PORT: ${raw}`);
  }

  return port;
}
