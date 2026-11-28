import { useState } from 'react'
import { HomeCat, type ShopTime } from './HomeCat'
import { getDayPeriod, type DayPeriod } from '../lib/recommend'
import morning from '../assets/pixel/home/modern/morning_base.png'
import morningAccent from '../assets/pixel/home/modern/morning_accent.png'
import day from '../assets/pixel/home/modern/day_base.png'
import dayAccent from '../assets/pixel/home/modern/day_accent.png'
import night from '../assets/pixel/home/modern/night_base.png'
import nightAccent from '../assets/pixel/home/modern/night_accent.png'

const periodToShop: Record<DayPeriod, ShopTime> = {
  breakfast: 'morning', lunch: 'day', tea: 'day', dinner: 'night', late: 'night'
}
const scenes = {
  morning: {
    base: morning,
    accent: morningAccent, label: '晨光里的街角像素小食堂'
  },
  day: {
    base: day,
    accent: dayAccent, label: '白天营业中的街角像素小食堂'
  },
  night: {
    base: night,
    accent: nightAccent, label: '亮着暖灯的夜晚像素小食堂'
  }
} as const

/** Reuse the existing local time period; every frame uses the same native 160×96 canvas. */
export function PixelScene() {
  const [time] = useState<ShopTime>(() => periodToShop[getDayPeriod()])
  const scene = scenes[time]
  return <div className="pixel-scene" role="img" aria-label={scene.label} data-scene={time}>
    <div className="pixel-scene__native">
      <img className="pixel-scene__frame" src={scene.base} alt="" width="160" height="96" />
      <img className="pixel-scene__frame pixel-scene__frame--accent" src={scene.accent} alt="" width="160" height="96" />
      <HomeCat time={time} />
    </div>
  </div>
}
