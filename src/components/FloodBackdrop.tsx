const RAIN_DROPS = [
  { left: "6%", delay: "0s", duration: "2.8s", height: "42px" },
  { left: "13%", delay: "1.1s", duration: "3.3s", height: "54px" },
  { left: "21%", delay: "0.4s", duration: "2.6s", height: "38px" },
  { left: "29%", delay: "1.9s", duration: "3.1s", height: "48px" },
  { left: "37%", delay: "0.7s", duration: "2.9s", height: "44px" },
  { left: "45%", delay: "2.2s", duration: "3.4s", height: "52px" },
  { left: "54%", delay: "0.2s", duration: "2.7s", height: "40px" },
  { left: "62%", delay: "1.5s", duration: "3.2s", height: "50px" },
  { left: "70%", delay: "0.9s", duration: "2.8s", height: "46px" },
  { left: "78%", delay: "1.8s", duration: "3.0s", height: "38px" },
  { left: "86%", delay: "0.5s", duration: "2.6s", height: "52px" },
  { left: "93%", delay: "1.3s", duration: "3.1s", height: "44px" },
];

interface FloodBackdropProps {
  showWaves?: boolean;
  showRain?: boolean;
}

export function FloodBackdrop({
  showWaves = true,
  showRain = true,
}: FloodBackdropProps) {
  return (
    <div
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#040B1A]"
      aria-hidden="true"
    >
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 80% 55% at 50% -10%, rgba(14, 165, 233, 0.2), transparent 70%), radial-gradient(ellipse 60% 45% at 88% 22%, rgba(45, 212, 191, 0.12), transparent 65%), linear-gradient(180deg, #040B1A 0%, #071329 55%, #040B1A 100%)",
        }}
      />

      <div
        className="absolute inset-0 opacity-[0.06]"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(56, 189, 248, 0.4) 1px, transparent 1px), linear-gradient(to bottom, rgba(56, 189, 248, 0.4) 1px, transparent 1px)",
          backgroundSize: "56px 56px",
        }}
      />

      {showRain && (
        <div className="absolute inset-0 overflow-hidden motion-reduce:hidden">
          {RAIN_DROPS.map((drop, idx) => (
            <span
              key={idx}
              style={{
                left: drop.left,
                height: drop.height,
                animationDelay: drop.delay,
                animationDuration: drop.duration,
              }}
              className="absolute -top-16 w-px bg-gradient-to-b from-transparent via-cyan-300/40 to-transparent animate-rain"
            />
          ))}
        </div>
      )}

      {showWaves && (
        <div className="absolute inset-x-0 bottom-0 h-56 opacity-45">
          <svg
            viewBox="0 0 1440 220"
            preserveAspectRatio="none"
            className="absolute bottom-0 left-[-5%] w-[110%] h-48 animate-wave-slow"
          >
            <path
              fill="url(#waveGrad1)"
              d="M0,128L80,138.7C160,149,320,171,480,165.3C640,160,800,128,960,122.7C1120,117,1280,139,1360,149.3L1440,160L1440,220L1360,220C1280,220,1120,220,960,220C800,220,640,220,480,220C320,220,160,220,80,220L0,220Z"
            />
            <defs>
              <linearGradient id="waveGrad1" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#0284C7" stopOpacity="0.28" />
                <stop offset="50%" stopColor="#06B6D4" stopOpacity="0.34" />
                <stop offset="100%" stopColor="#0D9488" stopOpacity="0.25" />
              </linearGradient>
            </defs>
          </svg>

          <svg
            viewBox="0 0 1440 220"
            preserveAspectRatio="none"
            className="absolute bottom-0 left-[-5%] w-[110%] h-40 animate-wave-reverse"
          >
            <path
              fill="url(#waveGrad2)"
              d="M0,160L90,149.3C180,139,360,117,540,128C720,139,900,181,1080,186.7C1260,192,1350,160,1395,144L1440,128L1440,220L1395,220C1350,220,1260,220,1080,220C900,220,720,220,540,220C360,220,180,220,90,220L0,220Z"
            />
            <defs>
              <linearGradient id="waveGrad2" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#0EA5E9" stopOpacity="0.18" />
                <stop offset="50%" stopColor="#22D3EE" stopOpacity="0.24" />
                <stop offset="100%" stopColor="#14B8A6" stopOpacity="0.2" />
              </linearGradient>
            </defs>
          </svg>
        </div>
      )}
    </div>
  );
}
