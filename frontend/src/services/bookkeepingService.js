import { CONFIG } from 'src/config-global';

import { supabase } from 'src/auth/context/jwt/supabaseClient';

function isJsonResponse(response) {
  try {
    const ct = response.headers.get('content-type') || '';
    return ct.includes('application/json');
  } catch (_) { return false; }
}

async function parseJsonSafe(response) {
  if (isJsonResponse(response)) {
    try { return await response.json(); } catch (_) { return null; }
  }
  return null;
}

// Helper function for authenticated requests using Supabase
async function authenticatedRequest(url, options = {}) {
  try {
    // Get the current session from Supabase
    const { data: { session }, error } = await supabase.auth.getSession();
    
    if (error || !session) {
      throw new Error('No authentication session available');
    }

    const defaultOptions = {
      headers: {
        'Authorization': `Bearer ${session.access_token}`,
        'Content-Type': 'application/json',
        ...options.headers,
      },
      credentials: 'include',
    };

    // Prefer relative '/api' to use Next.js proxy and avoid localhost/port issues
    // Do this in both browser and SSR. When running inside Next.js, a relative path
    // will be rewritten to the backend per next.config.mjs rewrites.
    let finalUrl = url;
    try {
      const base = (CONFIG.site.serverUrl || '').replace(/\/$/, '');
      if (base && url.startsWith(base)) {
        finalUrl = url.slice(base.length) || '/';
      }
      // Also normalize explicit localhost/127.0.0.1:3001 URLs to relative
      if (/^https?:\/\/(localhost|127\.0\.0\.1)(:3001)?\//i.test(finalUrl)) {
        finalUrl = finalUrl.replace(/^https?:\/\/(localhost|127\.0\.0\.1)(:3001)?/i, '');
      }
    } catch (_) { /* noop */ }

    const response = await fetch(finalUrl, { ...defaultOptions, ...options });
    
    // If we get a 401/403, the token might be invalid
    if (response.status === 401 || response.status === 403) {
      // Try to parse error JSON; fall back to status text
      const j = await parseJsonSafe(response);
      const msg = (j && (j.message || j.error)) || 'Authentication failed. Please log in again.';
      throw new Error(msg);
    }

    return response;
  } catch (error) {
    console.error('Bookkeeping Service: Authenticated request error:', error);
    throw error;
  }
}

// ============================================
// BOOKKEEPING API
// ============================================

export const bookkeepingApi = {
  // Get quarterly sales totals for tax calculation
  async getQuarterlySales(quarter = 1, year = 2025) {
    try {
      const params = new URLSearchParams();
      params.append('quarter', quarter.toString());
      params.append('year', year.toString());
      
      // Prefer proxy path first to avoid localhost/port issues; fall back to direct URL
      const relativeUrl = `/api/bookkeeping/quarterly-sales?${params.toString()}`;
      let response;
      try {
        response = await authenticatedRequest(relativeUrl);
      } catch (_) {
        const directUrl = `${CONFIG.site.serverUrl}/api/bookkeeping/quarterly-sales?${params.toString()}`;
        response = await authenticatedRequest(directUrl);
      }
      const data = await parseJsonSafe(response);
      
      if (!response.ok) {
        // Graceful fallback to zeroed data so UI can render
        return { quarter, year, totalSales: 0, totalCash: 0, totalFees: 0, receiptCount: 0, receipts: [] };
      }
      if (!data || !data.data) return { quarter, year, totalSales: 0, totalCash: 0, totalFees: 0, receiptCount: 0, receipts: [] };
      
      return data.data;
    } catch (error) {
      console.error('Error fetching quarterly sales:', error);
      // Final fallback, never crash the UI
      return { quarter, year, totalSales: 0, totalCash: 0, totalFees: 0, receiptCount: 0, receipts: [] };
    }
  },

  // Get all cash receipts
  async getCashReceipts() {
    try {
      const url = `${CONFIG.site.serverUrl}/api/bookkeeping/cash-receipts`;
      const response = await authenticatedRequest(url);
      const data = await parseJsonSafe(response);
      
      if (!response.ok) {
        const msg = (data && data.message) || response.statusText || 'Failed to fetch cash receipts';
        throw new Error(msg);
      }
      
      return (data && data.data) || { receipts: [] };
    } catch (error) {
      console.error('Error fetching cash receipts:', error);
      throw new Error(error.message || 'Failed to fetch cash receipts');
    }
  },

  // Get ledger summary
  async getLedgerSummary() {
    try {
      const url = `${CONFIG.site.serverUrl}/api/bookkeeping/ledger/summary`;
      const response = await authenticatedRequest(url);
      const data = await parseJsonSafe(response);
      
      if (!response.ok) {
        const msg = (data && data.message) || response.statusText || 'Failed to fetch ledger summary';
        throw new Error(msg);
      }
      
      return (data && data.data) || { summary: [], accounts: [] };
    } catch (error) {
      console.error('Error fetching ledger summary:', error);
      throw new Error(error.message || 'Failed to fetch ledger summary');
    }
  }
};
