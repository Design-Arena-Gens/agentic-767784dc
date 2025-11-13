import './globals.css';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: "De Jongh's Panelbeating Centre - Digital Assistant",
  description:
    "Trusted auto body repair and spray-painting. Collision repair, dent removal, chassis straightening, rust treatment, resprays.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-gray-50 text-gray-900 antialiased">
        <div className="min-h-screen flex flex-col">
          <header className="border-b bg-white/80 backdrop-blur supports-[backdrop-filter]:bg-white/60">
            <div className="mx-auto max-w-5xl px-4 py-4 flex items-center gap-3">
              <div className="h-9 w-9 rounded-md bg-brand text-white grid place-items-center font-semibold">DJ</div>
              <div>
                <p className="text-lg font-semibold">De Jongh?s Panelbeating Centre</p>
                <p className="text-xs text-gray-500">Trusted collision repair & spray painting</p>
              </div>
            </div>
          </header>
          <main className="flex-1 mx-auto w-full max-w-5xl px-4 py-6">{children}</main>
          <footer className="border-t bg-white/80 backdrop-blur supports-[backdrop-filter]:bg-white/60">
            <div className="mx-auto max-w-5xl px-4 py-3 text-xs text-gray-500">
              ? {new Date().getFullYear()} De Jongh?s Panelbeating Centre. All rights reserved.
            </div>
          </footer>
        </div>
      </body>
    </html>
  );
}
