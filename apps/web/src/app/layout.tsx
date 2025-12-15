import "./globals.css";
import Providers from "./providers";

export const metadata = {
  title: "Task Manager",
  description: "Drag and drop task manager",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="bg-gray-50 min-h-screen text-gray-900 font-sans">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
