const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const esbuild = require(path.join(root, 'posture-engine/node_modules/esbuild'));

// Execute actual component handlers with mocked hooks, storage, and sensor callbacks.
// This is a source-level state probe, not a browser, native-app, or camera test.
function appHarness() {
  const slots = [], store = new Map(), listeners = new Map(), modules = new Map();
  let requests=0;
  let cursor = 0, pending = true, effects = [], tree, Root, command, sensor, published, focusRequests=[], now=100000;
  class Clock extends Date { constructor(...args){super(...(args.length?args:[now]));} static now(){return now;} }
  const tracks = [];
  function getMedia(){const track = {readyState:'live',stop(){this.readyState='ended'},addEventListener(){}};tracks.push(track);requests++;return {getTracks:()=>[track],getVideoTracks:()=>[track]}}
  const storage = {getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k)};
  const react = {
    Fragment: Symbol('Fragment'),
    createElement(type, props, ...children) { return {type, props: {...props, children: children.length === 1 ? children[0] : children}}; },
    useState(initial) {
      const index = cursor++;
      if (!slots[index]) slots[index] = {value: typeof initial === 'function' ? initial() : initial};
      return [slots[index].value, value => { const next = typeof value === 'function' ? value(slots[index].value) : value; if (!Object.is(next, slots[index].value)) { slots[index].value = next; pending = true; } }];
    },
    useRef(initial) { const index = cursor++; if (!slots[index]) slots[index] = {current: initial}; return slots[index]; },
    useEffect(fn, deps) {
      const index = cursor++, previous = slots[index];
      if (!previous || deps === undefined || previous.deps === undefined || deps.some((value, i) => !Object.is(value, previous.deps[i]))) {
        effects.push(() => { previous?.cleanup?.(); slots[index] = {deps, cleanup: fn()}; });
      }
    },
  };
  class Sensor {
    constructor(stream, callbacks) { this.callbacks = callbacks; sensor = this; callbacks.status('ready'); }
    calibrate() { this.callbacks.status('tracking'); return true; }
    close() {}
    emit(value, quality='fresh') { this.callbacks.result(value, quality); }
  }
  const desktop = {
    isPinned: () => Promise.resolve(true), setPinned: value => Promise.resolve(value),
    setCompact() {}, showControls(focus){focusRequests.push(focus)}, publishControls(state) { published = state; }, onSuspended: () => () => {},
    onControlCommand(callback) { command = callback; return () => { if (command === callback) command = null; }; },
  };
  const context = vm.createContext({
    console, Date:Clock, URLSearchParams, location: {search: ''}, localStorage: storage,
    document: {hidden: false, documentElement: {classList: {add() {}}}, getElementById: () => ({}), addEventListener(type, fn) { listeners.set(type, fn); }, removeEventListener(type) { listeners.delete(type); }},
    window: {desktop, addEventListener(type, fn) { listeners.set(type, fn); }, removeEventListener(type) { listeners.delete(type); }, setInterval() {return 1;}, clearInterval() {}, setTimeout() {return 1;}, clearTimeout() {}},
    navigator: {mediaDevices: {getUserMedia: async () => getMedia()}},
  });
  function load(relative) {
    if (modules.has(relative)) return modules.get(relative).exports;
    const module = {exports: {}}; modules.set(relative, module);
    const compiled = esbuild.transformSync(fs.readFileSync(path.join(root, relative), 'utf8'), {loader:'tsx',format:'cjs',target:'es2022',jsx:'transform',jsxFactory:'React.createElement',jsxFragment:'React.Fragment'}).code;
    const requireMock = name => {
      if (name === 'react') return react;
      if (name === 'react-dom/client') return {createRoot: () => ({render(node) {Root = node.type;}})};
      if (name.endsWith('.css')) return {};
      if (name === './art') return {Pet: () => null, Flower: () => null};
      if (name === './sensing') return {SensingController: Sensor};
      if (name === './i18n') return {localize: node => node, translate: text => text};
      if (name === './session-controls') return load('src/session-controls.tsx');
      if (name === './history') return load('src/history.tsx');
      throw Error('Unexpected source import: ' + name);
    };
    vm.runInContext('(function(require,module,exports){' + compiled + '\n})', context)(requireMock, module, module.exports);
    return module.exports;
  }
  load('src/main.tsx');
  function flush() {
    for (let i = 0; i < 50 && pending; i++) { pending = false; cursor = 0; effects = []; tree = Root(); for (const effect of effects) effect(); }
    if (pending) throw Error('Mock render did not settle');
  }
  function nodes(value, predicate, output = []) { if (Array.isArray(value)) value.forEach(v => nodes(v, predicate, output)); else if (value && typeof value === 'object') { if (predicate(value)) output.push(value); nodes(value.props?.children, predicate, output); } return output; }
  function text(value) { return Array.isArray(value) ? value.map(text).join('') : value && typeof value === 'object' ? text(value.props?.children) : typeof value === 'string' ? value : ''; }
  function button(label) { const matches = nodes(tree, node => node.type === 'button' && (node.props['aria-label'] === label || text(node.props.children).replace(/[→↗↙]/g, '').trim() === label)); if (matches.length !== 1) throw Error(`Expected one button ${label}; found ${matches.length}`); return matches[0]; }
  async function click(label) { const result = button(label).props.onClick(); if (result?.then) await result; flush(); }
  function back() { const panel = nodes(tree, node => node.type?.name === 'Panel')[0]; if (!panel) throw Error('No panel'); panel.props.back(); flush(); }
  function send(value) { if (!command) throw Error('No command handler'); command(value); flush(); }
  function entries() { return JSON.parse(store.get('rg-active') || 'null')?.entries || []; }
  flush();
  return {click, back, send, entries, requests:()=>requests, tracks, button, emit(value, quality) { sensor.emit(value,quality); flush(); }, getTree: () => tree, find: predicate => nodes(tree, predicate), focusRequests, durations: (entries,end) => load('src/history.tsx').observationDurations(entries,end), controls: () => published, setTime: value => {now=value;}, text: () => text(tree), archive: () => JSON.parse(store.get('rg-history') || '[]')};
}


