import { useState } from 'react';
import { optimizeImage } from '../../utils/image.js';

// The demo seed uses random stock photos. Use a small set of technical
// illustrations for those placeholders and for unavailable images.
function Diagram({ blog }) {
  const variant = Number(blog.coverImage?.match(/devverse-(\d+)/)?.[1] || 0) % 4;
  const [paper, accent, ink] = [
    ['#d8eae4', '#2ab297', '#103d38'],
    ['#f7e4cc', '#ef9257', '#502c27'],
    ['#dee4f7', '#8499e5', '#243360'],
    ['#e7e9ce', '#a7ba58', '#34412c'],
  ][variant];
  const lines = Array.from({ length: 17 }, (_, i) => i);
  return (
    <svg
      viewBox="0 0 720 340"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      className="h-full w-full"
      style={{ background: paper }}
      stroke={ink}
      fill="none"
    >
      <g opacity=".2" strokeWidth=".8">
        {lines.map((i) => (
          <path
            key={i}
            d={['M', i * 60 - 240, 0, 'l', 600, 340, 'M', i * 60 - 80, 0, 'l', -600, 340].join(' ')}
          />
        ))}
      </g>
      <g strokeWidth="2" strokeLinejoin="round">
        {variant === 1 ? (
          lines.map((i) => (
            <rect
              key={i}
              x={185 + i * 11}
              y={86 + 34 * Math.cos(i * 0.35)}
              width="174"
              height="174"
              rx="38"
              fill={i % 4 === 0 ? accent : paper}
              transform={'rotate(28 ' + (272 + i * 11) + ' 170)'}
            />
          ))
        ) : variant === 2 ? (
          <g transform="translate(360 170)">
            {lines.map((i) => (
              <ellipse
                key={i}
                rx="182"
                ry="65"
                transform={'rotate(' + i * 10.6 + ') scale(1 .85)'}
                stroke={i % 3 ? ink : accent}
              />
            ))}
            <circle r="32" fill={accent} />
          </g>
        ) : variant === 3 ? (
          <g>
            {lines.map((i) => (
              <path
                key={i}
                fill={i % 5 === 0 ? accent : paper}
                d={[
                  'M',
                  130 + i * 9,
                  205 + i * 4,
                  'q',
                  90,
                  -310,
                  180,
                  -140,
                  't',
                  150,
                  -6,
                  'l',
                  0,
                  65,
                  'q',
                  -70,
                  150,
                  -150,
                  0,
                  't',
                  -180,
                  100,
                  'z',
                ].join(' ')}
              />
            ))}
          </g>
        ) : (
          <g transform="translate(360 109)">
            {[116, 58, 0].map((y, i) => (
              <g key={y} transform={'translate(0 ' + y + ')'}>
                <path d="M-167 0L0 83L167 0V12L0 95L-167 12Z" fill={ink} />
                <path d="M-167 0L0 -83L167 0L0 83Z" fill={i === 1 ? accent : paper} />
                <path d="M-127 0L0 -63L127 0L0 63Z" strokeDasharray="4 4" />
              </g>
            ))}
            <path
              d="M-48 -14L-84 0L-48 14M48 -14L84 0L48 14M22 -24L-22 24"
              strokeWidth="9"
              strokeLinecap="square"
            />
          </g>
        )}
      </g>
      <g fill={ink} stroke="none">
        {[
          [92, 128],
          [629, 234],
          [580, 85],
          [180, 278],
        ].map(([x, y]) => (
          <circle key={x} cx={x} cy={y} r="4" />
        ))}
      </g>
    </svg>
  );
}
export default function StoryCover({ blog, priority = false, className = '', preserveRatio = false }) {
  const [failed, setFailed] = useState('');
  const src = blog.coverImage;
  const placeholder = !src || src === failed || /^https:\/\/picsum\.photos\/seed\/devverse-\d+\//.test(src);
  return (
    <div className={'overflow-hidden rounded-md bg-ink-100 dark:bg-ink-800 ' + className}>
      {placeholder ? (
        <Diagram blog={blog} />
      ) : (
        <img
          src={optimizeImage(src, priority ? 1600 : 800)}
          alt=""
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          onError={() => setFailed(src)}
          className={preserveRatio ? 'h-auto w-full' : 'h-full w-full object-cover'}
        />
      )}
    </div>
  );
}
