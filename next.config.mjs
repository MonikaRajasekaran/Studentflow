/** @type {import('next').NextConfig} */
const nextConfig = {
  reactCompiler: true,
  
  // Production optimizations
  productionBrowserSourceMaps: false,
  
  // Optimization for large icon libraries and components
  experimental: {
    optimizePackageImports: [
      'react-icons/lu',
      'react-icons/fi',
      'react-icons/fa',
      'notiflix',
      'lucide-react'
    ],
  },

  // Environment variables
  env: {
    NEXT_PUBLIC_APP_ENV: process.env.NEXT_PUBLIC_APP_ENV || 'development',
    NEXT_PUBLIC_API_TIMEOUT: process.env.NEXT_PUBLIC_API_TIMEOUT || '30000',
  },

  // Security headers
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'X-Frame-Options',
            value: 'SAMEORIGIN',
          },
          {
            key: 'X-XSS-Protection',
            value: '1; mode=block',
          },
        ],
      },
    ];
  },
};

export default nextConfig;
