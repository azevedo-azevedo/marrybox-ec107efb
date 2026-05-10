import * as React from 'react';
import { cx } from '@/lib/cx';

type BtnProps = React.ButtonHTMLAttributes<HTMLButtonElement> & { block?: boolean };

export function PrimaryButton({ block, className, ...p }: BtnProps) {
  return (
    <button
      {...p}
      className={cx(
        'inline-flex items-center justify-center gap-2 h-[52px] px-[22px] rounded-full',
        'bg-ink text-bone font-medium text-[15px] tracking-tightish',
        'transition-transform hover:scale-[0.99] active:scale-[0.97] disabled:opacity-50',
        block && 'w-full',
        className,
      )}
    />
  );
}

export function SecondaryButton({ block, className, ...p }: BtnProps) {
  return (
    <button
      {...p}
      className={cx(
        'inline-flex items-center justify-center gap-2 h-[52px] px-[22px] rounded-full',
        'bg-transparent text-ink border border-line-2 font-medium text-[15px]',
        'transition-colors hover:bg-surface',
        block && 'w-full',
        className,
      )}
    />
  );
}

export function GhostButton({ block, className, ...p }: BtnProps) {
  return (
    <button
      {...p}
      className={cx(
        'inline-flex items-center justify-center gap-2 h-[52px] px-3 rounded-full',
        'bg-transparent text-ink-2 font-medium text-[15px] hover:text-ink',
        block && 'w-full',
        className,
      )}
    />
  );
}

export function TextField({
  label,
  hint,
  ...p
}: { label: string; hint?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-[12px] font-medium text-ink-2 tracking-wide">
        {label}{' '}
        {hint && <span className="text-ink-3 font-normal">· {hint}</span>}
      </label>
      <input
        {...p}
        className={cx(
          'h-[52px] px-4 rounded-[14px] bg-surface border border-line text-[15px] text-ink',
          'outline-none focus:border-ink-2 placeholder:text-ink-3',
          p.className,
        )}
      />
    </div>
  );
}

export function Toggle({
  on,
  onChange,
}: {
  on?: boolean;
  onChange?: (v: boolean) => void;
}) {
  const [internal, setInternal] = React.useState(!!on);
  const v = onChange ? !!on : internal;
  const flip = () => {
    if (onChange) onChange(!v);
    else setInternal((s) => !s);
  };
  return (
    <button
      onClick={flip}
      aria-pressed={v}
      className={cx(
        'w-11 h-[26px] rounded-full p-[3px] flex items-center transition-colors',
        v ? 'bg-ink justify-end' : 'bg-line-2 justify-start',
      )}
    >
      <span className="w-5 h-5 rounded-full bg-bone block" />
    </button>
  );
}

export function ImgPlaceholder({
  label = '',
  ratio = '1/1',
  dark = false,
  className = '',
}: {
  label?: string;
  ratio?: string;
  dark?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cx(
        'relative flex items-center justify-center rounded-lg text-[10px] uppercase tracking-[0.12em] font-mono',
        dark ? 'text-white/50' : 'text-ink-3',
        className,
      )}
      style={{
        aspectRatio: ratio,
        width: '100%',
        background: dark
          ? 'repeating-linear-gradient(135deg, rgba(255,255,255,0.05) 0 1px, transparent 1px 12px), rgba(255,255,255,0.04)'
          : 'repeating-linear-gradient(135deg, oklch(0.18 0.02 60 / 0.04) 0 1px, transparent 1px 12px), oklch(0.928 0.016 80)',
      }}
    >
      {label && <span className="px-2 text-center">{label}</span>}
    </div>
  );
}

export function MobileShell({
  children,
  dark = false,
  className = '',
}: {
  children: React.ReactNode;
  dark?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cx(
        'min-h-screen flex flex-col mx-auto w-full max-w-[440px]',
        dark ? 'bg-d-bg text-d-ink' : 'bg-bone text-ink',
        className,
      )}
    >
      {children}
    </div>
  );
}
