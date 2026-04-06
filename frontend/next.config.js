/** @type {import('next').NextConfig} */
module.exports = { webpack: (config) => { config.resolve.fallback = { fs: false, os: false, path: false, crypto: false }; return config; } };
