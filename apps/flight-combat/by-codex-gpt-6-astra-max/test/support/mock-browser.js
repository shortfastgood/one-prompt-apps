// Mock browser APIs for deterministic testing
export class MockCanvas {
  constructor() {
    this.width = 800;
    this.height = 600;
    this.clientWidth = 800;
    this.clientHeight = 600;
    this.context2d = new MockCanvasContext();
    this.webgl2 = new MockWebGLContext();
  }

  getContext(type) {
    if (type === '2d') return this.context2d;
    if (type === 'webgl2') return this.webgl2;
    return null;
  }

  getBoundingClientRect() {
    return { left: 0, top: 0, width: this.clientWidth, height: this.clientHeight };
  }

  setPointerCapture() {}
  releasePointerCapture() {}
}

export class MockCanvasContext {
  constructor() {
    this.calls = [];
    this.transform = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
    this.font = '10px monospace';
    this.textAlign = 'left';
    this.fillStyle = '#000';
    this.strokeStyle = '#000';
    this.lineWidth = 1;
  }

  clearRect(x, y, w, h) { this.calls.push({ method: 'clearRect', args: [x, y, w, h] }); }
  fillRect(x, y, w, h) { this.calls.push({ method: 'fillRect', args: [x, y, w, h] }); }
  beginPath() { this.calls.push({ method: 'beginPath', args: [] }); }
  closePath() { this.calls.push({ method: 'closePath', args: [] }); }
  moveTo(x, y) { this.calls.push({ method: 'moveTo', args: [x, y] }); }
  lineTo(x, y) { this.calls.push({ method: 'lineTo', args: [x, y] }); }
  arc(x, y, r, s, e) { this.calls.push({ method: 'arc', args: [x, y, r, s, e] }); }
  fill() { this.calls.push({ method: 'fill', args: [] }); }
  stroke() { this.calls.push({ method: 'stroke', args: [] }); }
  fillText(text, x, y) { this.calls.push({ method: 'fillText', args: [text, x, y] }); }
  setTransform(a, b, c, d, e, f) { this.transform = { a, b, c, d, e, f }; this.calls.push({ method: 'setTransform', args: [a, b, c, d, e, f] }); }
  save() { this.calls.push({ method: 'save', args: [] }); }
  restore() { this.calls.push({ method: 'restore', args: [] }); }
  translate(x, y) { this.calls.push({ method: 'translate', args: [x, y] }); }
  rotate(angle) { this.calls.push({ method: 'rotate', args: [angle] }); }
  setLineDash(segments) { this.calls.push({ method: 'setLineDash', args: [segments] }); }
}

export class MockWebGLContext {
  constructor() {
    this.DEPTH_TEST = 2929;
    this.BLEND = 3042;
    this.SRC_ALPHA = 770;
    this.ONE_MINUS_SRC_ALPHA = 771;
    this.TRIANGLES = 4;
    this.UNSIGNED_INT = 5;
    this.STATIC_DRAW = 35044;
    this.ARRAY_BUFFER = 34962;
    this.ELEMENT_ARRAY_BUFFER = 34963;
    this.FLOAT = 5;
    this.COLOR_BUFFER_BIT = 16384;
    this.DEPTH_BUFFER_BIT = 256;

    this.state = {};
    this.vertices = [];
    this.indices = [];
    this.uniforms = {};
    this.programs = [];
    this.buffers = [];
    this.vaos = [];
  }

  enable(cap) { this.state[cap] = true; }
  disable(cap) { this.state[cap] = false; }
  depthMask(flag) { this.state.DEPTH_MASK = flag; }
  blendFunc(src, dst) { this.state.BLEND_FUNC = [src, dst]; }

  createShader(type) { return { type }; }
  shaderSource(shader, source) { shader.source = source; }
  compileShader(shader) { shader.compiled = true; }
  getShaderParameter(shader, param) { return true; }
  getShaderInfoLog(shader) { return ''; }
  deleteShader(shader) { return true; }

