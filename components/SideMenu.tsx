'use client';

type SideMenuProps = {
  isOpen: boolean;
  onClose: () => void;
  viewTab: 'recommended' | 'all';
  onSelectTab: (tab: 'recommended' | 'all') => void;
  totalCount: number;
};

export default function SideMenu({
  isOpen,
  onClose,
  viewTab,
  onSelectTab,
  totalCount,
}: SideMenuProps) {
  if (!isOpen) return null;

  const handleSelect = (tab: 'recommended' | 'all') => {
    onSelectTab(tab);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* 어두운 배경 (누르면 닫힘) */}
      <div onClick={onClose} className="absolute inset-0 bg-black/40" />

      {/* 실제 메뉴판 */}
      <div className="relative w-72 max-w-[80vw] h-full bg-white shadow-2xl p-6 flex flex-col gap-2">
        <div className="flex items-center justify-between mb-6">
          <span className="font-extrabold text-lg">메뉴</span>
          <button
            onClick={onClose}
            className="text-2xl text-gray-400 hover:text-gray-700"
          >
            ✕
          </button>
        </div>

        <button
          onClick={() => handleSelect('recommended')}
          className={`w-full text-left px-4 py-3 rounded-2xl font-bold transition ${
            viewTab === 'recommended'
              ? 'bg-[#FFF0F1] text-[#D93848]'
              : 'hover:bg-gray-50 text-gray-700'
          }`}
        >
          핵심 추천 혜택
        </button>

        <button
          onClick={() => handleSelect('all')}
          className={`w-full text-left px-4 py-3 rounded-2xl font-bold transition ${
            viewTab === 'all'
              ? 'bg-[#FFF0F1] text-[#D93848]'
              : 'hover:bg-gray-50 text-gray-700'
          }`}
        >
          전체 혜택 ({totalCount})
        </button>
      </div>
    </div>
  );
}