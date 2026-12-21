import "@testing-library/jest-dom/vitest";

// jsdom does not implement matchMedia; components use it for theme detection.
const matchMedia = (query: string): MediaQueryList =>
  ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  }) as MediaQueryList;

Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: matchMedia,
});

// jsdom does not implement scrollIntoView; used by select/autocomplete UIs.
Element.prototype.scrollIntoView = () => {};

// jsdom does not implement ResizeObserver; used by a few responsive layouts.
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}

if (!("ResizeObserver" in globalThis)) {
  Object.defineProperty(globalThis, "ResizeObserver", {
    writable: true,
    value: ResizeObserverStub,
  });
}
