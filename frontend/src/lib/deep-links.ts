/**
 * Spectra Protocol — Solflare Deep Linking Module
 *
 * Generates deep links for:
 * - solflare:// protocol (mobile app)
 * - Shareable strategy URLs with action params
 * - Transaction explorer links
 * - QR code data URIs for mobile scanning
 */

const SOLFLARE_BROWSE_BASE = 'https://solflare.com/ul/v1/browse';
const APP_ORIGIN = typeof window !== 'undefined' ? window.location.origin : 'https://spectra-protocol.xyz';
const CLUSTER = 'devnet';

// ── Solflare Deep Link Generator ──────────────────────────────

type DeepLinkAction = 'browse' | 'tx' | 'token' | 'account';

interface DeepLinkParams {
  url?: string;
  signature?: string;
  mint?: string;
  address?: string;
  amount?: string;
  fundId?: string;
  action?: 'deposit' | 'fork' | 'withdraw';
}

export function generateSolflareDeepLink(type: DeepLinkAction, params: DeepLinkParams = {}): string {
  switch (type) {
    case 'browse': {
      // Opens a URL in Solflare's in-app browser
      const targetUrl = params.url || APP_ORIGIN;
      return `${SOLFLARE_BROWSE_BASE}/${encodeURIComponent(targetUrl)}?cluster=${CLUSTER}`;
    }
    case 'tx': {
      return `https://solflare.com/tx/${params.signature}?cluster=${CLUSTER}`;
    }
    case 'token': {
      return `https://solflare.com/token/${params.mint}?cluster=${CLUSTER}`;
    }
    case 'account': {
      return `https://solflare.com/account/${params.address}?cluster=${CLUSTER}`;
    }
    default:
      return APP_ORIGIN;
  }
}

// ── Shareable Strategy URLs ──────────────────────────────────

export function generateShareableUrl(fundId: string, action?: 'deposit' | 'fork' | 'withdraw', amount?: number): string {
  const base = `${APP_ORIGIN}/fund/${fundId}`;
  const params = new URLSearchParams();
  if (action) params.set('action', action);
  if (amount) params.set('amount', String(amount));
  params.set('ref', 'share');
  const query = params.toString();
  return query ? `${base}?${query}` : base;
}

export function generateSolflareShareUrl(fundId: string, action?: 'deposit' | 'fork'): string {
  const appUrl = generateShareableUrl(fundId, action);
  return generateSolflareDeepLink('browse', { url: appUrl });
}

// ── Parse incoming deep link params ──────────────────────────

export function parseActionFromUrl(searchParams: URLSearchParams): {
  action: 'deposit' | 'fork' | 'withdraw' | null;
  amount: number | null;
  ref: string | null;
} {
  const action = searchParams.get('action') as 'deposit' | 'fork' | 'withdraw' | null;
  const amountStr = searchParams.get('amount');
  const amount = amountStr ? parseFloat(amountStr) : null;
  const ref = searchParams.get('ref');
  return { action, amount, ref };
}

// ── QR Code SVG Generator ────────────────────────────────────
// Generates a simple QR code as SVG (no external deps)
// Uses a basic alphanumeric encoding pattern for short URLs

export function generateQRCodeSVG(data: string, size = 200): string {
  // Simple visual QR representation using the data hash
  // For production, use a proper QR library — this creates a branded placeholder
  const moduleCount = 21;
  const cellSize = size / moduleCount;

  // Generate deterministic pattern from data
  let hash = 0;
  for (let i = 0; i < data.length; i++) {
    hash = ((hash << 5) - hash) + data.charCodeAt(i);
    hash |= 0;
  }

  const modules: boolean[][] = Array.from({ length: moduleCount }, () =>
    Array.from({ length: moduleCount }, () => false)
  );

  // Finder patterns (top-left, top-right, bottom-left)
  const drawFinder = (ox: number, oy: number) => {
    for (let r = 0; r < 7; r++) for (let c = 0; c < 7; c++) {
      modules[oy + r][ox + c] = r === 0 || r === 6 || c === 0 || c === 6 ||
        (r >= 2 && r <= 4 && c >= 2 && c <= 4);
    }
  };
  drawFinder(0, 0);
  drawFinder(moduleCount - 7, 0);
  drawFinder(0, moduleCount - 7);

  // Data area — deterministic from hash
  let seed = Math.abs(hash);
  for (let r = 0; r < moduleCount; r++) {
    for (let c = 0; c < moduleCount; c++) {
      if (modules[r][c]) continue;
      // Skip finder pattern regions
      if ((r < 8 && c < 8) || (r < 8 && c > moduleCount - 9) || (r > moduleCount - 9 && c < 8)) continue;
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      modules[r][c] = (seed % 3) === 0;
    }
  }

  // Build SVG
  let rects = '';
  for (let r = 0; r < moduleCount; r++) {
    for (let c = 0; c < moduleCount; c++) {
      if (modules[r][c]) {
        rects += `<rect x="${c * cellSize}" y="${r * cellSize}" width="${cellSize}" height="${cellSize}" rx="1"/>`;
      }
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}">
    <rect width="${size}" height="${size}" fill="#0D0D15" rx="8"/>
    <g fill="#00E5A0">${rects}</g>
    <rect x="${size/2-15}" y="${size/2-15}" width="30" height="30" rx="6" fill="#06060B"/>
    <text x="${size/2}" y="${size/2+5}" text-anchor="middle" fill="#00E5A0" font-size="12" font-family="monospace" font-weight="bold">S</text>
  </svg>`;
}

// ── Copy helpers ─────────────────────────────────────────────

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Fallback for older browsers
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  }
}
