// What the shared code uses and the Chromium 79-94 engines of older TVs lack.
if (!Object.hasOwn) Object.hasOwn = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
if (!window.structuredClone) window.structuredClone = (value) => JSON.parse(JSON.stringify(value));
if (!Element.prototype.replaceChildren) {
  Element.prototype.replaceChildren = function replaceChildren(...nodes) {
    this.textContent = '';
    this.append(...nodes);
  };
}
