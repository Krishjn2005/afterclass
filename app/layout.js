import "./globals.css";
import Traffic from "./analytics";
export const metadata = {
  title: "Afterclass — Student jobs, internships & freelance work",
  description:
    "Discover ways to earn during college in India. Compare stipends, check requirements and learn the skills for your next opportunity.",
  icons: { icon: "/favicon.svg" },
};
export default function Layout({ children }) {
  return (
    <html lang="en-IN">
      <body>
        {children}
        {process.env.ANALYTICS_ENABLED === "true" && <Traffic />}
      </body>
    </html>
  );
}
