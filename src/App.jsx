import seventhCharacter from './assets/seventh-page-character.png?inline';
import IpScrollTransition from './components/IpScrollTransition.jsx';
import IpDesignMarquee from './components/IpDesignMarquee.jsx';
import React, { useEffect, useState } from 'react';
import ResumeIntroduction from './components/ResumeIntroduction.jsx';
import InteractiveImageAccordion from './components/InteractiveImageAccordion.jsx';
import IpProjectShowcase from './components/IpProjectShowcase.jsx';
import VisualEditor from './components/VisualEditor.jsx';
import SixthPageVideos from './components/SixthPageVideos.jsx';
import CircularCarousel from './components/CircularCarousel.jsx';
import SeventhPageMarquee from './components/SeventhPageMarquee.jsx';
import PageEntryReveals from './components/PageEntryReveals.jsx';
import Topography from './components/Topography.jsx';
import ProjectDetail from './components/ProjectDetail.jsx';
import PortfolioScrollSequence from './components/PortfolioScrollSequence.jsx';
import HomeIntro from './components/HomeIntro.jsx';
import ThirdPageAutoScroll from './components/ThirdPageAutoScroll.jsx';
import { aiVideoProjects } from './aiVideoProjects.js';
import { aiProductProjects } from './aiProductProjects.js';
import { projectIntroductions } from './projectIntroductions.js';

const aiProductCovers = aiProductProjects.map(({ cover }, index) => {
  const { title } = projectIntroductions[`works-visual-${index + 1}`];
  return { src: cover.src, alt: `${title}项目封面`, title, projectId: `works-visual-${index + 1}` };
});
const aiProductRingItems = [...aiProductCovers, ...aiProductCovers, ...aiProductCovers];

const navItems = [
  { label: '首页', target: 'home', key: 'home' },
  { label: '关于', target: 'about-vision', key: 'about' },
  { label: '作品', target: 'about-process', key: 'works' },
  { label: '联系方式', target: 'contact', key: 'contact' },
];

const pages = [
  {
    id: 'home',
    nav: 'home',
    label: '01 / 首页',
    title: 'Qiu Wenhao',
    kicker: 'Visual Designer / AI Designer / Brand Designer',
    body: '用视觉系统建立清晰、克制、有识别度的个人作品集。',
    variant: 'home',
  },
  {
    id: 'about-vision',
    nav: 'about',
    variant: 'resume',
  },
  {
    id: 'about-process',
    nav: 'works',
  },
  {
    id: 'works-overview',
    nav: 'works',
    variant: 'ip-showcase',
  },
  {
    id: 'works-brand',
    nav: 'works',
  },
  {
    id: 'works-ai',
    nav: 'works',
  },
  {
    id: 'works-visual',
    nav: 'works',
  },
  {
    id: 'contact',
    nav: 'contact',
    label: '08 / 联系方式',
    title: 'Let’s create',
    body: 'Email: yourname@email.com / WeChat: your-wechat-id',
  },
];

function getPageAnchor(page) {
  return page?.closest('.portfolioScrollSection') || page;
}

function TopNav({ active, onNavigate }) {
  return (
    <header className="topNav" aria-label="主导航">
      <nav className="navPill">
        <div className="navGroup">
          {navItems.slice(0, 2).map((item) => (
            <a
              className={active === item.key ? 'active' : ''}
              href={`#${item.target}`}
              key={item.key}
              onClick={(event) => onNavigate(event, item.target, item.key)}
            >
              {item.label}
            </a>
          ))}
        </div>
        <a className="qMark" href="#home" aria-label="返回首页" onClick={(event) => onNavigate(event, 'home', 'home')}>
          <img src="./media/q-logo.png" alt="Q" />
        </a>
        <div className="navGroup">
          {navItems.slice(2).map((item) => (
            <a
              className={active === item.key ? 'active' : ''}
              href={`#${item.target}`}
              key={item.key}
              onClick={(event) => onNavigate(event, item.target, item.key)}
            >
              {item.label}
            </a>
          ))}
        </div>
      </nav>
    </header>
  );
}

