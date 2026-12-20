// Shared Tailwind classes, so every button, field and card looks the same.
// Pick one per element, e.g. <button className={ui.primary}>.

const focus = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink';

// No size, corners or padding: fields with an icon or button inside add their own.
const inputBase =
  'w-full border-[1.5px] border-ink bg-white text-ink placeholder:text-muted outline-none transition-shadow focus:ring-4 focus:ring-emerald/30 disabled:bg-mist aria-[invalid=true]:border-pink-ink aria-[invalid=true]:bg-pink/30 aria-[invalid=true]:focus:ring-pink';

const button = `inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 text-[15px] font-bold whitespace-nowrap transition-colors duration-150 ease-out disabled:cursor-not-allowed disabled:opacity-50 ${focus}`;
// Same, for buttons inside cards: smaller text and padding, still 44 px tall to tap.
const buttonSmall = `inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full px-4 text-sm font-bold whitespace-nowrap transition-colors duration-150 ease-out disabled:cursor-not-allowed disabled:opacity-50 ${focus}`;

export const ui = {
  focus,
  // Pill shape, size and focus ring only: add your own colours.
  button,
  buttonSmall,

  // Buttons (all pills, at least 44 px tall)
  primary: `${button} bg-ink text-white hover:bg-ink/85`,
  accent: `${button} bg-emerald text-emerald-ink hover:bg-[#00965f]`,
  outline: `${button} border-[1.5px] border-ink bg-white text-ink hover:bg-mist`,
  danger: `${button} border-[1.5px] border-pink-ink bg-pink text-pink-ink hover:bg-[#ffc2d1]`,
  link: `rounded font-bold text-ink underline decoration-[1.5px] underline-offset-4 hover:decoration-emerald ${focus}`,

  // Form fields (16 px text so phones don't zoom in)
  label: 'block text-sm font-bold',
  hint: 'text-sm text-muted',
  error: 'text-sm font-medium text-pink-ink',
  inputBase,
  input: `${inputBase} min-h-11 rounded-2xl px-4 py-2.5 text-base`,

  // Surfaces
  card: 'rounded-[28px] border-[1.5px] border-ink bg-white',
  cardSmall: 'rounded-[20px] border-[1.5px] border-ink bg-white',
  skeleton: 'rounded-[20px] bg-mist motion-safe:animate-pulse',

  // Page titles
  title: 'text-[30px] leading-tight font-extrabold tracking-tight',
  lead: 'mt-1 text-muted',
};
