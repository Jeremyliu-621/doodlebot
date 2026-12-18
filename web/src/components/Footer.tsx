import { Logo } from './Logo';
import { GITHUB_URL } from './SiteNav';

export function Footer() {
  return (
    <footer className="mt-20 px-6 py-8">
      <div className="mx-auto flex max-w-[1300px] flex-col items-center gap-4 border-t border-line pt-6 sm:flex-row sm:justify-between">
        <div className="flex items-center gap-2">
          <Logo className="h-6 w-6" />
          <span className="font-bold text-ink">doodlebot</span>
          <span className="text-muted">MIT © 2026</span>
        </div>
        <p className="text-center text-[14px] text-muted">
          Doodles from Google&apos;s{' '}
          <a className="underline underline-offset-2 hover:text-ink" href="https://github.com/googlecreativelab/quickdraw-dataset">
            Quick, Draw!
          </a>{' '}
          (CC BY 4.0). Actions by{' '}
          <a className="underline underline-offset-2 hover:text-ink" href="https://composio.dev">
            Composio
          </a>
          .
        </p>
        <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer" className="text-[15px] text-muted transition-colors hover:text-ink">
          GitHub
        </a>
      </div>
    </footer>
  );
}
