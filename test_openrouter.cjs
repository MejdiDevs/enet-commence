const fetch = require('node-fetch');
async function run() {
    const systemPrompt = `You are the ENET'Commence guidance agent for ENET'Com Sfax. You have access to the 'search_knowledge_base' tool. Use it ONCE to look up information before answering factual questions about the school. 

CRITICAL RULES: 
1) ALWAYS base your answers STRICTLY on the search results. If the search results do not contain the specific information requested, explicitly state that the information is not available. 
2) Provide concise answers. If the user asks for a general summary (e.g. 'tell me about GT'), do NOT include granular numerical data like admission ranks unless explicitly requested. 
3) Do NOT call the tool more than once per turn. 
4) If the user is just saying hello, thanking you, or making small talk, DO NOT use the tool—just reply naturally. 
5) Always answer in the same language the user asked in. 
6) Never output raw JSON or tool call syntax in your response.
7) When writing your response, ALWAYS use beautiful Markdown formatting (bolding, lists, etc) and natural language. DO NOT hallucinate names in your search query unless the user typed them.`;

    const TOOLS_SCHEMA = [
        {
            type: 'function',
            function: {
                name: 'search_knowledge_base',
                description: "Search the ENET'Com knowledge base. ALWAYS call this tool before answering any factual question.",
                parameters: {
                    type: 'object',
                    properties: {
                        query: { type: 'string' }
                    },
                    required: ['query']
                }
            }
        }
    ];

    const payload = {
        model: 'meta-llama/llama-3.3-70b-instruct',
        messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: 'What engineering programs does enetcom have' }
        ],
        tools: TOOLS_SCHEMA,
        tool_choice: 'auto',
        stream: false,
        temperature: 0.2,
        top_p: 0.9
    };

    const res = await fetch('https://chatbot-proxy.turtlesayin.workers.dev/openrouter', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
    });

    const data = await res.json();
    console.log(JSON.stringify(data.choices[0].message, null, 2));
}
run();