const assert=require('node:assert/strict');
(async()=>{
 for(const state of ['centered','camera-off','break']){
  const a=appHarness();await a.click('Continue alone');
  if(state==='centered'){await a.click('Camera & calibration');await a.click('Enable camera');await a.click('Set comfortable reference');await a.click('Done');}
  await a.click('Start session');if(state==='camera-off'){const stage=a.find(n=>n.type==='section'&&n.props.className==='companion-stage')[0];const target={};stage.props.onKeyDown({target,currentTarget:target,key:'Enter',preventDefault(){}});assert.equal(a.focusRequests.at(-1),true);}if(state==='centered')a.emit('centered');if(state==='break')await a.click('Take a break');
  a.setTime(200000);a.send('settings');await a.click('Delete history');await a.click('Delete history');
  let entries=a.entries();assert.equal(entries.length,1);assert.equal(entries[0].state,state);assert.equal(entries[0].at,200000);a.back();a.back();
  if(state==='centered'){const previous=a.controls().state;a.setTime(200300);a.emit('centered','held');assert.equal(a.entries().at(-1).state,'held');assert.equal(a.controls().state,previous);a.setTime(200600);a.emit('centered','fresh');a.setTime(201000);a.emit('left','fresh');a.setTime(201100);a.emit('left','held');a.setTime(201800);a.emit('unavailable','unavailable');a.setTime(202400);a.emit('left','fresh');assert.deepEqual(a.entries().map(e=>e.state),['centered','held','centered','left','held','unavailable','left']);}
  else if(state==='break'){await a.click('Resume work');assert.equal(a.entries().at(-1).state,'break');
    a.back();assert.equal(a.entries().at(-1).state,'break');
    await a.click('Resume work');await a.click('Resume with camera off');assert.equal(a.entries().at(-1).state,'camera-off');
    assert.equal(a.requests(),0);}
  a.send('end');a.setTime(203000);await a.click('End & archive');const archived=a.archive()[0];assert.equal(archived[0].at,200000);assert.equal(archived[0].state,state);assert(!archived.some(e=>e.at<200000));if(state==='centered')assert.deepEqual(Array.from(a.durations(archived,203000)),[300,300,400,100,700,600,600]);
 }
 const a=appHarness();
 await a.click('Continue alone');
 await a.click('Camera & calibration');
 await a.click('Enable camera');await a.click('Set comfortable reference');await a.click('Done');
 await a.click('Start session');a.emit('left');
 await a.click('Take a break');
 assert.equal(a.tracks[0].readyState,'ended');
 assert.equal(a.entries().at(-1).state,'break');
 await a.click('Resume work');await a.click('Recalibrate & resume');
 await Promise.resolve();
 assert.equal(a.button('Use this posture & resume').props.disabled,true);
 await a.click('Set comfortable reference');
 assert.equal(a.button('Use this posture & resume').props.disabled,false);
 a.back();assert.equal(a.tracks[1].readyState,'ended');
 assert.equal(a.entries().at(-1).state,'break');
 await a.click('Recalibrate & resume');await Promise.resolve();
 await a.click('Set comfortable reference');await a.click('Use this posture & resume');a.emit('right');
 assert.equal(a.entries().at(-1).state,'right');
 await a.click('Take a break');await a.click('Resume work');await a.click('Resume with camera off');
 assert.equal(a.requests(),3);assert(a.tracks.every(t=>t.readyState==='ended'));
 assert.equal(a.entries().at(-1).state,'camera-off');
 assert.equal(a.entries().filter(e=>e.kind==='event'&&e.text==='Working').length,2);
 console.log('History, quality transitions, archive, cancelled and confirmed resumes passed.');
})().catch(e=>{console.error(e);process.exitCode=1});
