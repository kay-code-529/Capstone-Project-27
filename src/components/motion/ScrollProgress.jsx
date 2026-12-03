import { useReducedMotion, useScroll, useSpring } from 'motion/react';
import * as m from 'motion/react-m';

/** A thin bar under the header showing how far down the page you are. Decorative. */
export default function ScrollProgress() {
  const reduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 220, damping: 34, restDelta: 0.001 });
  if (reduceMotion) return null;
  return <m.div className="scroll-progress" style={{ scaleX }} aria-hidden="true" />;
}
