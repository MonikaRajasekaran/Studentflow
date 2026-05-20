/**
 * Production-safe logging utility
 * Logs are only shown in development mode
 */

const isDev = process.env.NEXT_PUBLIC_APP_ENV === 'development';
const debug = process.env.NEXT_PUBLIC_ENABLE_DEBUG_LOGS === 'true';

export const debugLog = {
  info: (label, data) => isDev && debug && console.info(`[${label}]`, data),
  error: (label, error) => isDev && console.error(`[${label}]`, error),
  warn: (label, msg) => isDev && debug && console.warn(`[${label}]`, msg),
  perf: (label, duration) => isDev && debug && console.log(`[PERF: ${label}] ${duration.toFixed(2)}ms`),
  
  async measureAsync(label, fn) {
    const start = performance.now();
    try {
      const res = await fn();
      this.perf(label, performance.now() - start);
      return res;
    } catch (err) {
      this.error(label, err);
      throw err;
    }
  }
};

export default debugLog;
