# backend/services.py 

import httpx

from core import (
    embedding_model,
    collection,
    genai,
    openrouter_client,
    YDC_API_URL,
    YDC_API_KEY
)

def get_rag_context(query: str) -> str:
    """
    Embeds a query and retrieves the most relevant context from ChromaDB.
    """
    print(f"RAG: Retrieving context for query: '{query}'")
    try:
        query_embedding = embedding_model.encode([query])[0].tolist()
        results = collection.query(
            query_embeddings=[query_embedding],
            n_results=2
        )
        if not results['documents'][0]:
             print("RAG: No context found in DB.")
             return ""
        context = "\n---\n".join(results['documents'][0])
        print(f"RAG: Found context: {context[:200]}...")
        return context
    except Exception as e:
        print(f"RAG: Error retrieving context: {e}")
        return ""

def get_web_search_results(query: str) -> str:
    """
    Uses You.com to get web results for a query.
    """
    print(f"Web Search: Searching You.com for: '{query}'")
    headers = {"X-API-Key": YDC_API_KEY}
    params = {"query": query, "count": 3} 

    try:
        with httpx.Client() as client:
            response = client.get(YDC_API_URL, headers=headers, params=params)
            response.raise_for_status()
        
        search_data = response.json()
        snippets = []
        
        if 'results' in search_data and 'web' in search_data['results'] and search_data['results']['web']:
            for result in search_data['results']['web']:
                snippet_text = result.get('description', 'No snippet available')
                if 'snippets' in result and result['snippets']:
                    snippet_text = " ".join(result['snippets'])
                
                snippets.append(f"Source: {result['url']}\nSnippet: {snippet_text}")
        else:
            print("Web Search: No 'web' results found in API response.")
            return ""

        formatted_results = "\n---\n".join(snippets)
        print(f"Web Search: Found snippets: {formatted_results[:200]}...")
        return formatted_results

    except httpx.HTTPStatusError as e:
        print(f"Web Search: HTTP Error: {e.response.status_code} - {e.response.text}")
        return ""
    except Exception as e:
        print(f"Web Search: General Error: {e}")
        return "" 
    
def get_llm_response(query: str, context: str = "", web_results: str = "") -> str:
    """
    Generates a response from an LLM, using Gemini with an OpenRouter fallback.
    """
    print("LLM Engine: Generating response...")
    
    system_prompt = "You are a helpful AI assistant. Answer the user's query based on the provided context."
    prompt_parts = [system_prompt]
    
    if web_results:
        prompt_parts.append(f"--- WEB SEARCH RESULTS ---\n{web_results}")
    if context:
        prompt_parts.append(f"--- KNOWLEDGE BASE CONTEXT ---\n{context}")
        
    prompt_parts.append(f"--- USER QUERY ---\n{query}")
    prompt_parts.append("\n--- YOUR ANSWER ---")
    
    final_prompt = "\n\n".join(prompt_parts)
    
    try:
        print("LLM Engine: Trying Gemini...")
        model = genai.GenerativeModel('gemini-2.5-flash')
        response = model.generate_content(final_prompt)
        print("LLM Engine: Success with Gemini.")
        return response.text
    
    except Exception as e:
        print(f"LLM Engine: Gemini failed: {e}. Trying OpenRouter fallback...")
        
        try:
            response = openrouter_client.chat.completions.create(
                model="mistralai/mistral-7b-instruct:free", 
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": final_prompt} 
                ]
            )
            print("LLM Engine: Success with OpenRouter.")
            return response.choices[0].message.content
        
        except Exception as e2:
            print(f"LLM Engine: OpenRouter also failed: {e2}")
            return "Error: Both primary and fallback LLM services failed."