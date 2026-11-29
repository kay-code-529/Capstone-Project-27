import { motion, useReducedMotion } from 'motion/react';

export default function Reveal({ as: Tag = 'div', children, delay = 0, ...props }) {
  const reduceMotion = useReducedMotion();
  const Component = motion[Tag] || motion.div;

  if (reduceMotion) {
    const Plain = Tag;
    return <Plain {...props}>{children}</Plain>;
  }

  return (
    <Component
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.35, delay }}
      {...props}
    >
      {children}
    </Component>
  );
}
