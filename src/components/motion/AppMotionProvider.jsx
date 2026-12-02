import { LazyMotion, MotionConfig, domAnimation } from 'motion/react';

/** Motion follows the visitor's reduced-motion setting everywhere in the app. */
export default function AppMotionProvider({ children }) {
  return (
    <MotionConfig reducedMotion="user">
      <LazyMotion features={domAnimation}>{children}</LazyMotion>
    </MotionConfig>
  );
}
