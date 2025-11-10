// frontend/src/Sidebar.tsx

import React from 'react';

export interface DraggableComponent {
  type: string;
  label: string;
}

export interface SavedWorkflow {
  id: string;
  name: string;
}

interface SidebarProps {
  components: DraggableComponent[];
  savedWorkflows: SavedWorkflow[];
  onLoad: (id: string) => void;
  onDelete: (id: string) => void;
}

const onDragStart = (event: React.DragEvent, nodeType: string) => {
  event.dataTransfer.setData('application/reactflow', nodeType);
  event.dataTransfer.effectAllowed = 'move';
};

export default ({ components, savedWorkflows, onLoad, onDelete }: SidebarProps) => {
  return (
    <aside className="w-64 bg-gray-50 border-r border-gray-200 p-4 space-y-4 overflow-y-auto">
      <div>
        <h3 className="text-lg font-semibold mb-3">Components</h3>
        <div className="space-y-2">
          {components.map((component) => (
            <div
              key={component.type}
              className="p-3 bg-white border border-blue-600 rounded-lg shadow-sm cursor-grab text-center font-medium text-blue-700 hover:bg-blue-50"
              onDragStart={(event) => onDragStart(event, component.type)}
              draggable
            >
              {component.label}
            </div>
          ))}
        </div>
      </div>

      <hr className="border-gray-300 border-dashed" />

      <div>
        <h3 className="text-lg font-semibold mb-3">Saved Workflows</h3>
        <div className="space-y-2">
          {savedWorkflows.length === 0 ? (
            <p className="text-sm text-gray-500">No saved workflows.</p>
          ) : (
            savedWorkflows.map((wf) => (
              <div 
                key={wf.id} 
                className="flex items-center justify-between p-3 bg-white border border-gray-300 rounded-lg shadow-sm"
              >
                <span 
                  className="cursor-pointer hover:text-blue-600 flex-grow"
                  onClick={() => onLoad(wf.id)}
                >
                  {wf.name}
                </span>
                <button 
                  onClick={(e) => {
                    e.stopPropagation();
                    if (window.confirm(`Are you sure you want to delete "${wf.name}"?`)) {
                      onDelete(wf.id);
                    }
                  }}
                  className="ml-2 text-red-400 hover:text-red-700 font-bold"
                  title="Delete workflow"
                >
                  &times;
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </aside>
  );
};