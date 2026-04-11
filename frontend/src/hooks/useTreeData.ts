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

      // Create edges and family nodes from relationship_tree
      Object.entries(data.relationship_tree).forEach(([parentId, partnersObj]) => {
        const parentMember = data.members[parentId] as any;
        if (!parentMember) return;

        Object.entries(partnersObj as Record<string, number[]>).forEach(([partnerId, childIds]) => {
          // Avoid duplicate processing of mutual partnerships
          const familyKey = [parentId, partnerId].sort().join('-');
          if (processedPartners.has(familyKey)) return;
          processedPartners.add(familyKey);

          const isSingleParent = partnerId === '0';
          const familyNodeId = `f-${familyKey}-${childIds.join('_')}`;

          // Create a Family Unit node to group parents and children
          newNodes.push({
            id: familyNodeId,
            type: 'family',
            position: { x: 0, y: 0 },
            data: {},
          });

          // 1. Edge from Parent 1 to Family Unit
          const p1Gender = parentMember.gender;
          const p1Relation = p1Gender === 'M' ? 'father' : 'mother';
          newEdges.push({
            id: `e-${parentId}-${familyNodeId}`,
            source: parentId,
            target: familyNodeId,
            targetHandle: 'parent-left',
            type: 'smoothstep',
            data: { relation: p1Relation },
            style: { 
              stroke: p1Gender === 'M' ? '#3b82f6' : '#ec4899',
              strokeWidth: 3
            },
            markerEnd: { 
              type: MarkerType.ArrowClosed, 
              color: p1Gender === 'M' ? '#3b82f6' : '#ec4899' 
            },
          });

          // 2. Edge from Parent 2 to Family Unit (if not single parent)
          if (!isSingleParent) {
            const partnerMember = data.members[partnerId] as any;
            if (partnerMember) {
              const p2Gender = partnerMember.gender;
              const p2Relation = p2Gender === 'M' ? 'father' : 'mother';
              newEdges.push({
                id: `e-${partnerId}-${familyNodeId}`,
                source: partnerId,
                target: familyNodeId,
                targetHandle: 'parent-right',
                type: 'smoothstep',
                data: { relation: p2Relation },
                style: { 
                  stroke: p2Gender === 'M' ? '#3b82f6' : '#ec4899',
                  strokeWidth: 3
                },
                markerEnd: { 
                  type: MarkerType.ArrowClosed, 
                  color: p2Gender === 'M' ? '#3b82f6' : '#ec4899' 
                },
              });
            }
          }

          // 3. Edges from Family Unit to each Child
          childIds.forEach((cId) => {
            const childIdStr = cId.toString();
            newEdges.push({
              id: `e-${familyNodeId}-${childIdStr}`,
              source: familyNodeId,
              sourceHandle: 'children',
              target: childIdStr,
              label: 'child',
              type: 'smoothstep',
              style: { stroke: '#6366f1', strokeWidth: 2 },
              markerEnd: { type: MarkerType.ArrowClosed, color: '#6366f1' },
            });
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
