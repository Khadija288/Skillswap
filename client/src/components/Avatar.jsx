import React from 'react';

const PAIRS = [
  ['#f0d98a', '#b8892b'],
  ['#34d3a0', '#157a62'],
  ['#7aa7ff', '#3157c9'],
  ['#ff9a8b', '#c2437a'],
  ['#c4a6ff', '#6a3fd1'],
];

export const initials = (name = '') =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

export default function Avatar({ name = '', size = 44 }) {
  const [c1, c2] = PAIRS[[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % PAIRS.length];
  return (
    <span
      className="avatar"
      style={{ background: `linear-gradient(135deg, ${c1}, ${c2})`, width: size, height: size, fontSize: size * 0.36 }}
    >
      {initials(name)}
    </span>
  );
}
