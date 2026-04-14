/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "standalone",
  async redirects() {
    return [
      { source: "/login", destination: "/auth/login", permanent: false },
      { source: "/register", destination: "/auth/register", permanent: false },
      { source: "/dashboard", destination: "/teacher/dashboard", permanent: false },
      { source: "/dashboard/:path*", destination: "/teacher/dashboard/:path*", permanent: false },
      { source: "/quizzes", destination: "/teacher/dashboard", permanent: false },
      { source: "/quizzes/:path*", destination: "/teacher/quizzes/:path*", permanent: false },
      { source: "/sessions", destination: "/teacher/dashboard", permanent: false },
      { source: "/sessions/:path*", destination: "/teacher/sessions/:path*", permanent: false },
    ];
  },
};

export default nextConfig;
