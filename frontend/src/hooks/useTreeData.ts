import { useState, useCallback } from 'react';
import { type Node, type Edge, MarkerType } from '@xyflow/react';
import { fetchTree, type TreeResponse } from '../api/treeApi';
import { getLayoutedElements } from '../flows/treeLayout';

export const useTreeData = () => {
  const [nodes, setNodes] = useState<Node[]>([]);
  const [edges, setEdges] = useState<Edge[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadTree = useCallback(async (treeId: number) => {
    setLoading(true);
    setError(null);
    try {
      const data: TreeResponse = await fetchTree(treeId);
      
      const newNodes: Node[] = [];
      const newEdges: Edge[] = [];
      const processedPartners = new Set<string>();

      // Create nodes from members
      Object.values(data.members).forEach((member: any) => {
        newNodes.push({
          id: member.id.toString(),
          type: 'person',
          data: { 
            ...member,
            tree_name: data.name,
            label: `${member.first_name} ${member.last_name || ''}`
          },
          position: { x: 0, y: 0 },
        });
      });

      // Create edges from relationship_tree
      Object.entries(data.relationship_tree).forEach(([parentId, children]) => {
        const parentMember = data.members[parentId];
        
        Object.entries(children).forEach(([childId, partners]) => {
          // Parent -> Child edge
          const parentRelationType = parentMember.gender === 'M' ? 'father' : 'mother';
          newEdges.push({
            id: `e-${parentId}-${childId}`,
            source: parentId,
            target: childId,
            label: parentRelationType,
            type: 'smoothstep',
            data: { relation: parentRelationType },
            style: { 
              stroke: parentMember.gender === 'M' ? '#3b82f6' : '#ec4899',
              strokeWidth: 2
            },
            markerEnd: { type: MarkerType.ArrowClosed, color: parentMember.gender === 'M' ? '#3b82f6' : '#ec4899' },
          });

          // Partner -> Child and Parent <-> Partner edges
          partners.forEach((partnerId: number) => {
            const partnerMember = data.members[partnerId];
            if (!partnerMember) return;

            const partnerRelationType = partnerMember.gender === 'M' ? 'father' : 'mother';
            
            // Partner -> Child edge
            newEdges.push({
              id: `e-${partnerId}-${childId}`,
              source: partnerId.toString(),
              target: childId,
              label: partnerRelationType,
              type: 'smoothstep',
              data: { relation: partnerRelationType },
              style: { 
                stroke: partnerMember.gender === 'M' ? '#3b82f6' : '#ec4899',
                strokeWidth: 2
              },
              markerEnd: { type: MarkerType.ArrowClosed, color: partnerMember.gender === 'M' ? '#3b82f6' : '#ec4899' },
            });

            // Parent <-> Partner edge (dashed gray)
            const partnerKey = [parentId, partnerId].sort().join('-');
            if (!processedPartners.has(partnerKey)) {
              newEdges.push({
                id: `p-${partnerKey}`,
                source: parentId,
                target: partnerId.toString(),
                label: 'partner',
                type: 'smoothstep',
                animated: true,
                style: { stroke: '#9ca3af', strokeDasharray: '5,5', strokeWidth: 2 },
              });
              processedPartners.add(partnerKey);
            }
          });
        });
      });

      const { nodes: layoutedNodes, edges: layoutedEdges } = getLayoutedElements(newNodes, newEdges);
      setNodes(layoutedNodes);
      setEdges(layoutedEdges);
    } catch (err: any) {
      setError(err.message || 'An error occurred');
    } finally {
      setLoading(false);
    }
  }, []);

  return { nodes, edges, setNodes, setEdges, loading, error, loadTree };
};
