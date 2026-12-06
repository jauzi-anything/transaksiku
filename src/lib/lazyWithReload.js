import { lazy } from 'react';

const FLAG = 'transaksiku:chunk-reload';

/**
 * React.lazy that recovers from stale chunks. After a new deploy (or a Vite
 * dependency re-optimisation in dev) an open tab may request a chunk file that
 * no longer exists. The first failure reloads the page once to pick up the new
 * index.html; a second failure is rethrown to the error boundary.
 */
const lazyWithReload = (factory) =>
  lazy(async () => {
    try {
      const module = await factory();
      window.sessionStorage.removeItem(FLAG);
      return module;
    } catch (error) {
      if (!window.sessionStorage.getItem(FLAG)) {
        window.sessionStorage.setItem(FLAG, '1');
        window.location.reload();
        return new Promise(() => {});
      }
      throw error;
    }
  });

export default lazyWithReload;
