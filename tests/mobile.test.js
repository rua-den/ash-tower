import test from 'node:test'
import assert from 'node:assert/strict'
import { bindControls } from '../src/input/controls.js'
import { route } from '../src/world/route.js'
import { supplyCache, heal, restoreCaches } from '../src/world/cache.js'
import { Scene } from '../vendor/three/three.js'
test('Opening is local to a zone, saved once, never refills loaded rounds',()=>{
  let save
  const storage={getItem:()=>save,setItem:(_,s)=>save=s}
  const r=route(storage), hero={hp:91,p:{x:0,z:-9}}
  const box=supplyCache(new Scene(),r,hero,()=>0)
  Object.assign(r.state.stock,{mag:4,reserve:1,mana:1,arrows:1})
  assert.equal(box.open(),true)
  assert.equal(box.open(),false)
  const s=route(storage).state
  assert.deepEqual(s.stock,{mag:4,reserve:90,mana:100,arrows:18})
  assert.deepEqual(s.opened,[0])
  assert.equal(s.kits,1)
  assert.equal(heal(s,{hp:100}),false)
  assert.equal(heal(s,hero),true)
  assert.equal(hero.hp,100)
  assert.equal(s.kits,0)
  assert.equal(heal(s,{hp:50}),false)
  assert.deepEqual(restoreCaches({opened:[1,1,-2,50],kits:-3}),{opened:[1],kits:0})
})
test('All ten stage entrances can reach their own supply chest',()=>{
  const r=route(), hero={p:{x:0,z:0}}
  let id=1
  const chest=supplyCache(new Scene(),r,hero,()=>id)
  for(;id<=10;id++){
    hero.p.z=240*id+12
    assert.equal(chest.open(),false)
    hero.p.z=240*id+3
    assert.equal(chest.open(),true)
    assert.equal(chest.open(),false)
  }
  assert.equal(r.state.kits,10)
})
test('Only firing finger can end auto-fire. Pause clears input',()=>{
  const events={},nodes={}
  globalThis.window={addEventListener(k,fn){events[k]=fn}}
  globalThis.document={addEventListener(){}}
  const $=id=>nodes[id]??={setPointerCapture(){},style:{}}
  const c=bindControls({canvas:{},$,keys:{},action(){}})
  for(const release of [events.pointerup,events.pointercancel,$('#hit').onlostpointercapture]){
    $('#hit').onpointerdown({pointerId:0})
    release({pointerId:2,button:0})
    assert.equal(c.firing,true)
    release({pointerId:0,button:0})
    assert.equal(c.firing,false)
  }
  $('#hit').onpointerdown({pointerId:1})
  c.reset()
  assert.equal(c.firing,false)
})
test('Mobile draw budget stays under 720k physical pixels',async()=>{
  const {pixelRatio}=await import('../src/render/mobile.js')
  for(const [w,h] of [[360,740],[915,412],[1280,720]])
    assert.ok(w*h*pixelRatio(w,h,3,true)**2 <= 720001)
})
