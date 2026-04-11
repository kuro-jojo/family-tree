interface TreeControlsProps {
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
  return (
    <div className="absolute top-4 left-4 z-50 flex flex-col gap-2 bg-white p-4 rounded-xl shadow-lg border border-gray-200 min-w-[200px]">
      <h1 className="text-xl font-bold text-gray-800 mb-2 italic">Kuro Tree</h1>
      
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
    </div>
  );
};

export default TreeControls;
