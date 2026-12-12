declare module "node-cron" {
  export function schedule(cronTime: string, callback: () => void): { stop: () => void };
}
