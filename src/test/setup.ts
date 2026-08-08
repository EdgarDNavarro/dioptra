import '@testing-library/jest-dom/vitest'

// jsdom does not implement object URLs (and Node's own implementation returns
// unstable 'blob:nodedata:' values). Provide deterministic stubs so tests can
// assert preview/download URLs (configurable so vi.spyOn still works).
let sequence = 0
Object.defineProperty(URL, 'createObjectURL', {
  configurable: true,
  value: () => `blob:test-${++sequence}`,
})
Object.defineProperty(URL, 'revokeObjectURL', {
  configurable: true,
  value: () => {},
})
