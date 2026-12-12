/**
 * The home-page hero backdrop: a green glow rising from the bottom edge with a
 * faint box grid over it. Decorative only. The parent must be `relative` with
 * `overflow-hidden` and a white background.
 */
export function HeroGlow() {
  return (
    <>
      {/* Green radial bloom */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 150% 60% at 50% 100%, rgba(74,222,128,0.45) 0%, rgba(134,239,172,0.22) 45%, transparent 75%)",
        }}
      />

      {/* Large box grid that fades out upwards so content stays readable */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(0,0,0,0.07) 1px, transparent 1px), linear-gradient(to bottom, rgba(0,0,0,0.07) 1px, transparent 1px)",
          backgroundSize: "72px 72px",
          WebkitMaskImage:
            "radial-gradient(ellipse 150% 80% at 50% 100%, rgba(0,0,0,0.6) 0%, rgba(0,0,0,0.3) 40%, transparent 70%)",
          maskImage:
            "radial-gradient(ellipse 150% 80% at 50% 100%, rgba(0,0,0,0.6) 0%, rgba(0,0,0,0.3) 40%, transparent 70%)",
        }}
      />
    </>
  );
}
