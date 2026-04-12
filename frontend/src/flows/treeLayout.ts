import dagre from 'dagre';
import { type Node, type Edge, Position } from '@xyflow/react';

const nodeWidth = 200;
const nodeHeight = 120;

export const getLayoutedElements = (nodes: Node[], edges: Edge[], direction = 'TB') => {
  const dagreGraph = new dagre.graphlib.Graph();
  dagreGraph.setDefaultEdgeLabel(() => ({}));

  const isHorizontal = direction === 'LR';
  dagreGraph.setGraph({ 
    rankdir: direction,
    nodesep: 70,
    ranksep: 80,
    marginx: 40,
    marginy: 40
  });

  const nodeTypes = new Map(nodes.map(n => [n.id, n.type]));

  nodes.forEach((node) => {
    const isFamily = node.type === 'family';
    dagreGraph.setNode(node.id, { 
      width: isFamily ? 50 : nodeWidth, 
      height: isFamily ? 50 : nodeHeight 
    });
  });

  edges.forEach((edge) => {
    const isParentToFamily = nodeTypes.get(edge.source) === 'person' && nodeTypes.get(edge.target) === 'family';
    // Higher weight pulls parents closer to the family unit and each other
    dagreGraph.setEdge(edge.source, edge.target, { weight: isParentToFamily ? 10 : 1 });
  });

  dagre.layout(dagreGraph);

  const layoutedNodes = nodes.map((node) => {
    const nodeWithPosition = dagreGraph.node(node.id);
    const isFamily = node.type === 'family';
    const w = isFamily ? 50 : nodeWidth;
    const h = isFamily ? 50 : nodeHeight;
    
    return {
      ...node,
      targetPosition: isHorizontal ? Position.Left : Position.Top,
      sourcePosition: isHorizontal ? Position.Right : Position.Bottom,
      position: {
        x: nodeWithPosition.x - w / 2,
        y: nodeWithPosition.y - h / 2,
      },
    };
  });

  return { nodes: layoutedNodes, edges };
};