  createProgram() { return { id: this.programs.length }; }
  attachShader(program, shader) { program.shaders = program.shaders || []; program.shaders.push(shader); }
  linkProgram(program) { program.linked = true; }
  getProgramParameter(program, param) { return true; }
  getProgramInfoLog(program) { return ''; }
  deleteProgram(program) { return true; }

  getUniformLocation(program, name) { return { program, name }; }
  getAttribLocation(program, name) { return 0; }

  createVertexArray() { return { id: this.vaos.length }; }
  bindVertexArray(vao) { this.state.currentVAO = vao; }
  deleteVertexArray(vao) { return true; }

  createBuffer() { return { id: this.buffers.length }; }
  bindBuffer(target, buffer) { this.state[`buffer_${target}`] = buffer; }
  bufferData(target, data, usage) { this.vertices.push({ target, data, usage }); }
  deleteBuffer(buffer) { return true; }

  enableVertexAttribArray(index) { this.state.attributes = this.state.attributes || {}; this.state.attributes[index] = true; }
  vertexAttribPointer(index, size, type, normalized, stride, offset) { this.state.attributes = this.state.attributes || {}; this.state.attributes[index] = { size, type, normalized, stride, offset }; }

  useProgram(program) { this.state.currentProgram = program; }
  drawArrays(mode, first, count) { this.calls = this.calls || []; this.calls.push({ method: 'drawArrays', args: [mode, first, count] }); }
  drawElements(mode, count, type, offset) { this.calls = this.calls || []; this.calls.push({ method: 'drawElements', args: [mode, count, type, offset] }); }

  viewport(x, y, w, h) { this.state.viewport = [x, y, w, h]; }
  clearColor(r, g, b, a) { this.state.clearColor = [r, g, b, a]; }
  clear(mask) { this.state.cleared = mask; }

  uniformMatrix4fv(location, transpose, value) { this.uniforms[location.name] = { type: 'mat4', value: Array.from(value) }; }
  uniform3fv(location, value) { this.uniforms[location.name] = { type: 'vec3', value: Array.from(value) }; }
  uniform1f(location, value) { this.uniforms[location.name] = { type: 'float', value }; }
  uniform1i(location, value) { this.uniforms[location.name] = { type: 'int', value }; }
  uniform2f(location, value) { this.uniforms[location.name] = { type: 'vec2', value: Array.from(value) }; }
}

export class MockWindow {
  constructor() {
    this.listeners = {};
    this.pixelRatio = 1;
  }

  addEventListener(type, handler) {
    this.listeners[type] = this.listeners[type] || [];
    this.listeners[type].push(handler);
  }

  removeEventListener(type, handler) {
    if (this.listeners[type]) {
      const index = this.listeners[type].indexOf(handler);
      if (index > -1) this.listeners[type].splice(index, 1);
    }
  }

  dispatchEvent(event) {
    const handlers = this.listeners[event.type] || [];
    for (const handler of handlers) handler(event);
  }

  requestAnimationFrame(callback) {
    return setTimeout(callback, 16);
  }

  cancelAnimationFrame(id) {
    clearTimeout(id);
  }
}

export class MockDocument {
  constructor() {
    this.elements = {};
    this.listeners = {};
    this.hidden = false;
  }

  getElementById(id) {
    return this.elements[id] || null;
  }

  querySelector(selector) {
    return { tagName: selector.toUpperCase() };
  }

  querySelectorAll(selector) {
    return [];
  }

  addEventListener(type, handler) {
    this.listeners[type] = this.listeners[type] || [];
    this.listeners[type].push(handler);
  }

  removeEventListener(type, handler) {
    if (this.listeners[type]) {
      const index = this.listeners[type].indexOf(handler);
      if (index > -1) this.listeners[type].splice(index, 1);
    }
  }

  createElement(tag) {
    return { tagName: tag.toUpperCase(), style: {}, attributes: {}, children: [] };
  }
}

export class MockElement {
  constructor(id) {
    this.id = id;
    this.tagName = 'DIV';
    this.style = {};
    this.listeners = {};
    this.children = [];
    this.attributes = {};
    this.hidden = false;
    this.disabled = false;
    this.textContent = '';
    this.innerHTML = '';
    this.value = '';
    this.open = false;
  }

