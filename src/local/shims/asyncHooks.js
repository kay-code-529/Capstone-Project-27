// Browser stand-in for `node:async_hooks`. The browser backend runs one request
// at a time (see backend.js), so a single current store is enough.
export class AsyncLocalStorage {
  #store = undefined;

  getStore() {
    return this.#store;
  }

  run(store, callback, ...args) {
    const previous = this.#store;
    this.#store = store;
    let result;
    try {
      result = callback(...args);
    } catch (error) {
      this.#store = previous;
      throw error;
    }
    if (result && typeof result.then === 'function') {
      return result.finally(() => {
        this.#store = previous;
      });
    }
    this.#store = previous;
    return result;
  }
}

export default { AsyncLocalStorage };
