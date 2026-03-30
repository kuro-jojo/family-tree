import { Handle, Position } from '@xyflow/react';

interface MemberData {
  id: string;
  first_name: string;
  last_name?: string;
  gender: 'M' | 'F';
  isAncestor: boolean;
  image?: string;
  onEdit?: (id: string) => void;
}

const PersonNode = ({ data }: { data: MemberData }) => {
  const genderColor = data.gender === 'M' ? 'border-blue-500 bg-blue-50' : 'border-pink-500 bg-pink-50';
  const ancestorBorder = data.isAncestor ? 'ring-2 ring-yellow-400' : '';

  return (
    <div className={`p-3 rounded-lg border-2 shadow-md min-w-[180px] ${genderColor} ${ancestorBorder} bg-white relative group`}>
      {/* Target handle for incoming relationships */}
      <Handle type="target" position={Position.Top} className="w-3 h-3 bg-gray-400" />
      
      <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity z-10">
        <button 
          onClick={() => data.onEdit?.(data.id)}
          className="p-1.5 bg-white border border-gray-200 rounded-md shadow-sm hover:bg-gray-50 text-gray-600 transition-all active:scale-95"
          title="Edit member"
        >
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
          </svg>
        </button>
      </div>

      <div className="flex items-center gap-3">
        <div className="w-12 h-12 rounded-full overflow-hidden bg-gray-200 flex-shrink-0">
          {data.image ? (
            <img src={data.image} alt={`${data.first_name}`} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-gray-500 font-bold">
              {data.first_name[0]}
            </div>
          )}
        </div>
        
        <div>
          <div className="font-bold text-gray-800 text-sm">
            {data.first_name} {data.last_name}
          </div>
          <div className="text-[10px] text-gray-500 uppercase tracking-wider">
            {data.gender === 'M' ? 'Male' : 'Female'}
          </div>
          {data.isAncestor && (
            <span className="text-[9px] bg-yellow-100 text-yellow-700 px-1 py-0.5 rounded font-bold uppercase mt-1 inline-block">
              Ancestor
            </span>
          )}
        </div>
      </div>

      {/* Source handle for Children */}
      <div className="absolute -bottom-3 left-1/4 flex flex-col items-center">
        <Handle 
          type="source" 
          position={Position.Bottom} 
          id="child" 
          className="w-3 h-3 bg-indigo-500 border-2 border-white" 
        />
        <span className="text-[8px] font-bold text-indigo-500 mt-1 opacity-0 group-hover:opacity-100 transition-opacity">CHILD</span>
      </div>

      {/* Source handle for Partner */}
      <div className="absolute top-1/2 -right-3 flex items-center">
        <Handle 
          type="source" 
          position={Position.Right} 
          id="partner" 
          className="w-3 h-3 bg-gray-500 border-2 border-white" 
        />
        <span className="text-[8px] font-bold text-gray-500 ml-1 opacity-0 group-hover:opacity-100 transition-opacity">PARTNER</span>
      </div>
    </div>
  );
};

export default PersonNode;
