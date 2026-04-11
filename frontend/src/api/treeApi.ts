const API_BASE_URL = 'http://localhost:8000/api/v1/trees';

export interface TreeResponse {
  relationship_tree: Record<string, Record<string, number[]>>;
  members: Record<string, unknown>;
  ancestor: number;
  name?: string;
}

export interface TreeListItem {
  id: number;
  name: string;
}

export const fetchTrees = async (): Promise<TreeListItem[]> => {
  const response = await fetch(`${API_BASE_URL}/`);
  if (!response.ok) {
    throw new Error('Failed to fetch trees list');
  }
  return response.json();
};

export const fetchTree = async (treeId: number): Promise<TreeResponse> => {
  const response = await fetch(`${API_BASE_URL}/${treeId}`);
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.detail || 'Failed to fetch tree');
  }
  return response.json();
};

export const updateTree = async (treeId: number, treeData: CreateTreeRequest) => {
  const response = await fetch(`${API_BASE_URL}/${treeId}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(treeData),
  });
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.detail || 'Failed to update tree');
  }
  return response.json();
};

export interface CreateTreeRequest {
  relationship_tree: Record<string, Record<string, number[]>>;
  members: Record<string, unknown>;
  ancestor: number;
  name?: string;
}

export const createTree = async (treeData: CreateTreeRequest) => {
  const response = await fetch(`${API_BASE_URL}/`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(treeData),
  });
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.detail || 'Failed to create tree');
  }
  return response.json();
};
