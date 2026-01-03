import '@testing-library/jest-dom';
import { mockAnimationsApi } from 'jsdom-testing-mocks';

// Mock Web Animations API for HeadlessUI
mockAnimationsApi();

// Mock CSSTransition for HeadlessUI Dialog/Transition components
// This prevents "ReferenceError: CSSTransition is not defined" in tests
class MockCSSTransition {
  constructor() {}
  run() {}
}
(globalThis as unknown as { CSSTransition: typeof MockCSSTransition }).CSSTransition = MockCSSTransition;

// Mock matchMedia for react-hot-toast
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  }),
});
