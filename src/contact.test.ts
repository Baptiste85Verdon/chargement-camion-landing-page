import { describe, expect, it } from 'vitest'
import { valider } from './contact'

const base = { nom: '', entreprise: '', message: '', scoreJeu: null }

describe('formulaire de contact', () => {
  it('demande une adresse e-mail valide et l’accord', () => {
    expect(valider({ ...base, email: '', consentement: false })).toEqual({
      email: 'Indiquez votre adresse e-mail.',
      consentement: 'Cochez la case pour que nous puissions vous recontacter.',
    })
    expect(valider({ ...base, email: 'nom@', consentement: true }).email).toMatch(/Vérifiez/)
  })

  it('accepte un contact complet', () => {
    expect(valider({ ...base, email: 'chef@negoce.fr', consentement: true })).toEqual({})
  })
})