  addEventListener(type, handler) {
    this.listeners[type] = this.listeners[type] || [];
    this.listeners[type].push(handler);
  }

  removeEventListener(type, handler) {
    if (this.listeners[type]) {
      const index = this.listeners[type].indexOf(handler);
      if (index > -1) this.listeners[type].splice(index, 1);
    }
  }

  setAttribute(name, value) { this.attributes[name] = value; }
  getAttribute(name) { return this.attributes[name]; }
  focus() { this.focused = true; }
  blur() { this.focused = false; }
  click() { this.dispatchEvent({ type: 'click' }); }
  dispatchEvent(event) {
    const handlers = this.listeners[event.type] || [];
    for (const handler of handlers) handler(event);
  }

  append(child) { this.children.push(child); }
  replaceChildren() { this.children = []; }
  querySelectorAll(selector) { return this.children.filter(c => c.tagName === selector); }
  getBoundingClientRect() { return { left: 0, top: 0, width: 100, height: 100 }; }
  setPointerCapture() {}
  releasePointerCapture() {}

  showModal() { this.open = true; }
  close() { this.open = false; }
}

export class MockDialog extends MockElement {
  constructor(id) {
    super(id);
    this.tagName = 'DIALOG';
    this.open = false;
  }

  showModal() { this.open = true; }
  close() { this.open = false; }
}

export function installMocks() {
  const canvas = new MockCanvas();
  const win = new MockWindow();
  const doc = new MockDocument();
  const body = new MockElement('body');
  body.classList = {
    _classes: new Set(),
    add(...cols) { cols.forEach(c => this._classes.add(c)); },
    remove(...cols) { cols.forEach(c => this._classes.delete(c)); },
    has(col) { return this._classes.has(col); },
    toggle(col) { if (this._classes.has(col)) this._classes.delete(col); else this._classes.add(col); },
    toString() { return Array.from(this._classes).join(' '); }
  };

  const listeners = { window: {}, document: {} };
  win.addEventListener = (type, fn) => { listeners.window[type] = listeners.window[type] || []; listeners.window[type].push(fn); };
  win.removeEventListener = (type, fn) => { if (listeners.window[type]) listeners.window[type] = listeners.window[type].filter(h => h !== fn); };

  doc.addEventListener = (type, fn) => { listeners.document[type] = listeners.document[type] || []; listeners.document[type].push(fn); };
  doc.removeEventListener = (type, fn) => { if (listeners.document[type]) listeners.document[type] = listeners.document[type].filter(h => h !== fn); };

  doc.body = body;
  doc.hidden = false;

  Object.defineProperty(doc, 'activeElement', {
    get() { return body.contains(doc._activeElement) ? doc._activeElement : (body._activeElement = null); },
    configurable: true
  });

  return { canvas, win, doc, body, listeners };
}

export function mockRaf(timestamps) {
  const callbacks = [];
  let raf = id => {
    const cb = callbacks.find(c => c.id === id);
    if (cb) {
      callbacks.splice(callbacks.indexOf(cb), 1);
      cb.timer = setTimeout(() => cb.callback(timestamps.shift() || 0), 4);
    }
  };

  const cancel = id => {
    const cb = callbacks.find(c => c.id === id);
    if (cb) {
      clearTimeout(cb.timer);
      callbacks.splice(callbacks.indexOf(cb), 1);
    }
  };

  const origRaf = requestAnimationFrame;
  const origCancel = cancelAnimationFrame;

  requestAnimationFrame = fn => {
    const id = callbacks.length;
    const clear = () => {
      callbacks.splice(id, 1);
      origCancel.call(window, clear);
    };
    callbacks.push({ id, timer: setTimeout(() => { if (callbacks[id]) callbacks[id].callback(performance.now()); }, 50), clear });
    return id;
  };

  cancelAnimationFrame = id => {
    const cb = callbacks[id];
    if (cb) {
      cb._timeout && clearTimeout(cb._timeout);
      origCancel.call(window, cb._timeout);
    }
  };

  return {
    requestAnimationFrame: requestAnimationFrame,
    cancelAnimationFrame: cancelAnimationFrame,
    callbacks
  };
}