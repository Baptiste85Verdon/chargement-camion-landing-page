// Mesure d'audience avec Microsoft Clarity, seulement après accord du visiteur.
//
// - Rien n'est chargé tant que le visiteur n'a pas choisi : pas de script, pas
//   de cookie (option « Cookies » désactivée dans le projet Clarity).
// - « Accepter » charge Clarity et lui transmet l'accord (API de consentement).
// - « Refuser » ne charge rien ; si Clarity tournait déjà, il est prévenu du
//   refus et supprime ses cookies.
// - Le choix est gardé sur l'appareil ; « Gérer les cookies » le rouvre.

type Choix = 'accepte' | 'refuse'
type FonctionClarity = ((...args: unknown[]) => void) & { q?: unknown[][] }

declare global {
  interface Window {
    clarity?: FonctionClarity
  }
}

const CLE = 'plan-de-chargement:mesure-audience'

export function lireChoix(): Choix | null {
  try {
    const v = localStorage.getItem(CLE)
    return v === 'accepte' || v === 'refuse' ? v : null
  } catch {
    return null
  }
}

function enregistrerChoix(choix: Choix) {
  try {
    localStorage.setItem(CLE, choix)
  } catch {
    // Stockage indisponible (navigation privée stricte) : le bandeau reviendra.
  }
}

let charge = false

function chargerClarity(id: string) {
  if (charge || !id) return
  charge = true
  // Extrait officiel de Clarity, réécrit lisiblement.
  const file: FonctionClarity = (...args: unknown[]) => {
    ;(file.q = file.q ?? []).push(args)
  }
  window.clarity = window.clarity ?? file
  const script = document.createElement('script')
  script.async = true
  script.src = `https://www.clarity.ms/tag/${encodeURIComponent(id)}`
  document.head.appendChild(script)
  window.clarity('consentv2', { ad_Storage: 'denied', analytics_Storage: 'granted' })
}

export function appliquerChoix(choix: Choix, id: string) {
  enregistrerChoix(choix)
  if (choix === 'accepte') chargerClarity(id)
  else if (window.clarity) {
    window.clarity('consentv2', { ad_Storage: 'denied', analytics_Storage: 'denied' })
    window.clarity('consent', false)
  }
}

/** Un événement pour les entonnoirs de Clarity (« partie_terminee »…). Sans accord : rien. */
export function suivre(evenement: string) {
  window.clarity?.('event', evenement)
}

/** Une étiquette de session (« score », « 72 »). Sans accord : rien. */
export function etiqueter(cle: string, valeur: string) {
  window.clarity?.('set', cle, valeur)
}