function Page({ page, showGuides }) {
  const isHome = page.variant === 'home';

  return (
    <section className={`page page-${page.variant || 'standard'}`} id={page.id} data-nav={page.nav}
      data-page-entry={['works-overview', 'works-visual'].includes(page.id) ? 'waiting' : undefined}>
      {isHome && (
        <div className="heroMedia" aria-hidden="true">
          <video className="heroVideo" src="./media/home-hero.mp4" autoPlay loop muted playsInline />
        </div>
      )}
      {page.id === 'contact' && (
        <div className="contactTopography" data-editor-key="contact-topography" aria-label="第八页地形背景">
          <div className="contactTopographyEffect" data-editor-ignore aria-hidden="true">
            <Topography color="#343434" lineCount={7} lineWidth={1.1}
              elevation={0} foreground={.23} tilt={33} speed={.43} direction="right"
              glow={.6} depthOfField={.37} fog={.31} hoverEffect="lift" clickEffect="pulse"
              majorLines={false} scale={1.3} detail={.14} morph={.22} />
          </div>
        </div>
      )}
      <div className="pageShade" aria-hidden="true" />
      {isHome && (
        <div className="heroSubtitles" aria-label="首页副标题">
          <p>ONE IDENTITY</p>
          <p>FIVE EXPRESSIONS</p>
        </div>
      )}
      {page.id === 'contact' ? (
        <ContactPage />
      ) : page.variant === 'resume' ? (
        <ResumeIntroduction />
      ) : page.id === 'about-process' ? (
        <InteractiveImageAccordion />
      ) : page.variant === 'ip-showcase' ? (
        <><IpDesignMarquee /><IpProjectShowcase /></>
      ) : page.nav === 'works' ? (
        <>
          {page.id === 'works-visual' && (
            <>
            <SeventhPageMarquee />
            <div className="thirdPageFeature seventhPageFeature" aria-label="AI交互产品" data-editor-ignore-self>
              <div className="aiProductCarousel" data-editor-transform-target=".circular-carousel__ringEditor"
                data-editor-bounds=".circular-carousel__tile">
                <div className="seventhCircularVisual" data-entry-component="carousel" data-editor-ignore>
                  <CircularCarousel items={aiProductRingItems} preset="cylinder" intro="none"
                    cardWidth={560} aspectRatio={16 / 9} gap={56} tilt={-10}
                    autoplay="drift" forceAutoplay speed={14} snap={false} draggable={false} pauseOnHover={false} focusOnClick={false}
                    center={<div className="seventhPageCharacter" data-editor-key="seventh-character" data-editor-include>
                      <img src={seventhCharacter} alt="第七页圆环中心人物形象" data-editor-key="seventh-character-image" data-editor-include draggable={false} />
                    </div>}
                    fadeColor="#f5f2ee" depthFade={.35} />
                </div>
              </div>
            </div>
            </>
          )}
          {page.id === 'works-brand' && (
            <div className="uiArrivalContent" data-editor-key="ui-arrival-content">
            <div className="thirdPageFeature fifthPageFeature" aria-label="UI界面设计">
              <div className="thirdPageFeatureCopy">
                <h2>UI界面设计</h2>
                <p>UI Interface Design</p>
              </div>
              <div className="uiTiltedCard">
                <div className="uiPlainCover" data-editor-key="ui-static-cover" role="button" tabIndex={0} data-project-id="works-brand-1" aria-label="查看寻镜项目">
                  <img src="./media/portfolio/page-34.jpg" alt="寻镜 UI 界面设计项目封面" draggable={false} />
                </div>
              </div>
            </div>
            </div>
          )}
          {page.id === 'works-ai' && <SixthPageVideos projects={aiVideoProjects} />}
        </>
      ) : (
        <div className="pageContent">
          {!isHome && <p className="pageLabel">{page.label}</p>}
          {page.kicker && !isHome && <p className="pageKicker">{page.kicker}</p>}
          <h1>{page.title}</h1>
          {!isHome && <p className="pageBody">{page.body}</p>}
        </div>
      )}
      {showGuides && <div className="pageGuideLine" aria-hidden="true" />}
    </section>
  );
}

