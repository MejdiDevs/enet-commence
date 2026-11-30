import { supabase } from './supabaseClient';

export const TOOLS_SCHEMA = [
    {
        type: "function",
        function: {
            name: "search_knowledge_base",
            description: "Search the ENET'Com knowledge base for detailed information about programs, tracks, admission ranks, student life, clubs, contacts, events, or anything else about the school. Use this tool when you need specific details beyond your baseline knowledge.",
            parameters: {
                type: "object",
                properties: {
                    query: { type: "string", description: "A clear, specific search query in the language most likely to match the source documents (French for academic content). For example: 'filières proposées par ENET Com', 'rangs d admission GT', 'clubs étudiants', 'activités sportives'." }
                },
                required: ["query"]
            }
        }
    }
];

export const executeTool = async (toolName, toolArgs = {}) => {
    try {
        switch (toolName) {
            case "search_knowledge_base": {
                let query = toolArgs.query || '';

                let vectorResults = [];
                try {
                    // 1. Fetch Embeddings via OpenRouter Proxy
                    const proxyBaseUrl = import.meta.env.VITE_PROXY_URL || 'https://chatbot-proxy.turtlesayin.workers.dev';

                    const vectorRes = await fetch(`${proxyBaseUrl}/embeddings`, {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                            model: "baai/bge-m3",
                            input: query
                        })
                    });

                    if (vectorRes.ok) {
                        const payload = await vectorRes.json();
                        let rawEmbedding = payload.data[0].embedding;

                        // L2 Normalize the vector locally before querying Supabase
                        // Inner Product distance in Supabase match_content_chunks requires L2 normalized vectors!
                        const magnitude = Math.sqrt(rawEmbedding.reduce((sum, val) => sum + val * val, 0));
                        const normalizedEmbedding = rawEmbedding.map(val => val / magnitude);

                        // 2. Query Supabase
                        const { data } = await supabase.rpc("match_content_chunks", {
                            query_embedding: normalizedEmbedding,
                            match_threshold: 0.0, // get all positive matches to evaluate full documents
                            match_count: 40 // Broad pool of chunks
                        });
                        if (data) vectorResults = data;
                    } else {
                        console.error("Embeddings proxy error:", await vectorRes.text());
                    }
                } catch (e) {
                    console.warn("Vector search failed:", e);
                }

                if (vectorResults.length === 0) return { resultString: "No relevant information found in the knowledge base.", richData: [] };

                // === DOCUMENT RERANKING ===
                // We use OpenRouter's Rerank API (cohere/rerank-v3.5) to perfectly re-score the chunks

                // 1. Group chunks by document
                const documentScores = {};
                for (const c of vectorResults) {
                    const url = c.url;
                    if (!documentScores[url]) {
                        let baseTitle = (c.title || '').split(' (Part ')[0].trim();
                        if (baseTitle.length > 50) baseTitle = baseTitle.substring(0, 50) + "...";

                        documentScores[url] = {
                            title: baseTitle,
                            url: url,
                            section_type: c.section_type || 'generic',
                            source_type: c.source_type || 'document',
                            is_official: url.includes('enetcom.rnu.tn'),
                            chunks: []
                        };
                    }
                    documentScores[url].chunks.push(c);
                }

                // Format documents for the reranker
                const docArray = Object.values(documentScores);
                // The reranker expects a list of text strings. We will combine the top 3 chunks for better context.
                const textsToRerank = docArray.map(doc => {
                    const combinedText = doc.chunks.slice(0, 3).map(c => c.text).join("\\n\\n...");
                    return `Title: ${doc.title}\\nContent: ${combinedText}`;
                });

                let scoredDocs = [...docArray];
                try {
                    const proxyBaseUrl = import.meta.env.VITE_PROXY_URL || 'https://chatbot-proxy.turtlesayin.workers.dev';
                    const rerankRes = await fetch(`${proxyBaseUrl}/rerank`, {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                            model: "cohere/rerank-4-fast",
                            query: query,
                            documents: textsToRerank,
                            top_n: 3
                        })
                    });

                    if (rerankRes.ok) {
                        const rerankPayload = await rerankRes.json();
                        // OpenRouter returns { results: [{ index: 0, relevance_score: 0.9 }, ...] }
                        const newScoredDocs = [];
                        for (const result of rerankPayload.results) {
                            const doc = docArray[result.index];
                            doc.doc_score = result.relevance_score;
                            newScoredDocs.push(doc);
                        }
                        scoredDocs = newScoredDocs;
                    } else {
                        console.warn("Rerank failed, falling back to embedding max similarity:", await rerankRes.text());
                        scoredDocs = docArray.map(doc => {
                            doc.doc_score = Math.max(...doc.chunks.map(c => c.similarity));
                            return doc;
                        });
                        scoredDocs.sort((a, b) => b.doc_score - a.doc_score);
                        scoredDocs = scoredDocs.slice(0, 3);
                    }
                } catch (e) {
                    console.warn("Rerank error:", e);
                    scoredDocs = docArray.map(doc => {
                        doc.doc_score = Math.max(...doc.chunks.map(c => c.similarity));
                        return doc;
                    });
                    scoredDocs.sort((a, b) => b.doc_score - a.doc_score);
                    scoredDocs = scoredDocs.slice(0, 3);
                }

                // 3. Keep top 3 highest scoring documents
                const finalDocs = scoredDocs;

                // 4. Fetch FULL text for these top documents so LLM doesn't miss details
                const topUrls = finalDocs.map(d => d.url);
                let fullChunks = [];
                try {
                    const { data: chunksData } = await supabase
                        .from('content_chunks')
                        .select('id, url, text')
                        .in('url', topUrls)
                        .order('id', { ascending: true });

                    if (chunksData) fullChunks = chunksData;
                } catch (e) {
                    console.error("Failed to fetch full document chunks:", e);
                }

                // Reconstruct full text and populate rich data
                let resultString = "Search Results (Full Documents):\n\n";
                const richData = [];

                for (const doc of finalDocs) {
                    // Extract chunks belonging to this document
                    const docChunks = fullChunks.filter(c => c.url === doc.url);
                    // Try to order them naturally (assuming they have ' (Part X)' in the title, or order by ID if created sequentially)
                    docChunks.sort((a, b) => a.id - b.id);

                    for (const chunk of docChunks) {
                        resultString += `[Source: ${doc.title}]\n${chunk.text}\n\n`;
                    }
                }

                // Only show the top-scoring doc as a card.
                // Additional cards come from URLs the LLM references in its answer
                // (handled by the useEffect in AIChatBot.jsx).
                // This prevents irrelevant docs from polluting the sidebar/cards.
                if (finalDocs.length > 0) {
                    const topDoc = finalDocs[0];
                    let displayType = topDoc.section_type;
                    if (!displayType || displayType === 'generic') {
                        displayType = topDoc.source_type === 'pdf' ? 'document' : 'resource';
                    }
                    richData.push({
                        type: displayType,
                        title: topDoc.title,
                        url: topDoc.url
                    });
                }

                return { resultString, richData };
            }
            default:
                return { resultString: `Error: Unknown tool ${toolName}`, richData: [] };
        }
    } catch (err) {
        return { resultString: `Error executing tool: ${err.message}`, richData: [] };
    }
};
