import './picker-menu.css'
import { itemArt } from '../lib/itemArt'
const foodArt = itemArt('tonkotsu-ramen')
const drinkArt = itemArt('starbucks-caramel-espresso-frappuccino')
import { PixelButton, SectionTitle } from '../components/PixelUI'
import type { DrinkFilters, FoodFilters, Kind, SavedState } from '../types'

const foodCategory = [['meal','正餐'],['snack','小吃'],['dessert','甜品'],['any','随便']] as const
const tastes = [['light','清淡'],['rich','重口'],['spicy','辣一点'],['sweet','甜一点'],['any','随便']] as const
const budgets = [['low','便宜点'],['mid','正常'],['high','今天任性']] as const
const moods = [
  ['happy','开心'],['tired','累了'],['annoyed','烦躁'],
  ['stressed','压力大'],['low-appetite','没胃口'],['craving','嘴馋了'],
  ['treat','犒劳自己'],['comfort','想被安慰'],['any','随便啦']
] as const
const drinkCategory = [['milk-tea','奶茶'],['coffee','咖啡'],['fruit-tea','果茶'],['soda','碳酸'],['hot-drink','热饮'],['any','随便']] as const
const temperatures = [['iced','冰'],['room','常温'],['hot','热'],['any','都可以']] as const
const sweetness = [['none','无糖'],['low','微糖'],['normal','正常甜'],['any','随便']] as const
const caffeine = [['yes','要'],['no','不要'],['any','无所谓']] as const

type Option<T extends string> = readonly [T, string]
function MenuOption({ selected, label, onClick }: { selected: boolean; label: string; onClick: () => void }) {
  return <button type="button" className="menu-option" aria-pressed={selected} onClick={onClick}><i aria-hidden="true" />{label}</button>
}

function Group<T extends string>({ number, title, options, value, onChange, moodGrid = false }: { number: string; title: string; options: readonly Option<T>[]; value: T; onChange: (value: T) => void; moodGrid?: boolean }) {
  return <section className="filter-group" aria-label={title}><SectionTitle number={number} title={title} /><div className={`chip-list ${moodGrid ? 'mood-grid' : ''}`}>{options.map(([key, label]) => <MenuOption key={key} label={label} selected={value === key} onClick={() => onChange(key)} />)}</div></section>
}

export function PickerPage({ kind, state, onChange, onStart }: { kind: Kind; state: SavedState; onChange: (filters: FoodFilters | DrinkFilters) => void; onStart: () => void }) {
  const food = state.foodFilters, drink = state.drinkFilters
  return <main className="page picker-page">
    <header className="order-heading"><div><span>今日点单菜单</span><h1>{kind === 'food' ? '今天吃什么？' : '今天喝什么？'}</h1></div><img src={kind === 'food' ? foodArt : drinkArt} width="64" height="64" alt="" /></header>
    <div className="order-sheet">
      {kind === 'food' ? <>
        <Group number="01" title="今天想吃" options={foodCategory} value={food.category} onChange={value => onChange({ ...food, category: value })} />
        <Group number="02" title="口味偏好" options={tastes} value={food.taste} onChange={value => onChange({ ...food, taste: value })} />
        <Group number="03" title="预算" options={budgets} value={food.budget} onChange={value => onChange({ ...food, budget: value })} />
        <Group number="04" title="现在的心情" options={moods} value={food.mood} moodGrid onChange={value => onChange({ ...food, mood: value })} />
        <div className="filter-group filter-group--last"><SectionTitle number="05" title="最近吃过的" /><div className="chip-list"><MenuOption label="尽量避开" selected={food.avoidRecent} onClick={() => onChange({ ...food, avoidRecent: true })} /><MenuOption label="无所谓" selected={!food.avoidRecent} onClick={() => onChange({ ...food, avoidRecent: false })} /></div></div>
      </> : <>
        <Group number="01" title="想喝类型" options={drinkCategory} value={drink.category} onChange={value => onChange({ ...drink, category: value })} />
        <Group number="02" title="温度" options={temperatures} value={drink.temperature} onChange={value => onChange({ ...drink, temperature: value })} />
        <Group number="03" title="甜度倾向" options={sweetness} value={drink.sweetness} onChange={value => onChange({ ...drink, sweetness: value })} />
        <Group number="04" title="预算" options={budgets} value={drink.budget} onChange={value => onChange({ ...drink, budget: value })} />
        <Group number="05" title="需要咖啡因吗" options={caffeine} value={drink.caffeine} onChange={value => onChange({ ...drink, caffeine: value })} />
      </>}
    </div>
    <footer className="order-submit"><PixelButton size="large" onClick={onStart} className="full-width">开始抽取 ›</PixelButton></footer>
  </main>
}
