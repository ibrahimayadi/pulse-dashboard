import './globals.css';

export const metadata = {
  title: 'Pulse Dashboard — Real-Time API Data Hub',
  description: 'A real-time dashboard pulling live data from multiple APIs. Built with React, Next.js, and modern web technologies.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
