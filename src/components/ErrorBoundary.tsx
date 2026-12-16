import { Component, type ReactNode } from 'react'

export default class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null }
  static getDerivedStateFromError(error: Error) {
    return { error }
  }
  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="p-6 text-center">
        <h1 className="hud-title mb-2 text-bad">[SYSTEM ERROR]</h1>
        <p className="mb-4 text-sm text-slate-300">حدث خطأ في الواجهة. بياناتك محفوظة في الجهاز ولم تُحذف.</p>
        <pre className="ltr mb-4 overflow-auto rounded bg-black/40 p-2 text-start text-[11px] text-slate-400">{this.state.error.message}</pre>
        <button className="rounded-lg bg-volt px-4 py-2 font-bold" onClick={() => location.reload()}>
          إعادة التشغيل
        </button>
      </div>
    )
  }
}
