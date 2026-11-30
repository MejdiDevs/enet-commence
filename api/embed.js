import https from 'https';

export default async function handler(req, res) {
    try {
        console.log("Endpoint hit!");
        // Safely parse body regardless of whether it's Edge or Node
        let body;
        if (req.body && typeof req.body === 'object') {
            body = req.body;
        } else if (req.json) {
            body = await req.json();
        } else {
            return res.status(400).json({ error: 'Could not parse request body' });
        }

        const query = body.query || body.inputs;
        if (!query) {
            return res.status(400).json({ error: 'Missing query parameter' });
        }

        const hfToken = process.env.VITE_HF_API_KEY?.trim();
        if (!hfToken) {
            console.error("Missing HF Token");
            return res.status(500).json({ error: 'HF API Key is not configured on the server.' });
        }

        console.log("Calling Hugging Face API via native HTTPS...");
        
        const hfResponse = await new Promise((resolve, reject) => {
            const reqData = JSON.stringify({ inputs: query });
            const options = {
                hostname: 'api-inference.huggingface.co',
                port: 443,
                path: '/pipeline/feature-extraction/BAAI/bge-m3',
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${hfToken}`,
                    'User-Agent': 'CSTAM-Chatbot-Backend/1.0',
                    'Content-Length': Buffer.byteLength(reqData)
                }
            };

            const request = https.request(options, (response) => {
                let dataChunks = '';
                response.on('data', (chunk) => { dataChunks += chunk; });
                response.on('end', () => {
                    resolve({
                        status: response.statusCode,
                        ok: response.statusCode >= 200 && response.statusCode < 300,
                        data: dataChunks
                    });
                });
            });

            request.on('error', (e) => {
                reject(e);
            });

            request.write(reqData);
            request.end();
        });

        console.log("HF API Status:", hfResponse.status);
        if (!hfResponse.ok) {
            console.error("HF Error Body:", hfResponse.data);
            return res.status(hfResponse.status).json({ error: "Upstream API error", details: hfResponse.data });
        }

        const data = JSON.parse(hfResponse.data);
        if (!Array.isArray(data)) {
            return res.status(503).json({ error: "HF returned an error", details: data });
        }

        let embedding = Array.isArray(data[0]) ? data[0] : data;
        if (!Array.isArray(embedding)) {
             return res.status(500).json({ error: "Embedding is not an array", details: embedding });
        }

        const magnitude = Math.sqrt(embedding.reduce((sum, val) => sum + val * val, 0));
        embedding = embedding.map(val => val / magnitude);

        console.log("Success! Returning normalized vector.");
        return res.status(200).json({ embedding });

    } catch (error) {
        console.error("CRASH:", error.name, error.message, error.stack);
        // Fallback for Vercel if res.status doesn't exist for some reason
        if (res && typeof res.status === 'function') {
            return res.status(500).json({ error: "Server Crash", message: error.message });
        }
        return new Response(JSON.stringify({ error: "Server Crash", message: error.message }), { status: 500, headers: { 'Content-Type': 'application/json' }});
    }
}
