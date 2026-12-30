export default function Logo({ subtitle }) {
  return (
    <span className="flex items-center gap-2.5">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white p-1">
        <img src="/rit-logo.png" alt="" className="h-full w-full object-contain" />
      </span>
      <span className="leading-tight text-white">
        <span className="block text-[17px] font-bold">AlumniBridge</span>
        {subtitle && <span className="block text-xs text-white/70">{subtitle}</span>}
      </span>
    </span>
  );
}
