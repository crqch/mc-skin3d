// @ts-check
 
/** @type {import('next').NextConfig} */
const nextConfig = {
    experimental: {
        optimizePackageImports: ['@icons-pack/react-simple-icons', 'framer-motion'],
      },
  }
   
  module.exports = nextConfig