function ContactPage() {
  return (
    <footer className="contactRevealContent" aria-label="联系邱文昊">
      <div className="contactTopRow">
        <div className="contactIdentity">
          <img className="contactLogo" src="./media/q-logo.png" alt="邱文昊 Q 标志" />
          <div>
            <h2>让想法成为作品。</h2>
            <p>邱文昊 · 视觉传达设计</p>
          </div>
        </div>
        <div className="contactDetails">
          <a href="tel:18354766217"><span>电话</span><strong>18354766217</strong></a>
          <a href="mailto:541512014@qq.com"><span>邮箱</span><strong>541512014@qq.com</strong></a>
        </div>
      </div>
      <p className="contactWordmark" aria-label="Qiu Wenhao">Qiu Wenhao</p>
      <div className="contactBottomRow">
        <span>© {new Date().getFullYear()} 邱文昊</span>
        <span>Visual / AI / Brand Design</span>
        <a href="#home" onClick={(event) => {
          event.preventDefault();
          window.history.pushState(null, '', '#home');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}>返回首页</a>
      </div>
    </footer>
  );
}

export default function App() {
  const [active, setActive] = useState('home');
  const [showGuides, setShowGuides] = useState(false);

  useEffect(() => {
    const sections = Array.from(document.querySelectorAll('.page'));
    const root = document.documentElement;
    let ticking = false;

    const updateHomeTransition = () => {
      const lastWork = document.getElementById('works-visual');
      const contact = document.getElementById('contact');
      const footerProgress = Math.min(1, Math.max(0,
        (window.innerHeight - (lastWork?.getBoundingClientRect().bottom ?? window.innerHeight)) / Math.max(1, contact?.offsetHeight || window.innerHeight / 2)));
      root.style.setProperty('--contact-reveal-opacity', (0.15 + 0.85 * footerProgress).toFixed(3));
      const about = getPageAnchor(document.getElementById('about-vision'));
      const aboutTop = about ? about.getBoundingClientRect().top + window.scrollY : window.innerHeight;
      const endAt = Math.min(window.innerHeight * 0.58, aboutTop * 0.72);
      const rawProgress = Math.min(Math.max(window.scrollY / Math.max(endAt, 1), 0), 1);
      const easedProgress = 1 - Math.pow(1 - rawProgress, 2);
      const scale = 1 - easedProgress * 0.14;
      const y = -easedProgress * 28;
      const title = document.querySelector('#home h1');
      const home = document.getElementById('home');
      const navigation = document.querySelector('.navPill');
      const previousTitleY = Number.parseFloat(root.style.getPropertyValue('--home-title-y')) || 0;
      const titleStart = title && home
        ? title.getBoundingClientRect().top - previousTitleY - home.getBoundingClientRect().top
        : window.innerHeight;
      const pinTop = (navigation?.getBoundingClientRect().bottom || 64) + 12;
      const titleY = -Math.min(Math.max(window.scrollY, 0), Math.max(0, titleStart - pinTop));
      const subtitleY = -easedProgress * 72;
      const subtitleScale = 1 - easedProgress * 0.18;
      const subtitleOpacity = Math.max(0.18, 1 - easedProgress * 0.62);
      const mediaOpacity = Math.max(0.12, 1 - easedProgress * 0.56);
      const blackOpacity = easedProgress * 0.92;
      const blur = easedProgress * 1.8;

      root.style.setProperty('--home-exit-progress', easedProgress.toFixed(3));
      root.style.setProperty('--home-exit-scale', scale.toFixed(3));
      root.style.setProperty('--home-exit-y', `${y.toFixed(1)}px`);
      root.style.setProperty('--home-title-y', `${titleY.toFixed(1)}px`);
      root.style.setProperty('--home-subtitle-y', `${subtitleY.toFixed(1)}px`);
      root.style.setProperty('--home-subtitle-scale', subtitleScale.toFixed(3));
      root.style.setProperty('--home-subtitle-opacity', subtitleOpacity.toFixed(3));
      root.style.setProperty('--home-media-opacity', mediaOpacity.toFixed(3));
      root.style.setProperty('--home-black-opacity', blackOpacity.toFixed(3));
      root.style.setProperty('--home-exit-blur', `${blur.toFixed(2)}px`);
    };

    const scheduleHomeTransition = () => {
      if (ticking) {
        return;
      }

      ticking = true;
      window.requestAnimationFrame(() => {
        updateHomeTransition();
        ticking = false;
      });
    };

    const updateActive = () => {
      scheduleHomeTransition();

      if (window.scrollY <= 8) {
        setActive('home');
        return;
      }

      const probeY = window.scrollY + window.innerHeight * 0.45;
      const lastWork = document.getElementById('works-visual');
      const contact = document.getElementById('contact');
      if (lastWork && contact && window.innerHeight - lastWork.getBoundingClientRect().bottom >= contact.offsetHeight * 0.45) {
        setActive('contact');
        return;
      }
      const current = sections.reduce((matched, section) => {
        if (section.id === 'contact') return matched;
        const sectionTop = section.id === 'home' ? 0 : getPageAnchor(section).getBoundingClientRect().top + window.scrollY;

        if (probeY >= sectionTop - 2) {
          return section;
        }

        return matched;
      }, sections[0]);

      setActive(current?.dataset.nav || 'home');
    };

    updateHomeTransition();
    updateActive();
    const initialContactFrame = window.location.hash === '#contact' ? window.requestAnimationFrame(() => {
      window.scrollTo({ top: document.documentElement.scrollHeight - window.innerHeight, behavior: 'instant' });
      updateActive();
    }) : null;
    window.addEventListener('scroll', updateActive, { passive: true });
    window.addEventListener('resize', updateActive);
    window.addEventListener('hashchange', updateActive);
    window.addEventListener('popstate', updateActive);

    return () => {
      if (initialContactFrame !== null) window.cancelAnimationFrame(initialContactFrame);
      window.removeEventListener('scroll', updateActive);
      window.removeEventListener('resize', updateActive);
      window.removeEventListener('hashchange', updateActive);
      window.removeEventListener('popstate', updateActive);
    };
  }, []);

  const handleNavigate = (event, target, key) => {
    event.preventDefault();

    const targetElement = getPageAnchor(document.getElementById(target));
    const top = target === 'home' ? 0 : target === 'contact'
      ? Math.max(0, document.documentElement.scrollHeight - window.innerHeight)
      : targetElement ? targetElement.getBoundingClientRect().top + window.scrollY : 0;

    setActive(key);
    window.history.pushState(null, '', `#${target}`);
    window.scrollTo({ top, behavior: 'smooth' });

    window.setTimeout(() => setActive(key), 120);
    window.setTimeout(() => {
      if (target === 'home' && window.scrollY <= 8) {
        setActive('home');
      }
    }, 700);
  };

  return (
    <>
      <VisualEditor onGuidesChange={setShowGuides} />
      <HomeIntro />
      <PageEntryReveals />
      <ThirdPageAutoScroll />
      <ThirdPageAutoScroll targetPage="works-ai" screens={1} videoStart={8} duration={1.5}
        forwardClass="portfolioSixthEnterVideo" reverseClass="portfolioSixthReturnVideo" />
      <IpScrollTransition />
      <ProjectDetail />
      <TopNav active={active} onNavigate={handleNavigate} />
      <main className="deck">
        <Page page={pages[0]} showGuides={showGuides} />
        <div className="contactTransition">
          <PortfolioScrollSequence>
            {pages.slice(1, -1).map((page) => (
              <Page key={page.id} page={page} showGuides={showGuides} />
            ))}
          </PortfolioScrollSequence>
          <Page page={pages.at(-1)} showGuides={showGuides} />
        </div>
      </main>
    </>
  );
}
