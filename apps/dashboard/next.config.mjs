/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ['@pramaan/ui', '@pramaan/pipeline', '@pramaan/db'],
  webpack: (config) => {
    config.resolve.extensionAlias = {
      '.js': ['.ts', '.tsx', '.js', '.jsx'],
      '.jsx': ['.tsx', '.jsx'],
    };
    return config;
  },
};

export default nextConfig;
