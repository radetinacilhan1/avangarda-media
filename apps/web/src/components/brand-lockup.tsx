type BrandLockupProps = {
  href: string;
  eyebrow?: string;
};

export function BrandLockup({ href }: BrandLockupProps) {
  return (
    <a href={href} className="brand-lockup" dir="ltr" lang="en" aria-label="Avangarda — Human Rights Raw and Real">
      {/* Keep the two lines and the divider in proportion even while the fonts load. */}
      <svg viewBox="0 0 264 34" fill="currentColor" aria-hidden="true" focusable="false">
        <text className="brand-lockup__title" x="1" y="31" textLength="154" lengthAdjust="spacingAndGlyphs">AVANGARDA</text>
        <rect x="164" y="3" width="2" height="28" fill="var(--accent)" />
        <g className="brand-lockup__slogan">
          <text x="173" y="14" textLength="91" lengthAdjust="spacingAndGlyphs">HUMAN RIGHTS</text>
          <text x="173" y="27" textLength="91" lengthAdjust="spacingAndGlyphs">RAW AND REAL</text>
        </g>
      </svg>
    </a>
  );
}
