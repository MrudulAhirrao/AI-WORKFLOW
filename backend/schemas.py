from pydantic import BaseModel
from typing import List, Dict, Any, Optional
import uuid

class Node(BaseModel):
    id: str
    type: str  
    position: Dict[str, float]
    data: Dict[str, Any] 

class Edge(BaseModel):
    id: str
    source: str
    target: str

class WorkflowRunRequest(BaseModel):
    query: str
    nodes: List[Node]
    edges: List[Edge]

class WorkflowRunResponse(BaseModel):
    success: bool
    output: str
    error: Optional[str] = None

class WorkflowBase(BaseModel):
    name: str = "My Workflow"
    nodes: List[Node]
    edges: List[Edge]

class WorkflowCreate(WorkflowBase):
    pass

class Workflow(WorkflowBase):
    id: uuid.UUID
    created_at: Any  

    class Config:
        from_attributes = True


class Document(BaseModel):
    id: uuid.UUID
    filename: str
    status: str

    class Config:
        from_attributes = True 