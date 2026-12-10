import { lazy, Suspense, useState } from 'react';
import { SpeakerHigh, SpeakerSlash } from '@phosphor-icons/react';
import './famicom.css';

const GunNac = lazy(() => import('./gun-nac/GunNac.jsx'));
const SnowSisters = lazy(() => import('./snow-sisters/SnowSisters.jsx'));
const AdventureIsland = lazy(() => import('./adventure-island/AdventureIsland.jsx'));
const RollerPinball = lazy(() => import('./roller-pinball/RollerPinball.jsx'));

// 四个怀旧游戏各自独立存档，互不影响。
const GAMES = [
  { id: 'gun-nac', name: '中国战机', cover: './gun-nac/hangar.webp', desc: '开着无人机飞越祖国山川，守住山河。', Component: GunNac },
  { id: 'snow-sisters', name: '小雪人姐妹', cover: './snow-sisters/title.webp', desc: '和姐姐妹妹一起堆雪球、闯高塔。', Component: SnowSisters },
  { id: 'adventure-island', name: '冒险岛', cover: './adventure-island/title.webp', desc: '八座海岛，敲蛋、吃水果、躲魔王。', Component: AdventureIsland },
  { id: 'roller-pinball', name: '滚滚弹珠城', cover: './roller-pinball/field-1.webp', desc: '彩笔弹珠打砖块，20 关、4 位关底首领、1P/2P 同屏。', Component: RollerPinball },
];

export function App() {
  const [active, setActive] = useState(null);
  const [isSound, setIsSound] = useState(true);
  const current = GAMES.find(game => game.id === active);
  if (current) return <Suspense fallback={<div className="famicom-loading">正在打开…</div>}>
    <current.Component isResuming={false} isSound={isSound} onSound={() => setIsSound(value => !value)} onExit={() => setActive(null)} />
  </Suspense>;
  return <main className="famicom-home">
    <header className="famicom-head">
      <h1>红白机乐园</h1>
      <p>从花园王国分出来的四个怀旧游戏</p>
    </header>
    <nav className="famicom-list" aria-label="游戏列表">
      {GAMES.map(game => <button key={game.id} className="famicom-card" onClick={() => setActive(game.id)}>
        <img src={game.cover} alt="" />
        <span className="famicom-copy"><strong>{game.name}</strong><small>{game.desc}</small></span>
        <span className="famicom-go">开始玩</span>
      </button>)}
    </nav>
    <footer className="famicom-foot">
      <button className="quiet-button" onClick={() => setIsSound(value => !value)}>
        {isSound ? <SpeakerHigh size={20} /> : <SpeakerSlash size={20} />}{isSound ? '声音开' : '声音关'}
      </button>
      <span>进度保存在本机，随时可以接着玩</span>
    </footer>
  </main>;
}
