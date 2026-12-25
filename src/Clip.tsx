/** The steel clip at the top of a page. */
export const Clip = ({ className = "" }: { className?: string }) => (
  <svg viewBox="0 0 200 84" className={`lift ${className}`} aria-hidden="true">
    <path d="M68 34V22a32 20 0 0 1 64 0v12" fill="none" stroke="#a59dab" strokeWidth="9" /><path d="M68 30V20a32 18 0 0 1 64 0" fill="none" stroke="#e6e0e8" strokeWidth="2.5" opacity=".7" />
    <path d="M22 34h156l14 40a6 6 0 0 1-6 8H14a6 6 0 0 1-6-8Z" fill="url(#clip)" /><path d="M24 38h152" stroke="#fff" strokeOpacity=".45" strokeWidth="2" /><path d="M10 74h180" stroke="#1d1420" strokeOpacity=".3" strokeWidth="3" />
    <defs><linearGradient id="clip" x2="0" y2="1"><stop stopColor="#8f8797" /><stop offset=".5" stopColor="#5d5665" /><stop offset="1" stopColor="#3e3946" /></linearGradient></defs>
  </svg>
);
export const Mark = () => <svg viewBox="0 0 64 64" className="h-9 w-9" aria-hidden="true"><rect width="64" height="64" rx="15" fill="#5a209f" /><path d="M16 17h32v37H16z" fill="#f1e7d6" /><path d="M25 10h14l3 11H22z" fill="#8f8797" /><path d="M22 31h13M22 40h20" stroke="#1d1420" strokeWidth="3.4" strokeLinecap="round" /><path d="M39 26v10" stroke="#c9517f" strokeWidth="3.4" strokeLinecap="round" /><path d="M46 35v10" stroke="#8f45e2" strokeWidth="3.4" strokeLinecap="round" /></svg>;
