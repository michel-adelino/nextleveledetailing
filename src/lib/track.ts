export function track(name: string, params?: Record<string, string | number | boolean>): void {
  const win = window as Window & { dataLayer?: Record<string, unknown>[] }
  win.dataLayer = win.dataLayer || []
  win.dataLayer.push({ event: name, ...params })
}
