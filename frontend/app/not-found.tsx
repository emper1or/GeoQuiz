import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen gap-6 px-4 bg-background font-sans antialiased">
      <div className="text-center">
        <h1 className="text-8xl font-heading font-bold text-primary">404</h1>
        <h2 className="text-2xl font-heading font-semibold mt-4">Page not found</h2>
        <p className="mt-2 text-muted-foreground max-w-md">
          The page you are looking for does not exist.
        </p>
      </div>
      <Link
        href="/"
        className="px-6 py-2.5 rounded-md bg-primary text-primary-foreground hover:bg-primary/90 transition-colors font-medium"
      >
        Go home
      </Link>
    </div>
  );
}
