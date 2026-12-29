/** No lugar do módulo virtual do PWA na pré-geração do HTML, que não tem service worker. */
export function useRegisterSW() {
  return {
    needRefresh: [false, () => {}] as [boolean, (value: boolean) => void],
    updateServiceWorker: async () => {},
  }
}
