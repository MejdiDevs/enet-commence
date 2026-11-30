import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Read .env file manually
const envPath = path.resolve(__dirname, '.env');
const envContent = fs.readFileSync(envPath, 'utf8');
const env = {};
envContent.split('\n').forEach(line => {
    const [key, ...values] = line.split('=');
    if (key && values.length > 0) {
        env[key.trim()] = values.join('=').trim();
    }
});

const SUPABASE_URL = env['VITE_SUPABASE_URL'];
const SUPABASE_SERVICE_KEY = env['SUPABASE_SERVICE_ROLE_KEY'];

if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
    console.error("Missing Supabase credentials in .env");
    process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

const OLD_URL = "https://docs.google.com/document/d/1y4nu_3hMvCBDR6JP1_Rqlb7ue6S_UFdLpkjWqUooWP4/edit?usp=sharing";
const NEW_URL = "https://enet-commence.vercel.app/";

async function main() {
    console.log(`Searching for chunks with url = ${OLD_URL}...`);
    
    // Fetch all matching rows
    const { data: rows, error: fetchError } = await supabase
        .from('content_chunks')
        .select('*')
        .eq('url', OLD_URL);
        
    if (fetchError) {
        console.error("Error fetching rows:", fetchError);
        return;
    }
    
    if (!rows || rows.length === 0) {
        console.log("No rows found with that URL.");
        return;
    }
    
    console.log(`Found ${rows.length} rows to update. Updating...`);
    
    let successCount = 0;
    for (const row of rows) {
        const newSourceId = row.source_id.replace(OLD_URL, NEW_URL);
        const newText = row.text.replace(OLD_URL, NEW_URL);
        
        const { error: updateError } = await supabase
            .from('content_chunks')
            .update({
                url: NEW_URL,
                source_id: newSourceId,
                text: newText
            })
            .eq('id', row.id);
            
        if (updateError) {
            console.error(`Failed to update row ${row.id}:`, updateError);
        } else {
            successCount++;
        }
    }
    
    console.log(`Successfully updated ${successCount} out of ${rows.length} rows.`);
}

main();
