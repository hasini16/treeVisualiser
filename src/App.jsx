// src/App.jsx
import {
  Background,
  ConnectionLineType,
  Controls,
  Handle,
  Panel,
  Position,
  ReactFlow,
  ReactFlowProvider,
  useEdgesState,
  useNodesState,
  useReactFlow
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import dagre from 'dagre';
import PropTypes from 'prop-types';
import { createContext, useCallback, useContext, useState } from 'react';

const nodeWidth = 172;
const nodeHeight = 36;

// --- 1. CREATE A CONTEXT FOR NODE ACTIONS ---
const NodeActionContext = createContext();

// --- 2. CUSTOM NODE DEFINITION ---
const CustomNode = ({ id, data }) => {
  const { onQuickAdd } = useContext(NodeActionContext); 

  return (
    <>
      <Handle type="target" position={Position.Top} style={{ opacity: 0 }} />
      <div className="custom-node-content">
        {data.label}
      </div>
      <Handle type="source" position={Position.Bottom} style={{ opacity: 0 }} />
      
      <button
        className="add-child-dot"
        onClick={(e) => {
          e.stopPropagation(); 
          onQuickAdd(id, data.label); 
        }}
        title="Add Child Node"
      >
        +
      </button>
    </>
  );
};

CustomNode.propTypes = {
  id: PropTypes.string.isRequired,
  data: PropTypes.shape({
    label: PropTypes.string.isRequired,
  }).isRequired,
};

const nodeTypes = { custom: CustomNode };

// --- 3. LAYOUT ENGINE ---
const getLayoutedElements = (nodes, edges, direction = 'TB') => {
  const dagreGraph = new dagre.graphlib.Graph();
  dagreGraph.setDefaultEdgeLabel(() => ({}));
  dagreGraph.setGraph({ rankdir: direction, nodesep: 50, edgesep: 10, ranksep: 50 });

  const visibleNodes = nodes.filter((node) => !node.hidden);
  const visibleEdges = edges.filter((edge) => !edge.hidden);

  visibleNodes.forEach((node) => {
    dagreGraph.setNode(node.id, { width: nodeWidth, height: nodeHeight });
  });

  visibleEdges.forEach((edge) => {
    dagreGraph.setEdge(edge.source, edge.target);
  });

  dagre.layout(dagreGraph);

  const layoutedNodes = nodes.map((node) => {
    if (node.hidden) return node;
    const nodeWithPosition = dagreGraph.node(node.id);
    return {
      ...node,
      targetPosition: 'top',
      sourcePosition: 'bottom',
      position: {
        x: nodeWithPosition.x - nodeWidth / 2,
        y: nodeWithPosition.y - nodeHeight / 2,
      },
    };
  });

  return { nodes: layoutedNodes, edges };
};

// Initialize the starting tree state
const initialNodes = [
  { id: 'Root', type: 'custom', data: { label: 'Root' }, position: { x: 0, y: 0 } }
];
const { nodes: startingNodes, edges: startingEdges } = getLayoutedElements(initialNodes, []);


// --- 4. INNER VISUALISER COMPONENT ---
// We moved the core logic inside here so it can access the useReactFlow hook!
function TreeVisualiserCore() {
  const [nodes, setNodes, onNodesChange] = useNodesState(startingNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(startingEdges);
  
  // Get the fitView camera controller from React Flow
  const { fitView } = useReactFlow();

  // Helper function to smoothly center the camera after a short delay
  const smoothCenterCamera = useCallback(() => {
    setTimeout(() => {
      fitView({ duration: 800, padding: 0.2 });
    }, 50); // Small delay ensures React Flow has rendered the new nodes first
  }, [fitView]);

  // UI State
  const [isDeleting, setIsDeleting] = useState(false);
  const [nodeToDelete, setNodeToDelete] = useState('');
  const [addingToParentId, setAddingToParentId] = useState(null);
  const [addingToParentLabel, setAddingToParentLabel] = useState('');
  const [newNodeName, setNewNodeName] = useState('');

  const handleQuickAdd = useCallback((parentId, parentLabel) => {
    setAddingToParentId(parentId);
    setAddingToParentLabel(parentLabel);
    setNewNodeName(''); 
    setIsDeleting(false); 
  }, []);

  const handleSubmitNewNode = (e) => {
    e.preventDefault();
    if (!newNodeName.trim() || !addingToParentId) return;

    const newNodeId = `${newNodeName}-${Date.now()}`; 
    
    const newNode = {
      id: newNodeId,
      type: 'custom', 
      data: { label: newNodeName },
      position: { x: 0, y: 0 }, 
    };

    const newEdge = {
      id: `e-${addingToParentId}-${newNodeId}`,
      source: addingToParentId,
      target: newNodeId,
    };

    const updatedNodes = [...nodes, newNode];
    const updatedEdges = [...edges, newEdge];

    const layouted = getLayoutedElements(updatedNodes, updatedEdges);
    setNodes(layouted.nodes);
    setEdges(layouted.edges);
    
    setAddingToParentId(null);
    smoothCenterCamera(); // Trigger auto-zoom here!
  };

  const handleDeleteNode = (e) => {
    e.preventDefault();
    if (!nodeToDelete) return;

    if (nodeToDelete === 'Root') {
      alert("You cannot delete the main Root node.");
      return;
    }

    const getDescendants = (nodeId, acc = []) => {
      const children = edges.filter((e) => e.source === nodeId).map((e) => e.target);
      children.forEach((childId) => {
        acc.push(childId);
        getDescendants(childId, acc);
      });
      return acc;
    };

    const descendants = getDescendants(nodeToDelete);
    const toDelete = new Set([nodeToDelete, ...descendants]);
    const updatedNodes = nodes.filter((n) => !toDelete.has(n.id));
    const updatedEdges = edges.filter(
      (e) => !toDelete.has(e.source) && !toDelete.has(e.target)
    );
    const layouted = getLayoutedElements(updatedNodes, updatedEdges);
    setNodes(layouted.nodes);
    setEdges(layouted.edges);
    
    setNodeToDelete('');
    setIsDeleting(false);
    smoothCenterCamera(); // Trigger auto-zoom here!
  };

  const onNodeClick = useCallback((event, clickedNode) => {
    const layouted = computeCollapsedState(nodes, edges, clickedNode);
    setNodes(layouted.nodes);
    setEdges(layouted.edges);
    smoothCenterCamera();
  }, [nodes, edges, setNodes, setEdges, smoothCenterCamera]);

  return (
    <div className="main-layout">
      <header className="top-header">
        <h1>The Tree Visualiser</h1>
        <div className="button-group">
          <button 
            className="btn del-btn" 
            onClick={() => { setIsDeleting(!isDeleting); setAddingToParentId(null); }}
          >
            {isDeleting ? 'Close Delete Menu' : 'Delete Node'}
          </button>
        </div>
      </header>

      <div className="app-container">
        <NodeActionContext.Provider value={{ onQuickAdd: handleQuickAdd }}>
          <ReactFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={nodeTypes}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onNodeClick={onNodeClick}
            connectionLineType={ConnectionLineType.SmoothStep}
            fitView
          >
            <Background color="#ccc" gap={16} />
            <Controls />
            
            {addingToParentId && (
              <Panel position="top-right" className="ui-panel action-panel">
                <h3>Add Child to: <span style={{color: '#3b82f6'}}>{addingToParentLabel}</span></h3>
                <form onSubmit={handleSubmitNewNode}>
                  <div className="input-group">
                    <label htmlFor="new-node-name">New Node Name:</label>
                    <input 
                      id="new-node-name"
                      type="text" 
                      value={newNodeName} 
                      onChange={(e) => setNewNodeName(e.target.value)} 
                      placeholder="Enter name..."
                      autoFocus
                      required 
                    />
                  </div>
                  <div style={{display: 'flex', gap: '8px'}}>
                    <button type="submit" className="btn submit-btn add-btn" style={{flex: 1}}>Create</button>
                    <button type="button" className="btn submit-btn" onClick={() => setAddingToParentId(null)} style={{flex: 1, background: '#e5e7eb', color: '#374151'}}>Cancel</button>
                  </div>
                </form>
              </Panel>
            )}

            {isDeleting && (
              <Panel position="top-right" className="ui-panel action-panel delete-panel">
                <h3>Delete Node</h3>
                <form onSubmit={handleDeleteNode}>
                  <div className="input-group">
                    <label htmlFor="delete-node-select">Select Node to Delete:</label>
                    <select
                      id="delete-node-select"
                      value={nodeToDelete}
                      onChange={(e) => setNodeToDelete(e.target.value)}
                      required
                    >
                      <option value="" disabled>-- Choose a node --</option>
                      {nodes.filter(n => n.id !== 'Root').map(n => (
                        <option key={n.id} value={n.id}>{n.data.label}</option>
                      ))}
                    </select>
                  </div>
                  <p className="warning-text">Warning: This will also delete all child nodes attached to it.</p>
                  <button type="submit" className="btn del-btn submit-btn">Confirm Delete</button>
                </form>
              </Panel>
            )}
          </ReactFlow>
        </NodeActionContext.Provider>
      </div>
    </div>
  );
}

// --- 5. MAIN APP WRAPPER ---
// ReactFlowProvider is required to use the useReactFlow hook inside TreeVisualiserCore
export default function App() {
  return (
    <ReactFlowProvider>
      <TreeVisualiserCore />
    </ReactFlowProvider>
  );
}