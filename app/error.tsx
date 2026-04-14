"use client";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-background font-sans antialiased">
        <div className="flex flex-col items-center justify-center min-h-screen gap-6 px-4">
          <div className="text-center">
            <h1 className="text-6xl font-heading font-bold text-primary">
              500
            </h1>
            <h2 className="text-2xl font-heading font-semibold mt-4">
              Something went wrong
            </h2>
            <p className="mt-2 text-muted-foreground max-w-md">
              {error.message ||
                "An unexpected error occurred. Please try again."}
            </p>
          </div>
          <button
            onClick={reset}
            className="px-6 py-2.5 rounded-md bg-primary text-primary-foreground hover:bg-primary/90 transition-colors font-medium"
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
