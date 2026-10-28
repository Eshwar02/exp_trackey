import React, { useId } from 'react';

/** Responsive version of the supplied money sack loader animation. */
export default function MoneySackLoader({ label = 'Counting your coins', detail = 'Loading your data', variant = 'card', className = '' }) {
  const id = useId().replaceAll(':', '');
  const compact = variant === 'inline' || variant === 'tiny';
  const Wrapper = variant === 'tiny' ? 'span' : 'div';

  return (
    <Wrapper className={`money-sack-loader money-sack-loader--${variant} ${className}`} role="status" aria-live="polite" aria-label={label}>
      <svg className="money-sack-loader__art" viewBox="0 0 200 200" aria-hidden="true">
        <defs>
          <linearGradient id={`${id}-gold`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffe27a"/><stop offset="1" stopColor="#e29a00"/></linearGradient>
          <linearGradient id={`${id}-silver`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fafbfd"/><stop offset="1" stopColor="#97a1ad"/></linearGradient>
          <clipPath id={`${id}-body`}><path d="M70 80C30 105 22 160 50 178c25 14 75 14 100 0 28-18 20-73-20-98z"/></clipPath>
        </defs>
        <g transform="translate(92 0)"><g className="money-loader__item"><g className="money-loader__coin"><circle r="8" fill={`url(#${id}-silver)`} stroke="#7d8791" strokeWidth="1.5"/><circle r="4.5" fill="none" stroke="#7d8791"/></g></g></g>
        <g transform="translate(108 0)"><g className="money-loader__item money-loader__item--delay-1"><g className="money-loader__note"><rect x="-12" y="-7" width="24" height="14" rx="2" fill="#7cc67f" stroke="#3f8f45" strokeWidth="1.5"/><circle r="3.6" fill="#b9e5bb" stroke="#3f8f45"/></g></g></g>
        <g transform="translate(100 0)"><g className="money-loader__item money-loader__item--delay-2"><g className="money-loader__coin"><circle r="8" fill={`url(#${id}-silver)`} stroke="#7d8791" strokeWidth="1.5"/><circle r="4.5" fill="none" stroke="#7d8791"/></g></g></g>
        <g transform="translate(91 0)"><g className="money-loader__item money-loader__item--delay-3"><g className="money-loader__note"><rect x="-12" y="-7" width="24" height="14" rx="2" fill="#7cc67f" stroke="#3f8f45" strokeWidth="1.5"/><circle r="3.6" fill="#b9e5bb" stroke="#3f8f45"/></g></g></g>
        <g transform="translate(109 0)"><g className="money-loader__item money-loader__item--delay-4"><g className="money-loader__coin"><circle r="8" fill={`url(#${id}-silver)`} stroke="#7d8791" strokeWidth="1.5"/><circle r="4.5" fill="none" stroke="#7d8791"/></g></g></g>
        <g className="money-loader__sack">
          <path d="M70 80C30 105 22 160 50 178c25 14 75 14 100 0 28-18 20-73-20-98z" fill="#7a5f1f" opacity=".55"/>
          <g clipPath={`url(#${id}-body)`}><g className="money-loader__fill"><g className="money-loader__wave"><path d="M0 80q25-8 50 0t50 0 50 0 50 0 50 0 50 0 50 0 50 0V210H0z" fill={`url(#${id}-gold)`}/></g></g></g>
          <path d="M70 80C30 105 22 160 50 178c25 14 75 14 100 0 28-18 20-73-20-98z" fill="none" stroke="#b8860b" strokeWidth="3" strokeLinejoin="round"/>
          <ellipse cx="55" cy="130" rx="6" ry="20" fill="#fff" opacity=".28" transform="rotate(12 55 130)"/>
          <text x="100" y="148" textAnchor="middle" fontSize="44" fontWeight="700" fill="#8a5a00" fontFamily="Arial,sans-serif">₹</text>
          <path d="M66 50Q82 68 100 59Q118 68 134 50L130 80H70z" fill={`url(#${id}-gold)`} stroke="#b8860b" strokeWidth="3" strokeLinejoin="round"/>
          <rect x="68" y="76" width="64" height="9" rx="4.5" fill="#c98a12" stroke="#a06b08" strokeWidth="2"/>
        </g>
        <path className="money-loader__spark" d="M30 70l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="#ffd54a"/>
        <path className="money-loader__spark money-loader__spark--delay-1" d="M170 90l2.5 6 6 2.5-6 2.5-2.5 6-2.5-6-6-2.5 6-2.5z" fill="#fff3b0"/>
        <path className="money-loader__spark money-loader__spark--delay-2" d="M150 40l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#ffd54a"/>
      </svg>
      {!compact && <div className="money-sack-loader__copy"><p className="money-sack-loader__title">{label}<span className="money-sack-loader__dots"><i>.</i><i>.</i><i>.</i></span></p>{detail && <p className="money-sack-loader__detail">{detail}</p>}</div>}
      {compact && <span className="money-sack-loader__compact-label">{label}</span>}
    </Wrapper>
  );
}
