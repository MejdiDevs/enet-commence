import { createClient } from '@supabase/supabase-js';
import fs from 'fs';

const envFile = fs.readFileSync('.env', 'utf-8');
const env = {};
envFile.split('\n').forEach(line => {
    const [key, ...val] = line.split('=');
    if (key && val) env[key.trim()] = val.join('=').trim().replace(/['"]/g, '');
});

const supabase = createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_ANON_KEY);

async function debugQuery(query) {
    console.log("\n" + "=".repeat(80));
    console.log("QUERY:", query);
    console.log("=".repeat(80));

    const vectorRes = await fetch("http://127.0.0.1:8000/embed", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query })
    });
    const { embedding } = await vectorRes.json();

    const { data: results, error } = await supabase.rpc("match_content_chunks", {
        query_embedding: embedding, match_threshold: 0.0, match_count: 40
    });
    if (error) { console.error("ERROR:", error); return; }

    const docs = {};
    for (const c of results) {
        if (!docs[c.url]) docs[c.url] = { title: (c.title || '').split(' (Part ')[0].trim(), url: c.url, chunks: [], is_official: c.url.includes('enetcom.rnu.tn') };
        docs[c.url].chunks.push(c);
    }

    let scored = Object.values(docs).map(d => {
        d.score = Math.max(...d.chunks.map(c => c.similarity));
        return d;
    }).sort((a, b) => b.score - a.score);

    console.log("\nTOP 5 DOCS:");
    for (const d of scored.slice(0, 5)) {
        const type = d.is_official ? 'OFF' : 'MAN';
        console.log(`  ${d.score.toFixed(4)} [${type}] ${d.title}`);
    }

    const topOff = scored.find(d => d.is_official);
    const topMan = scored.find(d => !d.is_official);
    console.log("CURRENT: " + (topOff?.title || 'none') + " + " + (topMan?.title || 'none'));
}

async function main() {
    await debugQuery("Tell me about Telecommunications GT");
    await debugQuery("Telecommunications engineering");
}
main();
