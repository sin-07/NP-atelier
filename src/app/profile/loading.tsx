export default function ProfileLoading() {
  return (
    <div className="min-h-screen bg-[#FAF6EF] pb-24">
      <div className="border-b border-[rgba(122,91,50,0.18)] bg-[#FCF9F4]/90">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 sm:h-20 flex items-center justify-between animate-pulse">
          <div className="h-8 w-36 rounded-full bg-[#EFE8DC]" />
          <div className="h-8 w-28 rounded-full bg-[#EFE8DC]" />
        </div>
      </div>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-6 sm:pt-10 space-y-8 animate-pulse">
        {/* Hero Banner Skeleton */}
        <div className="rounded-[2.2rem] border border-[rgba(122,91,50,0.2)] bg-[#FCF9F4] p-6 sm:p-10 space-y-6">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-5">
              <div className="h-20 w-20 sm:h-24 sm:w-24 rounded-full bg-[#E8DFD1]" />
              <div className="space-y-2.5">
                <div className="h-7 w-48 rounded-lg bg-[#E8DFD1]" />
                <div className="h-4 w-64 rounded-md bg-[#EFE8DC]" />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3 w-full md:w-72">
              <div className="h-16 rounded-2xl bg-[#EFE8DC]" />
              <div className="h-16 rounded-2xl bg-[#EFE8DC]" />
              <div className="h-16 rounded-2xl bg-[#EFE8DC]" />
            </div>
          </div>
          <div className="h-12 rounded-2xl bg-[#EFE8DC]" />
        </div>

        {/* Form Card Skeleton */}
        <div className="rounded-[2rem] border border-[rgba(122,91,50,0.2)] bg-[#FCF9F4] p-6 sm:p-8 space-y-5">
          <div className="h-7 w-64 rounded-lg bg-[#E8DFD1]" />
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="h-11 rounded-xl bg-[#EFE8DC]" />
            <div className="h-11 rounded-xl bg-[#EFE8DC]" />
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="h-11 rounded-xl bg-[#EFE8DC]" />
            <div className="h-11 rounded-xl bg-[#EFE8DC]" />
            <div className="h-11 rounded-xl bg-[#EFE8DC]" />
          </div>
          <div className="h-24 rounded-xl bg-[#EFE8DC]" />
        </div>
      </main>
    </div>
  )
}
