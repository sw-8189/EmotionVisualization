export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: corsHeaders() })
    }

    if (request.method === 'GET') {
      return json({ ok: true, message: 'proxy is running' })
    }

    if (request.method !== 'POST') {
      return json({ error: 'Method Not Allowed' }, 405)
    }

    try {
      const body = await request.json()
      const appId = String(body?.appId ?? '').trim()
      const payload = body?.request

      if (!appId || !payload) {
        return json({ error: 'Missing appId or request payload' }, 400)
      }
      if (!env.DASHSCOPE_API_KEY) {
        return json({ error: 'Server secret not configured' }, 500)
      }

      const controller = new AbortController()
      const timeout = setTimeout(() => controller.abort('upstream timeout'), 25000)
      let resp
      try {
        resp = await fetch('https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${env.DASHSCOPE_API_KEY}`,
            'X-DashScope-App-Id': appId,
          },
          body: JSON.stringify(payload),
          signal: controller.signal,
        })
      } catch (error) {
        if (String(error).includes('timeout') || String(error).includes('aborted')) {
          return json({ error: 'Upstream timeout, please retry' }, 504)
        }
        return json({ error: `Upstream request failed: ${String(error)}` }, 502)
      } finally {
        clearTimeout(timeout)
      }

      const text = await resp.text()
      return new Response(text, {
        status: resp.status,
        headers: {
          ...corsHeaders(),
          'Content-Type': 'application/json; charset=utf-8',
        },
      })
    } catch (error) {
      return json({ error: String(error) }, 500)
    }
  },
}

function corsHeaders() {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
  }
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      ...corsHeaders(),
      'Content-Type': 'application/json; charset=utf-8',
    },
  })
}
