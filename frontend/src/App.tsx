/* eslint-disable @typescript-eslint/no-explicit-any */
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  addEdge,
  MarkerType,
  type Node,
  type Edge,
  type Connection,
} from '@xyflow/react';

import '@xyflow/react/dist/style.css';
import './App.css';

import PersonNode from './components/PersonNode';
import FamilyNode from './components/FamilyNode';
import TreeControls from './components/TreeControls';
import MemberForm from './components/MemberForm';
import Modal from './components/Modal';
import { useTreeData } from './hooks/useTreeData';
import { createTree, type CreateTreeRequest } from './api/treeApi';

function App() {
  const { nodes, edges, loading, error, loadTree, setNodes, setEdges } = useTreeData();
  const [rfNodes, setRfNodes, onNodesChange] = useNodesState<Node>([]);
  const [rfEdges, setRfEdges, onEdgesChange] = useEdgesState<Edge>([]);
  const [isCreating, setIsCreating] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingNodeId, setEditingNodeId] = useState<string | null>(null);
  
  const [activeModal, setActiveModal] = useState<'none' | 'back' | 'save' | 'load'>('none');
  const [loadId, setLoadId] = useState('');
  const [treeName, setTreeName] = useState('');
  const [modalError, setModalError] = useState<string | null>(null);

  const onEdit = useCallback((id: string) => {
    setEditingNodeId(id);
    setShowForm(true);
  }, []);

  // Sync rfNodes/rfEdges with hook state
  useEffect(() => {
    const nodesWithEdit = nodes.map(n => {
      if (n.type === 'person') {
        return {
          ...n,
          data: { ...n.data, onEdit, id: n.id }
        };
      }
      return n;
    });
    setRfNodes(nodesWithEdit);
    setRfEdges(edges);
  }, [nodes, edges, setRfNodes, setRfEdges, onEdit]);

  const nodeTypes = useMemo(() => ({ 
    person: PersonNode,
    family: FamilyNode
  }), []);

  const onConnect = useCallback(
    (params: Connection) => {
      const sourceNode = rfNodes.find((n) => n.id === params.source);
      const targetNode = rfNodes.find((n) => n.id === params.target);
      if (!sourceNode || !targetNode) return;

      // Logic for styling edges
      let edgeStyle: any = { stroke: '#9ca3af', strokeWidth: 2 };
      let label = '';
      let markerColor = '#9ca3af';

      if (sourceNode.type === 'person' && targetNode.type === 'family') {
        // Parent to Family Unit
        edgeStyle = { stroke: sourceNode.data.gender === 'M' ? '#3b82f6' : '#ec4899', strokeWidth: 3 };
        markerColor = sourceNode.data.gender === 'M' ? '#3b82f6' : '#ec4899';
      } else if (sourceNode.type === 'family' && targetNode.type === 'person') {
        // Family Unit to Child
        edgeStyle = { stroke: '#6366f1', strokeWidth: 2 };
        markerColor = '#6366f1';
        label = 'child';
      } else if (params.sourceHandle === 'partner') {
        edgeStyle = { stroke: '#9ca3af', strokeDasharray: '5,5', strokeWidth: 2 };
        label = 'partner';
      }

      setRfEdges((eds) => addEdge({
        ...params,
        type: 'smoothstep',
        label,
        style: edgeStyle,
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: markerColor,
        },
      }, eds));
    },
    [rfNodes, setRfEdges]
  );

  const onNewTree = useCallback(() => {
    setNodes([]);
    setEdges([]);
    setRfNodes([]);
    setRfEdges([]);
    setIsCreating(true);
    setTreeName('');
  }, [setNodes, setEdges, setRfNodes, setRfEdges]);

  const onBack = useCallback(() => {
    if (isCreating && rfNodes.length > 0) {
      setActiveModal('back');
    } else {
      setIsCreating(false);
      setShowForm(false);
      loadTree(1).catch(() => {});
    }
  }, [isCreating, rfNodes, loadTree]);

  const onAddFamilyUnit = useCallback(() => {
    const newNode: Node = {
      id: `f-${Date.now()}`,
      type: 'family',
      position: { x: Math.random() * 400, y: Math.random() * 400 },
      data: {},
    };
    setRfNodes((nds) => nds.concat(newNode));
  }, [setRfNodes]);

  const handleFormSubmit = useCallback((data: { first_name: string; last_name: string; gender: 'M' | 'F' }) => {
    if (editingNodeId) {
      setRfNodes((nds) =>
        nds.map((node) => {
          if (node.id === editingNodeId) {
            return {
              ...node,
              data: {
                ...node.data,
                ...data,
                label: `${data.first_name} ${data.last_name || ''}`,
              },
            };
          }
          return node;
        })
      );
    } else {
      const id = Date.now().toString();
      const newNode: Node = {
        id,
        type: 'person',
        position: { x: Math.random() * 400, y: Math.random() * 400 },
        data: { 
          ...data,
          id,
          isAncestor: rfNodes.filter(n => n.type === 'person').length === 0,
          label: `${data.first_name} ${data.last_name || ''}`,
          onEdit
        },
      };
      setRfNodes((nds) => nds.concat(newNode));
    }
    
    setShowForm(false);
    setEditingNodeId(null);
  }, [rfNodes, setRfNodes, editingNodeId, onEdit]);

  const handleSaveConfirmed = useCallback(async () => {
    const personNodes = rfNodes.filter(n => n.type === 'person');
    if (personNodes.length === 0) return;
    
    try {
      const relTree: Record<string, Record<string, number[]>> = {};
      personNodes.forEach(node => { relTree[node.id] = {}; });

      const familyNodes = rfNodes.filter(n => n.type === 'family');
      familyNodes.forEach(fNode => {
        const parentEdges = rfEdges.filter(e => e.target === fNode.id);
        const childEdges = rfEdges.filter(e => e.source === fNode.id);
        
        const parentIds = parentEdges.map(e => e.source);
        const childIds = childEdges.map(e => parseInt(e.target));

        if (parentIds.length > 0) {
          parentIds.forEach(pId => {
            const partners = parentIds.filter(id => id !== pId);
            if (partners.length > 0) {
              partners.forEach(partnerId => {
                if (!relTree[pId][partnerId]) relTree[pId][partnerId] = [];
                childIds.forEach(cId => {
                  if (!relTree[pId][partnerId].includes(cId)) relTree[pId][partnerId].push(cId);
                });
              });
            } else {
              if (!relTree[pId]["0"]) relTree[pId]["0"] = [];
              childIds.forEach(cId => {
                if (!relTree[pId]["0"].includes(cId)) relTree[pId]["0"].push(cId);
              });
            }
          });
        }
      });

      const directChildEdges = rfEdges.filter(e => e.sourceHandle === 'child' && rfNodes.find(n => n.id === e.target)?.type === 'person');
      directChildEdges.forEach(edge => {
        const parentId = edge.source;
        const childId = parseInt(edge.target);
        if (!relTree[parentId]["0"]) relTree[parentId]["0"] = [];
        if (!relTree[parentId]["0"].includes(childId)) relTree[parentId]["0"].push(childId);
      });

      const payload: CreateTreeRequest = {
        name: treeName,
        relationship_tree: relTree,
        members: personNodes.reduce((acc: any, node) => {
          const { ...memberData } = node.data;
          acc[node.id] = { ...memberData, id: parseInt(node.id) };
          return acc;
        }, {}),
        ancestor: parseInt(personNodes.find(n => n.data.isAncestor)?.id || personNodes[0].id)
      };

      const result = await createTree(payload);
      if (result.tree_id) {
        try {
          await loadTree(result.tree_id);
          setIsCreating(false);
          setActiveModal('none');
          setModalError(null);
        } catch (fetchErr: any) {
          throw new Error(`Tree saved (ID: ${result.tree_id}), but failed to display: ${fetchErr.message}`);
        }
      } else {
        setIsCreating(false);
        setActiveModal('none');
      }
    } catch (err: any) {
      console.error(err);
      setModalError(err.message || 'Failed to save tree');
    }
  }, [rfNodes, rfEdges, loadTree, treeName]);

  const onLoadTree = useCallback((id: number) => {
    loadTree(id).then(() => {
      setIsCreating(false);
      setActiveModal('none');
    }).catch(err => {
      setModalError(err.message);
    });
  }, [loadTree]);

  return (
    <div className="w-screen h-screen relative bg-slate-50">
      <TreeControls
        onNewTree={onNewTree}
        onSaveTree={() => setActiveModal('save')}
        onLoadTree={(id) => {
          if (id === -1) {
            setLoadId('');
            setActiveModal('load');
          } else {
            onLoadTree(id);
          }
        }}
        onAddMember={() => setShowForm(true)}
        onAddFamilyUnit={onAddFamilyUnit}
        onBack={onBack}
        isCreating={isCreating}
        isLoading={loading}
      />

      {isCreating && (
        <div className="absolute top-24 left-4 z-10">
          <input
            type="text"
            value={treeName}
            onChange={(e) => setTreeName(e.target.value)}
            placeholder="Untitled Tree"
            className="text-2xl font-bold bg-transparent border-b-2 border-transparent hover:border-gray-300 focus:border-indigo-500 outline-none px-1 text-gray-800 transition-all"
          />
        </div>
      )}

      {!isCreating && (nodes.length > 0 || loading) && (
        <div className="absolute top-24 left-4 z-10">
          <h2 className="text-2xl font-bold text-gray-800">
            {loading ? 'Loading...' : ((nodes[0]?.data.tree_name as string) || 'Family Tree')}
          </h2>
        </div>
      )}

      {showForm && (
        <MemberForm 
          onSubmit={handleFormSubmit} 
          onCancel={() => {
            setShowForm(false);
            setEditingNodeId(null);
          }} 
          initialData={editingNodeId ? rfNodes.find(n => n.id === editingNodeId)?.data as any : undefined}
        />
      )}

      {activeModal === 'back' && (
        <Modal
          title="Cancel Progress?"
          onConfirm={() => {
            setIsCreating(false);
            setShowForm(false);
            setActiveModal('none');
            loadTree(1).catch(() => {});
          }}
          onCancel={() => setActiveModal('none')}
          confirmLabel="Yes, Clear"
          confirmVariant="red"
        >
          Are you sure you want to go back? This will <strong>clear your current canvas</strong>.
        </Modal>
      )}

      {activeModal === 'save' && (
        <Modal
          title="Save Family Tree"
          onConfirm={handleSaveConfirmed}
          onCancel={() => {
            setActiveModal('none');
            setModalError(null);
          }}
          confirmLabel="Save Now"
          confirmVariant="emerald"
        >
          <div className="flex flex-col gap-4">
            <p>Ready to save <strong>{treeName || 'this family tree'}</strong> to the database?</p>
            {modalError && (
              <div className="text-red-500 text-sm font-medium p-2 bg-red-50 rounded border border-red-100">
                {modalError}
              </div>
            )}
          </div>
        </Modal>
      )}

      {activeModal === 'load' && (
        <Modal
          title="Load Family Tree"
          onConfirm={() => {
            const id = parseInt(loadId);
            if (!isNaN(id)) onLoadTree(id);
            else setModalError('Please enter a valid numeric ID');
          }}
          onCancel={() => {
            setActiveModal('none');
            setModalError(null);
          }}
          confirmLabel="Load"
          confirmVariant="indigo"
        >
          <div>
            <p className="mb-4">Enter the ID of the tree you want to load:</p>
            <input
              autoFocus
              type="text"
              value={loadId}
              onChange={(e) => setLoadId(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
              placeholder="e.g. 1"
            />
            {modalError && <p className="text-red-500 text-sm mt-2 font-medium">{modalError}</p>}
          </div>
        </Modal>
      )}

      {error && (
        <div className="absolute top-4 right-4 z-50 bg-red-100 border border-red-400 text-red-700 px-4 py-2 rounded shadow-md">
          {error}
        </div>
      )}

      <ReactFlow
        nodes={rfNodes}
        edges={rfEdges}
        nodeTypes={nodeTypes}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        fitView
      >
        <Background color="#cbd5e1" gap={20} />
        <Controls />
        <MiniMap zoomable pannable />
      </ReactFlow>
    </div>
  );
}

export default App;
