// Jest mock for @dicebear/core.
// The real package is ESM-only and has export-linking issues under Jest's VM
// module loader. This mock satisfies the controller's needs: an Avatar class
// whose toString() returns a deterministic SVG fragment based on the seed.
class Avatar {
  constructor(style, options) {
    this.style = style;
    this.options = options || {};
  }
  toString() {
    const seed = (this.options.seed || 'default').replace(/[^a-zA-Z0-9_-]/g, '');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="256" height="256" data-seed="${seed}"><rect width="256" height="256" fill="#e0e7ff"/><circle cx="128" cy="100" r="48" fill="#4a6cf7"/><text x="128" y="220" text-anchor="middle" font-family="sans-serif" font-size="20" fill="#1a1a2e">${seed}</text></svg>`;
  }
}
module.exports = { Avatar };