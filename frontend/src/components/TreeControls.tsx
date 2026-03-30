interface TreeControlsProps {
  onNewTree: () => void;
  onSaveTree: () => void;
  onLoadTree: (id: number) => void;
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
  onAddMember,
  onAddFamilyUnit,
  onBack,
  isCreating, 
  isLoading 
}: TreeControlsProps) => {
  return (
    <div className="absolute top-4 left-4 z-50 flex flex-col gap-2 bg-white p-4 rounded-xl shadow-lg border border-gray-200 min-w-[200px]">
      <h1 className="text-xl font-bold text-gray-800 mb-2">Family Tree</h1>
      
      {!isCreating ? (
        <>
          <button
            onClick={onNewTree}
            disabled={isLoading}
            className="px-4 py-2 bg-indigo-600 text-white rounded-lg font-medium hover:bg-indigo-700 transition-colors disabled:opacity-50"
          >
            New Tree
          </button>
          <button
            onClick={() => onLoadTree(-1)}
            disabled={isLoading}
            className="px-4 py-2 bg-amber-600 text-white rounded-lg font-medium hover:bg-amber-700 transition-colors disabled:opacity-50"
          >
            Load Tree
          </button>
        </>
      ) : (
        <>
          <div className="text-sm font-semibold text-indigo-600 mb-2 bg-indigo-50 px-2 py-1 rounded">
            Creation Mode
          </div>
          <button
            onClick={onAddMember}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors"
          >
            + Add Member
          </button>
          <button
            onClick={onAddFamilyUnit}
            className="px-4 py-2 bg-slate-600 text-white rounded-lg font-medium hover:bg-slate-700 transition-colors"
          >
            + Family Unit
          </button>
          <div className="flex gap-2">
            <button
              onClick={onSaveTree}
              disabled={isLoading}
              className="flex-1 px-4 py-2 bg-emerald-600 text-white rounded-lg font-medium hover:bg-emerald-700 transition-colors disabled:opacity-50"
            >
              Save
            </button>
            <button
              onClick={onBack}
              className="flex-1 px-4 py-2 bg-gray-600 text-white rounded-lg font-medium hover:bg-gray-700 transition-colors"
            >
              Back
            </button>
          </div>
        </>
      )}

      {isLoading && <div className="text-center text-sm text-gray-500 mt-2 animate-pulse">Loading...</div>}
    </div>
  );
};

export default TreeControls;
