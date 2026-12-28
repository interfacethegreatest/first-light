import { afterEach, expect, it, vi } from 'vitest'
import { mountFeather, refract } from '../src/landing/feather'

afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); document.body.replaceChildren() })

it('refracts a bounded ellipse without modifying the cached Feather frame', () => {
  const pixels = Uint32Array.from({length: 200 * 100}, (_, i) => i)
  const result = pixels.slice()
  refract({ pixels, width: 200, height: 100 }, result, {x: 100, y: 50, start: 0}, .2, 1)
  expect(result.some((v,i) => v !== i)).toBe(true)
  expect(pixels.every((v,i) => i === v)).toBe(true)
  expect(result.every((v,i) => v === i || (v < pixels.length && Math.abs(i%200-100)<72 && Math.abs(Math.floor(i/200)-50)<35))).toBe(true)
})

it('ignores controls, vertical touch, pinch and pause, and sleeps between bursts', () => {
  document.body.innerHTML = '<button id="tide"><img><canvas></canvas></button><a>Enter</a>'
  document.body.insertAdjacentHTML('beforeend', '<canvas id="solar-canvas"></canvas><footer><a>Feather</a></footer>')
  const solar = document.querySelector('#solar-canvas')!
  const tide = document.querySelector('button')!
  Object.defineProperties(tide, {clientWidth:{value:200}, clientHeight:{value:100}})
  Object.defineProperties(tide.querySelector('img'), {naturalWidth:{value:200},naturalHeight:{value:100}})
  vi.spyOn(tide,'getBoundingClientRect').mockReturnValue(new DOMRect(0,0,200,100))
  const putImageData = vi.fn()
  const make = () => ({ data:new Uint8ClampedArray(80000) })
  vi.spyOn(HTMLCanvasElement.prototype,'getContext').mockReturnValue({drawImage:vi.fn(),getImageData:make,createImageData:make,putImageData} as unknown as CanvasRenderingContext2D)
  let seen: (visible: boolean) => void
  vi.stubGlobal('IntersectionObserver',class {
    constructor(cb: Function) {seen = isIntersecting => cb([{isIntersecting}])}
    observe(){seen(true)}
    disconnect(){}
  })
  vi.stubGlobal('ResizeObserver',class {observe(){} disconnect(){}})
  const frames = new Map<number,FrameRequestCallback>()
  vi.stubGlobal('requestAnimationFrame',(f:FrameRequestCallback)=>{frames.set(1,f);return 1})
  vi.stubGlobal('cancelAnimationFrame',(id:number)=>frames.delete(id))
  const life = new AbortController()
  let paused = false
  const sync = mountFeather(tide,life.signal,()=>paused)
  const hit = vi.fn((): Element => tide)
  Object.defineProperty(document,'elementFromPoint',{configurable:true,value:hit})
  function send(type:string,y=50,primary=true,x=100,target:Element=tide,kind='touch',id=1){
    const e = Object.assign(new Event(type,{bubbles:true,cancelable:true}),{clientX:x,clientY:y,isPrimary:primary,pointerType:kind,pointerId:id,button:0})
    expect(target.dispatchEvent(e)).toBe(true)
  }
  // Model both solar picks on their shared canvas, with captured or uncaptured release.
  for (const x of [25,100]) {
    send('pointerdown',10,true,x,solar)
    send('pointermove',55,true,x,solar)
    send('pointerup',70,true,x,x===25 ? tide : solar)
    send('pointerdown',50,true,x,solar)
    send('pointerup',51,true,x,tide)
  }
  for (const link of document.querySelectorAll('a')) {
    send('pointerdown',50,true,100,link)
    send('pointerup')
    link.click()
  }
  for (const kind of ['touch','mouse','pen']) {
    send('pointerdown',50,true,100,tide,kind)
    send('pointermove',50,true,145,tide,kind)
    send('pointerup',50,true,100,tide,kind)
    tide.dispatchEvent(new MouseEvent('click',{detail:1}))
  }
  send('pointerdown');send('pointerup',50,true,120)
  send('pointerdown');send('pointerup',50,true,100,tide,'touch',2)
  send('pointerdown');send('pointercancel');send('pointerup')
  send('pointerdown');window.dispatchEvent(new Event('scroll'));send('pointerup')
  hit.mockReturnValueOnce(solar)
  send('pointerdown');send('pointerup')
  expect(putImageData).not.toHaveBeenCalled()
  send('pointerdown');send('pointermove',70);send('pointerup',70)
  send('pointerdown');send('pointerdown',50,false);send('pointerup')
  expect(tide.disabled).toBe(false)
  paused=true;sync!()
  expect(tide.disabled).toBe(true)
  tide.click()
  paused=false;sync!()
  expect(tide.disabled).toBe(false)
  expect(frames.size).toBe(0)
  send('pointerdown');send('pointerup')
  expect(frames.size).toBe(1)
  expect(putImageData).toHaveBeenCalled()
  const next = frames.get(1)!
  frames.clear();next(performance.now()+1200)
  expect(frames.size).toBe(0)
  send('pointerdown',50,true,100,tide,'mouse')
  expect(frames.size).toBe(0)
  send('pointerup',51,true,102,tide,'mouse')
  expect(frames.size).toBe(1)
  paused=true;sync!()
  expect(frames.size).toBe(0)
  expect(tide.disabled).toBe(true)
  paused=false;sync!()
  tide.click()
  seen!(false)
  expect(tide.disabled).toBe(true)
  expect(frames.size).toBe(0)
  seen!(true);tide.click()
  expect(frames.size).toBe(1)
  Reflect.deleteProperty(document,'elementFromPoint')
  life.abort()
  expect(frames.size).toBe(0)
})
