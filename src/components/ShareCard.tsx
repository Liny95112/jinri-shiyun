import { useEffect, useState } from 'react'
import { PixelModal } from './PixelUI'
import { itemArt } from '../lib/itemArt'
import type { DailyFortune, Item } from '../types'
import qr from '../assets/pixel/ui/share-site.png'
import './share-card.css'

async function image(src: string) {
  const img = new Image()
  img.src = src
  await img.decode()
  return img
}

async function renderCard(item: Item) {
  const [art, code] = await Promise.all([image(itemArt(item.id)!), image(qr)])
  const canvas = document.createElement('canvas')
  canvas.width = 720
  canvas.height = 960
  const ctx = canvas.getContext('2d')!
  ctx.imageSmoothingEnabled = false
  function rect(color: string, x: number, y: number, w: number, h: number) {
    ctx.fillStyle = color
    ctx.fillRect(x,y,w,h)
  }
  function label(value: string, y: number, size: number, color: string, width = 568) {
    ctx.fillStyle = color
    ctx.font = 'bold ' + size + 'px system-ui,sans-serif'
    ctx.textAlign = 'center'
    let line = ''
    for (const char of value) {
      if (ctx.measureText(line + char).width > width) {
        ctx.fillText(line,360,y)
        y += size + 8
        line = ''
      }
      line += char
    }
    ctx.fillText(line,360,y)
    return y
  }
  rect('#332923',0,0,720,960)
  rect('#cda56d',28,28,664,904)
  rect('#f3e7d1',32,32,656,896)
  rect('#514034',32,32,656,100)
  label('今日食运 · 好运小食堂',98,34,'#f3e7d1')
  label(item.kind === 'food' ? '我的今日餐单' : '我的今日饮单',200,26,'#735536')
  ctx.drawImage(art,232,222,256,256)
  const end = label(item.name,548,46,'#332923')
  label(item.line,end+52,24,'#514034')
  for(let x=66;x<654;x+=20) rect('#cda56d',x,730,10,3)
  ctx.drawImage(code,80,750,code.width,code.height)
  ctx.textAlign='left'
  ctx.font='bold 30px system-ui'
  ctx.fillStyle='#332923'
  ctx.fillText('扫码抽你的今日推荐',268,824)
  ctx.font='22px system-ui'
  ctx.fillText('今天吃什么，也帮你选。',268,866)
  return new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error()),'image/png'))
}

type FortuneCard = { fortune: DailyFortune; food?: Item; drink?: Item }

async function renderFortune({fortune,food,drink}: FortuneCard) {
  const canvas = document.createElement('canvas')
  canvas.width = 720
  canvas.height = 1120
  const ctx = canvas.getContext('2d')!
  ctx.imageSmoothingEnabled = false
  function block(x:number,y:number,w:number,h:number,color:string) {
    ctx.fillStyle=color
    ctx.fillRect(x,y,w,h)
  }
  function text(value:string,x:number,y:number,size:number,color:string,width:number) {
    ctx.font='bold '+size+'px system-ui,sans-serif'
    ctx.fillStyle=color
    let line=''
    for(const char of value){
      if(line && ctx.measureText(line+char).width>width){
        ctx.fillText(line,x,y)
        line=''
        y+=size+8
      }
      line+=char
    }
    ctx.fillText(line,x,y)
    return y
  }
  block(0,0,720,1120,'#332923')
  block(26,26,668,1068,'#cda56d')
  block(30,30,660,1060,'#f3e7d1')
  block(30,30,660,90,'#514034')
  text('好运小食堂 · 今日食签',64,88,32,'#f3e7d1',480)
  text(fortune.date,504,86,20,'#f3e7d1',160)
  ctx.textAlign='center'
  block(256,153,208,112,'#914d3d')
  text(fortune.fortuneLevel,360,233,68,'#fff5da',200)
  text('今日宜 · '+fortune.luckyTags.join('、'),360,320,26,'#514034',576)
  ctx.textAlign='left'
  for(const [index,item] of [food,drink].entries()){
    const top=365+index*146
    block(62,top,596,132,'#e8d8bc')
    const src=item && itemArt(item.id)
    if(src)ctx.drawImage(await image(src),68,top+2,128,128)
    text(index?'幸运饮品':'幸运食物',206,top+37,22,'#705037',425)
    text(item?.name??'暂无记录',206,top+81,29,'#332923',426)
  }
  text('幸运口味 · '+fortune.luckyTaste,68,700,26,'#514034',578)
  text('今日食语',68,771,22,'#815337',580)
  text(fortune.message,68,822,30,'#332923',572)
  for(let x=64;x<652;x+=20)block(x,902,10,3,'#cda56d')
  const code=await image(qr)
  ctx.drawImage(code,68,922)
  text('扫码领取你的今日食签',248,995,29,'#332923',396)
  text('今日食运 · 一天一签',248,1040,22,'#705037',390)
  return new Promise<Blob>((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error()),'image/png'))
}

export function ShareCard(props: {item:Item} | FortuneCard) {
  const item='item' in props ? props.item : undefined
  const fortune='fortune' in props ? props.fortune : undefined
  const food='food' in props ? props.food : undefined
  const drink='drink' in props ? props.drink : undefined
  const name=item?.name ?? (fortune?.date+'-今日食签')
  const [open,setOpen]=useState(false)
  const [card,setCard]=useState<{url:string;file:File}>()
  const [message,setMessage]=useState('')
  useEffect(()=>{
    if(!open)return
    let active=true, url=''
    setCard(undefined)
    setMessage('')
    const rendering = fortune ? renderFortune({fortune,food,drink}) : renderCard(item!)
    rendering.then(blob=>{
      if(!active)return
      url=URL.createObjectURL(blob)
      setCard({url,file:new File([blob],name+'-今日食运.png',{type:'image/png'})})
    }).catch(()=>{if(active)setMessage('图片生成失败，请关闭后再试。')})
    return ()=>{active=false;if(url)URL.revokeObjectURL(url)}
  },[open,item,fortune,food,drink,name])
  return <><button className="share-trigger" onClick={()=>setOpen(true)}>{fortune ? '分享今日食签 ↗' : '分享这份推荐 ↗'}</button>{open && <PixelModal title={fortune ? '我的今日签纸' : '我的食运分享卡'} onClose={()=>setOpen(false)}><div className="share-sheet">{card ? <><img src={card.url} alt={name+'的分享卡，含今日食运网站二维码'}/><div>{navigator.canShare?.({files:[card.file]}) && <button onClick={async()=>{try{await navigator.share({files:[card.file],title:'今日食运 · '+name})}catch(e){if(!(e instanceof Error && e.name==='AbortError'))setMessage('可保存图片后发送。')}}}>分享图片</button>}<a href={card.url} download={card.file.name}>保存分享图</a></div></>:null}<p role="status">{message || (!card?'正在装好你的分享卡…':'也可以长按图片保存')}</p></div></PixelModal>}</>
}
