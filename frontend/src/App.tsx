import React, { useState, useCallback, useRef, useEffect } from 'react';
import ReactFlow, {
  Controls,
  Background,
  applyNodeChanges,
  applyEdgeChanges,
  type Node,
  type Edge,
  type NodeChange,
  type EdgeChange,
  type Connection,
  addEdge,
  ReactFlowProvider,
  type ReactFlowInstance,
  type NodeMouseHandler
} from 'reactflow';
import 'reactflow/dist/style.css';
import axios from 'axios';

import Sidebar, { type DraggableComponent, type SavedWorkflow } from './Sidebar';
import ConfigPanel from './ConfigPanel';
import ChatModal from './ChatModal';
import './App.css';

const API_URL =import.meta.env.VITE_API_URL || 'http://localhost:8000/api';

let id = 0;
const getId = () => `node_${id++}`;

const allComponents: DraggableComponent[] = [
  { type: 'userQuery', label: 'User Query' },
  { type: 'knowledgeBase', label: 'KnowledgeBase' },
  { type: 'llmEngine', label: 'LLM Engine' },
  { type: 'output', label: 'Output' },
];
const singleUseComponents = ['userQuery', 'output'];

function AppContent() {
  const reactFlowWrapper = useRef<HTMLDivElement>(null);
  const [nodes, setNodes] = useState<Node[]>([]);
  const [edges, setEdges] = useState<Edge[]>([]);
  const [reactFlowInstance, setReactFlowInstance] = useState<ReactFlowInstance | null>(null);
  const [availableComponents, setAvailableComponents] = useState<DraggableComponent[]>(allComponents);
  const [selectedNode, setSelectedNode] = useState<Node | null>(null);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [savedWorkflows, setSavedWorkflows] = useState<SavedWorkflow[]>([]);
  const [isChatEnabled, setIsChatEnabled] = useState(false);

  const fetchWorkflows = async () => {
    try {
      const response = await axios.get(`${API_URL}/workflow/list`);
      setSavedWorkflows(response.data);
    } catch (error) {
      console.error('Error fetching workflows:', error);
    }
  };

  useEffect(() => {
    fetchWorkflows();
  }, []);

  useEffect(() => {
    const outputNode = nodes.find(node => node.type === 'output');
    if (outputNode) {
      const isConnected = edges.some(edge => edge.target === outputNode.id);
      setIsChatEnabled(isConnected);
    } else {
      setIsChatEnabled(false);
    }
  }, [nodes, edges]);

  const onSaveWorkflow = useCallback(async () => {
    const name = prompt('Enter a name for your workflow:', 'My Workflow');
    if (!name) return;

    try {
      await axios.post(`${API_URL}/workflow/save`, {
        name: name,
        nodes: nodes,
        edges: edges,
      });
      alert('Workflow saved!');
      fetchWorkflows();
    } catch (error) {
      console.error('Error saving workflow:', error);
      alert('Failed to save workflow.');
    }
  }, [nodes, edges]);

  const onLoadWorkflow = useCallback(async (id: string) => {
    try {
      const response = await axios.get(`${API_URL}/workflow/${id}`);
      const workflow = response.data;

      setNodes(workflow.nodes);
      setEdges(workflow.edges);

      const usedTypes = workflow.nodes
        .map((n: Node) => n.type)
        .filter((t: string) => singleUseComponents.includes(t));
      
      const newAvailable = allComponents.filter(c => !usedTypes.includes(c.type));
      setAvailableComponents(newAvailable);

      setTimeout(() => {
        reactFlowInstance?.fitView();
      }, 100);

    } catch (error) {
      console.error('Error loading workflow:', error);
      alert('Failed to load workflow.');
    }
  }, [reactFlowInstance]);
  
  const onDeleteWorkflow = useCallback(async (id: string) => {
    try {
      await axios.delete(`${API_URL}/workflow/${id}`);
      alert('Workflow deleted!');
      fetchWorkflows();
    } catch (error) {
      console.error('Error deleting workflow:', error);
      alert('Failed to delete workflow.');
    }
  }, []);

  const onClearCanvas = () => {
    setNodes([]);
    setEdges([]);
    setSelectedNode(null);
    setAvailableComponents(allComponents);
  };

  const onNodesChange = useCallback(
    (changes: NodeChange[]) => {
      for (const change of changes) {
        if (change.type === 'remove') {
          const removedNode = nodes.find((node) => node.id === change.id);
          if (removedNode && removedNode.id === selectedNode?.id) {
            setSelectedNode(null);
          }
          if (removedNode && singleUseComponents.includes(removedNode.type!)) {
            const componentToAdd = allComponents.find(c => c.type === removedNode.type);
            if (componentToAdd) {
              setAvailableComponents((comps) => [...comps, componentToAdd]);
            }
          }
        }
      }
      setNodes((nds) => applyNodeChanges(changes, nds));
    },
    [nodes, selectedNode, setNodes]
  );
  
  const onEdgesChange = useCallback(
    (changes: EdgeChange[]) => setEdges((eds) => applyEdgeChanges(changes, eds)),
    [setEdges]
  );

  const onConnect = useCallback(
    (connection: Connection) => setEdges((eds) => addEdge(connection, eds)),
    [setEdges]
  );

  const onDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }, []);

  const onDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault();
      const type = event.dataTransfer.getData('application/reactflow');
      if (typeof type === 'undefined' || !type || !reactFlowInstance) return;
      
      const position = reactFlowInstance.screenToFlowPosition({
        x: event.clientX,
        y: event.clientY,
      });

      let newData: any = { label: `${type} node` };
      if (type === 'llmEngine') {
        newData.useWebSearch = false;
      }

      const newNode: Node = {
        id: getId(),
        type,
        position,
        data: newData,
      };

      setNodes((nds) => nds.concat(newNode));
      
      if (singleUseComponents.includes(type)) {
        setAvailableComponents((comps) => comps.filter((comp) => comp.type !== type));
      }
    },
    [reactFlowInstance]
  );

  const onNodeClick: NodeMouseHandler = useCallback(
    (event, node) => {
      setSelectedNode(node);
    },
    []
  );

  const onPaneClick = useCallback(() => {
    setSelectedNode(null);
  }, []);

  const onNodeDataChange = useCallback(
    (nodeId: string, data: any) => {
      setNodes((nds) =>
        nds.map((node) =>
          node.id === nodeId ? { ...node, data: { ...node.data, ...data } } : node
        )
      );
      if (selectedNode && selectedNode.id === nodeId) {
        setSelectedNode({ ...selectedNode, data: { ...selectedNode.data, ...data } });
      }
    },
    [selectedNode, setNodes]
  );

  const handleSendChat = async (query: string, chatNodes: Node[], chatEdges: Edge[]) => {
    if (!chatNodes.some(n => n.type === 'userQuery')) {
      return "Error: Workflow must have a User Query node.";
    }
    if (!chatNodes.some(n => n.type === 'llmEngine')) {
      return "Error: Workflow must have an LLM Engine node.";
    }

    try {
      const response = await axios.post(`${API_URL}/workflow/run`, {
        query: query,
        nodes: chatNodes,
        edges: chatEdges,
      });
      return response.data.success ? response.data.output : `Error: ${response.data.error}`;
    } catch (error: any) {
      console.error('Error running workflow:', error);
      return `Error: ${error.message}`;
    }
  };

  return (
    <div className="flex flex-col w-screen h-screen overflow-hidden font-sans">
      <header className="flex-shrink-0 bg-gray-900 text-white shadow-md z-10">
        <div className="flex items-center justify-between h-16 px-4">
          <div className="text-xl font-bold">AI Workflow Builder</div>

          {/* This empty div helps keep the right-side buttons aligned to the right */}
          <div className="flex-grow"></div>

          <div className="flex items-center space-x-3">
            <button
              onClick={onClearCanvas}
              className="px-4 py-2 text-sm font-medium bg-red-600 text-white rounded-lg shadow-sm hover:bg-red-700"
            >
              Clear Canvas
            </button>
            <button
              onClick={onSaveWorkflow}
              className="px-4 py-2 text-sm font-medium bg-blue-600 text-white rounded-lg shadow-sm hover:bg-blue-700"
            >
              Save Workflow
            </button>
            <button
              onClick={() => setIsChatOpen(true)}
              disabled={!isChatEnabled}
              title={isChatEnabled ? "Run workflow" : "Please connect your graph to an Output node"}
              className="px-4 py-2 text-sm font-medium bg-green-600 text-white rounded-lg shadow-sm 
                         hover:bg-green-700 
                         disabled:bg-gray-500 disabled:cursor-not-allowed"
            >
              Chat with Stack
            </button>
          </div>
        </div>
      </header>

      <main className="flex flex-grow overflow-hidden">
        <div className="hidden md:block">
          <Sidebar 
            components={availableComponents} 
            savedWorkflows={savedWorkflows}
            onLoad={onLoadWorkflow}
            onDelete={onDeleteWorkflow}
          />
        </div>

        <section className="flex-grow h-full" ref={reactFlowWrapper}>
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onDragOver={onDragOver}
            onDrop={onDrop}
            onInit={setReactFlowInstance}
            onNodeClick={onNodeClick}
            onPaneClick={onPaneClick}
          >
            <Controls />
            <Background />
          </ReactFlow>
        </section>

        <div className="hidden lg:block">
          <ConfigPanel 
            selectedNode={selectedNode}
            onNodeDataChange={onNodeDataChange}
          />
        </div>
      </main>

      <ChatModal
        isOpen={isChatOpen}
        onClose={() => setIsChatOpen(false)}
        nodes={nodes}
        edges={edges}
        onSend={handleSendChat}
      />
    </div>
  );
}

export default function App() {
  return (
    <ReactFlowProvider>
      <AppContent />
    </ReactFlowProvider>
  );
}