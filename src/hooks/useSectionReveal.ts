import { useLayoutEffect } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import SplitType from 'split-type';
import { shouldReduceMotion } from '../utils/motion';

gsap.registerPlugin(ScrollTrigger);

interface ScrollAnimation {
  el: HTMLElement;
  split?: SplitType | null;
  tl: gsap.core.Timeline;
  type: string;
  targets?: HTMLElement[];
}

const active = new Map<HTMLElement, ScrollAnimation>();

const TEXT_TYPES = new Set([
  'letters',
  'words',
  'words-right',
  'letters-random',
  'words-pop',
  'words-fade',
  'words-mask',
  'clip',
]);

function initTween(el: HTMLElement, type: string): ScrollAnimation | null {
  const children = type === 'children';
  const targets = children
    ? (Array.from(el.children) as HTMLElement[])
    : [el];
  if (targets.length === 0) return null;
  const start = el.getAttribute('data-reveal-start') || 'top 88%';

  const vars: gsap.TweenVars = { opacity: 0 };

  switch (type) {
    case 'fade-up':
      Object.assign(vars, { y: 40, duration: 0.9, ease: 'power3.out' });
      break;
    case 'fade':
      Object.assign(vars, { duration: 1, ease: 'power2.out' });
      break;
    case 'scale':
      Object.assign(vars, { scale: 0.92, duration: 0.9, ease: 'power3.out' });
      break;
    case 'slide-left':
      Object.assign(vars, { x: -50, duration: 0.8, ease: 'power3.out' });
      break;
    case 'slide-right':
      Object.assign(vars, { x: 50, duration: 0.8, ease: 'power3.out' });
      break;
    case 'children':
      Object.assign(vars, {
        y: 30,
        duration: 0.8,
        ease: 'power3.out',
        stagger: 0.08,
      });
      break;
    default:
      Object.assign(vars, { y: 24, duration: 0.8, ease: 'power3.out' });
  }

  const tl = gsap.timeline({
    scrollTrigger: {
      trigger: el,
      start,
      toggleActions: 'play none none none',
    },
  });
  tl.from(targets, vars);

  const anim: ScrollAnimation = { el, tl, type, targets };
  active.set(el, anim);
  return anim;
}

function initElement(el: HTMLElement): ScrollAnimation | null {
  const type = el.getAttribute('data-reveal') || 'letters';
  if (!TEXT_TYPES.has(type)) return initTween(el, type);

  const config = type === 'letters' || type === 'letters-random'
    ? { types: 'chars' as const }
    : { types: 'words' as const };

  let split: SplitType;
  try {
    split = new SplitType(el, { types: config.types });
  } catch {
    return null;
  }

  const targets = config.types === 'chars' ? split.chars : split.words;
  if (!targets || targets.length === 0) {
    try { split.revert(); } catch {}
    return null;
  }

  const vars: gsap.TweenVars = {};

  switch (type) {
    case 'letters':
      Object.assign(vars, { yPercent: 100, duration: 0.8, ease: 'power3.out', stagger: { amount: 0.2 } });
      break;
    case 'words':
      Object.assign(vars, { yPercent: 100, duration: 0.8, ease: 'power3.out', stagger: { amount: 0.5 } });
      break;
    case 'words-right':
      Object.assign(vars, { x: '1em', duration: 0.6, ease: 'power2.out', stagger: { amount: 0.2 } });
      break;
    case 'letters-random':
      Object.assign(vars, { duration: 0.01, ease: 'power1.out', stagger: { amount: 0.4, from: 'random' } });
      break;
    case 'words-pop':
      Object.assign(vars, { scale: 0, duration: 0.5, ease: 'back.out(2)', stagger: { amount: 0.3 } });
      break;
    case 'words-fade':
      Object.assign(vars, { y: 12, duration: 0.7, ease: 'power2.out', stagger: { amount: 0.35 } });
      break;
    case 'words-mask':
      targets.forEach((word) => {
        const mask = document.createElement('span');
        mask.className = 'word-mask';
        if (word.parentNode) word.parentNode.insertBefore(mask, word);
        mask.appendChild(word);
      });
      vars.yPercent = 120;
      vars.duration = 0.9;
      vars.ease = 'power4.out';
      vars.stagger = { amount: 0.4 };
      break;
    case 'clip':
      targets.forEach((w) => {
        const html = w as HTMLElement;
        html.style.display = 'inline-block';
        html.style.padding = '0.12em 0.06em';
        html.style.margin = '-0.12em -0.06em';
      });
      vars.clipPath = 'inset(0% 0% 0% 0%)';
      vars.duration = 1;
      vars.ease = 'power4.out';
      vars.stagger = { amount: 0.7 };
      break;
  }

  const tl = gsap.timeline({
    scrollTrigger: {
      trigger: el,
      start: el.getAttribute('data-reveal-start') || 'top 85%',
      // One-way: once the text has been revealed it never hides again,
      // so fast scrolling cannot leave it stuck in the reversed state.
      toggleActions: 'play none none none',
      once: true,
    },
  });

  if (type === 'clip') {
    tl.fromTo(targets, { clipPath: 'inset(0% 100% 0% 0%)' }, vars);
  } else {
    tl.from(targets, { opacity: 0, ...vars });
  }

  const anim: ScrollAnimation = { el, split, tl, type };
  active.set(el, anim);
  return anim;
}

function cleanupElement(el: HTMLElement) {
  const anim = active.get(el);
  if (!anim) return;
  if (anim.tl.scrollTrigger) anim.tl.scrollTrigger.kill();
  anim.tl.kill();
  try {
    anim.split?.revert();
  } catch {}
  if (anim.targets) {
    gsap.set(anim.targets, { clearProps: 'opacity,transform' });
  }
  active.delete(el);
}

export function useSectionReveal(
  containerRef: { current: HTMLElement | null },
  deps: React.DependencyList = [],
) {
  // A layout effect runs before the browser's first paint, so the reveal
  // start state is applied without the element flashing into view first.
  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container || shouldReduceMotion()) return;

    const elements = container.querySelectorAll<HTMLElement>('[data-reveal]');

    elements.forEach(el => {
      initElement(el);
    });

    return () => {
      elements.forEach(el => cleanupElement(el));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
