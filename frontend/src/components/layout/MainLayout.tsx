import { Calculator } from '@/features/calculator'
import { Header } from '@/features/header'

export function MainLayout() {
  return (
    <div className="h-dvh bg-bg pt-[max(12px,env(safe-area-inset-top))] pr-[max(16px,env(safe-area-inset-right))] pb-[max(20px,env(safe-area-inset-bottom))] pl-[max(16px,env(safe-area-inset-left))] font-sans text-text md:h-auto md:min-h-dvh md:pt-7 md:pr-[max(40px,env(safe-area-inset-right))] md:pb-12 md:pl-[max(40px,env(safe-area-inset-left))]">
      <div className="mx-auto flex h-full max-w-[920px] flex-col gap-3.5 md:gap-10">
        <Header />
        <main className="flex min-h-0 flex-1 flex-col gap-3.5 md:flex-row md:items-start md:justify-center md:gap-[72px]">
          <div className="min-h-0 min-w-0 flex-1 md:max-w-[400px]" />
          <div className="min-w-0 md:max-w-[400px] md:flex-1">
            <Calculator />
          </div>
        </main>
      </div>
    </div>
  )
}
