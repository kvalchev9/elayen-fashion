export default function OfflinePage() {
  return (
    <main className="flex min-h-[70vh] items-center justify-center px-6 py-16 text-center">
      <div className="max-w-sm">
        <p className="mb-4 text-xs font-semibold tracking-[.28em] text-[#9b8064]">ELAYEN</p>
        <h1 className="font-serif text-3xl text-[#20201d]">Няма връзка с интернет</h1>
        <p className="mt-3 text-sm leading-6 text-[#716b61]">Провери връзката си и опитай отново. Каталогът и поръчките изискват активна интернет връзка.</p>
        <a href="/" className="mt-7 inline-flex bg-[#20201d] px-6 py-3 text-xs font-semibold uppercase tracking-wider text-white">Опитай отново</a>
      </div>
    </main>
  );
}
