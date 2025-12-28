import './globals.css';

export const metadata = {
  title: 'StudyFlow',
  description: 'AI Study Planner'
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <main style={{ maxWidth: 960, margin: '0 auto', padding: 20 }}>{children}</main>
      </body>
    </html>
  );
}