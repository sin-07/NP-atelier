export default function ProfileLoading() {
  return (
    <div className="min-h-screen bg-[#F5F0E8] pb-24">
      {/* Open Hairline Top Bar Skeleton */}
      <div className="border-b border-[rgba(122,91,50,0.16)] bg-[#F5F0E8]/90">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 sm:h-20 flex items-center justify-between animate-pulse">
          <div className="flex items-center gap-4">
            <div className="h-3.5 w-32 rounded-full bg-[#E6DDD0]" />
            <div className="hidden sm:block h-4 w-px bg-[rgba(122,91,50,0.18)]" />
            <div className="hidden sm:block h-5 w-28 rounded-full bg-[#DDD1BF]" />
          </div>
          <div className="flex items-center gap-4">
            <div className="h-3.5 w-20 rounded-full bg-[#E6DDD0]" />
          </div>
        </div>
      </div>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 sm:pt-12 animate-pulse">
        {/* Open-Canvas Identity Strip (Zero Outer Box) */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 pb-8 border-b border-[rgba(122,91,50,0.18)]">
          <div className="flex flex-col sm:flex-row items-center sm:items-center gap-5 sm:gap-6">
            <div className="h-20 w-20 sm:h-24 sm:w-24 rounded-full bg-[#E4D9C8] shrink-0" />
            <div className="space-y-3 flex flex-col items-center sm:items-start">
              <div className="h-2.5 w-40 rounded-full bg-[#E2D6C3]" />
              <div className="h-8 w-52 sm:w-64 rounded-full bg-[#DDD0BC]" />
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-4 pt-1">
                <div className="h-3 w-40 rounded-full bg-[#EAE2D6]" />
                <div className="h-3 w-24 rounded-full bg-[#EAE2D6]" />
                <div className="h-3 w-28 rounded-full bg-[#EAE2D6]" />
              </div>
            </div>
          </div>

          {/* Unboxed Horizontal Stat Ledger */}
          <div className="grid grid-cols-3 divide-x divide-[rgba(122,91,50,0.18)] w-full md:w-72 shrink-0 py-1">
            <div className="px-4 flex flex-col items-center md:items-end gap-2">
              <div className="h-2.5 w-12 rounded-full bg-[#E6DDD0]" />
              <div className="h-6 w-7 rounded-full bg-[#DDD0BC]" />
            </div>
            <div className="px-4 flex flex-col items-center md:items-end gap-2">
              <div className="h-2.5 w-14 rounded-full bg-[#E6DDD0]" />
              <div className="h-6 w-7 rounded-full bg-[#DDD0BC]" />
            </div>
            <div className="px-4 flex flex-col items-center md:items-end gap-2">
              <div className="h-2.5 w-10 rounded-full bg-[#E6DDD0]" />
              <div className="h-6 w-7 rounded-full bg-[#DDD0BC]" />
            </div>
          </div>
        </div>

        {/* Hairline Tab Strip Skeleton (Zero Box Pill Bar) */}
        <div className="flex items-center gap-7 sm:gap-10 border-b border-[rgba(122,91,50,0.18)] overflow-hidden">
          <div className="py-4 border-b-2 border-[#D4AF78]/70 shrink-0">
            <div className="h-3.5 w-36 rounded-full bg-[#DDD0BC]" />
          </div>
          <div className="py-4 shrink-0">
            <div className="h-3.5 w-28 rounded-full bg-[#EAE2D6]" />
          </div>
          <div className="py-4 shrink-0">
            <div className="h-3.5 w-28 rounded-full bg-[#EAE2D6]" />
          </div>
          <div className="py-4 shrink-0 hidden sm:block">
            <div className="h-3.5 w-40 rounded-full bg-[#EAE2D6]" />
          </div>
        </div>

        {/* Open-Canvas Architectural Form Skeleton */}
        <div className="pt-9 sm:pt-12 grid lg:grid-cols-12 gap-10 lg:gap-14">
          {/* Left Editorial Summary Column */}
          <div className="lg:col-span-4 space-y-6">
            <div className="space-y-3">
              <div className="h-2.5 w-28 rounded-full bg-[#E2D6C3]" />
              <div className="h-7 w-56 rounded-full bg-[#DDD0BC]" />
              <div className="h-3 w-full rounded-full bg-[#EAE2D6]" />
              <div className="h-3 w-4/5 rounded-full bg-[#EAE2D6]" />
            </div>

            <div className="pt-4 border-t border-[rgba(122,91,50,0.16)] divide-y divide-[rgba(122,91,50,0.12)]">
              <div className="py-3 flex items-center justify-between">
                <div className="h-2.5 w-20 rounded-full bg-[#E6DDD0]" />
                <div className="h-3 w-28 rounded-full bg-[#DDD0BC]" />
              </div>
              <div className="py-3 flex items-center justify-between">
                <div className="h-2.5 w-16 rounded-full bg-[#E6DDD0]" />
                <div className="h-3 w-24 rounded-full bg-[#DDD0BC]" />
              </div>
              <div className="py-3 flex items-center justify-between">
                <div className="h-2.5 w-24 rounded-full bg-[#E6DDD0]" />
                <div className="h-3 w-20 rounded-full bg-[#DDD0BC]" />
              </div>
            </div>
          </div>

          {/* Right Underline Field Column (Zero Boxy Inputs) */}
          <div className="lg:col-span-8 space-y-8">
            <div className="grid gap-8 sm:grid-cols-2">
              <div className="border-b border-[rgba(122,91,50,0.18)] pb-3 space-y-3">
                <div className="h-2.5 w-20 rounded-full bg-[#E6DDD0]" />
                <div className="h-4 w-36 rounded-full bg-[#DDD0BC]" />
              </div>
              <div className="border-b border-[rgba(122,91,50,0.18)] pb-3 space-y-3">
                <div className="h-2.5 w-28 rounded-full bg-[#E6DDD0]" />
                <div className="h-4 w-32 rounded-full bg-[#DDD0BC]" />
              </div>
            </div>

            <div className="grid gap-8 sm:grid-cols-3">
              <div className="border-b border-[rgba(122,91,50,0.18)] pb-3 space-y-3">
                <div className="h-2.5 w-24 rounded-full bg-[#E6DDD0]" />
                <div className="h-4 w-20 rounded-full bg-[#DDD0BC]" />
              </div>
              <div className="border-b border-[rgba(122,91,50,0.18)] pb-3 space-y-3">
                <div className="h-2.5 w-16 rounded-full bg-[#E6DDD0]" />
                <div className="h-4 w-24 rounded-full bg-[#DDD0BC]" />
              </div>
              <div className="border-b border-[rgba(122,91,50,0.18)] pb-3 space-y-3">
                <div className="h-2.5 w-20 rounded-full bg-[#E6DDD0]" />
                <div className="h-4 w-24 rounded-full bg-[#DDD0BC]" />
              </div>
            </div>

            <div className="border-b border-[rgba(122,91,50,0.18)] pb-4 space-y-3">
              <div className="h-2.5 w-44 rounded-full bg-[#E6DDD0]" />
              <div className="h-4 w-3/4 rounded-full bg-[#DDD0BC]" />
              <div className="h-4 w-1/2 rounded-full bg-[#EAE2D6]" />
            </div>

            <div className="pt-2 flex justify-end">
              <div className="h-10 w-56 rounded-full bg-[#DDD0BC]" />
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
