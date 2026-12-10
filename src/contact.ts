// Envoi d'un contact professionnel dans Supabase (table contacts_pro).
//
// Un simple appel à l'API de données, sans bibliothèque : la clé publique
// suffit, car la table n'accepte que des ajouts (politique RLS « insert »
// pour le rôle anon) et personne ne peut la lire depuis le site.

export interface Contact {
  email: string
  nom: string
  entreprise: string
  message: string
  scoreJeu: number | null
  consentement: boolean
}

export type Erreurs = Partial<Record<'email' | 'consentement', string>>

const FORMAT_EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/

export function valider(c: Contact): Erreurs {
  const erreurs: Erreurs = {}
  if (!c.email.trim()) erreurs.email = 'Indiquez votre adresse e-mail.'
  else if (!FORMAT_EMAIL.test(c.email.trim()) || c.email.length > 254)
    erreurs.email = 'Vérifiez l’adresse e-mail, par exemple nom@entreprise.fr.'
  if (!c.consentement) erreurs.consentement = 'Cochez la case pour que nous puissions vous recontacter.'
  return erreurs
}

export async function envoyer(c: Contact, url: string, cle: string): Promise<void> {
  const reponse = await fetch(`${url}/rest/v1/contacts_pro`, {
    method: 'POST',
    headers: {
      apikey: cle,
      'Content-Type': 'application/json',
      Prefer: 'return=minimal',
    },
    body: JSON.stringify({
      email: c.email.trim(),
      nom: c.nom.trim().slice(0, 120) || null,
      entreprise: c.entreprise.trim().slice(0, 200) || null,
      message: c.message.trim().slice(0, 2000) || null,
      score_jeu: c.scoreJeu,
      consentement: c.consentement,
    }),
  })
  if (!reponse.ok) throw new Error(`Envoi refusé (${reponse.status})`)
}
