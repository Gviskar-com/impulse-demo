// Run: node demo/impulse-demo/check.cjs (no dependencies, browser or live data).
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const source = fs.readFileSync(path.join(__dirname, 'app.js'), 'utf8');
const elements = new Map();
function el(selector) {
  if (!elements.has(selector)) elements.set(selector, {dataset:{},style:{setProperty(){}},classList:{add(){},remove(){},toggle(){}},setAttribute(){},addEventListener(){},querySelector(){return null;},querySelectorAll(){return [];}});
  return elements.get(selector);
}
const kiosk = el('#kiosk');
const sandbox = {document:{querySelector:el,querySelectorAll(selector){return selector === '[data-theme]' ? [kiosk] : [];}},localStorage:{getItem(){return null;},setItem(){}},window:{addEventListener(){}},setInterval(){},setTimeout(){},clearTimeout(){},console};
vm.createContext(sandbox);
vm.runInContext(source,sandbox);
// Regression: theme bindings must not attach an onclick handler to the kiosk.
assert.equal(kiosk.onclick,undefined,'Clicks in the kiosk must not trigger the admin theme handler');
assert.equal(vm.runInContext("safeImage('javascript:alert(1)')",sandbox),'');
assert.equal(vm.runInContext("safeImage('https://untrusted.example/pixel.png')",sandbox),'');
assert.equal(vm.runInContext("safeImage('data:image/svg+xml;base64,abc')",sandbox),'');
assert.equal(vm.runInContext("safeImage('assets/museum.svg')",sandbox),'assets/museum.svg');
vm.runInContext("data.pages.push({id:'child',parent:'about',visible:true,published:true})",sandbox);
assert.equal(vm.runInContext("pageAvailable(data.pages.find(p=>p.id==='child'))",sandbox),true);
vm.runInContext("data.pages.find(p=>p.id==='about').visible=false",sandbox);
assert.equal(vm.runInContext("pageAvailable(data.pages.find(p=>p.id==='child'))",sandbox),false,'Hidden parent must hide nested content');
assert.equal(vm.runInContext("isDescendant('child','about')",sandbox),true);
for (const file of ['index.html','style.css','app.js','assets/museum.svg','assets/collection.svg','assets/city.svg','assets/golos-cyrillic.woff2','assets/golos-latin.woff2','assets/cormorant-cyrillic.woff2','assets/cormorant-latin.woff2']) assert.ok(fs.statSync(path.join(__dirname,file)).size>0,file);
console.log('PASS: kiosk click isolation, image allowlist, nested visibility, bundled assets');
// Prove that the regression check detects the old global theme binding.
const broken={...sandbox,document:{...sandbox.document}};
kiosk.onclick=undefined;
kiosk.dataset={};
vm.createContext(broken);
vm.runInContext(source.replace("querySelectorAll('#adminContent [data-theme]')","querySelectorAll('[data-theme]')"),broken);
assert.equal(typeof kiosk.onclick,'function','Former defect must attach the bad handler');
console.log('PASS: regression check detects the previous kiosk navigation defect');
