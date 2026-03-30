import { Handle, Position } from '@xyflow/react';

const FamilyNode = () => {
  return (
    <div className="w-8 h-8 rounded-full bg-slate-400 border-4 border-white shadow-md flex items-center justify-center relative group">
      {/* Handles for Parents */}
      <Handle 
        type="target" 
        position={Position.Left} 
        id="parent-left"
        className="w-2 h-2 bg-slate-600" 
      />
      <Handle 
        type="target" 
        position={Position.Right} 
        id="parent-right"
        className="w-2 h-2 bg-slate-600" 
      />
      
      {/* Icon */}
      <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M12 4v16m8-8H4" />
      </svg>

      {/* Handle for Children */}
      <Handle 
        type="source" 
        position={Position.Bottom} 
        id="children"
        className="w-3 h-3 bg-indigo-500 border-2 border-white" 
      />
      
      <div className="absolute -bottom-6 whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity bg-slate-800 text-white text-[10px] px-1.5 py-0.5 rounded pointer-events-none">
        Family Unit
      </div>
    </div>
  );
};

export default FamilyNode;
