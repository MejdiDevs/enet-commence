import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
const envFile = fs.readFileSync('.env', 'utf-8');
const env = {};
envFile.split('\n').forEach(line => {
    const [key, ...val] = line.split('=');
    if (key && val) env[key.trim()] = val.join('=').trim().replace(/['"]/g, '');
});

const supabase = createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_ANON_KEY);

async function run() {
    const query = "How is the internship process";
    console.log("Query:", query);

    const vectorRes = await fetch("http://127.0.0.1:8000/embed", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query })
    });
    const { embedding } = await vectorRes.json();
    console.log("Got embedding");

    const { data: vectorResults, error } = await supabase.rpc("match_content_chunks", {
        query_embedding: embedding, match_threshold: 0.0, match_count: 40
    });
    if (error) { console.error("RPC Error:", error); return; }
    console.log("Vector chunks:", vectorResults.length);
    
    // Check what is inside one chunk
    console.log("Sample chunk:", Object.keys(vectorResults[0]));
    console.log("Is Training Internships Progress in vectorResults?", vectorResults.some(c => c.title && c.title.includes('Internship')));

    const documentScores = {};
    for (const c of vectorResults) {
        const url = c.url;
        if (!documentScores[url]) {
            documentScores[url] = { title: c.title, url: url, is_official: url.includes('enetcom.rnu.tn'), chunks: [] };
        }
        documentScores[url].chunks.push(c);
    }
    
    let chunkIdsToFetch = [];
    for (const url in documentScores) {
        const sortedChunks = documentScores[url].chunks.sort((a, b) => b.similarity - a.similarity);
        const top3 = sortedChunks.slice(0, 3);
        documentScores[url].topChunks = top3;
        chunkIdsToFetch.push(...top3.map(c => c.id));
    }
    console.log("IDs to fetch:", chunkIdsToFetch.length);

    let fetchedTexts = {};
    if (chunkIdsToFetch.length > 0) {
        const { data, error: textErr } = await supabase.from('content_chunks').select('id, text').in('id', chunkIdsToFetch);
        if (textErr) console.error("Text fetch error:", textErr);
        if (data) {
            console.log("Fetched texts:", data.length);
            for (const row of data) {
                fetchedTexts[row.id] = row.text;
            }
        }
    }

    const rerankPayloadTexts = [];
    const rerankMapping = [];
    for (const url in documentScores) {
        const texts = documentScores[url].topChunks.map(c => fetchedTexts[c.id]).filter(t => t);
        for (const text of texts) {
            rerankPayloadTexts.push(text);
            rerankMapping.push(url);
        }
    }
    console.log("Rerank payload length:", rerankPayloadTexts.length);

    // Use Dense Vectors explicitly to bypass CrossEncoder language barrier
    // Use pure Dense Vectors
    let scoredDocs = Object.values(documentScores).map(doc => {
        // Take the maximum similarity score among the chunks to prevent boilerplate penalization
        let score = Math.max(...doc.chunks.map(c => c.similarity));
        if (doc.url.includes('/academics/')) {
            score += 0.1;
        }
        doc.doc_score = score;
        return doc;
    });

    scoredDocs.sort((a, b) => b.doc_score - a.doc_score);
    console.log("Top 10 Dense Vector docs:");
    for (const d of scoredDocs.slice(0,10)) {
        console.log(`[${d.is_official?'OFFICIAL':'MANUAL'}] Score: ${d.doc_score.toFixed(4)} | ${d.title}`);
    }

    const finalDocs = [];
    if (scoredDocs.length > 0) {
        // Unconditionally take the highest official and highest manual
        const topOfficial = scoredDocs.find(d => d.is_official);
        const topManual = scoredDocs.find(d => !d.is_official);
        
        if (topOfficial) finalDocs.push(topOfficial);
        if (topManual) finalDocs.push(topManual);
    }
    console.log("\nSELECTED DOCS:");
    for (const d of finalDocs) {
        console.log(`- [${d.is_official?'OFFICIAL':'MANUAL'}] ${d.title} (${d.doc_score.toFixed(4)})`);
    }
}
run();
