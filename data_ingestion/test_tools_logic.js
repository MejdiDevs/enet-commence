import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config({ path: '../.env' });

const supabase = createClient(process.env.VITE_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY);

async function testExecute() {
    const vectorQuery = "tell me about GT";
    
    // Simulate expanding query
    const expansions = {
        'GT': 'Génie de Télécommunications',
        'GEC': 'Génie Electronique et des Communications',
        'IDSD': 'Ingénierie des Données et Systèmes Décisionnels',
        'GL': 'Génie Logiciel',
        'GII': 'Génie Informatique Industrielle',
        'PT': 'Physique et Technologie',
        'ranks': "rangs d'admission"
    };

    let expandedQuery = vectorQuery;
    for (const [acronym, fullText] of Object.entries(expansions)) {
        const regex = new RegExp(`\\b${acronym}\\b`, 'gi');
        expandedQuery = expandedQuery.replace(regex, `${acronym} ${fullText}`);
    }

    const vectorRes = await fetch("http://127.0.0.1:8000/embed", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: expandedQuery })
    });
    
    const { embedding } = await vectorRes.json();
    const { data: vectorResults } = await supabase.rpc("match_content_chunks", {
        query_embedding: embedding,
        match_threshold: 0.25,
        match_count: 20
    });

    const maxSimilarity = vectorResults[0].similarity || 0;
    const isolatedUrls = new Set();
    for (const r of vectorResults) {
        if (r.similarity >= maxSimilarity - 0.05 && r.url) {
            isolatedUrls.add(r.url);
        }
    }

    let finalChunks = [];
    const uniqueUrlsArray = Array.from(isolatedUrls);
    
    if (uniqueUrlsArray.length > 0) {
        const { data: fullDocs } = await supabase
            .from('content_chunks')
            .select('id, source_type, section_type, title, text, url')
            .in('url', uniqueUrlsArray);
            
        if (fullDocs) {
            finalChunks = fullDocs.sort((a, b) => (a.title || '').localeCompare(b.title || ''));
        }
    } else {
        finalChunks = vectorResults;
    }

    const uniqueTitles = new Set();
    const richData = [];
    
    for (const r of finalChunks) {
        let baseTitle = (r.title || '').replace(/\s*\(Part\s*\d+\)\s*$/i, '').trim();
        if (!baseTitle) continue;
        
        if (!uniqueTitles.has(baseTitle)) {
            uniqueTitles.add(baseTitle);
            if (baseTitle.length > 50) baseTitle = baseTitle.substring(0, 50) + "...";
            
            let displayType = r.section_type;
            if (!displayType || displayType === 'generic') {
                displayType = r.source_type === 'pdf' ? 'document' : 'resource';
            }
            
            richData.push({
                type: displayType,
                title: baseTitle,
                url: r.url
            });
        }
    }

    console.log("RICH DATA OUTPUT:", JSON.stringify(richData, null, 2));
}

testExecute().catch(console.error);
