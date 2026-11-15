import pkg from '../package.json';

export type AppEnv = 'local' | 'dev' | 'prod';

export const API_URL: string = (
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8787'
).replace(/\/+$/, '');

export const APP_ENV: AppEnv =
  (process.env.NEXT_PUBLIC_APP_ENV as AppEnv | undefined) || 'local';

const APP_VERSION: string = process.env.NEXT_PUBLIC_APP_VERSION || pkg.version;

export function versionLabel(version: string, env: AppEnv): string {
  return env === 'prod' ? `Version ${version}` : `Version ${version} (${env})`;
}

export const APP_VERSION_LABEL: string = versionLabel(APP_VERSION, APP_ENV);
