interface TreeControlsProps {
  treeName: string;
  onTreeNameChange: (name: string) => void;
  onNewTree: () => void;
  onSaveTree: () => void;
  onLoadTree: (id: number) => void;
  onEditTree: () => void;
  onAddMember: () => void;
  onAddFamilyUnit: () => void;
  onBack: () => void;
  isCreating: boolean;
  isLoading?: boolean;
}

const TreeControls = ({ 
  treeName,
  onTreeNameChange,
  onNewTree, 
  onSaveTree, 
  onLoadTree, 
  onEditTree,
  onAddMember,
  onAddFamilyUnit,
  onBack,
  isCreating, 
  isLoading 
}: TreeControlsProps) => {
  const displayName = treeName || 'Untitled Family Tree';

  return (
    <div className="absolute top-4 left-4 z-50 flex flex-col gap-2 bg-white p-4 rounded-xl shadow-lg border border-gray-200 min-w-240px">
      <div className="mb-4">
        {isCreating ? (
          <div className="relative group">
            <input
              type="text"
              value={treeName}
              onChange={(e) => onTreeNameChange(e.target.value)}
              placeholder="My family tree"
              className="w-full text-xl font-bold text-gray-800 bg-transparent border-b-2 border-indigo-300 hover:border-indigo-400 focus:border-indigo-600 outline-none px-1 transition-all"
            />
            <div className="absolute -right-1 -top-1">
              <span className="flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-indigo-500"></span>
              </span>
            </div>
          </div>
        ) : (
          <h1 className="text-xl font-bold text-gray-800 flex items-center gap-2">
            {displayName}
            <span className="text-[10px] font-normal text-gray-400 uppercase tracking-widest border border-gray-200 px-1.5 py-0.5 rounded">View</span>
          </h1>
        )}
      </div>

      {!isCreating ? (

        <>
          <button
            onClick={onNewTree}
            disabled={isLoading}
            className="px-4 py-2 bg-indigo-600 text-white rounded-lg font-bold hover:bg-indigo-700 transition-all disabled:opacity-50 shadow-sm active:scale-95"
          >
            New Tree
          </button>
          <button
            onClick={() => onLoadTree(-1)}
            disabled={isLoading}
            className="px-4 py-2 bg-slate-100 text-slate-700 border border-slate-200 rounded-lg font-bold hover:bg-slate-200 transition-all disabled:opacity-50 active:scale-95"
          >
            Switch Tree
          </button>
          <hr className="my-1 border-gray-100" />
          <button
            onClick={onEditTree}
            disabled={isLoading}
            className="px-4 py-2 bg-amber-500 text-white rounded-lg font-bold hover:bg-amber-600 transition-all disabled:opacity-50 shadow-sm active:scale-95"
          >
            Edit Tree
          </button>
        </>
      ) : (
        <>
          <div className="text-[10px] uppercase tracking-widest font-black text-indigo-400 mb-1 px-1">
            Editor Active
          </div>
          <button
            onClick={onAddMember}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg font-bold hover:bg-blue-700 transition-all shadow-md active:scale-95"
          >
            + Member
          </button>
          <button
            onClick={onAddFamilyUnit}
            className="px-4 py-2 bg-slate-700 text-white rounded-lg font-bold hover:bg-slate-800 transition-all shadow-md active:scale-95"
          >
            + Family Unit
          </button>
          <div className="flex gap-2 mt-2">
            <button
              onClick={onSaveTree}
              disabled={isLoading}
              className="flex-1 px-4 py-2 bg-emerald-600 text-white rounded-lg font-bold hover:bg-emerald-700 transition-all disabled:opacity-50 shadow-md active:scale-95"
            >
              Save
            </button>
            <button
              onClick={onBack}
              className="flex-1 px-4 py-2 bg-gray-100 text-gray-600 rounded-lg font-bold hover:bg-gray-200 transition-all active:scale-95"
            >
              Exit
            </button>
          </div>
        </>
      )}

      {isLoading && <div className="text-center text-[10px] text-indigo-500 font-bold mt-2 animate-pulse uppercase tracking-tighter">Syncing...</div>}
      
      <div className="mt-4 pt-2 border-t border-gray-100 flex justify-center">
        <span className="text-[9px] text-gray-400 font-medium tracking-tight">
          Built with ✨ by <span className="text-indigo-400 font-bold">Gemini</span>
        </span>
      </div>
    </div>
  );
};

export default TreeControls;
