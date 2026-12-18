import { useEffect, useRef, useState } from 'react';
import { createPortfolioEngine } from '@/lib/portfolioEngine';
import { PROJECTS } from '@/data/projects';
import { SITE } from '@/data/site';
import BackButton from './home/BackButton';
import GridOverlay from './home/GridOverlay';
import Stage from './home/Stage';
import ScrollHint from './home/ScrollHint';
import HomeOverlay from './home/HomeOverlay';
import ProjectPages from './project/ProjectPages';
import ProjectNav from './project/ProjectNav';

const FIRST = PROJECTS[0];
const NAV_ITEMS = [FIRST.title, SITE.end.label];

export default function Portfolio() {
  const engine = useRef(null);
  const [cur, setCur] = useState(0);

  useEffect(() => {
    const e = createPortfolioEngine({ projects: PROJECTS, site: SITE, onProjectChange: setCur });
    engine.current = e;
    return () => { e.destroy(); engine.current = null; };
  }, []);

  const call = name => (...args) => engine.current?.[name](...args);

  return (
    <>
      <GridOverlay />
      <BackButton onClick={call('closeDetail')} />
      <ProjectPages project={FIRST} endLabel={SITE.end.label} />
      <ProjectNav items={NAV_ITEMS} onSelect={call('scrollToProject')} />
      <main>
        <section id="left" aria-label="Project object">
          <canvas id="lc" />
        </section>
        <section id="right" aria-label="Project summary" />
      </main>
      <Stage onClick={call('openDetail')} />
      <ScrollHint onClick={call('startPages')} />
      <HomeOverlay
        brand={SITE.brand}
        first={FIRST}
        project={PROJECTS[cur]}
        projects={PROJECTS}
        current={cur}
        onOpen={call('openDetail')}
        onSelect={call('goTo')}
      />
    </>
  );
}
