/**
 * Cloudflare Pages Function: /api
 * Proxies GET and POST requests to the Google Apps Script Web App URL
 * configured in Cloudflare Pages environment variable: APPS_SCRIPT_URL
 */

function corsHeaders() {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Content-Type': 'application/json; charset=utf-8',
  };
}

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: corsHeaders() });
}

export async function onRequestGet(context) {
  const scriptUrl = context.env.APPS_SCRIPT_URL;
  if (!scriptUrl) {
    return new Response(
      JSON.stringify({ ok: false, error: 'APPS_SCRIPT_URL is not configured yet.' }),
      { status: 503, headers: corsHeaders() }
    );
  }

  try {
    const res = await fetch(scriptUrl, {
      method: 'GET',
      redirect: 'follow',
      headers: { Accept: 'application/json' },
    });
    const text = await res.text();
    return new Response(text, {
      status: res.ok ? 200 : res.status,
      headers: {
        ...corsHeaders(),
        'Cache-Control': 'no-store',
      },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ ok: false, error: 'Could not reach the quilt log spreadsheet.' }),
      { status: 502, headers: corsHeaders() }
    );
  }
}

export async function onRequestPost(context) {
  const scriptUrl = context.env.APPS_SCRIPT_URL;
  if (!scriptUrl) {
    return new Response(
      JSON.stringify({ ok: false, error: 'APPS_SCRIPT_URL is not configured yet.' }),
      { status: 503, headers: corsHeaders() }
    );
  }

  try {
    const body = await context.request.text();
    const res = await fetch(scriptUrl, {
      method: 'POST',
      redirect: 'follow',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body,
    });
    const text = await res.text();
    return new Response(text, {
      status: res.ok ? 200 : res.status,
      headers: {
        ...corsHeaders(),
        'Cache-Control': 'no-store',
      },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ ok: false, error: 'Could not save changes to the spreadsheet.' }),
      { status: 502, headers: corsHeaders() }
    );
  }
}
