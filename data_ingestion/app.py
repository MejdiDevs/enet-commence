import os
from flask import Flask, request, jsonify
from flask_cors import CORS
from sentence_transformers import SentenceTransformer, CrossEncoder
import logging

app = Flask(__name__)
CORS(app)  # Allow React frontend to ping this API

# Load the model globally so it's ready for requests
print("Loading BAAI/bge-m3 embedding model...")
model = SentenceTransformer('BAAI/bge-m3')
# Load CrossEncoder Reranker
print("Loading CrossEncoder Reranker (cross-encoder/ms-marco-MiniLM-L-6-v2)...")
try:
    reranker = CrossEncoder('cross-encoder/ms-marco-MiniLM-L-6-v2')
except Exception as e:
    print(f"Warning: Could not load reranker model. Error: {e}")
    reranker = None

# Disable verbose HTTP logging for cleaner terminal
log = logging.getLogger('werkzeug')
log.setLevel(logging.ERROR)

@app.route('/embed', methods=['POST'])
def embed():
    data = request.json
    if not data or 'query' not in data:
        return jsonify({"error": "Missing 'query' field"}), 400
        
    query = data['query']
    
    try:
        # Generate the 1024-d vector for the query
        embedding = model.encode(query, normalize_embeddings=True).tolist()
        return jsonify({"embedding": embedding})
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/rerank', methods=['POST'])
def rerank():
    data = request.json
    if not data or 'query' not in data or 'texts' not in data:
        return jsonify({"error": "Missing 'query' or 'texts' field"}), 400
        
    query = data['query']
    texts = data['texts']
    
    if not texts:
        return jsonify({"scores": []})
        
    try:
        pairs = [[query, text] for text in texts]
        scores = reranker.predict(pairs).tolist()
        return jsonify({"scores": scores})
    except Exception as e:
        return jsonify({"error": str(e)}), 500

if __name__ == '__main__':
    print("=" * 60)
    print("  ENET'Commence Local Embedding API")
    print("  Listening on http://0.0.0.0:7860")
    print("=" * 60)
    app.run(host='0.0.0.0', port=7860)
