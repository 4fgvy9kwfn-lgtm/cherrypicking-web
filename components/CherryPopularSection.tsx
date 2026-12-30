'use client';

interface BenefitItem {
  id: number;
  title: string;
  provider?: string;
  category: string;
  description: string;
  tag?: string;
  is_featured?: boolean;
  is_active?: boolean;
  view_count?: number;
}

interface CherryPopularSectionProps<T extends BenefitItem> {
  benefits: T[];
  onSelect: (item: T) => void;
  onViewAll?: () => void;
}

export default function CherryPopularSection<T extends BenefitItem>({
  benefits,
  onSelect,
  onViewAll,
}: CherryPopularSectionProps<T>) {
  // 1) is_featured가 true인 항목만 최대 6개 추출 (조회수 높은 순 정렬)
  const popularItems = benefits
    .filter((item) => item.is_featured && item.is_active !== false)
    .sort((a, b) => (b.view_count ?? 0) - (a.view_count ?? 0))
    .slice(0, 6);

  // 아직 지정된 인기 혜택이 없으면 섹션 자체를 숨김
  if (popularItems.length === 0) return null;

  return (
    <section className="mx-auto max-w-6xl px-4 pt-8 pb-4">
      {/* 섹션 헤더 */}
      <div className="mb-4 flex items-end justify-between gap-2">
        <div>
          <p className="text-xs font-bold text-[#D93848]">🔥 지금 주목받는 큐레이션</p>
          <h2 className="mt-1 text-xl font-extrabold tracking-tight text-stone-900 sm:text-2xl">
            지금 가장 많이 찾는 혜택을 모았어요
          </h2>
        </div>

        {onViewAll && (
          <button
            type="button"
            onClick={onViewAll}
            className="shrink-0 text-xs font-semibold text-stone-500 transition hover:text-[#D93848] sm:text-sm"
          >
            전체 보기 →
          </button>
        )}
      </div>

      {/* 모바일: 가로 스와이프 / 데스크탑: 3열 그리드 */}
      <div className="flex gap-3 overflow-x-auto pb-2 snap-x snap-mandatory sm:grid sm:grid-cols-2 sm:gap-4 sm:overflow-visible sm:pb-0 lg:grid-cols-3">
        {popularItems.map((item, idx) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelect(item)}
            className="group flex w-[80%] shrink-0 snap-start flex-col justify-between rounded-3xl border border-[#ECE8E1] bg-white p-5 text-left transition-all duration-200 ease-out hover:-translate-y-1 hover:border-[#D93848]/50 hover:shadow-lg active:scale-[0.99] sm:w-auto"
          >
            <div>
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="rounded-full bg-[#D93848] px-2.5 py-0.5 text-[11px] font-extrabold text-white">
                    TOP {idx + 1}
                  </span>
                  <span className="rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-bold text-[#D93848]">
                    {item.category}
                  </span>
                </div>
                {item.tag && (
                  <span className="text-[11px] font-medium text-stone-400">
                    #{item.tag}
                  </span>
                )}
              </div>

              <h3 className="line-clamp-1 text-base font-extrabold text-stone-900 group-hover:text-[#D93848] transition-colors">
                {item.title}
              </h3>
              <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-stone-500">
                {item.description}
              </p>
            </div>

            <div className="mt-4 flex items-center justify-between text-xs font-semibold">
              <span className="text-stone-400">{item.provider || '공식 지원'}</span>
              <span className="text-[#D93848]">자세히 →</span>
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}