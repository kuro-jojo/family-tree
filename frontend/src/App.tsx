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
import { createTree, updateTree, fetchTrees, type CreateTreeRequest, type TreeListItem } from './api/treeApi';

function App() {
  const { nodes, edges, loading, error, loadTree, setNodes, setEdges } = useTreeData();
  const [rfNodes, setRfNodes, onNodesChange] = useNodesState<Node>([]);
  const [rfEdges, setRfEdges, onEdgesChange] = useEdgesState<Edge>([]);
  
  const [isCreating, setIsCreating] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [currentTreeId, setCurrentTreeId] = useState<number | null>(null);
  const [treesList, setTreesList] = useState<TreeListItem[]>([]);
  const [showTreesList, setShowTreesList] = useState(true);

  const [showForm, setShowForm] = useState(false);
  const [editingNodeId, setEditingNodeId] = useState<string | null>(null);
  
  const [activeModal, setActiveModal] = useState<'none' | 'back' | 'save'>('none');
  const [treeName, setTreeName] = useState('');
  const [modalError, setModalError] = useState<string | null>(null);

  // Load trees list on mount or when returning to list
  const refreshTreesList = useCallback(() => {
    fetchTrees().then(setTreesList).catch(console.error);
  }, []);

  useEffect(() => {
    refreshTreesList();
  }, [refreshTreesList]);

  const onEdit = useCallback((id: string) => {
    // Check if we are in an editable mode
    setEditingNodeId(id);
    setShowForm(true);
  }, []);

  // Sync rfNodes/rfEdges with hook state
  useEffect(() => {
    const nodesWithEdit = nodes.map(n => {
      const isEditable = isEditing || isCreating;
      if (n.type === 'person') {
        return {
          ...n,
          data: { ...n.data, onEdit: isEditable ? onEdit : undefined, id: n.id },
          draggable: true,
          connectable: isEditable,
          selectable: isEditable,
        };
      }
      return {
        ...n,
        draggable: true,
        connectable: isEditable,
        selectable: isEditable,
      };
    });
    setRfNodes(nodesWithEdit);
    setRfEdges(edges);
    
    // Set tree name from first node if available
    if (nodes.length > 0 && !isCreating && !isEditing) {
      const name = nodes[0].data.tree_name as string;
      if (name) setTreeName(name);
    }
  }, [nodes, edges, setRfNodes, setRfEdges, onEdit, isEditing, isCreating]);

  const nodeTypes = useMemo(() => ({ 
    person: PersonNode,
    family: FamilyNode
  }), []);

  const onConnect = useCallback(
    (params: Connection) => {
      if (!isEditing && !isCreating) return;

      const sourceNode = rfNodes.find((n) => n.id === params.source);
      const targetNode = rfNodes.find((n) => n.id === params.target);
      if (!sourceNode || !targetNode) return;

      let edgeStyle: any = { stroke: '#9ca3af', strokeWidth: 2 };
      let label = '';
      let markerColor = '#9ca3af';
      let relation = '';

      if (sourceNode.type === 'person' && targetNode.type === 'family') {
        const gender = sourceNode.data.gender;
        edgeStyle = { stroke: gender === 'M' ? '#3b82f6' : '#ec4899', strokeWidth: 3 };
        markerColor = gender === 'M' ? '#3b82f6' : '#ec4899';
        relation = gender === 'M' ? 'father' : 'mother';
      } else if (sourceNode.type === 'family' && targetNode.type === 'person') {
        edgeStyle = { stroke: '#6366f1', strokeWidth: 2 };
        markerColor = '#6366f1';
        label = 'child';
        relation = 'child';
      } else if (params.sourceHandle === 'partner') {
        edgeStyle = { stroke: '#9ca3af', strokeDasharray: '5,5', strokeWidth: 2 };
        label = 'partner';
        relation = 'partner';
      }

      setRfEdges((eds) => addEdge({
        ...params,
        type: 'smoothstep',
        label,
        data: { relation },
        style: edgeStyle,
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: markerColor,
        },
      }, eds));
    },
    [rfNodes, setRfEdges, isEditing, isCreating]
  );

  const onNewTree = useCallback(() => {
    setNodes([]);
    setEdges([]);
    setRfNodes([]);
    setRfEdges([]);
    setIsCreating(true);
    setIsEditing(false);
    setCurrentTreeId(null);
    setTreeName('');
    setShowTreesList(false);
  }, [setNodes, setEdges, setRfNodes, setRfEdges]);

  const onBack = useCallback(() => {
    if ((isCreating || isEditing) && rfNodes.length > 0) {
      setActiveModal('back');
    } else {
      setIsCreating(false);
      setIsEditing(false);
      setShowForm(false);
      setShowTreesList(true);
      refreshTreesList();
    }
  }, [isCreating, isEditing, rfNodes, refreshTreesList]);

  const onAddFamilyUnit = useCallback(() => {
    if (!isEditing && !isCreating) return;
    const newNode: Node = {
      id: `f-${Date.now()}`,
      type: 'family',
      position: { x: Math.random() * 400, y: Math.random() * 400 },
      data: {},
    };
    setRfNodes((nds) => nds.concat(newNode));
  }, [setRfNodes, isEditing, isCreating]);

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
      let hasValidConnection = false;

      const familyNodes = rfNodes.filter(n => n.type === 'family');
      familyNodes.forEach(fNode => {
        const parentEdges = rfEdges.filter(e => e.target === fNode.id);
        const childEdges = rfEdges.filter(e => e.source === fNode.id);
        
        const parentIds = parentEdges.map(e => e.source);
        const childIds = childEdges.map(e => parseInt(e.target));

        if (parentIds.length >= 2) {
          const sortedParents = [...parentIds].sort((a, b) => a.localeCompare(b));
          const p1 = sortedParents[0];
          const partners = sortedParents.slice(1);

          if (!relTree[p1]) relTree[p1] = {};

          partners.forEach(p2 => {
            if (!relTree[p1][p2]) relTree[p1][p2] = [];
            childIds.forEach(cId => {
              if (!relTree[p1][p2].includes(cId)) relTree[p1][p2].push(cId);
            });
          });
          
          hasValidConnection = true;
        }
      });

      const directPartnerEdges = rfEdges.filter(e => e.label === 'partner' || e.data?.relation === 'partner');
      directPartnerEdges.forEach(edge => {
        const p1 = edge.source;
        const p2 = edge.target;
        if (p1 && p2) {
          const sorted = [p1, p2].sort((a, b) => a.localeCompare(b));
          const key1 = sorted[0];
          const key2 = sorted[1];
          
          if (!relTree[key1]) relTree[key1] = {};
          if (!relTree[key1][key2]) relTree[key1][key2] = [];
          
          hasValidConnection = true;
        }
      });

      if (!hasValidConnection) {
        throw new Error('Tree cannot be saved: You must connect at least 2 partners to a Family Unit (or directly to each other) to define relationships.');
      }

      const payload: CreateTreeRequest = {
        name: treeName || 'Untitled Family Tree',
        relationship_tree: relTree,
        members: personNodes.reduce((acc: any, node) => {
          const { onEdit, tree_name, ...memberData } = node.data;
          acc[node.id] = { ...memberData, id: parseInt(node.id) };
          return acc;
        }, {}),
        ancestor: parseInt(personNodes.find(n => n.data.isAncestor)?.id || personNodes[0].id)
      };

      let result;
      if (currentTreeId) {
        result = await updateTree(currentTreeId, payload);
      } else {
        result = await createTree(payload);
      }

      const treeId = currentTreeId || result.tree_id;
      if (treeId) {
        try {
          await loadTree(treeId);
          setCurrentTreeId(treeId);
          setIsCreating(false);
          setIsEditing(false);
          setActiveModal('none');
          setModalError(null);
        } catch (fetchErr: any) {
          throw new Error(`Tree saved (ID: ${treeId}), but failed to display: ${fetchErr.message}`);
        }
      }
    } catch (err: any) {
      console.error(err);
      setModalError(err.message || 'Failed to save tree');
    }
  }, [rfNodes, rfEdges, loadTree, treeName, currentTreeId]);

  const onLoadTree = useCallback((id: number) => {
    loadTree(id).then(() => {
      setCurrentTreeId(id);
      setIsCreating(false);
      setIsEditing(false);
      setShowTreesList(false);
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
            setShowTreesList(true);
            refreshTreesList();
          } else {
            onLoadTree(id);
          }
        }}
        onEditTree={() => setIsEditing(true)}
        onAddMember={() => setShowForm(true)}
        onAddFamilyUnit={onAddFamilyUnit}
        onBack={onBack}
        isCreating={isCreating || isEditing}
        isLoading={loading}
      />

      {(isCreating || isEditing) && (
        <div className="absolute top-24 left-4 z-10">
          <input
            type="text"
            value={treeName}
            onChange={(e) => setTreeName(e.target.value)}
            placeholder="Untitled Tree"
            className="text-2xl font-bold bg-transparent border-b-2 border-indigo-300 hover:border-indigo-400 focus:border-indigo-600 outline-none px-1 text-gray-800 transition-all"
          />
        </div>
      )}

      {!isCreating && !isEditing && nodes.length > 0 && (
        <div className="absolute top-24 left-4 z-10">
          <h2 className="text-2xl font-bold text-gray-800">
            {loading ? 'Loading...' : treeName}
          </h2>
        </div>
      )}

      {showTreesList && (
        <div className="absolute inset-0 z-100 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden flex flex-col max-h-[80vh]">
            <div className="p-6 border-b border-gray-100 bg-indigo-600 text-white">
              <h2 className="text-2xl font-bold">Your Family Trees</h2>
              <p className="text-indigo-100 text-sm mt-1">Select a tree to view or create a new one</p>
            </div>
            <div className="overflow-y-auto p-4 flex-1">
              {treesList.length === 0 && !loading ? (
                <div className="text-center py-10">
                  <div className="text-gray-400 mb-4 italic">No trees found yet</div>
                  <button
                    onClick={onNewTree}
                    className="px-6 py-2 bg-indigo-600 text-white rounded-lg font-bold hover:bg-indigo-700 transition-all shadow-md active:scale-95"
                  >
                    Create My First Tree
                  </button>
                </div>
              ) : (
                <div className="grid gap-3">
                  {treesList.map(tree => (
                    <button
                      key={tree.id}
                      onClick={() => onLoadTree(tree.id)}
                      className="flex items-center justify-between p-4 bg-gray-50 hover:bg-indigo-50 border border-gray-200 hover:border-indigo-200 rounded-xl transition-all group"
                    >
                      <div className="text-left">
                        <div className="font-bold text-gray-800 group-hover:text-indigo-700">{tree.name}</div>
                        <div className="text-xs text-gray-500">Tree ID: {tree.id}</div>
                      </div>
                      <svg className="w-5 h-5 text-gray-400 group-hover:text-indigo-500 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
                      </svg>
                    </button>
                  ))}
                  <button
                    onClick={onNewTree}
                    className="mt-2 p-4 border-2 border-dashed border-gray-300 rounded-xl text-gray-500 font-bold hover:border-indigo-400 hover:text-indigo-600 transition-all"
                  >
                    + Create New Tree
                  </button>
                </div>
              )}
            </div>
          </div>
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
          title={isEditing ? "Cancel Updates?" : "Cancel Creation?"}
          onConfirm={() => {
            setIsCreating(false);
            setIsEditing(false);
            setShowForm(false);
            setActiveModal('none');
            setShowTreesList(true);
            refreshTreesList();
          }}
          onCancel={() => setActiveModal('none')}
          confirmLabel="Yes, Discard"
          confirmVariant="red"
        >
          Are you sure you want to go back? All <strong>unsaved changes</strong> will be lost.
        </Modal>
      )}

      {activeModal === 'save' && (
        <Modal
          title={currentTreeId ? "Update Family Tree" : "Save Family Tree"}
          onConfirm={handleSaveConfirmed}
          onCancel={() => {
            setActiveModal('none');
            setModalError(null);
          }}
          confirmLabel={currentTreeId ? "Update Now" : "Save Now"}
          confirmVariant="emerald"
        >
          <div className="flex flex-col gap-4">
            <p>Ready to {currentTreeId ? 'update' : 'save'} <strong>{treeName || 'this family tree'}</strong> to the database?</p>
            {modalError && (
              <div className="text-red-600 text-sm font-bold p-3 bg-red-50 rounded-lg border-2 border-red-200">
                ⚠️ {modalError}
              </div>
            )}
          </div>
        </Modal>
      )}

      {error && (
        <div className="absolute top-4 right-4 z-[100] bg-red-100 border-2 border-red-400 text-red-700 px-4 py-2 rounded-lg shadow-xl font-bold">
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
