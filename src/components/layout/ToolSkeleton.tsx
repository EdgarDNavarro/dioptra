/** Skeleton placeholder shown while a tool page lazy-loads. */
export function ToolSkeleton() {
  return (
    <div className="skeleton-tool">
      <div className="skeleton-tool__hero">
        <div className="skeleton-block skeleton-block--icon" />
        <div className="skeleton-tool__titles">
          <div className="skeleton-block skeleton-block--title" />
          <div className="skeleton-block skeleton-block--desc" />
        </div>
      </div>
      <div className="skeleton-tool__body">
        <div className="skeleton-block skeleton-block--body" />
        <div className="skeleton-block skeleton-block--body skeleton-block--short" />
      </div>
    </div>
  )
}
