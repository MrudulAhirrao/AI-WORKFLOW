// frontend/src/ConfigPanel.tsx

import React from 'react';
import type{ Node } from 'reactflow';
import FileUpload from './FileUpload';

interface ConfigPanelProps {
  selectedNode: Node | null;
  onNodeDataChange: (nodeId: string, data: any) => void;
}

export default ({ selectedNode, onNodeDataChange }: ConfigPanelProps) => {
  
  const renderLLMEngineConfig = () => {
    const useWebSearch = selectedNode?.data.useWebSearch || false;

    return (
      <div className="space-y-4">
        <label className="flex items-center space-x-2">
          <input
            type="checkbox"
            className="rounded border-gray-300 text-blue-600 shadow-sm focus:ring-blue-500"
            checked={useWebSearch}
            onChange={(evt) =>
              onNodeDataChange(selectedNode!.id, {
                ...selectedNode!.data,
                useWebSearch: evt.target.checked,
              })
            }
          />
          <span className="text-gray-700">Use Web Search</span>
        </label>
      </div>
    );
  };

  const renderKnowledgeBaseConfig = () => {
    return <FileUpload />;
  };

  return (
    <aside className="w-72 bg-gray-50 border-l border-gray-200 p-4">
      <h3 className="text-lg font-semibold mb-4">Configuration</h3>
      {selectedNode ? (
        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium text-gray-500">Node</label>
            <p className="text-md font-semibold text-gray-900">{selectedNode.data.label}</p>
          </div>
          <div>
            <label className="text-sm font-medium text-gray-500">ID</label>
            <p className="text-xs text-gray-700 break-all">{selectedNode.id}</p>
          </div>
          
          <hr className="border-gray-300 border-dashed" />

          {selectedNode.type === 'llmEngine' && renderLLMEngineConfig()}
          {selectedNode.type === 'knowledgeBase' && renderKnowledgeBaseConfig()}

        </div>
      ) : (
        <p className="text-sm text-gray-500">Click a node to configure it.</p>
      )}
    </aside>
  );
};