import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // Allow cross-origin requests from network IP during development
  // This fixes the warning: "Cross origin request detected from 192.168.1.7 to /_next/* resource"
  allowedDevOrigins: process.env.NODE_ENV === 'development' 
    ? [
        'http://localhost:3000',
        'http://127.0.0.1:3000',
        'http://192.168.1.7:3000', // Your current network IP
      ]
    : [],
};

export default nextConfig;
