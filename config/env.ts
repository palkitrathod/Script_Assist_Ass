import path from 'node:path';
import dotenv from 'dotenv';

// Variables already present in the environment (CI) win over .env.
dotenv.config({ path: path.resolve(__dirname, '..', '.env'), quiet: true });

export function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(
      `Missing environment variable ${name}. Copy .env.example to .env or export it.`,
    );
  }
  return value;
}
