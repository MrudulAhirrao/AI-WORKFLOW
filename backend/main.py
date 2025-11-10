# backend/main.py

import uuid
from fastapi import FastAPI, Depends, HTTPException, UploadFile, File
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from typing import List, Dict, Any
from fastapi.middleware.cors import CORSMiddleware
import models
import schemas
from database import engine, Base, get_db

import services 
from core import collection, embedding_model 

app = FastAPI()

origins = [
    "http://localhost:3000",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"], 
)

@app.on_event("startup")
async def on_startup():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)


@app.get("/api/health")
def health_check():
    return {"status": "ok", "message": "Backend is running"}

@app.post("/api/workflow/run", response_model=schemas.WorkflowRunResponse)
async def run_workflow(
    request: schemas.WorkflowRunRequest, 
    db: AsyncSession = Depends(get_db)
):
    print(f"--- Workflow Run Start: Query: '{request.query}' ---")
    
    nodes = {node.id: node for node in request.nodes}
    edges = {edge.source: edge for edge in request.edges}
    
    current_query = request.query
    rag_context = ""
    web_results = ""

    try:
        current_node = next((n for n in request.nodes if n.type == 'userQuery'), None)
        if not current_node:
            raise HTTPException(status_code=400, detail="Workflow Error: Must have a 'User Query' node.")

        while current_node.type != 'output':
            next_edge = edges.get(current_node.id)
            if not next_edge:
                raise HTTPException(status_code=400, detail=f"Workflow Error: Node '{current_node.data.get('label')}' is not connected.")
            
            current_node = nodes.get(next_edge.target)
            if not current_node:
                raise HTTPException(status_code=400, detail="Workflow Error: A connection leads to a non-existent node.")

            
            if current_node.type == 'knowledgeBase':
                print("Orchestrator: Found KnowledgeBase node. Running RAG.")
                rag_context = services.get_rag_context(current_query)
            
            elif current_node.type == 'llmEngine':
                print("Orchestrator: Found LLM Engine node.")
                use_web_search = current_node.data.get('useWebSearch', False)
                
                if use_web_search:
                    print("Orchestrator: Web search is enabled. Fetching results.")
                    web_results = services.get_web_search_results(current_query)
                
                current_query = services.get_llm_response(
                    query=current_query,
                    context=rag_context,
                    web_results=web_results
                )
            
            elif current_node.type == 'output':
                print("Orchestrator: Reached Output node. Workflow complete.")
                break

        final_answer = current_query
        
        print(f"--- Workflow Run End. Final Answer: {final_answer[:100]}... ---")
        
        return {
            "success": True, 
            "output": final_answer,
            "error": None
        }

    except Exception as e:
        print(f"--- Workflow Run FAILED: {str(e)} ---")
        return {
            "success": False, 
            "output": "An error occurred during workflow execution.",
            "error": str(e)
        }


@app.post("/api/knowledge/upload", response_model=schemas.Document)
async def upload_document(
    file: UploadFile = File(...), 
    db: AsyncSession = Depends(get_db)
):
    if not file.filename.endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are allowed")
    try:
        new_doc = models.Document(filename=file.filename, status="processing")
        db.add(new_doc)
        await db.commit()
        await db.refresh(new_doc)
        doc_id = str(new_doc.id) 
        import fitz
        pdf_bytes = await file.read()
        pdf_document = fitz.open(stream=pdf_bytes, filetype="pdf")
        text = ""
        for page_num in range(len(pdf_document)):
            page = pdf_document.load_page(page_num)
            text += page.get_text()
        pdf_document.close()
        if not text.strip():
            raise HTTPException(status_code=400, detail="PDF contains no text.")
        print(f"Generating embeddings for {file.filename}...")
        embeddings = embedding_model.encode([text])[0].tolist()
        collection.add(
            embeddings=[embeddings],
            documents=[text],
            metadatas=[{"filename": file.filename, "source_id": doc_id}],
            ids=[doc_id] 
        )
        new_doc.status = "ready"
        await db.commit()
        print(f"Successfully processed and embedded {file.filename}")
        return new_doc
    except Exception as e:
        print(f"Error processing file: {e}")
        if 'new_doc' in locals():
            new_doc.status = "failed"
            await db.commit()
        raise HTTPException(status_code=500, detail=f"Failed to process file: {str(e)}")


@app.post("/api/workflow/save", response_model=schemas.Workflow)
async def save_workflow(
    workflow: schemas.WorkflowCreate, 
    db: AsyncSession = Depends(get_db)
):
    """
    Saves a workflow (nodes and edges) to the database.
    """
    print(f"Saving workflow: {workflow.name}")
    
    nodes_data = [node.dict() for node in workflow.nodes]
    edges_data = [edge.dict() for edge in workflow.edges]

    new_workflow = models.Workflow(
        name=workflow.name,
        nodes=nodes_data,
        edges=edges_data
    )
    db.add(new_workflow)
    await db.commit()
    await db.refresh(new_workflow)
    return new_workflow

@app.get("/api/workflow/list", response_model=List[schemas.Workflow])
async def list_workflows(db: AsyncSession = Depends(get_db)):
    """
    Lists all saved workflows (id, name, nodes, edges).
    """
    result = await db.execute(select(models.Workflow).order_by(models.Workflow.created_at.desc()))
    workflows = result.scalars().all()
    return workflows

@app.get("/api/workflow/{workflow_id}", response_model=schemas.Workflow)
async def get_workflow(workflow_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    """
    Gets a single workflow by its ID.
    """
    result = await db.execute(
        select(models.Workflow).where(models.Workflow.id == workflow_id)
    )
    workflow = result.scalars().first()
    if not workflow:
        raise HTTPException(status_code=404, detail="Workflow not found")
    return workflow

@app.delete("/api/workflow/{workflow_id}", status_code=204)
async def delete_workflow(workflow_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    """
    Deletes a single workflow by its ID.
    """
    print(f"Deleting workflow: {workflow_id}")

    result = await db.execute(
        select(models.Workflow).where(models.Workflow.id == workflow_id)
    )
    workflow = result.scalars().first()
    
    if not workflow:
        raise HTTPException(status_code=404, detail="Workflow not found")

    await db.delete(workflow)
    await db.commit()
    return